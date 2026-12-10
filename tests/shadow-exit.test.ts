import { beforeAll, expect, it, vi } from 'vitest';
import { EL_LAVA, SOURCE } from '../src/content/elements';
import { AIR, MAT } from '../src/content/materials';
import { moveBody, type Body } from '../src/physics/voxel-collide';
import { ElementSim } from '../src/world/elements';
import { LAST_FLOOR } from '../src/world/floor';
import { buildRun } from './helpers';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, sfxBoss: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: silent, unlockAudio: () => {} };
});
vi.mock('../src/audio/music', () => ({ music: { fightEnd: () => {} } }));

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try { ({ Game } = await import('../src/game/game')); }
  finally { vi.unstubAllGlobals(); }
});

type Victory = 'destroyed' | 'converted' | 'stillness';

it.each<Victory>(['destroyed', 'converted', 'stillness'])('leaves a reachable, dry final shaft after %s', how => {
  const { w, floors } = buildRun(42);
  const f = floors[LAST_FLOOR];
  const h = f.hole!;
  const s = f.silence!;
  const room = f.rooms.find(r => r.id === h.room)!;
  f.boss = 'shadow';
  const body: Body = { x: h.x + 0.5, y: room.y0, z: h.z + 0.5, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
  const st = { room: room.id, spawned: true, defeated: false, open: false, t: 0 };
  const g = Object.assign(Object.create(Game.prototype), {
    player: { body }, dw: w, world: w, rooms: new Map([[room.id, room]]), floors: new Map([[LAST_FLOOR, f]]),
    bossRooms: new Map([[LAST_FLOOR, st]]), roomState: new Map([[room.id, { cleared: false }]]),
    doors: { list: [], seal: vi.fn() }, bus: { emit: vi.fn() }, keeper: { recordStaircase: vi.fn() }, revealBossItem: vi.fn(),
    hud: { toast: vi.fn(), shake: vi.fn() }, particles: { burst: vi.fn() },
  }) as { bossDown(floor: number, how: Victory): void; updateBossRoom(floor: number, state: typeof st, dt: number): void };
  const solid = (x: number, y: number, z: number) => w.get(x, y, z) !== AIR;
  const sim = new ElementSim(w, {
    seed: 42, blocked: solid, ignite: () => false, burnOut: () => true,
    react: (_x, _y, _z, _rule, result) => result, fx: () => {},
  });
  const putLava = (x: number, y: number, z: number) => {
    w.set(x, y, z, AIR);
    w.setElem(x, y, z, EL_LAVA, SOURCE);
  };
  putLava(h.x, h.yTop, h.z);
  putLava(h.x + 1, h.yTop + 1, h.z + 1);
  putLava(s.x0 - 1, s.y0, h.z);
  putLava(s.x0 - 2, s.y0, h.z);
  putLava(s.x0, s.y0, h.z);
  w.set(h.x + 1, room.y0, h.z, MAT.crate);
  const source = w.elemAt(s.x0 - 2, s.y0, h.z);
  g.updateBossRoom(LAST_FLOOR, st, 20);
  expect(st.open).toBe(false);
  expect(w.elemAt(h.x, h.yTop, h.z)).not.toBe(0);
  g.bossDown(LAST_FLOOR, how);
  g.updateBossRoom(LAST_FLOOR, st, 20);
  expect(st.open).toBe(true);
  for (let frame = 0; frame < 32; frame++) { sim.step(); }
  for (let y = h.yBottom; y <= room.y0 + 1; y++) {
    for (let dz = 0; dz < h.size; dz++) {
      for (let dx = 0; dx < h.size; dx++) {
        expect(w.get(h.x + dx, y, h.z + dz)).toBe(AIR);
        expect(w.elemAt(h.x + dx, y, h.z + dz)).toBe(0);
      }
    }
  }
  expect(w.elemAt(s.x0, s.y0, h.z)).toBe(0);
  expect(w.elemAt(s.x0 - 2, s.y0, h.z)).toBe(source);
  const candidates = [
    [h.x - 0.5, h.z + 0.5], [h.x + h.size + 0.5, h.z + 0.5],
    [h.x + 0.5, h.z - 0.5], [h.x + 0.5, h.z + h.size + 0.5],
  ];
  const rim = candidates.find(([x, z]) => w.get(Math.floor(x), room.y0 - 1, Math.floor(z)) === MAT.goldframe);
  expect(rim).toBeDefined();
  const [rx, rz] = rim!;
  Object.assign(body, { x: rx, y: room.y0, z: rz });
  const dx = Math.sign(h.x + 1 - rx) * (rx < h.x || rx >= h.x + h.size ? 1 : 0);
  const dz = Math.sign(h.z + 1 - rz) * (rz < h.z || rz >= h.z + h.size ? 1 : 0);
  body.vx = dx * 3; body.vz = dz * 3;
  moveBody(solid, body, 1 / 3);
  body.vx = 0; body.vz = 0;
  for (let frame = 0; frame < 120 && !body.onGround; frame++) {
    body.vy -= 20 / 60;
    moveBody(solid, body, 1 / 60);
  }
  expect(body.onGround).toBe(true);
  expect(body.y).toBe(s.y0);
});
