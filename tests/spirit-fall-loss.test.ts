import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { Rng, RunRandom } from '../src/core/rng';
import { createBus } from '../src/game/events';
import { fallLoss } from '../src/items/fall-loss';
import { floorY, type RoomInfo } from '../src/world/floor';
import { locale, setLocale, t } from '../src/i18n';
import { ItemPools, isPromised, isSkyGift } from '../src/items/pool';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
});

const practices = ITEMS.filter(i => !isPromised(i) && !isSkyGift(i)).slice(0, 5);
const promised = ITEMS.filter(isPromised);
// the guardians' practices: the five sky gifts, handed out by each deity's won gift (issue #387)
const guardians = ITEMS.filter(isSkyGift);

function rig(opts: { held: string[]; keys: number; bombs: number; hand: unknown[]; gateBusy?: boolean; seed?: number }) {
  const g = Object.create(Game.prototype) as Record<string, any>;
  const dw = {};
  g.runItemById = new Map(ITEM_BY_ID);
  const held = opts.held.map(id => ({ def: ITEM_BY_ID.get(id)! }));
  const hand = [...opts.hand];
  const pools = new ItemPools(ITEMS);
  pools.reconcileHeld(held.map(item => item.def));
  Object.assign(g, {
    realm: 'sky', spirit: 0, underground: null, fallLost: 0, fallPracticeLost: null, sandbox: null, respawn: null, dw, world: dw, restartT: 0, expelT: 0, revealT: -1,
    bus: createBus(), rng: new RunRandom(opts.seed ?? 1), captures: 0, cloudLosses: [],
    inventory: {
      items: held,
      copyCount: (id: string) => held.filter(item => item.def.id === id).length,
      lose: (id: string) => {
        const i = held.map(h => h.def.id).lastIndexOf(id);
        if (i < 0) return false;
        held.splice(i, 1);
        return true;
      },
    },
    player: {
      keys: opts.keys, bombs: opts.bombs, hand, dead: false, body: {x: 2.5, y: floorY(0), z: 2.5},
      removeAt: (i: number) => hand.splice(i, 1)[0],
    },
    pools,
    hud: { setItems: vi.fn(), toast: vi.fn() },
    gate: { busy: opts.gateBusy ?? false, start: vi.fn() },
    skyBounds: () => ({ crown: [1, 2, 3] }),
  });
  return { g, held, hand, pools };
}

describe('a spirit fall takes half of what the player carries', () => {
  it('takes half of every practice, key, bomb and hand carry, rounded up', () => {
    const { g, held, hand } = rig({ held: practices.map(p => p.id), keys: 3, bombs: 2, hand: ['block', 'part', 'flask'] });
    const total = practices.length + 3 + 2 + 3;
    expect(g.sendUnderground([0], new Rng(7))).toBe(true);
    expect(g.fallLost).toBe(fallLoss(total));
    expect(g.fallPracticeLost).toBe(fallLoss(practices.length));
    expect(held.length).toBe(practices.length - fallLoss(practices.length));
    expect(held.length + g.player.keys + g.player.bombs + hand.length).toBe(total - fallLoss(total));
    expect(g.underground).toBe(0);
    expect(g.gate.start).toHaveBeenCalledTimes(1);
  });

  it('never takes a promised piece, and gives every lost practice back to the pool', () => {
    const { g, held, pools } = rig({ held: [...practices.map(p => p.id), ...promised.map(p => p.id)], keys: 0, bombs: 0, hand: [] });
    const before = [...held.map(h => h.def.id)];
    g.sendUnderground([0], new Rng(3));
    const after = held.map(h => h.def.id);
    const count = (ids: string[], id: string) => ids.filter(x => x === id).length;
    for (const p of promised) expect(count(after, p.id)).toBe(count(before, p.id));
    const lost = [...new Set(before)].filter(id => count(before, id) > count(after, id));
    expect(lost.length).toBeGreaterThan(0);
    for (const id of lost) expect(pools.isTaken(id)).toBe(false);
  });

  it('never takes a guardian practice, whatever the draw (issue #387)', () => {
    expect(guardians.length).toBeGreaterThan(0);
    for (let seed = 1; seed <= 25; seed++) {
      const { g, held } = rig({ held: [...guardians.map(p => p.id), ...practices.map(p => p.id)], keys: 2, bombs: 1, hand: [] });
      g.sendUnderground([0], new Rng(seed));
      const after = held.map(h => h.def.id);
      for (const p of guardians) expect(after).toContain(p.id);
    }
  });

  it('with only guardian practices carried, loses nothing and reports nothing lost', () => {
    const { g, held } = rig({ held: guardians.map(p => p.id), keys: 0, bombs: 0, hand: [] });
    expect(g.sendUnderground([0], new Rng(9))).toBe(true);
    expect(g.fallLost).toBe(0);
    expect(held.length).toBe(guardians.length);
  });

  it('with nothing carried, loses nothing and reports nothing lost', () => {
    const { g } = rig({ held: [], keys: 0, bombs: 0, hand: [] });
    expect(g.sendUnderground([3], new Rng(1))).toBe(true);
    expect(g.fallLost).toBe(0);
    expect(g.underground).toBe(3);
  });

  it('while the gate is busy, takes nothing and asks again later', () => {
    const { g, held, hand } = rig({ held: practices.map(p => p.id), keys: 4, bombs: 1, hand: ['block'], gateBusy: true });
    expect(g.sendUnderground([0], new Rng(2))).toBe(false);
    expect(held.length).toBe(practices.length);
    expect(g.player.keys).toBe(4);
    expect(g.player.bombs).toBe(1);
    expect(hand.length).toBe(1);
    expect(g.fallLost).toBe(0);
  });
});

