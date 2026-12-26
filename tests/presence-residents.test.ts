import { describe, expect, it, vi } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { PRESENCES } from '../src/content/presences';
import { HOME_HABITS, RESIDENT } from '../src/content/presences/homes';
import { RunRandom } from '../src/core/rng';
import type { Enemy } from '../src/enemies/types';
import { findHome, PresenceResidents, residentPlaces, RESIDENT_RELEASE, standable, type ResidentGround, type ResidentHost, type Visit } from '../src/game/presence-residents';
import { SURFACE_Y as Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { homeSites } from '../src/world/presence-homes';

const AVOID = new Set<number>([MAT.chest, MAT.chestopen, MAT.pedestal, MAT.kitchen, MAT.alembic]);
const ids = [...PRESENCES.map(p => p.id), 'boundary'].sort();

function castles(seed: number) {
  const run = new RunRandom(seed);
  const t = new Mountains(run.fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, Y, WORLD_SIZE, outerLandmarkFactoryForRun(run));
  const edits = new Map<string, number>();
  const block = (x: number, y: number, z: number) => edits.get([x, y, z].join()) ?? t.block(x, y, z);
  const ground: ResidentGround = {
    solid: (x, y, z) => block(x, y, z) !== AIR,
    floor: (x, y, z) => block(x, y, z) !== AIR && !AVOID.has(block(x, y, z)),
    dry: (x, y, z) => t.elemAt(x, y, z) === 0,
  };
  return { run, t, ground, edits, places: residentPlaces(homeSites(t), t.biomes.outerLandmarks) };
}

function stage(seed: number, id?: string) {
  const world = castles(seed), spawned: Enemy[] = [];
  const places = world.places.filter(p => !id || p.home.id === id);
  const visit = vi.fn((_e: Enemy, _home: unknown, _v: Visit, _dt: number) => false), joy = vi.fn();
  const host: ResidentHost = {
    ground: world.ground,
    random: k => world.run.fork('presence', 'home', k, 'habit'),
    spawn: (home, x, y, z) => {
      const e = { def: home.id, alive: true, tags: new Set([RESIDENT]), body: { x, y, z, vx: 0, vy: 0, vz: 0, hw: 0.35, h: 2.4 } } as unknown as Enemy;
      spawned.push(e);
      return e;
    },
    remove: vi.fn((e: Enemy) => { e.alive = false; }),
    sees: () => true, visit, joy,
  };
  const here = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8 } as Enemy['body'];
  return { ...world, places, residents: new PresenceResidents(places, host), visit, joy, spawned, here };
}
const outside = ids.filter(id => id !== 'gardener');
const beside = (p: { home: { at: { x: number; y: number; z: number } } }, gap: number) => ({ x: p.home.at.x + gap, y: p.home.at.y, z: p.home.at.z });

