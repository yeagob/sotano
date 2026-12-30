import { beforeAll, describe, expect, it, vi } from 'vitest';
import { floorY, FIRST_FLOOR, type RoomInfo } from '../src/world/floor';
import { SPIRIT_MAX } from '../src/sky/types';

vi.mock('../src/audio/sky', () => ({ playSkyCue: vi.fn(), skyAmbience: vi.fn() }));

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try { ({ Game } = await import('../src/game/game')); }
  finally { vi.unstubAllGlobals(); }
});

const room = { floor: FIRST_FLOOR, x0: 2, z0: 2, w: 2, d: 2, y0: floorY(0), height: 5, open: [1, 0, 1, 1] } as unknown as RoomInfo;

function rig(spirit = 41) {
  const dw = {};
  const player = { body: { x: 2.5, y: room.y0, z: 2.5 }, eye: { x: 2.5, y: room.y0 + 1.5, z: 2.5 }, forward: { x: 0, y: 0, z: 1 }, dead: false };
  const g = Object.assign(Object.create(Game.prototype), {
    spirit, realm: 'dungeon', world: dw, dw, player, gate: { busy: false }, restartT: 0, expelT: 0, revealT: -1,
    sandbox: null, backdropOnly: false, hud: { showSpiritRefill: vi.fn() }, particles: { burst: vi.fn() },
    runSave: { request: vi.fn() }
  });
  const charge = (r: RoomInfo | null = room) => g.rechargeSpiritAtRoots(r);
  return { g, player, charge };
}

describe('spirit recharges at a physically occupied room of the Roots only', () => {
  it('refills once, emits a visible cue and queues a save; does not repeat while full', () => {
    const {g, charge} = rig();
    charge();
    charge();
    expect(g.spiritNow).toBe(SPIRIT_MAX);
    expect(g.hud.showSpiritRefill).toHaveBeenCalledExactlyOnceWith(41);
    expect(g.particles.burst).toHaveBeenCalledTimes(1);
    expect(g.runSave.request).toHaveBeenCalledTimes(1);
  });

  it('does not refill crown, surface, non-room rock, other floors, or a cell outside the actual room', () => {
    const {g, player, charge} = rig();
    for (const y of [room.y0 + 600, room.y0 + 30, room.y0 + room.height, floorY(1)]) {
      player.body.y = y; charge();
    }
    player.body.y = room.y0;
    charge(null);
    charge({ ...room, floor: 1 });
    player.body.x = 3.5; charge();
    player.body.x = 600; charge();
    expect(g.spiritNow).toBe(41);
    expect(g.hud.showSpiritRefill).not.toHaveBeenCalled();
  });

  it('preserves spirit in the sky, another world, the backdrop and during a fade; refills on actual arrival', () => {
    const {g, charge} = rig(0);
    g.realm = 'sky'; charge(); g.realm = 'dungeon';
    g.world = {}; charge(); g.world = g.dw;
    g.dimension = {}; charge(); g.dimension = null;
    g.returning = () => {}; charge(); g.returning = null;
    g.backdropOnly = true; charge(); g.backdropOnly = false;
    g.sandbox = {}; charge(); g.sandbox = null;
    g.player.dead = true; charge(); g.player.dead = false;
    g.gate.busy = true; charge();
    expect(g.spiritNow).toBe(0);
    expect(g.hud.showSpiritRefill).not.toHaveBeenCalled();
    g.gate.busy = false; charge();
    expect(g.spiritNow).toBe(SPIRIT_MAX);
    expect(g.hud.showSpiritRefill).toHaveBeenCalledExactlyOnceWith(0);
  });

  it('a new run starts full and has no recharge presentation', () => {
    const {g, charge} = rig(SPIRIT_MAX);
    charge();
    expect(g.hud.showSpiritRefill).not.toHaveBeenCalled();
    expect(g.runSave.request).not.toHaveBeenCalled();
  });
});