const home = {floor: 0, y0: floorY(0), height: 5, x0: 2, z0: 2, w: 1, d: 1, open: [1]} as unknown as RoomInfo;

describe('spirit fall reports the actual loss only after arriving at home', () => {
  it('guarantees half the eligible practices and preserves the exact overall loss for all mixed inventories', () => {
    for (let count of [0, 1, 2, 3, 5]) {
      for (let other of [0, 1, 2, 5]) {
        for (let seed of [1, 7, 23]) {
          const protectedIds = [...guardians.map(p => p.id), ...promised.map(p => p.id)];
          const {g, held} = rig({held: [...practices.slice(0, count).map(p=>p.id), ...protectedIds], keys: other, bombs: 0, hand: []});
          g.sendUnderground([0], new Rng(seed));
          expect(g.fallPracticeLost).toBe(fallLoss(count));
          expect(g.fallLost).toBe(fallLoss(count + other));
          expect(held.filter(h => !protectedIds.includes(h.def.id)).length).toBe(count - fallLoss(count));
          expect(held.filter(h => protectedIds.includes(h.def.id)).length).toBe(protectedIds.length);
          expect(g.player.keys).toBe(other - (fallLoss(count + other) - fallLoss(count)));
        }
      }
    }
  });

  it('does not announce at crown, through fade or from a voluntary descent; emits once at the Roots', () => {
    const {g} = rig({held: practices.slice(0,3).map(p=>p.id), keys: 3, bombs: 0, hand: []});
    g.realm = 'dungeon'; g.announceSpiritFall(home);
    expect(g.hud.toast).not.toHaveBeenCalled();
    g.realm = 'sky'; expect(g.sendUnderground([0],new Rng(8))).toBe(true);
    expect(g.sendUnderground([0],new Rng(8))).toBe(false);
    g.announceSpiritFall(home);
    g.realm = 'dungeon'; g.gate.busy = true;
    g.announceSpiritFall(home);
    g.gate.busy = false; g.announceSpiritFall(null);
    expect(g.hud.toast).not.toHaveBeenCalled();
    g.announceSpiritFall(home);
    g.announceSpiritFall(home);
    expect(g.hud.toast).toHaveBeenCalledExactlyOnceWith('toast.spiritFallPracticesAndOther', {n: 2, other: 1, count: 1});
    expect(g.fallPracticeLost).toBeNull();
  });

  it('uses clear singular and plural loss notices in both shipped languages', () => {
    const old = locale();
    try {
      setLocale('es');
      expect(t('toast.spiritFallPracticesAndOther', {n: 2, other: 1, count: 1})).toBe('Has perdido la mitad de tus prácticas no protegidas (2) y 1 objeto más.');
      expect(t('toast.spiritFallOther', {n: 3})).toBe('Has perdido 3 objetos. Tus prácticas se conservan.');
      setLocale('en');
      expect(t('toast.spiritFallPracticesAndOther', {n: 2, other: 1, count: 1})).toBe('You lost half your unprotected practices (2) and 1 more carried item.');
      expect(t('toast.spiritFallOther', {n: 3})).toBe('You lost 3 carried items. Your practices are safe.');
    } finally { setLocale(old); }
  });

  it('reports the single rounded-up practice, or other objects only, or nothing', () => {
    const cases = [
      {held: [practices[0].id], keys: 0, toast: 'toast.spiritFallPractices', params: {n: 1, other: 0, count: 0}},
      {held: guardians.map(p=>p.id), keys: 3, toast: 'toast.spiritFallOther', params: {n: 2}},
      {held: guardians.map(p=>p.id), keys: 0, toast: 'toast.spiritFallNothing', params: {n: 0}}
    ];
    for (const c of cases) {
      const {g} = rig({...c, bombs: 0, hand: []});
      g.sendUnderground([0], new Rng(5)); g.realm = 'dungeon';
      g.announceSpiritFall(home);
      expect(g.hud.toast).toHaveBeenCalledExactlyOnceWith(c.toast, c.params);
    }
  });
});

describe('a capture takes one practice, never a guardian practice (issue #387)', () => {
  it('never takes a guardian practice across 25 seeds, and takes a practice of the player', () => {
    expect(guardians.length).toBeGreaterThan(0);
    for (let seed = 1; seed <= 25; seed++) {
      const { g, held } = rig({ held: [...guardians.map(p => p.id), ...practices.map(p => p.id)], keys: 0, bombs: 0, hand: [], seed });
      const taken = g.takePractice() as string | null;
      expect(taken).not.toBeNull();
      expect(guardians.map(p => p.id)).not.toContain(taken);
      expect(practices.map(p => p.id)).toContain(taken);
      expect(g.cloudLosses).toEqual([taken]);
      const after = held.map(h => h.def.id);
      for (const p of guardians) expect(after).toContain(p.id);
    }
  });

  it('still takes a non-guardian practice when one exists', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const { g, held } = rig({ held: [...guardians.map(p => p.id), practices[0].id], keys: 0, bombs: 0, hand: [], seed });
      expect(g.takePractice()).toBe(practices[0].id);
      expect(g.cloudLosses).toEqual([practices[0].id]);
      expect(held.map(h => h.def.id)).toEqual(guardians.map(p => p.id));
    }
  });

  it('with only guardian practices carried, takes nothing and draws nothing', () => {
    const { g, held } = rig({ held: guardians.map(p => p.id), keys: 0, bombs: 0, hand: [] });
    expect(g.takePractice()).toBeNull();
    expect(held.length).toBe(guardians.length);
    expect(g.captures).toBe(0);
    expect(g.cloudLosses).toEqual([]);
  });
});