describe('the Presences at home outside the Roots (#1283)', () => {
  it('gives each of the ten one home and one habit', () => {
    expect(castles(1).places.map(p => p.home.id).sort()).toEqual(ids);
    expect(Object.keys(HOME_HABITS).sort()).toEqual(ids);
  });

  it('finds a dry floor inside every home, with at least two of its own places to visit', { timeout: 60_000 }, () => {
    for (let n = 0; n < 16; n++) {
      const { places, ground } = castles(n * 76543);
      for (const p of places.filter(q => q.home.id !== 'gardener')) {
        const found = findHome(ground, p), a = p.home.area;
        expect(found, `${n} ${p.home.id}`).not.toBeNull();
        expect(found!.roam.rests.length, `${n} ${p.home.id}`).toBeGreaterThan(1);
        for (const c of found!.roam.cells.values()) {
          expect(standable(ground, c.x, c.y, c.z)).toBe(true);
          expect(c.x >= a.x0 && c.x <= a.x1 && c.y >= a.y0 && c.y <= a.y1 && c.z >= a.z0 && c.z <= a.z1).toBe(true);
        }
      }
    }
  });

  it('walks between its places and rests at them for five minutes, at its own pace', { timeout: 60_000 }, () => {
    for (const id of outside) {
      const s = stage(4242, id), place = s.places[0];
      Object.assign(s.here, beside(place, 30));
      s.residents.update(1 / 30, s.here);
      const e = s.spawned[0], roam = findHome(s.ground, place)!.roam, rests = new Set(roam.rests.map(c => `${c.x},${c.z}`));
      const seen = new Set<string>();
      let moving = 0, last = { ...e.body };
      for (let i = 0; i < 9000; i++) {
        s.residents.update(1 / 30, s.here);
        const b = e.body, cell = roam.at(b.x, b.z);
        expect(cell, `${id} at ${b.x},${b.z}`).toBeDefined();
        expect(Math.abs(b.y - cell!.y)).toBeLessThanOrEqual(1.001);
        const step = Math.hypot(b.x - last.x, b.z - last.z);
        expect(step).toBeLessThanOrEqual(place.habit.pace / 30 + 1e-6);
        expect(Math.hypot(b.vx, b.vz)).toBeCloseTo(step * 30, 4);
        if (step > 0) moving++;
        else seen.add(`${cell!.x},${cell!.z}`);
        last = { ...b };
      }
      expect(e.alive).toBe(true);
      expect([...seen].filter(k => rests.has(k)).length, id).toBeGreaterThan(1);
      expect(moving, id).toBeGreaterThan(200);
      expect(moving, id).toBeLessThan(9000 * 0.9);
    }
  });

  it('is told of the visitor, turns to look, and never steps into the player', () => {
    const s = stage(7, 'child');
    Object.assign(s.here, beside(s.places[0], 40));
    s.residents.update(0.1, s.here);
    const e = s.spawned[0];
    Object.assign(s.here, { x: e.body.x + 1.5, y: e.body.y, z: e.body.z });
    for (let i = 0; i < 60; i++) s.residents.update(1 / 30, s.here);
    expect(s.visit.mock.calls.some(c => c[2].near)).toBe(true);
    expect(e.face).toBeCloseTo(Math.PI / 2, 3);
    let closest = Infinity;
    for (let i = 0; i < 9000; i++) {
      const was = Math.hypot(s.here.x - e.body.x, s.here.z - e.body.z);
      s.residents.update(1 / 30, s.here);
      const now = Math.hypot(s.here.x - e.body.x, s.here.z - e.body.z);
      if (now < was) closest = Math.min(closest, now);
    }
    expect(closest).toBeGreaterThanOrEqual(1.2 - 1e-6);
  });

  it('stays while the visit asks it to, and leads a loop of its places', () => {
    const s = stage(12, 'wanderer');
    Object.assign(s.here, beside(s.places[0], 20));
    s.residents.update(0.1, s.here);
    const e = s.spawned[0], cells = s.residents.lead('wanderer', 20);
    expect(cells).toBeGreaterThanOrEqual(20);
    const from = [Math.floor(e.body.x), Math.floor(e.body.z)];
    let farthest = 0;
    for (let i = 0; i < 30 * 200 && s.residents.step('wanderer')! < cells; i++) {
      s.residents.update(1 / 30, s.here);
      farthest = Math.max(farthest, Math.hypot(e.body.x - from[0], e.body.z - from[1]));
    }
    expect(s.residents.step('wanderer')).toBe(cells);
    expect(farthest).toBeGreaterThan(3);
    expect([Math.floor(e.body.x), Math.floor(e.body.z)]).toEqual(from);
    s.residents.rest('wanderer');
    expect(s.residents.step('wanderer')).toBeNull();
    s.visit.mockReturnValue(true);
    const still = { x: e.body.x, z: e.body.z };
    for (let i = 0; i < 1800; i++) s.residents.update(1 / 30, s.here);
    expect([e.body.x, e.body.z]).toEqual([still.x, still.z]);
  });

  it('comes and goes with distance, and is there again on the same spot', () => {
    const s = stage(99, 'mender');
    s.residents.update(1, s.here);
    expect(s.residents.living).toHaveLength(0);
    Object.assign(s.here, beside(s.places[0], 5));
    s.residents.update(1, s.here);
    const first = s.residents.living.map(e => [e.def, e.body.x, e.body.y, e.body.z]);
    expect(first).toHaveLength(1);
    s.here.x += RESIDENT_RELEASE + 60;
    s.residents.update(1, s.here);
    expect(s.residents.living).toHaveLength(0);
    expect(s.spawned.every(e => !e.alive)).toBe(true);
    s.here.x -= RESIDENT_RELEASE + 60;
    s.residents.update(0.6, s.here);
    s.residents.clear();
    s.residents.update(0, s.here);
    expect(s.residents.living.map(e => [e.def, e.body.x, e.body.y, e.body.z])).toEqual(first);
  });

  it('leaves quietly when its floor is dug away, and is back on the next visit', () => {
    const s = stage(31), place = s.places.find(p => p.home.id === 'listener')!;
    Object.assign(s.here, beside(place, 30));
    s.residents.update(0.1, s.here);
    const e = s.spawned.find(q => q.def === 'listener')!;
    const x = Math.floor(e.body.x), y = e.body.y, z = Math.floor(e.body.z);
    for (let k = 1; k <= 5; k++) s.edits.set([x, y - k, z].join(), AIR);
    s.residents.update(0.1, s.here);
    expect(e.alive).toBe(false);
    expect(s.residents.living.map(q => q.def)).not.toContain('listener');
    s.edits.clear();
    s.here.x += 200;
    s.residents.update(1, s.here);
    s.here.x -= 200;
    s.residents.update(1, s.here);
    expect(s.residents.living.map(q => q.def)).toContain('listener');
  });
});
