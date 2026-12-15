import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/content/items';

const script = fileURLToPath(new URL('../tools/book-editor/read-practice.mjs', import.meta.url));
const read = (id: string) => spawnSync(process.execPath, [script, id], { encoding: 'utf8', timeout: 15_000 });

describe('single-practice review CLI', () => {
  it.each(['bilateral', 'anxious-eating'])('returns the bilingual text and actual catalogue icon for %s', (id) => {
    const result = read(id);
    expect(result.status, result.stderr).toBe(0);
    const practice = JSON.parse(result.stdout);
    expect(practice.id).toBe(id);
    for (const locale of ['en', 'es']) {
      for (const field of ['name', 'description', 'quote', 'lesson', 'effect']) {
        expect(practice[locale][field]).toEqual(expect.any(String));
      }
    }
    const def = ITEMS.find(item => item.id === id)!;
    expect(practice.icon.rows).toEqual(def.icon.rows);
    expect(practice.icon.palette).toEqual(def.icon.palette);
    expect(practice.icon.svg).toMatch(/^<svg [^>]+><rect [^>]+\/>.*<\/svg>$/);
    expect(practice.nextId > id).toBe(true);
  }, 20_000);

  it('rejects an unknown stable ID with no partial output', () => {
    const result = read('not-a-practice');
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('Unknown practice ID: not-a-practice');
  });
});
