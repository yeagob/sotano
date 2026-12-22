// Extra alembics and kitchens (issue #853): one seeded roll per station floor, after the guaranteed stations
// (LABORATORY_FLOORS, KITCHEN_FLOORS), which keep their place.

import { describe, expect, it } from 'vitest';
import { MAT } from '../src/content/materials';
import { EXTRA_STATION_CHANCE, KITCHEN_FLOORS, LABORATORY_FLOORS } from '../src/world/floor';
import { buildRun } from './helpers';

const SEEDS = [0xBEEF, 1, 2, 3, 4, 5, 6, 7, 8, 9];
// each seed is built once: buildRun costs about 0.4 s a seed
const built = new Map<number, ReturnType<typeof buildRun>>();
function runAt(seed: number) {
  if (!built.has(seed)) built.set(seed, buildRun(seed, 10));
  return built.get(seed)!;
}

describe('extra stations: the chance and the guaranteed stations', () => {
  it('rolls within the 13 to 50 % range and keeps every guaranteed alembic and kitchen', { timeout: 120000 }, () => {
    expect(EXTRA_STATION_CHANCE).toBeGreaterThanOrEqual(0.13);
    expect(EXTRA_STATION_CHANCE).toBeLessThanOrEqual(0.5);
    for (const seed of SEEDS) {
      for (const f of runAt(seed).floors) {
        expect(f.laboratory !== null, `seed ${seed} floor ${f.floor}`).toBe(LABORATORY_FLOORS.includes(f.floor));
        expect(f.kitchen !== null, `seed ${seed} floor ${f.floor}`).toBe(KITCHEN_FLOORS.includes(f.floor));
      }
    }
  });
});

describe('extra stations: their placement', () => {
  it('appear on some floors, as a second one of a type the floor has or the first of the other type', { timeout: 120000 }, () => {
    const extras: { floor: number; kind: string }[] = [];
    let rolled = 0;
    for (const seed of SEEDS) {
      for (const f of runAt(seed).floors) {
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
      const { floors, w } = runAt(seed);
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

  it('the extra blocks are the only station blocks added to a floor', { timeout: 120000 }, () => {
    for (const seed of SEEDS.slice(0, 4)) {
      const { floors, w } = runAt(seed);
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
