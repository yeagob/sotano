// The toll takes the exact hearts chosen (issue #155): each base heart for one full heart of red health, each bonus heart
// whole, and nothing else. A base heart never costs a container: the capacity stays. The rules are pure
// (src/game/toll.ts); payToll runs on the real Game method over a stand-in that holds only what it reads, as in
// game-realm-passage.test.ts.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { HEART } from '../src/entities/actors';
import type { HeartLayer } from '../src/entities/hearts';
import { createBus } from '../src/game/events';
import { baseFill, heartTollIds, heartTollPlan, splitHeartPicks } from '../src/game/toll';
import { StatSheet } from '../src/core/stats';
import { Rng } from '../src/core/rng';
import { ITEM_BY_ID } from '../src/content/items';
import { Hud } from '../src/game/hud';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
import { noStore } from '../src/game/meta';
import { PhotoAlbum } from '../src/game/polaroid';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return {
    sfx: silent, sfx2: silent, sfx3: silent, sfxHeart: silent, easeMaster: () => {}, setMasterTarget: () => {},
    spatial: () => {}, unlockAudio: () => {}, setEcho: () => {}, starTheme: silent,
  };
});
vi.mock('../src/world/floor', async importOriginal => ({ ...(await importOriginal<typeof import('../src/world/floor')>()), openHole: vi.fn() }));

const blue = (hp = HEART): HeartLayer => ({ kind: 'blue', hp });
const stone = (hp = HEART): HeartLayer => ({ kind: 'stone', hp });

describe('the toll lists each heart on its own', () => {
  it('offers one base heart per container that holds health, then one tile per bonus heart', () => {
    expect(heartTollIds(20, [blue(), stone()])).toEqual(['heart:0', 'heart:1', 'heart:2', 'layer:0', 'layer:1']);
  });

  it('offers a base heart even with a single container: its health can be given, the container stays', () => {
    expect(heartTollIds(8, [blue()])).toEqual(['heart:0', 'layer:0']);
    expect(heartTollIds(8, [])).toEqual(['heart:0']);
  });

  it('reports the visible amount of health in each base heart, including a partial one', () => {
    expect([0, 1, 2].map(i => baseFill(20, i))).toEqual([8, 8, 4]);
    expect(baseFill(20, 3)).toBe(0);
  });
});

describe('the toll plan: exactly the hearts chosen', () => {
  it('mixed types: each selected base heart costs one whole heart, a bonus heart goes whole', () => {
    const plan = heartTollPlan(20, [blue(), stone()], [2], [1]);
    expect(plan).toEqual({ hp: 12, layers: [1], lost: 8 });
  });

  it('a bonus heart alone leaves base health as it is', () => {
    expect(heartTollPlan(24, [blue(), stone()], [], [0])).toEqual({ hp: 24, layers: [0], lost: 0 });
  });

  it('duplicate types are separate hearts: two blue hearts can both be given, one index each', () => {
    const plan = heartTollPlan(16, [blue(), blue(), stone()], [], [0, 1]);
    expect(plan?.layers).toEqual([0, 1]);
    expect(plan?.hp).toBe(16);
  });

  it('a repeated index is refused, not paid twice', () => {
    expect(heartTollPlan(16, [blue()], [], [0, 0])).toBeNull();
    expect(heartTollPlan(16, [], [1, 1], [])).toBeNull();
  });

  it('a heart that is not there is refused', () => {
    expect(heartTollPlan(8, [blue()], [], [1])).toBeNull();
    expect(heartTollPlan(8, [], [1], [])).toBeNull();
  });

  it('a single base container can give its health, while some health stays', () => {
    expect(heartTollPlan(12, [], [0], [])).toEqual({ hp: 4, layers: [], lost: 8 });
  });

  it('a payment that would leave no health is refused', () => {
    expect(heartTollPlan(4, [], [0], [])).toBeNull();
    expect(heartTollPlan(16, [], [0, 1], [])).toBeNull();
    expect(heartTollPlan(4, [blue()], [], [0])).toEqual({ hp: 4, layers: [0], lost: 0 });
  });

  it('a partly filled base heart costs the same as a full one', () => {
    expect(heartTollPlan(20, [], [2], [])).toEqual({ hp: 12, layers: [], lost: 8 });
  });

  it('multiple red hearts each cost one full heart, including the partial tile', () => {
    expect(heartTollPlan(20, [blue()], [0, 2], [])).toEqual({ hp: 4, layers: [], lost: 16 });
    expect(heartTollPlan(20, [blue()], [0, 1, 2], [])).toBeNull();
    expect(heartTollPlan(4, [blue()], [0], [])).toBeNull();
  });

  it('does not accept an invalid red or bonus index, even outside the UI', () => {
    for (const index of [-1, 0.5, NaN, Infinity]) {
      expect(heartTollPlan(20, [blue()], [index], [])).toBeNull();
      expect(heartTollPlan(20, [blue()], [], [index])).toBeNull();
    }
  });

  it('no choice spends nothing: the plan keeps every point and heart', () => {
    expect(heartTollPlan(20, [blue()], [], [])).toEqual({ hp: 20, layers: [], lost: 0 });
  });
});

