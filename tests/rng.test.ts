// Seeds and randomness (docs/architecture/RNG.md): determinism, isolation, variety, tables,
// seed codes, and the rule that only core/fx.ts may use Math.random.

import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { onFloor } from '../src/content/floors';
import { GENERATION_ITEMS as ITEMS, branchMobilityItems, rapportTierItems } from '../src/content/items';
import { ROOM_TEMPLATES, TUTORIAL_CELLS, validateTemplate } from '../src/content/rooms';
import { ALL_TABLES } from '../src/content/tables';
import { ROOM_CLEAR } from '../src/content/tables/rewards';
import { hashPath, Rng, RunRandom } from '../src/core/rng';
import { decodeSeed, encodeSeed, sharedGeneration, SEED_ALPHABET } from '../src/core/seed';
import { ItemPools } from '../src/items/pool';
import { carveFloor, createDungeonWorld, planDungeon, templateCells } from '../src/world/floor';
import { BOSSES } from '../src/content/bosses';
import { buildRun, signature } from './helpers';

describe('seed codes', () => {
  it('round-trip every root exactly (a bijection)', () => {
    const rng = new Rng(9);
    for (let i = 0; i < 2000; i++) {
      const root = rng.u32();
      const code = encodeSeed(root);
      expect(code).toHaveLength(8);
      expect(decodeSeed(code)).toBe(root);
    }
    expect(decodeSeed(encodeSeed(0))).toBe(0);
    expect(decodeSeed(encodeSeed(0xffffffff))).toBe(0xffffffff);
  });

  it('accept spaces, dashes and lower case', () => {
    const code = encodeSeed(123456789);
    expect(decodeSeed(`${code.slice(0, 4)}-${code.slice(4)}`.toLowerCase())).toBe(123456789);
    expect(decodeSeed(`${code.slice(0, 4)} ${code.slice(4)}`)).toBe(123456789);
  });

  it('reject bad length, unknown letters and most single-character typos', () => {
    expect(decodeSeed('ABC')).toBeNull();
    expect(decodeSeed('ABCDEFG0')).toBeNull(); // 0 is not in the alphabet
    const rng = new Rng(4);
    let caught = 0, total = 0;
    for (let i = 0; i < 300; i++) {
      const code = encodeSeed(rng.u32());
      const pos = rng.int(0, 7);
      const other = SEED_ALPHABET[(SEED_ALPHABET.indexOf(code[pos]) + rng.int(1, 31)) % 32];
      total++;
      if (decodeSeed(code.slice(0, pos) + other + code.slice(pos + 1)) === null) caught++;
    }
    expect(caught / total).toBeGreaterThan(0.95); // an 8-bit checksum catches ~99.6%
  });
});

describe('derivation', () => {
  it('fork() is a pure function of (root, path)', () => {
    const a = new RunRandom(77), b = new RunRandom(77);
    b.stream('drops').next(); b.fork('anything').next();
    expect(a.fork('floor', 2, 'room', 5, 'layout').u32()).toBe(b.fork('floor', 2, 'room', 5, 'layout').u32());
  });

  it('paths never collide by concatenation and roots never correlate', () => {
    expect(hashPath(1, ['floor', 2, 'room', 5])).not.toBe(hashPath(1, ['floor', 25]));
    expect(hashPath(1, ['ab', 'c'])).not.toBe(hashPath(1, ['a', 'bc']));
    expect(hashPath(1, ['x'])).not.toBe(hashPath(2, ['x']));
  });

  it('rejects non-integer path parts', () => {
    expect(() => hashPath(1, ['floor', 1.5])).toThrow();
  });
});

