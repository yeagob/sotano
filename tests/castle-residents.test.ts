import { describe, expect, it, vi } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { PRESENCES } from '../src/content/presences';
import { CASTLE_HOMES, RESIDENT, type CastleHome } from '../src/content/presences/castle-homes';
import { RunRandom } from '../src/core/rng';
import type { Enemy } from '../src/enemies/types';
import { CastleResidents, findHome, residentPlaces, RESIDENT_RELEASE, standable, type ResidentGround, type ResidentHost } from '../src/game/castle-residents';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { SURFACE_Y as Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { OUTER_LANDMARK_KEYS, stationWidth } from '../src/world/outer-landmark';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';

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
  return { run, t, ground, edits, places: residentPlaces(t.biomes.outerLandmarks, Y) };
}

function stage(seed: number, places = castles(seed).places) {
  const world = castles(seed), greet = vi.fn((_e: Enemy, _home: CastleHome) => true), spawned: Enemy[] = [];
  const host: ResidentHost = {
    ground: world.ground,
    random: id => world.run.fork('presence', 'castle', id),
    spawn: (home, x, y, z) => {
      const e = { def: home.id, alive: true, tags: new Set([RESIDENT]), body: { x, y, z, vx: 0, vy: 0, vz: 0, hw: 0.35, h: 2.4 } } as unknown as Enemy;
      spawned.push(e);
      return e;
    },
    remove: vi.fn((e: Enemy) => { e.alive = false; }),
    sees: () => true,
    greet,
  };
  const here = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8 } as Enemy['body'];
  return { ...world, places, residents: new CastleResidents(places, host), host, greet, spawned, here };
}
const beside = (p: { at: { x: number; y: number; z: number } }, gap: number) => ({ x: p.at.x + gap, y: p.at.y, z: p.at.z });