describe('the heart picks read back from their tiles', () => {
  it('splits base and bonus indexes, and ignores tiles that are not hearts', () => {
    expect(splitHeartPicks(['heart:2', 'key:0', 'layer:1', 'layer:0', 'hand:3'])).toEqual({ base: [2], bonus: [1, 0] });
    expect(splitHeartPicks(['heart:x', 'layer:-1'])).toEqual({ base: [], bonus: [] });
  });
});

type Rig = Record<string, any>;
let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 120_000);

/** A run at floor `k` with the hole open to pay: the player's hearts, keys and bombs, and a real stat sheet. */
function tollRig(k: number, p: { hp: number; layers: HeartLayer[]; keys?: number; bombs?: number }): Rig {
  const stats = new StatSheet();
  const hole = { x: 0, z: 0, size: 2, yTop: 0 };
  const st = { open: false };
  const player = { id: 1, dead: false, hp: p.hp, layers: p.layers, hand: [] as unknown[], keys: p.keys ?? 2, bombs: p.bombs ?? 1, body: { x: 0, y: 0, z: 0 }, invulnT: 0 };
  return Object.assign(Object.create(Game.prototype), {
    player, stats, st,
    floors: new Map([[k, { hole }]]), bossRooms: new Map([[k, st]]),
    inventory: { items: [], lose: vi.fn(), has: () => false },
    album: new PhotoAlbum(noStore), photoSpent: new Set<number>(),
    hud: { setItems: vi.fn(), shake: vi.fn(), toast: vi.fn() },
    particles: { burst: vi.fn() },
    bus: createBus(),
    dw: {},
  });
}