describe('determinism and isolation', () => {
  it('the same seed builds the same ten floors (voxels, rooms, pedestals, rosters)', { timeout: 60000 }, () => {
    const a = buildRun(0xC0FFEE), b = buildRun(0xC0FFEE);
    expect(signature(a)).toBe(signature(b));
    expect(Buffer.compare(a.w.data, b.w.data)).toBe(0);
  });

  it('runtime randomness never changes the structure', { timeout: 60000 }, () => {
    const plain = buildRun(42);
    const busy = buildRun(42, undefined, (rr, pools) => {
      // the player draws items at runtime, gets some from elsewhere, and burns through streams
      for (let i = 0; i < 5; i++) pools.drawRuntime('treasure', rr.stream('loot'));
      pools.remove(ITEMS[3].id);
      for (let i = 0; i < 500; i++) { rr.stream('drops').next(); rr.stream('ai').next(); rr.fork('item', 'kaizen', 0).next(); }
    });
    expect(signature(busy)).toBe(signature(plain));
    expect(Buffer.compare(busy.w.data, plain.w.data)).toBe(0);
  });

  it('runtime draws never take a reserved pedestal item', () => {
    const run = buildRun(7);
    const reserved = new Set(run.floors.flatMap(f => f.pedestals.map(p => p.item)));
    // while unreserved practices remain, a runtime draw never takes a reserved one
    for (let i = 0; i < 6 && run.pools.size('treasure') > 0; i++) expect(reserved.has(run.pools.drawRuntime('treasure', run.rr.stream('loot')))).toBe(false);
  });

  it('ten floors of pedestals leave practices for runtime draws; the roots hold only gentle ones', { timeout: 60000 }, () => {
    const gentle = new Map(ITEMS.map(i => [i.id, i.quality]));
    for (let s = 1; s <= 20; s++) {
      const run = buildRun(s * 7919);
      const reserved = run.floors.flatMap(f => f.pedestals.map(p => p.item)).filter(Boolean);
      expect(new Set(reserved).size, `seed ${s}`).toBe(reserved.length);
      expect(reserved.length).toBeLessThanOrEqual(ITEMS.length - 3);
      const kind = new Map(run.floors[0].rooms.map(r => [r.id, r.type]));
      for (const p of run.floors[0].pedestals) expect(gentle.get(p.item!)!, `floor 0, seed ${s}`).toBeLessThanOrEqual(kind.get(p.room) === 'treasure' ? 3 : 4);
    }
  });

  it('a room\'s layout depends only on its own fork (rosters and items are separate)', () => {
    const rr1 = new RunRandom(5), rr2 = new RunRandom(5);
    const d1 = planDungeon(rr1), d2 = planDungeon(rr2);
    const w1 = createDungeonWorld(rr1, d1), w2 = createDungeonWorld(rr2, d2);
    const f1 = carveFloor(w1, rr1, 1, d1.plans[0], { templates: ROOM_TEMPLATES, pedestalItem: () => 'meditations', enemies: ENEMY_BUDGET });
    const f2 = carveFloor(w2, rr2, 1, d2.plans[0], { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: { pick: () => [] } });
    expect(f1.rooms.map(r => [r.template, r.flipX, r.flipZ, r.mood])).toEqual(f2.rooms.map(r => [r.template, r.flipX, r.flipZ, r.mood]));
    expect(Buffer.compare(w1.data, w2.data)).toBe(0);
  });

  it('room-clear rewards are pre-rolled per room: same seed and luck, same reward, in any clear order', () => {
    const rr = new RunRandom(11);
    const reward = (room: number, luck: number) => ROOM_CLEAR.pickU(rr.fork('floor', 1, 'room', room, 'clear').next(), { floor: 1, luck });
    const order1 = [3, 1, 2].map(r => reward(r, 0));
    const order2 = [1, 2, 3].map(r => reward(r, 0));
    expect([order1[1], order1[2], order1[0]]).toEqual(order2);
  });
});

