// The Friendship or Teachers companion flies beside the player in the world (issue #994).
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { COMPANION_SPOTS, CompanionFlight, type SolidAt } from '../src/game/companion-flight';
import { ECHO_AIM_DISTANCE, fireCompanion } from '../src/game/companion';
import { intentFromStats } from '../src/combat/intents';
import { BASE_STATS } from '../src/core/stats';
import { ITEMS } from '../src/content/items';
import { Inventory } from '../src/items/inventory';
import { SYNERGIES } from '../src/content/synergies';
import { StatSheet } from '../src/core/stats';
import { createBus } from '../src/game/events';
import type { HostApi } from '../src/items/types';
import type { IntentSpec } from '../src/game/events';

const DT = 1 / 60;
const EYE = 1.6;
const ground: SolidAt = (_x, y) => y < 0;

/** Walls of cells, a floor at y < 0 and an optional ceiling. */
function world(cells: Set<string>, ceiling = Infinity): SolidAt {
  return (x, y, z) => y < 0 || y >= ceiling || cells.has(`${x},${y},${z}`);
}

/** Runs the flight while the eye moves along `path(t)`, facing (fx, fz); checks the box every frame. */
function fly(f: CompanionFlight, solid: SolidAt, seconds: number, path: (t: number) => [number, number, number], fx = 0, fz = -1) {
  let worst = 0;
  for (let t = 0; t < seconds; t += DT) {
    const [x, y, z] = path(t);
    f.update(DT, x, y, z, fx, fz, solid);
    if (!CompanionFlight.boxClear(f.x, f.y, f.z, solid)) worst++;
  }
  return worst;
}

describe('the companion in flight', () => {
  it('flies on the left of the view, ahead and a little above the eye, in the open', () => {
    const f = new CompanionFlight();
    // walking north (−z) at 4 blocks a second, then turning east
    expect(fly(f, ground, 3, t => [0.5, EYE, 0.5 - 4 * t])).toBe(0);
    expect(f.spot).toBe(0);
    const ex = 0.5, ez = 0.5 - 4 * 3;
    // left of a player facing −z is −x; ahead is −z
    expect(f.x).toBeLessThan(ex - 0.4);
    expect(f.z).toBeLessThan(ez + 0.6);
    expect(Math.abs(f.y - (EYE + COMPANION_SPOTS[0][1]))).toBeLessThan(0.3);
    expect(Math.hypot(f.x - ex, f.z - ez)).toBeLessThan(2.6);
    fly(f, ground, 2, () => [ex, EYE, ez], 1, 0);
    // facing +x, the left is −z
    expect(f.z).toBeLessThan(ez - 0.4);
    expect(f.x).toBeGreaterThan(ex + 0.8);
  });

  it('drifts a little instead of sitting on a fixed point', () => {
    const f = new CompanionFlight();
    fly(f, ground, 2, () => [0.5, EYE, 0.5]);
    const xs: number[] = [];
    for (let i = 0; i < 300; i++) { f.update(DT, 0.5, EYE, 0.5, 0, -1, ground); xs.push(f.x); }
    const spread = Math.max(...xs) - Math.min(...xs);
    expect(spread).toBeGreaterThan(0.03);
    expect(spread).toBeLessThan(0.4);
  });

  it('picks a clear spot in a one-block corridor and under a low ceiling, never inside a block', () => {
    // a corridor one block wide along z at x = 0, two blocks high
    const walls = new Set<string>();
    for (let z = -30; z <= 2; z++) for (let y = 0; y < 3; y++) { walls.add(`-1,${y},${z}`); walls.add(`1,${y},${z}`); }
    const solid = world(walls, 2);
    const f = new CompanionFlight();
    expect(fly(f, solid, 5, t => [0.5, 1.5, 0.5 - 4 * t])).toBe(0);
    // the side spots are inside the walls: it rides single file, behind the head or with the player
    expect(f.spot === -1 || COMPANION_SPOTS[f.spot][2] < 0).toBe(true);
    expect(f.x).toBeGreaterThan(0.2 - 1e-9);
    expect(f.x).toBeLessThan(0.8 + 1e-9);
    expect(f.y).toBeLessThanOrEqual(1.8 + 1e-9);
  });

  it('drops under a low ceiling instead of pressing into it', () => {
    const solid = world(new Set(), 2);
    const f = new CompanionFlight();
    expect(fly(f, solid, 3, t => [0.5, EYE, 0.5 - 3 * t])).toBe(0);
    expect(f.spot).toBe(1);
    expect(f.y + 0.2).toBeLessThanOrEqual(2);
  });

  it('follows the trail round a corner and through a doorway instead of staying stuck behind the wall', () => {
    // a room x 0..9, z 0..9 with a wall at z = 10 and a one-block door at x = 4; beyond it a corridor turning east
    const cells = new Set<string>();
    for (let x = -1; x <= 20; x++) for (let y = 0; y < 4; y++) if (x !== 4) cells.add(`${x},${y},10`);
    const solid = world(cells, 4);
    const f = new CompanionFlight();
    const path = (t: number): [number, number, number] => {
      // walk south through the door (+z), then east
      if (t < 3) return [4.5, EYE, 5 + 3 * t];
      return [4.5 + 3 * (t - 3), EYE, 14];
    };
    let inside = 0, maxBehind = 0;
    for (let t = 0; t < 7; t += DT) {
      const [x, y, z] = path(t);
      const fx = t < 3 ? 0 : 1, fz = t < 3 ? 1 : 0;
      f.update(DT, x, y, z, fx, fz, solid);
      if (!CompanionFlight.boxClear(f.x, f.y, f.z, solid)) inside++;
      if (t > 4.5) maxBehind = Math.max(maxBehind, Math.hypot(f.x - x, f.z - z));
    }
    expect(inside).toBe(0);
    // it came through: on the player's side of the wall, close by
    expect(f.z).toBeGreaterThan(10.2);
    expect(maxBehind).toBeLessThan(3);
  });

  it('never ends inside a block, even when a block appears on it', () => {
    const cells = new Set<string>();
    const solid = world(cells);
    const f = new CompanionFlight();
    fly(f, solid, 1, () => [0.5, EYE, 0.5]);
    cells.add(`${Math.floor(f.x)},${Math.floor(f.y)},${Math.floor(f.z)}`);
    fly(f, solid, 2, () => [0.5, EYE, 0.5]);
    expect(CompanionFlight.boxClear(f.x, f.y, f.z, solid)).toBe(true);
  });

  it('gathers at its spot again after a long jump of the player (a new floor, a respawn)', () => {
    const f = new CompanionFlight();
    fly(f, ground, 1, () => [0.5, EYE, 0.5]);
    f.update(DT, 100.5, EYE, 100.5, 0, -1, ground);
    expect(Math.hypot(f.x - 100.5, f.z - 100.5)).toBeLessThan(2.5);
  });
});