describe('paying the toll on the game', () => {
  it('a bonus heart is given whole and base health is left alone', () => {
    const g = tollRig(1, { hp: 16, layers: [blue(), stone()] });
    expect(Game.prototype.payToll.call(g, 1, ['layer:1', 'key:0'])).toBe(true);
    expect(g.player.hp).toBe(16);
    expect(g.player.layers).toEqual([blue()]);
    expect(g.player.keys).toBe(1);
    expect(g.stats.get('maxHearts')).toBe(3);
  });

  it('a partially filled base heart costs one whole heart and keeps its container', () => {
    const g = tollRig(1, { hp: 20, layers: [blue()] });
    expect(Game.prototype.payToll.call(g, 1, ['heart:2', 'bomb:0'])).toBe(true);
    expect(g.player.hp).toBe(12);
    expect(g.player.layers).toEqual([blue()]);
    expect(g.stats.get('maxHearts')).toBe(3);
    expect(g.player.bombs).toBe(0);
  });

  it('mixed types and duplicates are paid together: the chosen hearts go and no others', () => {
    const g = tollRig(2, { hp: 24, layers: [blue(), blue(), stone()] });
    expect(Game.prototype.payToll.call(g, 2, ['layer:0', 'layer:1', 'heart:1'])).toBe(true);
    expect(g.player.hp).toBe(16);
    expect(g.player.layers).toEqual([stone()]);
    expect(g.stats.get('maxHearts')).toBe(3);
  });

  it('a heart that is not there spends nothing', () => {
    const g = tollRig(1, { hp: 16, layers: [blue()] });
    expect(Game.prototype.payToll.call(g, 1, ['heart:2', 'layer:0'])).toBe(false);
    expect(g.player.hp).toBe(16);
    expect(g.player.layers).toEqual([blue()]);
    expect(g.player.keys).toBe(2);
    expect(g.stats.get('maxHearts')).toBe(3);
  });

  it('a payment that would leave no health is refused and spends nothing', () => {
    const g = tollRig(1, { hp: 4, layers: [] });
    expect(Game.prototype.payToll.call(g, 1, ['heart:0', 'key:0'])).toBe(false);
    expect(g.player.hp).toBe(4);
    expect(g.player.keys).toBe(2);
    expect(g.stats.get('maxHearts')).toBe(3);
  });

  it('a base heart never takes a container, so the capacity stays after the toll', () => {
    const g = tollRig(1, { hp: 20, layers: [] });
    expect(Game.prototype.payToll.call(g, 1, ['heart:2', 'key:0'])).toBe(true);
    expect(g.player.hp).toBe(12);
    expect(g.stats.get('maxHearts')).toBe(3);
  });

  it('multiple red picks including a partial tile charge full red hearts, once, and open the hole', () => {
    const g = tollRig(1, { hp: 20, layers: [blue()] });
    expect(g.payToll(1, ['heart:0', 'heart:2'])).toBe(true);
    expect(g.player.hp).toBe(4);
    expect(g.player.layers).toEqual([blue()]);
    expect(g.st.open).toBe(true);
    expect(g.payToll(1, ['heart:0', 'heart:2'])).toBe(false);
    expect(g.player.hp).toBe(4);
  });

  it('refuses insufficient red life without charging any selected resources or opening the hole', () => {
    const g = tollRig(2, { hp: 12, layers: [blue()] });
    expect(g.payToll(2, ['heart:0', 'heart:1', 'key:0'])).toBe(false);
    expect(g.player.hp).toBe(12);
    expect(g.player.keys).toBe(2);
    expect(g.player.layers).toEqual([blue()]);
    expect(g.st.open).toBe(false);
  });

  it('a practice floor still asks for practices, not hearts', () => {
    const g = tollRig(5, { hp: 16, layers: [blue()] });
    expect(Game.prototype.payToll.call(g, 5, ['layer:0'])).toBe(false);
    expect(g.player.layers).toEqual([blue()]);
  });
});

describe('paying with stacked practice copies', () => {
  const practice = (uid: number, id = 'acceptance') => ({ uid, stacks: uid, def: { id, pools: { treasure: 1 } } });
  function rigWith(items: ReturnType<typeof practice>[]) {
    const g = tollRig(6, { hp: 24, layers: [] });
    g.inventory.items = items;
    g.inventory.hasTag = () => false;
    g.inventory.loseCopy = (uid: number) => {
      const i = g.inventory.items.findIndex((it: ReturnType<typeof practice>) => it.uid === uid);
      if (i < 0) return false;
      g.inventory.items.splice(i, 1);
      return true;
    };
    return g;
  }
  it('accepts two selected copies of the same practice and removes exactly those copies', () => {
    const g = rigWith([practice(11), practice(12), practice(13)]);
    expect(Game.prototype.payToll.call(g, 6, ['item:0', 'item:2'])).toBe(true);
    expect(g.inventory.items.map((it: {uid: number}) => it.uid)).toEqual([12]);
    expect(g.st.open).toBe(true);
  });
  it('accepts copies of different practices', () => {
    const g = rigWith([practice(11), practice(12, 'fartlek')]);
    expect(Game.prototype.payToll.call(g, 6, ['item:0', 'item:1'])).toBe(true);
    expect(g.inventory.items).toHaveLength(0);
  });
  it('does not spend anything for a repeated or missing tile', () => {
    for (const picks of [['item:0', 'item:0'], ['item:0', 'item:1']]) {
      const g = rigWith([practice(11)]);
      expect(Game.prototype.payToll.call(g, 6, picks)).toBe(false);
      expect(g.inventory.items.map((it: {uid: number}) => it.uid)).toEqual([11]);
      expect(g.st.open).toBe(false);
    }
  });
  it('rejects a protected copy without consuming the other selection', () => {
    const protectedCopy = practice(12);
    protectedCopy.def.pools = { treasure: 1, covenant: 1 } as typeof protectedCopy.def.pools;
    const g = rigWith([practice(11), protectedCopy]);
    expect(Game.prototype.payToll.call(g, 6, ['item:0', 'item:1'])).toBe(false);
    expect(g.inventory.items).toHaveLength(2);
  });
  it('cannot pay twice after the hole opens', () => {
    const g = rigWith([practice(11), practice(12), practice(13), practice(14)]);
    expect(Game.prototype.payToll.call(g, 6, ['item:0', 'item:1'])).toBe(true);
    expect(Game.prototype.payToll.call(g, 6, ['item:0', 'item:1'])).toBe(false);
    expect(g.inventory.items.map((it: {uid: number}) => it.uid)).toEqual([13, 14]);
  });
});