describe('variety', () => {
  // Allow for shared CI runners carving 200 complete two-floor worlds.
  it('200 seeds give 200 different runs, with every template, mood and item in use', { timeout: 240000 }, () => {
    const sigs = new Set<string>();
    const templates = new Map<string, number>(), moods = new Map<string, number>(), items = new Map<string, number>();
    const rng = new Rng(1234);
    for (let i = 0; i < 200; i++) {
      const run = buildRun(rng.u32(), 2);
      sigs.add(signature(run));
      for (const r of run.floors.flatMap(f => f.rooms)) {
        templates.set(r.template, (templates.get(r.template) ?? 0) + 1);
        moods.set(r.mood, (moods.get(r.mood) ?? 0) + 1);
      }
      for (const p of run.floors.flatMap(f => f.pedestals)) if (p.item) items.set(p.item, (items.get(p.item) ?? 0) + 1);
    }
    expect(sigs.size).toBe(200);
    // every template allowed on the first two floors shows up (deeper ones: tests/levels.test.ts);
    // one-cell boss rooms below the tutorial wait for a boss with the small-room flag (#131)
    const smallBossRoom = (q: typeof ROOM_TEMPLATES[number]) => q.types.length === 1 && q.types[0] === 'boss' && templateCells(q) === 1 && q.floors?.[0] !== 0;
    const smallBosses = BOSSES.some(b => b.smallRoom);
    // the easy Roots' rooms are carved only from page 2 on (EASY-LAYOUT §7): the default layout never draws them
    const easyOnly = new Set(Object.values(TUTORIAL_CELLS).map(c => c.easy).filter(Boolean));
    for (const t of ROOM_TEMPLATES.filter(q => (q.floors?.[1] === 0 || onFloor(q, 1)) && (smallBosses || !smallBossRoom(q)) && !easyOnly.has(q.id))) expect(templates.get(t.id) ?? 0, `template ${t.id} never used`).toBeGreaterThan(0);
    for (const m of ['sparse', 'normal', 'cluttered']) expect(moods.get(m) ?? 0).toBeGreaterThan(0);
    // no single item dominates the pedestals
    const total = [...items.values()].reduce((a, b) => a + b, 0);
    expect(Math.max(...items.values()) / total).toBeLessThan(0.15);
    expect(items.size).toBeGreaterThan(ITEMS.length * 0.7);
  }); // 200 whole worlds of two floors (with 100 blocks of sky each)
});

describe('tables and templates', () => {
  it('every table has finite, positive weights', () => {
    for (const t of ALL_TABLES) {
      expect(t.entries.length, t.name).toBeGreaterThan(0);
      for (const e of t.entries) { expect(Number.isFinite(e.weight), t.name).toBe(true); expect(e.weight, t.name).toBeGreaterThan(0); }
    }
  });

  it('rolls follow the weights', () => {
    const rng = new Rng(3);
    const counts = new Map<unknown, number>();
    for (let i = 0; i < 20000; i++) { const v = ROOM_CLEAR.roll(rng, { floor: 1 }); counts.set(v, (counts.get(v) ?? 0) + 1); }
    expect((counts.get(null) ?? 0) / 20000).toBeCloseTo(7 / 14, 1);
    expect((counts.get('heart') ?? 0) / 20000).toBeCloseTo(3 / 14, 1);
  });

  it('luck only affects runtime tables', () => {
    const lucky = ROOM_CLEAR.weights({ floor: 1, luck: 4 }), plain = ROOM_CLEAR.weights({ floor: 1 });
    expect(lucky.find(e => e.value === 'heart')!.w).toBeGreaterThan(plain.find(e => e.value === 'heart')!.w);
  });

  it('every room template, including the new decor-slot ones, is valid', () => {
    for (const t of ROOM_TEMPLATES) expect(validateTemplate(t)).toEqual([]);
  });
});