describe('the echo leaves from the companion', () => {
  const shot = () => intentFromStats({ ...BASE_STATS }, 'positive');
  it('starts at the companion and crosses the player\'s aim ahead', () => {
    const def = ITEMS.find(i => i.id === 'friendship')!;
    const f = new CompanionFlight();
    fly(f, ground, 2, () => [0.5, EYE, 0.5]);
    const fired: { s: IntentSpec; from: Vector3; dir: Vector3 }[] = [];
    const eye = new Vector3(0.5, EYE, 0.5), dir = new Vector3(0, 0, -1), right = new Vector3(1, 0, 0);
    fireCompanion(def, { fire: (s, from, d) => { fired.push({ s, from: from.clone(), dir: d.clone() }); } }, shot(), eye, dir, right, f);
    expect(fired).toHaveLength(1);
    expect(fired[0].from.x).toBeCloseTo(f.x);
    expect(fired[0].from.y).toBeCloseTo(f.y);
    expect(fired[0].from.z).toBeCloseTo(f.z);
    const aim = eye.clone().addScaledVector(dir, ECHO_AIM_DISTANCE);
    const along = aim.clone().sub(fired[0].from).normalize();
    expect(fired[0].dir.distanceTo(along)).toBeLessThan(1e-9);
  });

  it('keeps the practice\'s scaling whatever the origin', () => {
    const def = ITEMS.find(i => i.id === 'teachers')!;
    const s = shot();
    const out: IntentSpec[] = [];
    fireCompanion(def, { fire: e => { out.push(e); } }, s, new Vector3(), new Vector3(0, 0, -1), new Vector3(1, 0, 0), { x: -1, y: 2, z: -1 });
    expect(out[0].speed).toBeCloseTo(s.speed * 1.2);
    expect(out[0].damage).toBeCloseTo(s.damage * 1.3);
    expect(out[0].speed * out[0].flight).toBeCloseTo(s.speed * s.flight * 1.3);
  });
});

it('Teachers replacing Friendship leaves exactly one companion', () => {
  const bus = createBus(), stats = new StatSheet(), mem: Record<string, number> = {};
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn), heal: () => {}, collect: () => true, damagePlayer: () => {},
    rng: () => ({ next: () => 0.5, pick: (xs: unknown[]) => xs[0] }), message: () => {}, memory: () => mem, time: () => 0,
    toast: () => {}, isPlayer: () => true,
  } as unknown as HostApi;
  const inv = new Inventory(new Map(ITEMS.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => api);
  inv.gain('friendship');
  inv.gain('teachers');
  expect(inv.items.filter(i => i.def.companion).map(i => i.def.id)).toEqual(['teachers']);
  expect(inv.companion?.id).toBe('teachers');
});
