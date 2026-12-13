// Extra alembics and kitchens (issue #853): from EXTRA_STATIONS_GENERATION, one seeded roll per station floor, after the
// guaranteed stations (LABORATORY_FLOORS, KITCHEN_FLOORS), which keep their place. Older generations build none.

import { describe, expect, it } from 'vitest';
import { MAT } from '../src/content/materials';
import { EXTRA_STATIONS_GENERATION, usesExtraStations } from '../src/core/seed';
import { EXTRA_STATION_CHANCE, KITCHEN_FLOORS, LABORATORY_FLOORS } from '../src/world/floor';
import { buildRun } from './helpers';

const SEEDS = [0xBEEF, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const NEXT = EXTRA_STATIONS_GENERATION;   // 61: the gate's own version, set explicitly (GEN_VERSION stays 60 until the owner bumps it)
const OLD = 60;                           // the current generation: its worlds must not change

// each seed is built once per generation: buildRun costs about 0.4 s a seed
const built = new Map<string, ReturnType<typeof buildRun>>();
function runAt(seed: number, generation: number) {
  const key = `${seed}/${generation}`;
  if (!built.has(key)) built.set(key, buildRun(seed, 10, undefined, { generation }));
  return built.get(key)!;
}

describe('extra stations: the gate', () => {
  it('starts at generation 61 and is off for every earlier generation', () => {
    expect(EXTRA_STATIONS_GENERATION).toBe(61);
    expect(usesExtraStations(OLD)).toBe(false);
    expect(usesExtraStations(NEXT)).toBe(true);
    expect(usesExtraStations(NEXT + 1)).toBe(true);
    expect(EXTRA_STATION_CHANCE).toBeGreaterThanOrEqual(0.13);
    expect(EXTRA_STATION_CHANCE).toBeLessThanOrEqual(0.5);
  });

  it('a floor of generation 60 gets no extra station, and the guaranteed ones are there', { timeout: 120000 }, () => {
    for (const seed of SEEDS) {
      const { floors } = runAt(seed, OLD);
      for (const f of floors) {
        expect(f.extra, `seed ${seed} floor ${f.floor}`).toBeNull();
        expect(f.laboratory !== null, `seed ${seed} floor ${f.floor}`).toBe(LABORATORY_FLOORS.includes(f.floor));
        expect(f.kitchen !== null, `seed ${seed} floor ${f.floor}`).toBe(KITCHEN_FLOORS.includes(f.floor));
      }
    }
  });
});

describe('extra stations: the guaranteed placements', () => {
  it('stay where they were: the same alembic and kitchen as generation 60, on every floor', { timeout: 120000 }, () => {
    for (const seed of SEEDS) {
      const before = runAt(seed, OLD).floors;
      const after = runAt(seed, NEXT).floors;
      for (let i = 0; i < before.length; i++) {
        expect(after[i].laboratory, `seed ${seed} floor ${i} laboratory`).toEqual(before[i].laboratory);
        expect(after[i].kitchen, `seed ${seed} floor ${i} kitchen`).toEqual(before[i].kitchen);
      }
    }
  });
});

describe('extra stations: their placement', () => {
  it('appear on some floors, as a second one of a type the floor has or the first of the other type', { timeout: 120000 }, () => {
    const extras: { floor: number; kind: string }[] = [];
    let rolled = 0;
    for (const seed of SEEDS) {
      for (const f of runAt(seed, NEXT).floors) {
        if (f.floor === 0 || f.floor === 9) { expect(f.extra, `seed ${seed} floor ${f.floor}`).toBeNull(); continue; }
        rolled++;
        if (f.extra) extras.push({ floor: f.floor, kind: f.extra.kind });
      }
    }
    expect(extras.length).toBeGreaterThan(0);
    // about 20 % of the 80 station floors (the window is wide enough for the seeded draws to land anywhere in the range)
    expect(extras.length / rolled).toBeGreaterThan(0.08);
    expect(extras.length / rolled).toBeLessThan(0.4);
    // a duplicate (a second fixture of a type the floor already has) and an introduced type both happen
    expect(extras.some(e => (e.kind === 'laboratory') === LABORATORY_FLOORS.includes(e.floor))).toBe(true);
    expect(extras.some(e => (e.kind === 'laboratory') !== LABORATORY_FLOORS.includes(e.floor))).toBe(true);
  });

  it('every extra stands on a free tile of a normal room, with its pair and its support, and no key, bomb or chest on it', { timeout: 120000 }, () => {
    for (const seed of SEEDS) {
      const { floors, w } = runAt(seed, NEXT);
      for (const f of floors) {
        const ex = f.extra;
        if (!ex) continue;
        const room = f.rooms.find(r => r.id === ex.room)!;
        expect(room.type, `seed ${seed} floor ${f.floor}`).toBe('normal');
        const cells = ex.kind === 'laboratory' ? [ex.x, ex.x + 1] : [ex.x];
        const mat = ex.kind === 'laboratory' ? MAT.alembic : MAT.kitchen;
        for (const x of cells) {
          expect(w.get(x, ex.y, ex.z), `seed ${seed} floor ${f.floor}`).toBe(mat);
          expect(x < room.x0 + room.w && x >= room.x0, `seed ${seed} floor ${f.floor}: inside the room`).toBe(true);
          expect(w.solid(x, ex.y - 1, ex.z), `seed ${seed} floor ${f.floor}: support`).toBe(true);
          expect(w.solid(x, ex.y + 1, ex.z), `seed ${seed} floor ${f.floor}: air above`).toBe(false);
          expect([...f.keys, ...f.bombs, ...f.chests].some(t => t.x === x && t.z === ex.z), `seed ${seed} floor ${f.floor}`).toBe(false);
          expect(f.spawn[0] === x + 0.5 && f.spawn[2] === ex.z + 0.5, `seed ${seed} floor ${f.floor}: the spawn`).toBe(false);
        }
        expect(ex.z >= room.z0 && ex.z < room.z0 + room.d, `seed ${seed} floor ${f.floor}: inside the room`).toBe(true);
      }
    }
  });

  it('the extra blocks are the only station blocks added to a floor of generation 61', { timeout: 120000 }, () => {
    for (const seed of SEEDS.slice(0, 4)) {
      const { floors, w } = runAt(seed, NEXT);
      for (const f of floors) {
        let alembics = 0, kitchens = 0;
        for (const r of f.rooms) for (let x = r.x0; x < r.x0 + r.w; x++) for (let z = r.z0; z < r.z0 + r.d; z++) {
          if (w.get(x, r.y0, z) === MAT.alembic) alembics++;
          if (w.get(x, r.y0, z) === MAT.kitchen) kitchens++;
        }
        const extraAlembic = f.extra?.kind === 'laboratory' ? 2 : 0, extraKitchen = f.extra?.kind === 'kitchen' ? 1 : 0;
        expect(alembics, `seed ${seed} floor ${f.floor}`).toBe((LABORATORY_FLOORS.includes(f.floor) ? 2 : 0) + extraAlembic);
        expect(kitchens, `seed ${seed} floor ${f.floor}`).toBe((KITCHEN_FLOORS.includes(f.floor) ? 1 : 0) + extraKitchen);
      }
    }
  });
});