describe('randomness discipline', () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
  });

  it('only core/fx.ts calls Math.random', () => {
    const offenders = files('src').filter(p => !p.endsWith(join('core', 'fx.ts')) && /Math\.random\(/.test(readFileSync(p, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('structure code (world, content) never imports the cosmetic fx module', () => {
    const offenders = [...files(join('src', 'world')), ...files(join('src', 'content'))]
      .filter(p => /from ['"].*core\/fx['"]/.test(readFileSync(p, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('pools never leave a pedestal empty', () => {
    const pools = new ItemPools(ITEMS.slice(0, 2));
    pools.reserve([{ key: 'a', pool: 'treasure' }, { key: 'b', pool: 'treasure' }, { key: 'c', pool: 'vault' }], new Rng(1));
    for (const k of ['a', 'b', 'c']) expect(pools.reservedFor(k)).toBeTruthy();
  });
});

describe('Rapport tier and reservation cap', () => {
  it('changes the tier-two/three counts only for new runs and keeps old quality caps', () => {
    const current = rapportTierItems(ITEMS, true), legacy = rapportTierItems(ITEMS, false);
    const count = (items: typeof ITEMS, q: number) => items.filter(i => i.pools.treasure && i.quality === q).length;
    expect(current.find(i => i.id === 'rapport')?.quality).toBe(3);
    expect(legacy.find(i => i.id === 'rapport')?.quality).toBe(2);
    expect(count(current, 2)).toBe(count(legacy, 2) - 1);
    expect(count(current, 3)).toBe(count(legacy, 3) + 1);
    const candidates = (items: typeof ITEMS) => [
      items.find(i => i.id === 'rapport')!,
      items.find(i => i.id !== 'rapport' && i.quality === 2 && i.pools.treasure)!,
    ];
    const draws = (items: typeof ITEMS) => new Set(Array.from({ length: 32 }, (_, seed) => {
      const pools = new ItemPools(candidates(items));
      pools.reserve([{ key: 'lesson', pool: 'treasure', maxQuality: 2 }], new Rng(seed));
      return pools.reservedFor('lesson');
    }));
    expect(draws(current)).not.toContain('rapport');
    expect(draws(legacy)).toContain('rapport');
  });
});

describe('golden seed', () => {
  // A fixed seed's structure, hashed: plans, rock themes and reserved practices on every floor.
  // The G65 playtest predecessor and branch-only successor have different persisted generation inputs.
  // All three lotteries are pinned explicitly; an omitted flag must still restore the exact original lottery.
  it('keeps the seeded plans, themes and lottery of the current generation', async () => {
    const { GEN_VERSION } = await import('../src/core/seed');
    const { pedestalSlots } = await import('../src/world/floor');
    const digest = (branchOnly: boolean, wallSlideOnly: boolean, rapportTierThree = false) => {
      const rr = new RunRandom(0xBEEF);
      const d = planDungeon(rr);
      const pools = new ItemPools(rapportTierItems(branchMobilityItems(ITEMS, branchOnly, wallSlideOnly), rapportTierThree));
      const slots = pedestalSlots(d);
      pools.reserve(slots, rr.fork('reserve'));
      const text = JSON.stringify({
        plans: d.plans.map(p => p.rooms.map(r => [r.gx, r.gz, r.type])),
        themes: d.themes.map(t => t.id),
        items: slots.map(s => pools.reservedFor(s.key)),
      });
      let h = 0x811c9dc5;
      for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
      return h.toString(16);
    };
    expect([GEN_VERSION, digest(false, false)]).toEqual([71, GOLDEN]);
    expect([GEN_VERSION, digest(true, false)]).toEqual([71, GOLDEN_BRANCH_ONLY]);
    expect([GEN_VERSION, digest(true, true)]).toEqual([71, GOLDEN_ALL_THREE]);
    expect([GEN_VERSION, digest(true, true, true)]).toEqual([71, GOLDEN_ALL_THREE]); // the recorded seed's lottery stays identical
  });
});
// adding a practice to the catalogue changes reservations too: that also changes every seed
const GOLDEN = 'b01061b5'; // existing G65 snapshots, unchanged
const GOLDEN_BRANCH_ONLY = '7f40c0fd'; // earlier G65 with two exclusive branch gifts
const GOLDEN_ALL_THREE = '144ed98e'; // new G65 with three exclusive branch gifts

it('no seed link starts an older generator (issue #944)', () => {
  const code = encodeSeed(42);
  for (const [seed, v] of [[code, null], [code, '50'], [code, '57'], [code, '62'], [code, '63'], [code, '64'], [code, '65'], [null, '50'], ['bad', '50'], [code, '49']]) {
    expect(sharedGeneration(seed, v)).toBe(71);
  }
});