describe('the Presences at home in the four castles (#1283)', () => {
  it('gives each of the ten one fixed castle, two or three to each', () => {
    expect(CASTLE_HOMES.map(h => h.id).sort()).toEqual(ids);
    for (const key of OUTER_LANDMARK_KEYS) {
      const n = CASTLE_HOMES.filter(h => h.castle === key).length;
      expect([2, 3], key).toContain(n);
    }
    for (const h of CASTLE_HOMES) for (const line of h.greeting) {
      expect(EN.messages[line], line).toBeTruthy();
      expect(ES.messages[line], line).toBeTruthy();
      expect(line.startsWith(`presence.${h.id}.`)).toBe(true);
    }
  });

  it('finds a wide dry floor for every home on natural seeds, clear of chests, altars, stations and doorways', { timeout: 60_000 }, () => {
    for (let n = 0; n < 16; n++) {
      const { places, ground, t } = castles(n * 76543);
      expect(places).toHaveLength(10);
      const taken = new Set<string>();
      for (const p of places) {
        const found = findHome(ground, p), plan = t.biomes.outerLandmarks![p.home.castle]!;
        expect(found, `${n} ${p.home.id}`).not.toBeNull();
        expect(found!.roam.cells.size).toBeGreaterThanOrEqual(12);
        for (const c of found!.roam.cells.values()) {
          expect(taken.has(`${c.x},${c.z}`)).toBe(false);
          taken.add(`${c.x},${c.z}`);
          expect(standable(ground, c.x, c.y, c.z)).toBe(true);
          expect(Math.hypot(c.x - found!.at.x, c.z - found!.at.z)).toBeLessThanOrEqual(p.home.roam);
          for (const q of plan.chests) expect(Math.max(Math.abs(q.x - c.x), Math.abs(q.z - c.z))).toBeGreaterThan(1);
          if (plan.reward) expect(Math.max(Math.abs(plan.reward.x - c.x), Math.abs(plan.reward.z - c.z))).toBeGreaterThan(1);
          for (const s of plan.stations!) for (let k = 0; k < stationWidth(s.kind); k++) {
            expect(Math.max(Math.abs(s.x + k - c.x), Math.abs(s.z - c.z))).toBeGreaterThan(1);
          }
          for (const [dx, dz] of [[1, 0], [0, 1]]) {
            let run = 1;
            for (const way of [1, -1]) {
              for (let k = 1, y = c.y; k <= 3; k++) {
                const next = [y, ...(p.step ? [y + 1, y - 1] : [])].find(yy => standable(ground, c.x + dx * k * way, yy, c.z + dz * k * way));
                if (next === undefined) break;
                y = next; run++;
              }
            }
            expect(run, `${n} ${p.home.id} ${c.x},${c.z}`).toBeGreaterThan(3);
          }
        }
      }
    }
  });

  it('strolls and rests for ten minutes without leaving its floor, at a walking pace', { timeout: 60_000 }, () => {
    for (const { home: { id } } of stage(4242).places) {
      const s = stage(4242), place = s.places.find(p => p.home.id === id)!;
      Object.assign(s.here, beside(place, 30));
      s.residents.update(1 / 30, s.here);
      const e = s.spawned.find(q => q.def === id)!, area = findHome(s.ground, place)!.roam;
      const seen = new Set<string>();
      let moving = 0, last = { ...e.body };
      for (let i = 0; i < 18_000; i++) {
        s.residents.update(1 / 30, s.here);
        const b = e.body, cell = area.at(b.x, b.z);
        expect(cell, `${id} at ${b.x},${b.z}`).toBeDefined();
        expect(Math.abs(b.y - cell!.y)).toBeLessThanOrEqual(1.001);
        if (!place.step) expect(b.y).toBe(cell!.y);
        const step = Math.hypot(b.x - last.x, b.z - last.z);
        expect(step).toBeLessThanOrEqual(place.home.pace / 30 + 1e-6);
        expect(Math.hypot(b.vx, b.vz)).toBeCloseTo(step * 30, 4);
        if (step > 0) moving++;
        last = { ...b };
        seen.add(`${cell!.x},${cell!.z}`);
      }
      expect(e.alive).toBe(true);
      expect(seen.size, id).toBeGreaterThan(8);
      expect(moving, id).toBeGreaterThan(18_000 * 0.15);
      expect(moving, id).toBeLessThan(18_000 * 0.95);
    }
  });

  it('greets once, turns to look, and never steps into the player', () => {
    const s = stage(7), place = s.places.find(p => p.home.id === 'child')!;
    Object.assign(s.here, beside(place, 40));
    s.residents.update(0.1, s.here);
    const e = s.spawned.find(q => q.def === 'child')!;
    Object.assign(s.here, { x: e.body.x + 1.5, y: e.body.y, z: e.body.z });
    for (let i = 0; i < 60; i++) s.residents.update(1 / 30, s.here);
    expect(s.greet).toHaveBeenCalledTimes(1);
    expect(e.tags.has('met')).toBe(true);
    expect(e.face).toBeCloseTo(Math.PI / 2, 3);
    let closest = Infinity;
    for (let i = 0; i < 9000; i++) {
      const was = Math.hypot(s.here.x - e.body.x, s.here.z - e.body.z);
      s.residents.update(1 / 30, s.here);
      const now = Math.hypot(s.here.x - e.body.x, s.here.z - e.body.z);
      if (now < was) closest = Math.min(closest, now);
    }
    expect(closest).toBeGreaterThanOrEqual(1.2 - 1e-6);
    expect(s.greet).toHaveBeenCalledTimes(1);
  });

  it('comes and goes with its castle, and is there again on the same spot', () => {
    const s = stage(99), port = s.places.filter(p => p.home.castle === 'port');
    s.residents.update(1, s.here);
    expect(s.residents.living).toHaveLength(0);
    Object.assign(s.here, beside(port[0], 5));
    s.residents.update(1, s.here);
    expect(s.residents.living.map(e => e.def).sort()).toEqual(['child', 'gardener', 'mender']);
    const first = s.residents.living.map(e => [e.def, e.body.x, e.body.y, e.body.z]);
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
