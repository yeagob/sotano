// The practices editor (tools/book-editor/practices-data.mjs) reads every practice of the catalogue, its words in
// English and Spanish and its stat modifiers, and writes back only the literals that changed, never the code around
// them. A save works on a copy of the files here, never on the real ones.

import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { CHAKRAS, chakraOf } from '../src/content/chakras';
import { ITEMS } from '../src/content/items';
import { ES } from '../src/i18n/locales/es';
// @ts-expect-error plain ES modules without types (the editor's Node side)
import { PATHS, readPractices, savePractices } from '../tools/book-editor/practices-data.mjs';
// @ts-expect-error a plain ES module without types (the editor's Node side)
import { practiceChangelogLine } from '../tools/book-editor/publish.mjs';

type Mod = { stat: string; layer: string; value: number };
type Practice = { id: string; path: string | null; tags: string[]; en: Record<string, unknown>; es: Record<string, unknown>; stats: Mod[] | null; stack?: { max: number; stats: Mod[] } | null; quality: number };

const REPO = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const FILES = ['src/content/items', 'src/i18n/locales/en.ts', 'src/i18n/locales/es.ts'];

/** A copy of the files the editor reads and writes, in a temporary folder laid out like the repository. */
function copy(): string {
  const dir = mkdtempSync(join(tmpdir(), 'practices-editor-'));
  for (const f of FILES) {
    mkdirSync(join(dir, f, f.endsWith('.ts') ? '..' : ''), { recursive: true });
    cpSync(join(REPO, f), join(dir, f), { recursive: true });
  }
  return dir;
}
const made: string[] = [];
afterAll(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });

const byId = (items: Practice[]) => new Map(items.map(p => [p.id, p]));
const changedLines = (a: string, b: string) => {
  const x = a.split(/\r?\n/), y = b.split(/\r?\n/);
  expect(y.length).toBe(x.length);
  return x.filter((line, i) => line !== y[i]).length;
};