// The window's own choice logic (Hud.tollAct: a click or a tap on a tile, or pay and stay) and the keyboard's confirm,
// over the real Game.payToll and a real Inventory, so each copy's own stacks and uid are the ones the game keeps.
describe('stacked copies at a practice toll, with the real inventory and window', () => {
  function stackRig(k: number, held: { id: string; stacks?: number }[]) {
    const bus = createBus();
    const stats = new StatSheet();
    const api = {
      bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn), heal: () => {}, collect: () => true,
      damagePlayer: () => {}, rng: () => new Rng(1), message: () => {},
    } as unknown as HostApi;
    const inv = new Inventory(ITEM_BY_ID, [], stats, () => bus, () => api);
    inv.restore(held.map(({ id, stacks }) => (stacks === undefined ? id : { id, stacks })));
    const g = tollRig(k, { hp: 24, layers: [] });
    g.inventory = inv;
    g.input = { modal: true, device: 'mouse', resume: vi.fn(), release: vi.fn(), lock: vi.fn() };
    const hud = Object.assign(Object.create(Hud.prototype), {
      tollOpen: true, tollFloor: k, tollPicked: new Set<string>(), selected: undefined,
      tollEl: { classList: { add() {}, remove() {} } }, tollBars: [], toast: vi.fn(), renderToll: vi.fn(),
    }) as Rig;
    return { g, inv, hud, api };
  }
  const tap = (hud: Rig, g: Rig, id: string) => hud.tollAct(g, id);
  const confirmAt = (hud: Rig, g: Rig, id: string) => { hud.selected = id; hud.confirmToll(g); };
  const three = [{ id: 'breakingbread', stacks: 2 }, { id: 'breakingbread', stacks: 4 }, { id: 'breakingbread', stacks: 1 }];
  const kinds = (inv: Inventory) => inv.items.map(i => [i.uid, i.def.id, i.stacks]);

  it('each stacked copy is chosen on its own, by choosing its tile and by the keyboard confirm', () => {
    const { g, inv, hud } = stackRig(6, three);
    tap(hud, g, 'item:1');
    expect([...hud.tollPicked]).toEqual(['item:1']);
    tap(hud, g, 'item:0');
    tap(hud, g, 'item:1'); // the same copy again clears only itself
    expect([...hud.tollPicked]).toEqual(['item:0']);
    confirmAt(hud, g, 'item:2');
    expect([...hud.tollPicked]).toEqual(['item:0', 'item:2']);
    expect(inv.items).toHaveLength(3); // choosing spends nothing
  });

  it('on touch, the chosen copies are paid from the window, and the input resumes instead of locking', () => {
    const { g, inv, hud } = stackRig(6, three);
    g.input.device = 'touch';
    const uids = inv.items.map(i => i.uid);
    tap(hud, g, 'item:0');
    tap(hud, g, 'item:2');
    tap(hud, g, 'pay');
    expect(g.st.open).toBe(true);
    expect(kinds(inv)).toEqual([[uids[1], 'breakingbread', 4]]);
    expect(g.input.resume).toHaveBeenCalledTimes(1);
    expect(g.input.lock).not.toHaveBeenCalled();
    expect(hud.tollOpen).toBe(false);
  });

  it('paying N selected copies removes exactly those N copies and keeps every other copy with its own stacks', () => {
    const { g, inv, hud } = stackRig(6, three);
    const uids = inv.items.map(i => i.uid);
    tap(hud, g, 'item:0');
    tap(hud, g, 'item:2');
    tap(hud, g, 'pay');
    expect(g.st.open).toBe(true);
    expect(kinds(inv)).toEqual([[uids[1], 'breakingbread', 4]]);
  });

  it('cannot pay more copies than the floor asks, and a copy that is not held is refused and spends nothing', () => {
    const two = [{ id: 'breakingbread', stacks: 2 }, { id: 'breakingbread', stacks: 4 }];
    const owned = stackRig(6, two);
    tap(owned.hud, owned.g, 'item:0');
    tap(owned.hud, owned.g, 'item:1');
    tap(owned.hud, owned.g, 'item:5'); // a third is not taken once the floor's two are chosen
    expect([...owned.hud.tollPicked]).toEqual(['item:0', 'item:1']);
    tap(owned.hud, owned.g, 'pay');
    expect(owned.g.st.open).toBe(true);
    expect(owned.inv.items).toHaveLength(0);

    const missing = stackRig(6, two);
    tap(missing.hud, missing.g, 'item:0');
    tap(missing.hud, missing.g, 'item:4'); // no fifth copy is held
    tap(missing.hud, missing.g, 'pay');
    expect(missing.g.st.open).toBe(false);
    expect(missing.inv.items).toHaveLength(2);
    expect(missing.hud.toast).toHaveBeenCalledWith('toll.cannot');
  });

  it('a promised or harmful copy is refused at payment, even when its tile is chosen, and nothing else is spent', () => {
    const { g, inv, hud } = stackRig(6, [{ id: 'breakingbread', stacks: 2 }, { id: 'menders-thread' }, { id: 'anxious-eating' }]);
    const before = kinds(inv);
    tap(hud, g, 'item:0');
    tap(hud, g, 'item:1');
    tap(hud, g, 'pay');
    expect(g.st.open).toBe(false);
    expect(hud.toast).toHaveBeenCalledWith('toll.cannot');
    tap(hud, g, 'item:1'); // the promised copy goes back out of the choice
    tap(hud, g, 'item:2');
    tap(hud, g, 'pay');
    expect(g.st.open).toBe(false);
    expect(kinds(inv)).toEqual(before);
  });

  it('staying, by the window button or by the keyboard, spends nothing and removes nothing', () => {
    const stays: ((hud: Rig, g: Rig) => void)[] = [(hud, g) => tap(hud, g, 'close'), (hud, g) => confirmAt(hud, g, 'close')];
    for (const stay of stays) {
      const { g, inv, hud } = stackRig(6, three);
      const before = kinds(inv);
      const pay = vi.spyOn(g, 'payToll');
      tap(hud, g, 'item:0');
      tap(hud, g, 'item:1');
      stay(hud, g);
      expect(pay).not.toHaveBeenCalled();
      expect(g.st.open).toBe(false);
      expect(hud.tollOpen).toBe(false);
      expect(kinds(inv)).toEqual(before);
    }
  });

  it('a practice that does not stack is paid whole, once, and cannot be held a second time', () => {
    const { g, inv, hud } = stackRig(5, [{ id: 'affirmation' }]);
    expect(inv.gain('affirmation')).toBeNull();
    tap(hud, g, 'item:0');
    tap(hud, g, 'pay');
    expect(g.st.open).toBe(true);
    expect(inv.items).toHaveLength(0);
  });

  it('the floor asks the same count however many copies are held: five copies pay four on floor 8, three is refused', () => {
    const five = Array.from({ length: 5 }, () => ({ id: 'breakingbread', stacks: 1 }));
    const { g, inv, hud } = stackRig(8, five);
    const pay = vi.spyOn(g, 'payToll');
    tap(hud, g, 'item:0');
    tap(hud, g, 'item:1');
    tap(hud, g, 'item:2');
    tap(hud, g, 'pay');
    expect(pay).not.toHaveBeenCalled();
    expect(hud.toast).toHaveBeenCalledWith('toll.need', { n: 4 });
    tap(hud, g, 'item:3');
    tap(hud, g, 'pay');
    expect(g.st.open).toBe(true);
    expect(inv.items).toHaveLength(1);
  });

  it('after a stacked payment the save keeps the copies left, each with its own stacks', () => {
    const { g, inv, hud, api } = stackRig(6, three);
    tap(hud, g, 'item:0');
    tap(hud, g, 'item:2');
    tap(hud, g, 'pay');
    const saved = inv.serialize();
    expect(saved).toEqual([{ id: 'breakingbread', stacks: 4 }]);
    const back = new Inventory(ITEM_BY_ID, [], new StatSheet(), () => createBus(), () => api);
    back.restore(saved);
    expect(back.items.map(i => [i.def.id, i.stacks])).toEqual([['breakingbread', 4]]);
  });
});
