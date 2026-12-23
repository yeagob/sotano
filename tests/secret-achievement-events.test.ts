import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createBus } from '../src/game/events';
import { secretGiftSpot, type SecretRoom } from '../src/world/secret-room';
import { ITEM_BY_ID } from '../src/content/items';
import type { Pickup } from '../src/entities/pickups';

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try { ({ Game } = await import('../src/game/game')); }
  finally { vi.unstubAllGlobals(); }
}, 240_000);

const secret: SecretRoom = {
  floor: 3, gx: 2, gz: 2, x0: 20, y0: 30, z0: 40, w: 11, d: 5, h: 6,
  portal: { x: 24, y: 31, z: 42 },
};

function run() {
  const events: string[] = [];
  const earned = new Set<string>();
  const items = new Set<string>();
  const placed: Pickup[] = [];
  const body = { x: secret.x0 - 0.1, y: secret.y0, z: secret.z0 + 1 };
  const keeper = {
    live: true, debugRun: false, postit: false,
    unlocked: (id: string) => earned.has(id),
    recordPostit: vi.fn(),
  };
  const bus = createBus();
  // Stand in for the catalogue and its global, once-per-profile keeper.
  bus.on('secretRoomEntered', { priority: 300, source: 'test', fn: ({ floor }) => {
    earned.add('secret.room');
    events.push('entry:' + floor);
  } });
  bus.on('secretBreathingAcquired', { priority: 300, source: 'test', fn: ({ floor }) => events.push('breathing:' + floor) });
  const pickups = {
    list: placed,
    add: vi.fn((_type: string, x: number, y: number, z: number, _room: number, item: unknown) => {
      const p = { type: 'item', x, y, z, item, taken: false } as unknown as Pickup;
      placed.push(p);
      return p;
    }),
  };
  const rig = {
    runItemById: new Map(ITEM_BY_ID),
    realm: 'dungeon', sandbox: false, backdropOnly: false, player: { body }, keeper, bus,
    floors: new Map([[secret.floor, { secret }]]), depth: secret.floor,
    secretRevealed: false, inPortal: false, enterDimension: vi.fn(),
    dimension: null, returning: null as null | (() => void), dimensionGiven: false,
    inventory: { has: (id: string) => items.has(id) },
    give: vi.fn((id: string) => items.add(id)),
    teleport: vi.fn(),
    pickups,
    realmHost: () => ({ current: () => ({}) }), restoreSet: vi.fn(), liveWorld: () => ({}),
    loader: { enter: <T>(enter: () => Promise<T>) => enter() },
  };
  const g = Object.assign(Object.create(Game.prototype), rig) as typeof rig & {
    updatePortal(): void;
    leaveDimension(room: SecretRoom): void;
    collectSecretGift(): void;
  };
  async function returnFromDimension() {
    g.leaveDimension(secret);
    g.returning?.();
    g.returning = null;
    await Promise.resolve();
  }
  /** The body stands inside the chamber, one block in from the wall, and the game's frame runs. */
  function enterChamber() {
    body.x = secret.x0;
    g.updatePortal();
  }
  return { g, body, keeper, items, events, placed, pickups, enterChamber, returnFromDimension };
}

describe('secret achievements at the real gameplay passage', () => {
  it('only emits on entering the chamber, without requiring the clue or the portal', () => {
    const { g, body, events } = run();
    g.secretRevealed = true;
    g.updatePortal();
    expect(events).toEqual([]);

    g.secretRevealed = false;
    body.x = secret.x0;
    g.updatePortal();
    g.updatePortal();
    expect(events).toEqual(['entry:3']);
    expect(g.enterDimension).not.toHaveBeenCalled();
  });

  it('does not count the same coordinates in the sky, a preview, a sandbox, or a debug run', () => {
    const { g, body, events, keeper } = run();
    body.x = secret.x0;
    g.realm = 'sky'; g.updatePortal();
    g.realm = 'dungeon';
    g.backdropOnly = true; g.updatePortal();
    g.backdropOnly = false;
    g.sandbox = true; g.updatePortal();
    g.sandbox = false;
    keeper.debugRun = true; g.updatePortal();
    expect(events).toEqual([]);
  });

  it('before the post-it is complete, finding the room places nothing and the return gives nothing', async () => {
    const { g, enterChamber, placed, events, returnFromDimension } = run();
    enterChamber();
    await returnFromDimension();
    enterChamber();
    expect(placed).toEqual([]);
    expect(g.give).not.toHaveBeenCalled();
    expect(events).toEqual(['entry:3']);
  });

  it('with the post-it complete, finding the room places Remember Breathing in front of the portal, once', () => {
    const { g, keeper, enterChamber, placed, pickups, events } = run();
    keeper.postit = true;
    enterChamber();
    enterChamber();
    expect(pickups.add).toHaveBeenCalledOnce();
    expect(placed).toHaveLength(1);
    const spot = secretGiftSpot(secret);
    expect(placed[0]).toMatchObject({ x: spot.x, y: spot.y, z: spot.z, item: ITEM_BY_ID.get('kiai') });
    expect(g.give).not.toHaveBeenCalled(); // handed over only when the player picks it up
    expect(events).toEqual(['entry:3']);
  });

  it('the spot is in the chamber, on its floor, and in front of the opening, never in it', () => {
    const { x, y, z } = secretGiftSpot(secret);
    const p = secret.portal;
    expect(x).toBeGreaterThanOrEqual(secret.x0);
    expect(x).toBeLessThan(secret.x0 + secret.w);
    expect(z).toBeGreaterThanOrEqual(secret.z0);
    expect(z).toBeLessThan(secret.z0 + secret.d);
    expect(y).toBeGreaterThanOrEqual(secret.y0);
    expect(y).toBeLessThan(secret.y0 + 1);
    expect(z).toBeLessThan(p.z); // in front: the row before the opening's row
    expect(x >= p.x && x < p.x + 2 && z >= p.z - 0.3).toBe(false);
  });

  it('picking it up gives the practice and counts the achievement once; no second copy is placed in the run', () => {
    const { g, keeper, items, enterChamber, placed, events } = run();
    keeper.postit = true;
    enterChamber();
    items.add('kiai'); // the touch rule hands it over; the pickup is taken
    placed[0].taken = true;
    g.collectSecretGift();
    enterChamber();
    expect(events).toEqual(['entry:3', 'breathing:3']);
    expect(placed).toHaveLength(1);
  });

  it('is never placed while held or after it was given this run', () => {
    const held = run();
    held.keeper.postit = true;
    held.items.add('kiai');
    held.enterChamber();
    expect(held.placed).toEqual([]);

    const given = run();
    given.keeper.postit = true;
    given.g.dimensionGiven = true;
    given.enterChamber();
    expect(given.placed).toEqual([]);
  });

  it('a sandbox or debug run places it like any run, but its pickup counts no achievement', () => {
    const sandbox = run();
    sandbox.keeper.postit = true;
    sandbox.g.sandbox = true;
    sandbox.enterChamber();
    expect(sandbox.placed).toHaveLength(1);
    expect(sandbox.events).toEqual([]);

    const debug = run();
    debug.keeper.postit = true;
    debug.keeper.debugRun = true;
    debug.enterChamber();
    expect(debug.placed).toHaveLength(1);
    expect(debug.events).toEqual([]);
  });

  it('a placed copy still lying in the world is not placed again', () => {
    const { keeper, enterChamber, placed } = run();
    keeper.postit = true;
    enterChamber();
    enterChamber();
    expect(placed).toHaveLength(1);
    expect(placed[0].taken).toBe(false);
  });
});
