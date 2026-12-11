// The music (issue #217, docs/design/built/feel/music/RULES.md, the sotano-music skill): the planner's numbers over many
// seeded draws, the zone table, the place resolver, and the committed segments against the manifest and the budgets.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { MusicPlanner, type Plan, type Segment, type Situation } from '../src/audio/music-plan';
import { MUSIC_ZONES, POOLS, zoneMusic, type ZoneId } from '../src/content/music/zones';
import { musicZoneOf, templateElement, type PlaceQuery } from '../src/content/music/place';
import { LEVELS } from '../src/content/levels';
import { ROOM_TEMPLATES } from '../src/content/rooms';
import { TREE_STORIES } from '../src/world/tree';
import { ANIMALS } from '../src/sky/types';
import { BIOME } from '../src/world/biomes';

const DIR = join(__dirname, '..', 'public', 'audio', 'music');
const manifest = JSON.parse(readFileSync(join(DIR, 'manifest.json'), 'utf8')) as { lufs: number; segments: Segment[] };
const N = 10000;
const planner = (seed = 217) => { const r = new Rng(seed); return new MusicPlanner(manifest.segments, () => r.next()); };
const plays = (p: Plan) => p.kind === 'play';
const cueOf = (p: Plan) => (p.kind === 'play' ? p.cue : null);

describe('music planner', () => {
  const roots = zoneMusic('roots');

  it('starts a new run mid-song at least half the time, and from the opening otherwise', () => {
    const p = planner();
    let mid = 0;
    for (let i = 0; i < N; i++) {
      const c = cueOf(p.plan({ kind: 'run-start', zone: roots }))!;
      expect(c).not.toBeNull();
      if (!c.segment.opening) mid++;
      else expect(c.offset).toBe(0);
    }
    expect(mid / N).toBeGreaterThanOrEqual(0.5);
  });

  it('plays a fight 75-85 % of the time, a boss at least 94 %, the first boss always', () => {
    const p = planner();
    let combat = 0, boss = 0;
    for (let i = 0; i < N; i++) {
      if (plays(p.plan({ kind: 'combat', zone: roots }))) combat++;
      if (plays(p.plan({ kind: 'boss', zone: roots, first: false }))) boss++;
      const first = cueOf(p.plan({ kind: 'boss', zone: roots, first: true }));
      expect(first?.mood).toBe('boss');
    }
    expect(combat / N).toBeGreaterThanOrEqual(0.75);
    expect(combat / N).toBeLessThanOrEqual(0.85);
    expect(boss / N).toBeGreaterThanOrEqual(0.94);
  });

  it('never plays the same segment twice in a row, whatever happens', () => {
    const p = planner(5);
    const r = new Rng(9);
    const kinds: Situation['kind'][] = ['run-start', 'enter', 'combat', 'boss', 'fight-end', 'meditation-end', 'next'];
    let last: string | null = null;
    for (let i = 0; i < N; i++) {
      const kind = r.pick(kinds);
      const zone = zoneMusic(r.pick(Object.keys(MUSIC_ZONES)));
      const s = (kind === 'boss' ? { kind, zone, first: r.chance(0.1) } : kind === 'next' ? { kind, zone, mood: r.pick(['ambient', 'combat', 'boss'] as const) } : { kind, zone }) as Situation;
      const c = cueOf(p.plan(s));
      if (!c) continue;
      expect(c.segment.id).not.toBe(last);
      last = c.segment.id;
    }
  });

  it('falls silent between extracts sometimes, not always, and always fades', () => {
    const p = planner(11);
    let long = 0, played = 0;
    for (let i = 0; i < N; i++) {
      const c = cueOf(p.plan({ kind: 'next', zone: roots, mood: 'ambient' }));
      if (!c) continue;
      played++;
      if (c.silence >= 20) long++;
      expect(c.fadeIn).toBeGreaterThan(0);
      expect(c.fadeOut).toBeGreaterThan(0);
      expect(c.offset).toBeGreaterThanOrEqual(0);
      expect(c.segment.duration - c.offset).toBeGreaterThanOrEqual(12 - 1e-9);
    }
    expect(long / played).toBeGreaterThan(0.2);
    expect(long / played).toBeLessThan(0.6);
  });

  it('comes back after a sitting at a random point, after a pause, always', () => {
    const p = planner(3);
    const offsets = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const c = cueOf(p.plan({ kind: 'meditation-end', zone: zoneMusic('sanctuary') }))!;
      expect(c.silence).toBeGreaterThanOrEqual(20);
      expect(c.segment.opening).toBe(false);
      offsets.add(Math.round(c.offset));
    }
    expect(offsets.size).toBeGreaterThan(5);
  });

  it('starts the next extract at once about a quarter of the time, with no breath between two', () => {
    const p = planner(27);
    let immediate = 0;
    for (let i = 0; i < N; i++) {
      const c = cueOf(p.plan({ kind: 'next', zone: roots, mood: 'ambient' }));
      if (c && c.silence === 0) immediate++;
    }
    expect(immediate / N).toBeGreaterThan(0.25);
    expect(immediate / N).toBeLessThan(0.3);
  });

  it('keeps the chamber of silence quiet', () => {
    const p = planner();
    for (let i = 0; i < 200; i++) {
      expect(p.plan({ kind: 'enter', zone: zoneMusic('silence') }).kind).toBe('quiet');
      expect(p.plan({ kind: 'next', zone: zoneMusic('silence'), mood: 'ambient' }).kind).toBe('quiet');
    }
  });
});

