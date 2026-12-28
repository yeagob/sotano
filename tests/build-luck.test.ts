import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { BUILD_FAMILIES } from '../src/content/tables/builds';
import { Rng, RunRandom } from '../src/core/rng';
import { SURFACE_Y } from '../src/world/floor';
import { buildChance, familyPractices, growingBuilds } from '../src/items/build-luck';
import { ItemPools } from '../src/items/pool';

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 120_000);

const BOMBS = ['pressurevalve', 'controlledburn'];
const family = (id: string) => familyPractices(BUILD_FAMILIES.find(f => f.id === id)!);
const favour = (held: string[], luck: number, seed: number) => ({ held, luck, rng: new Rng(seed) });

describe('build families', () => {
  it('name real practices, each once per family', () => {
    for (const f of BUILD_FAMILIES) {
      const ids = familyPractices(f);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(ITEM_BY_ID.has(id), `${f.id}: ${id}`).toBe(true);
    }
  });

  it('count from two signature practices, and copies add nothing', () => {
    expect(growingBuilds(['pressurevalve'])).toEqual([]);
    expect(growingBuilds(['pressurevalve', 'pressurevalve', 'pressurevalve'])).toEqual([]);
    expect(growingBuilds(BOMBS).map(f => f.id)).toEqual(['bombs']);
    expect(growingBuilds(['acceptance', 'kindling', 'rapport', 'serendipity']).map(f => f.id)).toEqual(['bombs']);
  });

  it('put the most complete family first', () => {
    const held = [...BOMBS, 'mindfuleating', 'harahachibu', 'breakingbread'];
    expect(growingBuilds(held).map(f => f.id)).toEqual(['meals', 'bombs']);
  });

  it('are helped at 10%, 5 points more per luck, up to 50%', () => {
    expect(buildChance(-3)).toBeCloseTo(0.1);
    expect(buildChance(0)).toBeCloseTo(0.1);
    expect(buildChance(3)).toBeCloseTo(0.25);
    expect(buildChance(8)).toBeCloseTo(0.5);
    expect(buildChance(30)).toBeCloseTo(0.5);
  });
});

describe('a chest draw that favours the build', () => {
  const pair = (seed: number, held: string[], luck: number, band?: readonly [number, number]) => {
    const plainRng = new Rng(seed), rng = new Rng(seed);
    const plain = new ItemPools(ITEMS).drawRuntime('treasure', plainRng, band);
    const pools = new ItemPools(ITEMS);
    const got = pools.drawRuntime('treasure', rng, band, favour(held, luck, seed + 90000));
    expect(rng.state()).toEqual(plainRng.state());
    return { plain, got, pools };
  };

  it('is the ordinary draw without a build', () => {
    for (let s = 0; s < 500; s++) {
      const { plain, got } = pair(s, ['pressurevalve', 'mindset'], 30);
      expect(got).toBe(plain);
    }
  });

  it('keeps the stars, only moves into the family and leaves the first draw in the pool', () => {
    const bombs = family('bombs');
    let changed = 0;
    for (let s = 0; s < 1500; s++) {
      const { plain, got, pools } = pair(s, BOMBS, 30);
      expect(pools.isTaken(got)).toBe(true);
      if (got === plain) continue;
      changed++;
      expect(bombs).toContain(got);
      expect(bombs).not.toContain(plain);
      expect(ITEM_BY_ID.get(got)!.quality).toBe(ITEM_BY_ID.get(plain)!.quality);
      expect(pools.isTaken(plain)).toBe(false);
    }
    expect(changed).toBeGreaterThan(0);
  });

  it('respects the Sanctuary band', () => {
    for (let s = 0; s < 500; s++) {
      const q = ITEM_BY_ID.get(pair(s, BOMBS, 30, [3, 4]).got)!.quality;
      expect(q).toBeGreaterThanOrEqual(3);
    }
  });

  it('grows with luck', () => {
    const share = (luck: number) => {
      let n = 0;
      for (let s = 0; s < 4000; s++) n += Number(family('bombs').includes(pair(s, BOMBS, luck).got));
      return n / 4000;
    };
    const none = share(0), some = share(3), much = share(8);
    expect(some).toBeGreaterThan(none);
    expect(much).toBeGreaterThan(some);
  });

  it('never gives a reserved or taken practice, nor moves a reservation', () => {
    for (let s = 0; s < 300; s++) {
      const pools = new ItemPools(ITEMS);
      pools.reserve(Array.from({ length: 25 }, (_, i) => ({ key: String(i), pool: 'treasure' as const })), new Rng(s));
      for (const id of BOMBS) pools.remove(id);
      const before = pools.exportState();
      const got = pools.drawRuntime('treasure', new Rng(s + 1), undefined, favour(BOMBS, 30, s));
      expect(before.reservedIds).not.toContain(got);
      expect(before.taken).not.toContain(got);
      expect(pools.exportState().reserved).toEqual(before.reserved);
    }
  });
});

describe('the chests of the game', () => {
  const game = (held: string[]) => {
    const drawRuntime = vi.fn((..._args: unknown[]) => 'mindset');
    const drawRoots = vi.fn(() => 'mindset');
    const g = Object.assign(Object.create(Game.prototype), {
      runItemById: new Map(ITEM_BY_ID), rng: new RunRandom(7), stats: { get: () => 3 }, rootsDrawn: new Set<string>(),
      inventory: { items: held.map(id => ({ def: ITEM_BY_ID.get(id)! })) },
      pools: { drawRuntime, drawRoots }, openChest: vi.fn(),
    });
    return { g, drawRuntime };
  };

  it('pass the build and the luck to a Sanctuary below floor 0, on a fork of the chest', () => {
    const { g, drawRuntime } = game(BOMBS);
    const spec = { x: 4, y: 8, z: 6, guard: true, item: null, keys: 0, room: 1 };
    g.openSanctuaryChest({ spec }, 'quick');
    const sent = drawRuntime.mock.calls[0][3] as { held: string[]; luck: number; rng: Rng };
    expect(sent.held).toEqual(BOMBS);
    expect(sent.luck).toBe(3);
    expect(sent.rng.state()).toEqual(new RunRandom(7).fork('chest', 'build', 4, 8, 6).state());
  });

  it('leave a Sanctuary on floor 0 as it was', () => {
    const { g, drawRuntime } = game(BOMBS);
    g.openSanctuaryChest({ spec: { x: 4, y: SURFACE_Y - 6, z: 6, meditation: true, item: null, keys: 0, room: 1 } }, 'quick');
    expect(drawRuntime).not.toHaveBeenCalled();
  });
});
