import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createBus } from '../src/game/events';
import type { SecretRoom } from '../src/world/secret-room';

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
  const body = { x: secret.x0 - 0.1, y: secret.y0, z: secret.z0 + 1 };
  const keeper = { live: true, debugRun: false, unlocked: (id: string) => earned.has(id) };
  const bus = createBus();
  // Stand in for the catalogue and its global, once-per-profile keeper.
  bus.on('secretRoomEntered', { priority: 300, source: 'test', fn: ({ floor }) => {
    earned.add('secret.room');
    events.push('entry:' + floor);
  } });
  bus.on('secretBreathingAcquired', { priority: 300, source: 'test', fn: ({ floor }) => events.push('breathing:' + floor) });
  const rig = {
    realm: 'dungeon', sandbox: false, backdropOnly: false, player: { body }, keeper, bus,
    floors: new Map([[secret.floor, { secret }]]), depth: secret.floor,
    secretRevealed: false, inPortal: false, enterDimension: vi.fn(),
    dimension: null, returning: null as null | (() => void), dimensionComplete: false, dimensionGiven: false,
    inventory: { has: (id: string) => items.has(id) },
    give: vi.fn((id: string) => items.add(id)),
    teleport: vi.fn(),
    realmHost: () => ({ current: () => ({}) }), restoreSet: vi.fn(), liveWorld: () => ({}),
    loader: { enter: <T>(enter: () => Promise<T>) => enter() },
  };
  const g = Object.assign(Object.create(Game.prototype), rig) as typeof rig & {
    updatePortal(): void;
    leaveDimension(room: SecretRoom): void;
  };
  async function returnFromDimension() {
    g.leaveDimension(secret);
    g.returning?.();
    g.returning = null;
    await Promise.resolve();
  }
  return { g, body, keeper, items, events, returnFromDimension };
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

  it('requires both a completed post-it and an actual reward on return', async () => {
    const { g, events, returnFromDimension } = run();
    await returnFromDimension();
    expect(g.give).not.toHaveBeenCalled();
    expect(events).toEqual([]);

    g.dimensionComplete = true;
    expect(events).toEqual([]); // Completing the post-it alone is not the trigger.
    await returnFromDimension();
    await returnFromDimension();
    expect(g.give).toHaveBeenCalledExactlyOnceWith('kiai');
    expect(events).toEqual(['breathing:3']);
  });

  it('does not count a generic practice grant, a no-op grant, or a debug challenge reward', async () => {
    const { g, items, events, returnFromDimension } = run();
    g.give('kiai');
    g.dimensionComplete = true;
    await returnFromDimension();
    expect(events).toEqual([]);

    items.clear();
    g.give.mockImplementationOnce(() => items);
    await returnFromDimension();
    expect(events).toEqual([]);

    const debug = run();
    debug.g.dimensionComplete = true;
    debug.keeper.debugRun = true;
    await debug.returnFromDimension();
    expect(debug.g.give).toHaveBeenCalledExactlyOnceWith('kiai');
    expect(debug.events).toEqual([]);
  });
});