describe('music zones', () => {
  const p = planner();
  it('gives every zone pools with segments of the right kind', () => {
    for (const [id, z] of Object.entries(MUSIC_ZONES)) {
      expect(p.pool(z.ambient.pool).length, `${id} ambient`).toBeGreaterThan(0);
      expect(p.pool(z.combat.pool).filter(s => !s.opening).length, `${id} combat`).toBeGreaterThan(0);
      expect(p.pool(z.boss.pool).length, `${id} boss`).toBeGreaterThan(0);
    }
  });

  it('keeps new cuts exclusive to exploration, regular encounters and bosses respectively', () => {
    const zone = zoneMusic('roots');
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) {
      for (const kind of ['enter', 'combat', 'boss'] as const) {
        const c = cueOf(p.plan(kind === 'boss' ? {kind, zone, first: true} : {kind, zone}));
        if (c) seen.add(kind + ':' + c.segment.track);
      }
    }
    const roles = [['between-the-roots','enter'],['what-faces-you','combat'],['weight-of-the-threshold','boss']] as const;
    for (const [track,kind] of roles) expect([...seen].filter(k => k.endsWith(':'+track))).toEqual([kind+':'+track]);
    for (const zone of Object.values(MUSIC_ZONES)) {
      expect(p.pool(zone.ambient.pool).some(s => s.track === 'weight-of-the-threshold' || s.track === 'what-faces-you')).toBe(false);
      expect(p.pool(zone.combat.pool).some(s => s.track === 'weight-of-the-threshold')).toBe(false);
    }
    expect(p.pool('weight').some(s => s.track === 'weight-of-the-threshold')).toBe(false);
  });

  it('uses every segment in some pool', () => {
    const used = new Set(Object.keys(POOLS).flatMap(k => p.pool(k as keyof typeof POOLS).map(s => s.id)));
    for (const s of manifest.segments) expect(used.has(s.id), s.id).toBe(true);
  });

  it('has a zone for every floor, tree story, biome and sky guardian', () => {
    const ids = new Set(Object.keys(MUSIC_ZONES));
    for (const l of LEVELS) expect(ids.has(l.key), l.key).toBe(true);
    for (const s of TREE_STORIES) expect(ids.has(`tree.${s.key}`), s.key).toBe(true);
    for (const b of Object.keys(BIOME)) expect(ids.has(b), b).toBe(true);
    for (const a of ANIMALS) expect(ids.has(`sky.${a}`), a).toBe(true);
    for (const z of ['landing', 'sanctuary', 'silence', 'lava-below', 'toll', 'room.water', 'room.lava', 'room.fire', 'surface', 'lakes', 'lava-trap', 'village', 'temple', 'worm-desert', 'tree.leaves', 'sky.deck', 'sky.totality']) expect(ids.has(z), z).toBe(true);
  });

  it('resolves places to their zones', () => {
    const tpl = (id: string) => ROOM_TEMPLATES.find(t => t.id === id);
    const q = (o: Partial<PlaceQuery>): ZoneId => musicZoneOf({ realm: 'dungeon', band: 0, inSilence: false, ...o }, tpl);
    const plain = ROOM_TEMPLATES.find(t => !templateElement(t))!.id;
    expect(q({ band: 0, room: { template: plain, tollOpen: false } })).toBe('roots');
    expect(q({ band: 7, room: { template: plain, tollOpen: false } })).toBe('circle7');
    expect(q({ band: 7, room: null })).toBe('lava-below');
    expect(q({ band: 2, room: null })).toBe('circle2');
    expect(q({ band: 3, room: { template: plain, tollOpen: true } })).toBe('toll');
    expect(q({ band: 3, room: { template: 'cistern', tollOpen: false } })).toBe('room.water');
    expect(q({ band: 9, inSilence: true })).toBe('silence');
    expect(q({ band: -1 })).toBe('surface');
    expect(q({ band: -1, treeStory: 'galleries' })).toBe('tree.galleries');
    expect(q({ band: -1, treeStory: 'canopy', inLeaves: true })).toBe('tree.leaves');
    const outer = { biome: 'void', structure: null, wormDesert: false, lavaTrap: false, inWater: false };
    expect(q({ band: -1, outer })).toBe('void');
    expect(q({ band: -1, outer: { ...outer, inWater: true } })).toBe('lakes');
    expect(q({ band: -1, outer: { ...outer, biome: 'ice' } })).toBe('ice');
    expect(q({ band: -1, outer: { ...outer, biome: 'sea', structure: 'village' } })).toBe('village');
    expect(q({ band: -1, outer: { ...outer, biome: 'desert', wormDesert: true } })).toBe('worm-desert');
    expect(q({ band: -1, outer: { ...outer, lavaTrap: true } })).toBe('lava-trap');
    expect(q({ realm: 'sky', skyFloor: 0 })).toBe('sky.deck');
    expect(q({ realm: 'sky', skyFloor: 3, skyAnimal: 'elephant' })).toBe('sky.elephant');
    expect(q({ realm: 'sky', skyFloor: 6 })).toBe('sky.totality');
  });
});

