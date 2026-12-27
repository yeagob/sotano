import { Rng, RunRandom } from '../../src/core/rng';
import { BASE_STATS } from '../../src/core/stats';
import { AIR, MAT } from '../../src/content/materials';
import { Player, type PlayerHooks } from '../../src/entities/player';
import type { SandWorm, WormHost } from '../../src/entities/sand-worm';
import type { Input } from '../../src/input/input';
import { boxHits } from '../../src/physics/voxel-collide';
import { SURFACE_Y, WORLD_SIZE } from '../../src/world/floor';
import { Mountains } from '../../src/world/mountains';
import { SandFall } from '../../src/world/sand-fall';
import { VoxelWorld } from '../../src/world/world';
import { wormDesertCentre } from '../../src/world/worm-desert';

export type RideMode = 'still' | 'walk' | 'jump' | 'walk-jump' | 'flank';
export type WormClass = new (host: WormHost, cx: number, cz: number) => SandWorm;

export interface RideResult { seconds: number; falls: number; mounted: number; crossings: number; pops: number; buried: number; steepest: number; fastest: number; causes: string[] }

export function desertRig(Worm: WormClass, seed: number) {
  const cx0 = WORLD_SIZE.sx >> 1, cz0 = WORLD_SIZE.sz >> 1;
  const terrain = new Mountains(new RunRandom(seed).fork('mountains'), cx0, cz0, SURFACE_Y, WORLD_SIZE);
  const world = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
  world.terrain = terrain;
  const fall = new SandFall();
  world.onChange = (x, y, z) => fall.changed(world, x, y, z, true);
  const [cx, cz] = wormDesertCentre(cx0, cz0);
  const rng = new Rng(seed);
  const player = new Player();
  const solid = (x: number, y: number, z: number) => world.solid(x, y, z);
  const bodyIn = (x: number, y: number, z: number) => {
    const b = player.body;
    return x + 1 > b.x - b.hw && x < b.x + b.hw && z + 1 > b.z - b.hw && z < b.z + b.hw && y + 1 > b.y && y < b.y + b.h;
  };
  const ground = (x: number, z: number) => SURFACE_Y + terrain.height(Math.floor(x), Math.floor(z)) + 1;
  const worm = new Worm({
    ground, random: () => rng.next(), crack: () => {}, excavatesLandmarks: true,
    habitat: (x, z) => terrain.biomes.desertInterior(x, z, 10),
    isSand: (x, y, z) => world.get(x, y, z) === MAT.sand,
    solidTerrain: solid,
    burrow: (x, y, z) => { if (terrain.deepAt(x, z) && !bodyIn(x, y, z) && world.get(x, y, z) !== AIR) fall.remove(x, y, z); },
  }, cx, cz);
  player.spawnAt(cx + 5.5, ground(cx + 5.5, cz + .5), cz + .5);
  const hooks: PlayerHooks = { jump: v => worm.seated ? null : v, land: () => {}, bump: v => v };
  let forward = 0, press = false;
  const input = {
    get move() { return { x: 0, y: forward }; }, lookDX: 0, lookDY: 0, sensitivity: .0022, held: () => false,
    hit: (name: string) => press && name === 'jump', dashDir: null,
  } as unknown as Input;
  const step = (dt: number, walk = 0, jump = false) => {
    forward = walk; press = jump;
    const b = player.body;
    worm.update(dt, b, true);
    if (worm.hits.some(h => h.kind === 'bite')) worm.releasePlayer();
    worm.carry(b, dt);
    player.update(dt, input, BASE_STATS, solid, hooks);
    const event = worm.support(b, false);
    const rescue = worm.takeRescue();
    if (rescue) player.push(rescue.x, Math.max(0, rescue.y - b.vy), rescue.z);
    fall.step(world, undefined, bodyIn, true, { dt, keepPlayerGap: worm.protectsSandFootprint(b), excavated: () => {}, settled: () => {} });
    return event;
  };
  const board = (k: number, w = 0, over = .3) => {
    const s = worm.segments[k];
    player.spawnAt(s.x - s.hz * w, s.top + over, s.z + s.hx * w);
    player.body.onGround = false;
  };
  const surface = (dt: number) => {
    for (let t = 0; t < 120 && worm.state !== 'cruise'; t += dt) step(dt);
    for (let t = 0; t < 22; t += dt) worm.update(dt, null, true);
    worm.window = 1e9;
  };
  return { worm, player, world, solid, step, board, surface, ground };
}

export function ride(Worm: WormClass, seed: number, dt: number, mode: RideMode, seconds = 45): RideResult {
  const r = desertRig(Worm, seed), { worm, player } = r, b = player.body;
  r.surface(dt);
  const out: RideResult = { seconds, falls: 0, mounted: 0, crossings: 0, pops: 0, buried: 0, steepest: 0, fastest: 0, causes: [] };
  const start = mode.startsWith('walk') ? 8 : 5;
  let away = 0, ahead = -1, seg = -1, waiting = 0, lastY = b.y, lastGap = 0;
  const side = mode === 'flank' ? (seed % 2 ? 6.5 : -6.5) : 0;
  r.board(start, side);
  for (let t = 0, n = 0; t < seconds; t += dt, n++) {
    const target = worm.segments[Math.max(0, Math.min(11, (worm.rider?.seg ?? seg) + ahead))] ?? worm.segments[start];
    if (seg <= 1) ahead = 1;
    if (seg >= 10) ahead = -1;
    player.yaw = Math.atan2(-(target.x - b.x), -(target.z - b.z));
    const jump = mode.includes('jump') && n % Math.round(1.2 / dt) === Math.round(.6 / dt);
    r.step(dt, mode.startsWith('walk') ? 1 : 0, jump);
    const under = worm.segments[worm.rider?.seg ?? 0], gap = b.y - under.top;
    if (boxHits(r.solid, b.x, b.y, b.z, b.hw, b.h)) out.buried++;
    if (worm.rider) {
      if (away === 0) {
        if (Math.abs(b.y - lastY) > .6) out.pops++;
        out.fastest = Math.max(out.fastest, Math.abs(b.y - lastY) / dt);
      }
      if (seg >= 0 && worm.rider.seg !== seg) out.crossings++;
      seg = worm.rider.seg; out.mounted += dt; away = 0; waiting = 0;
    } else {
      away += dt; waiting += dt;
      if (away > 1.1) {
        out.falls++;
        out.causes.push(`${t.toFixed(1)}s seg ${seg} releasing=${worm.releasingPlayer} gap=${lastGap.toFixed(1)}`);
        r.board(start, side); worm['endPlayerRelease'](); seg = start; away = 0;
      }
    }
    lastY = b.y; lastGap = gap;
    for (let k = 1; k < worm.segments.length; k++) out.steepest = Math.max(out.steepest, Math.abs(worm.segments[k].top - worm.segments[k - 1].top));
  }
  return out;
}