describe('practices editor', () => {
  const { items } = readPractices(REPO) as { items: Practice[] };
  const read = byId(items);

  it('reads every practice of the catalogue that has a file of its own, with its English and Spanish words', () => {
    for (const def of ITEMS) {
      const p = read.get(def.id);
      if (!p) continue;
      expect(p.en.name, def.id).toBe(def.name);
      expect(p.en.effect, def.id).toBe(def.effect);
      expect(p.es.name, def.id).toBe(ES.content.items[def.id]?.name);
      expect(p.quality, def.id).toBe(def.quality);
      if (def.stats && p.stats) expect(p.stats, def.id).toEqual(def.stats.map(m => ({ stat: m.stat, layer: m.layer, value: m.value })));
      if (def.stack && p.stack) expect(p.stack, def.id).toEqual({ max: def.stack.max, stats: def.stack.stats.map(m => ({ stat: m.stat, layer: m.layer, value: m.value })) });
    }
    expect(ITEMS.filter(d => read.has(d.id)).length).toBeGreaterThan(80);
  });

  it('allows clearing and restoring optional credits in both languages', () => {
    const dir = copy(); made.push(dir);
    savePractices(dir, [{ id: 'gratitude', en: { inspiredBy: 'A source' }, es: { inspiredBy: 'Una fuente' } }]);
    savePractices(dir, [{ id: 'gratitude', en: { inspiredBy: '' }, es: { inspiredBy: '' } }]);
    let p = byId((readPractices(dir) as { items: Practice[] }).items).get('gratitude')!;
    expect(p.en.inspiredBy).toBe('');
    expect(p.es.inspiredBy).toBe('');
    savePractices(dir, [{ id: 'gratitude', en: { inspiredBy: 'A source' }, es: { inspiredBy: 'Una fuente' } }]);
    p = byId((readPractices(dir) as { items: Practice[] }).items).get('gratitude')!;
    expect(p.en.inspiredBy).toBe('A source');
    expect(p.es.inspiredBy).toBe('Una fuente');
  });

  it('saves chakra and multiple or no bodies, preserving unrelated tags', () => {
    const dir = copy(); made.push(dir);
    savePractices(dir, [{ id: 'bilateral', path: 'sacral', bodies: ['body', 'mind'] }]);
    let next = byId((readPractices(dir) as { items: Practice[] }).items).get('bilateral')!;
    expect(next.path).toBe('sacral');
    expect(next.tags).toEqual(expect.arrayContaining(['body', 'mind', 'intent']));
    expect(next.tags).not.toContain('emotion');
    savePractices(dir, [{ id: 'bilateral', bodies: [] }]);
    next = byId((readPractices(dir) as { items: Practice[] }).items).get('bilateral')!;
    expect(next.tags).not.toContain('body');
    expect(next.tags).not.toContain('mind');
    expect(next.tags).toContain('intent');
    expect(() => savePractices(dir, [{ id: 'bilateral', bodies: ['invalid'] }])).toThrow(/invalid bodies/);
  });

  it('saves only the literals that changed, in the item file and in both catalogs', () => {
    const dir = copy();
    made.push(dir);
    const g = read.get('gratitude')!;
    const before = Object.fromEntries(['src/content/items/gratitude.ts', 'src/i18n/locales/en.ts', 'src/i18n/locales/es.ts'].map(f => [f, readFileSync(join(dir, f), 'utf8')]));
    const { written } = savePractices(dir, [{
      id: 'gratitude',
      en: { effect: 'Luck +2: cleared rooms leave a reward more often.', quote: 'What you notice, grows. It’s true.' },
      es: { effect: 'Suerte +2: las salas despejadas dejan una recompensa más a menudo.' },
      stats: [{ ...g.stats![0], value: 2 }],
    }]);
    expect(written.sort()).toEqual(Object.keys(before).sort());
    const after = (f: string) => readFileSync(join(dir, f), 'utf8');
    expect(changedLines(before['src/content/items/gratitude.ts'], after('src/content/items/gratitude.ts'))).toBe(2);
    expect(changedLines(before['src/i18n/locales/en.ts'], after('src/i18n/locales/en.ts'))).toBe(1);
    expect(changedLines(before['src/i18n/locales/es.ts'], after('src/i18n/locales/es.ts'))).toBe(1);
    const back = byId((readPractices(dir) as { items: Practice[] }).items).get('gratitude')!;
    expect(back.stats).toEqual([{ stat: 'luck', layer: 'add', value: 2 }]);
    expect(back.en.quote).toBe('What you notice, grows. It’s true.');
    expect(back.es.effect).toBe('Suerte +2: las salas despejadas dejan una recompensa más a menudo.');
  });

  it('writes a new modifier list the way the file wrote it, and a stack written as stackOf()', () => {
    const dir = copy();
    made.push(dir);
    const g = read.get('gratitude')!;
    savePractices(dir, [{ id: 'gratitude', stats: [...g.stats!, { stat: 'reach', layer: 'add', value: 0.5 }] }]);
    expect(readFileSync(join(dir, 'src/content/items/gratitude.ts'), 'utf8')).toContain("stats: [{ stat: 'luck', layer: 'add', value: 1.5 }, { stat: 'reach', layer: 'add', value: 0.5 }],");
    const tea = read.get('teaceremony')!;
    savePractices(dir, [{ id: 'teaceremony', stack: { max: 5, stats: [{ ...tea.stack!.stats[0], value: 0.06 }] } }]);
    const back = byId((readPractices(dir) as { items: Practice[] }).items).get('teaceremony')!;
    expect(back.stack).toEqual({ max: 5, stats: [{ ...tea.stack!.stats[0], value: 0.06 }] });
  });

  it('writes nothing when nothing changed, and refuses what the code computes or does not exist', () => {
    const dir = copy();
    made.push(dir);
    const g = read.get('gratitude')!;
    expect(savePractices(dir, [{ id: 'gratitude', en: { name: g.en.name }, stats: g.stats }]).written).toEqual([]);
    expect(() => savePractices(dir, [{ id: 'nope', en: { name: 'x' } }])).toThrow(/no practice/);
    expect(() => savePractices(dir, [{ id: 'gratitude', stats: [{ stat: 'luck', layer: 'pow', value: 1 }] }])).toThrow(/layer/);
  });

  it('offers the seven paths and reads every practice on exactly the path of its chakra tag', () => {
    expect(PATHS).toEqual([...CHAKRAS]);
    for (const def of ITEMS) {
      const p = read.get(def.id);
      expect(p, def.id).toBeDefined();
      expect(p!.path, def.id).toBe(chakraOf(def));
    }
  });

  it('moves a practice to another path by rewriting only its chakra tag', () => {
    const dir = copy();
    made.push(dir);
    const file = 'src/content/items/gratitude.ts';
    const before = readFileSync(join(dir, file), 'utf8');
    const { written } = savePractices(dir, [{ id: 'gratitude', path: 'throat' }]);
    expect(written).toEqual([file]);
    expect(changedLines(before, readFileSync(join(dir, file), 'utf8'))).toBe(1);
    const back = byId((readPractices(dir) as { items: Practice[] }).items).get('gratitude')!;
    expect(back.path).toBe('throat');
    expect(back.tags.filter(t => (PATHS as string[]).includes(t))).toEqual(['throat']);
    expect(savePractices(dir, [{ id: 'gratitude', path: 'throat' }]).written).toEqual([]);
    expect(() => savePractices(dir, [{ id: 'gratitude', path: 'body' }])).toThrow(/path/);
  });

  it('proposes a changelog line that names the practices', () => {
    expect(practiceChangelogLine(['Gratitude Journal'], true)).toBe('- Practices rebalanced: Gratitude Journal.');
    expect(practiceChangelogLine(['A', 'B', 'C', 'D', 'E', 'F'], false)).toBe('- Practice texts improved: A, B, C, D and 2 more.');
  });
});
