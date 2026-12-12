import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ELEMENTS, EL_LAVA, EL_WATER, SOURCE, elemByte, elemKind } from '../src/content/elements';
import { RunRandom } from '../src/core/rng';
import { BAND, bandOf, SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { EDGE_R, Mountains } from '../src/world/mountains';
import { LAVA_TOP } from '../src/world/void';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: silent, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  ({ Game } = await import('../src/game/game'));
  vi.unstubAllGlobals();
}, 60_000);

const cx = WORLD_SIZE.sx >> 1;
const cz = WORLD_SIZE.sz >> 1;
const lavaY = SURFACE_Y + LAVA_TOP;
const lava = ELEMENTS[EL_LAVA]!;

function gameAt(x: number, y: number, z: number) {
  const terrain = new Mountains(new RunRandom(0xBEEF).fork('mountains'), cx, cz, SURFACE_Y, WORLD_SIZE);
  const dw = { terrain, get: (a: number, b: number, c: number) => terrain.block(a, b, c), elemAt: (a: number, b: number, c: number) => terrain.elemAt(a, b, c) };
  const emit = vi.fn();
  const g = Object.assign(Object.create(Game.prototype), {
    player: { body: { x, y, z, h: 1.8 }, eyeHeight: 1.6, breath: 20 },
    dw, world: dw, realm: 'dungeon', keeper: { live: true, debugRun: false, unlocked: () => false },
    bus: { emit }, stats: { get: () => 0 }, playerIn: new Set<string>(), tempWater: { near: () => false },
    fireShielded: () => false, hotSource: () => null, playerHeadBuried: () => false, lavaWalkLeft: () => 0,
    actorEnterLeave: () => {}, burningDue: 0,
  });
  return { g, emit, terrain };
}

describe('authentic world milestones', () => {
  it('recognises surface arrival above the real ground regardless of route, or on the initial sample', () => {
    const { g, emit } = gameAt(cx + .5, SURFACE_Y - .5, cz + .5);
    g.rawBand = bandOf(SURFACE_Y - BAND * 2);
    g.noteSurfaceArrival(bandOf(g.player.body.y));
    expect(emit).not.toHaveBeenCalled(); // an upper-band coordinate below the grass does not count
    g.player.body.y = SURFACE_Y + 1;
    g.noteSurfaceArrival(bandOf(g.player.body.y));
    g.noteSurfaceArrival(bandOf(g.player.body.y));
    expect(emit).toHaveBeenCalledExactlyOnceWith('surfaceEnter', { from: bandOf(SURFACE_Y - BAND * 2) });
    const first = gameAt(cx + .5, SURFACE_Y + 1, cz + .5);
    first.g.noteSurfaceArrival(bandOf(SURFACE_Y + 1));
    expect(first.emit).toHaveBeenCalledExactlyOnceWith('surfaceEnter', { from: -1 });
  });

  it('records entry into the generated exterior sea before possibly fatal lava damage', () => {
    const { g, emit, terrain } = gameAt(cx + EDGE_R + 230.5, lavaY + .15, cz + 90.5);
    expect(terrain.voidAt(Math.floor(g.player.body.x), Math.floor(g.player.body.z))).toBe(true);
    expect(terrain.deepAt(g.player.body.x, g.player.body.z)).toBe(false);
    expect(g.elementAt(g.player.body.x, g.player.body.y, g.player.body.z)).toBe(lava);
    const damageActor = vi.fn(() => {
      expect(emit).toHaveBeenCalledExactlyOnceWith('hellEntered', {});
      g.player.dead = true;
    });
    g.damageActor = damageActor;
    g.playerElements(1 / 60);
    expect(damageActor).toHaveBeenCalledTimes(1);
    g.noteHellArrival();
    expect(emit).toHaveBeenCalledTimes(1);
  });

  it('awards Hell when the player lands alive where the generated lava was replaced by water', () => {
    const { g, emit, terrain } = gameAt(cx + EDGE_R + 230.5, lavaY + .15, cz + 90.5);
    const { x, z } = g.player.body;
    expect(elemKind(terrain.elemAt(Math.floor(x), lavaY, Math.floor(z)))).toBe(EL_LAVA);
    const natural = g.world.elemAt;
    g.world.elemAt = (a: number, y: number, c: number) => y <= lavaY && elemKind(natural(a, y, c)) === EL_LAVA
      ? elemByte(EL_WATER, SOURCE) : natural(a, y, c);
    expect(g.elementAt(x, g.player.body.y, z)?.key).toBe('water');
    g.damageActor = vi.fn();
    g.playerElements(1 / 60);
    expect(emit).toHaveBeenCalledExactlyOnceWith('hellEntered', {});
    expect(g.damageActor).not.toHaveBeenCalled();
    expect(g.player.dead).toBeFalsy();
  });

  it('does not count a separate lava pool above Hell even within the same exterior column', () => {
    const { g, emit } = gameAt(cx + EDGE_R + 230.5, lavaY + 3.15, cz + 90.5);
    const natural = g.world.elemAt;
    g.world.elemAt = (a: number, y: number, c: number) => y === lavaY + 3 ? elemByte(EL_LAVA, SOURCE) : natural(a, y, c);
    g.damageActor = vi.fn();
    g.playerElements(1 / 60);
    expect(g.damageActor).toHaveBeenCalledTimes(1);
    expect(emit).not.toHaveBeenCalled();
  });

  it('accepts reaching the historical sea surface, but ignores nearby air, indoor lava, Ego and debug', () => {
    const exteriorX = cx + EDGE_R + 230.5;
    const { g, emit } = gameAt(exteriorX, lavaY + 2, cz + 90.5);
    g.noteHellArrival();
    expect(emit).not.toHaveBeenCalled(); // cavern air
    g.player.body.y = lavaY + 1;
    g.player.body.onGround = true;
    g.player.body.x = cx + .5;
    g.noteHellArrival();
    expect(emit).not.toHaveBeenCalled(); // same depth, inside the initial zone
    g.player.body.x = exteriorX;
    g.egoWorld = g.world;
    g.noteHellArrival();
    expect(emit).not.toHaveBeenCalled();
    g.egoWorld = undefined;
    g.keeper.debugRun = true;
    g.noteHellArrival();
    expect(emit).not.toHaveBeenCalled();
    g.keeper.debugRun = false;
    g.noteHellArrival();
    expect(emit).toHaveBeenCalledExactlyOnceWith('hellEntered', {});
  });
});