describe('music files', () => {
  it('names files that exist, within the budgets, and nothing else', () => {
    const files = new Set(readdirSync(DIR));
    let total = 0;
    for (const f of files) total += statSync(join(DIR, f)).size;
    expect(total).toBeLessThanOrEqual(4 * 1024 * 1024);
    for (const s of manifest.segments) {
      expect(existsSync(join(DIR, s.file)), s.file).toBe(true);
      expect(statSync(join(DIR, s.file)).size, s.file).toBe(s.bytes);
      expect(s.bytes, s.file).toBeLessThanOrEqual(200 * 1024);
      expect(s.duration).toBeGreaterThanOrEqual(20);
      expect(s.duration).toBeLessThanOrEqual(40);
      expect(s.end - s.start).toBeCloseTo(s.duration, 1);
      files.delete(s.file);
    }
    files.delete('manifest.json');
    expect([...files]).toEqual([]);
  });

  it('is sorted by song and start; only a published source intro is an opening', () => {
    const segs = manifest.segments;
    for (let i = 1; i < segs.length; i++) {
      const a = segs[i - 1], b = segs[i];
      expect(a.track < b.track || (a.track === b.track && a.start < b.start)).toBe(true);
    }
    for (const s of segs) expect(s.opening, s.id).toBe(s.start === 0);
    for (const legacy of ['weightless-dawn', 'quiet-before-dawn', 'weight-of-silence']) {
      expect(segs.filter(s => s.track === legacy && s.opening)).toHaveLength(1);
    }
  });
});
