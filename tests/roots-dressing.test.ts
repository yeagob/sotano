import { describe, expect, it } from 'vitest';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { AIR, MAT } from '../src/content/materials';
import { cellAt, DECOR_CHARS, ROOM_TEMPLATES } from '../src/content/rooms';
import { RunRandom } from '../src/core/rng';
import { captureWorld, restoreWorld } from '../src/save/run-world';
import { carveFloor, createDungeonWorld, floorFingerprint, planDungeon } from '../src/world/floor';

function carve(clearRootsDressing: boolean, easyRoots = false, mastery = 0) {
  const rr = new RunRandom(42), dungeon = planDungeon(rr);
  const w = createDungeonWorld(rr, dungeon);
  w.enableLog();
  const options = { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: ENEMY_BUDGET, clearRootsDressing, easyRoots, mastery };
  const f = carveFloor(w, rr, 0, dungeon.plans[0], options);
  return { w, f };
}

const save = (w: ReturnType<typeof carve>['w']) => captureWorld({ w, floors: [0], stories: [], terrain: null });

describe('incidental Roots dressing (#568)', () => {
  for (const [easy, mastery] of [[false, 0], [true, 100]] as const) {
    it(`clears only authored loose dressing and leaves generated fingerprints intact (easy=${easy})`, () => {
      const old = carve(false, easy, mastery), clean = carve(true, easy, mastery);
      expect(clean.f).toEqual(old.f);
      expect(clean.w.loggedCells()).toEqual([]);
      expect(floorFingerprint(clean.w, 0)).toEqual(floorFingerprint(old.w, 0));
      const expected = new Set<number>();
      for (const r of old.f.rooms) {
        const t = ROOM_TEMPLATES.find(t => t.id === r.template)!;
        for (let z = 0; z < r.d; z++) for (let x = 0; x < r.w; x++) {
          const glyph = cellAt(t, x, z, r.flipX, r.flipZ);
          if ((!DECOR_CHARS.has(glyph) && (glyph !== 'd' || t.id === 'roots-mend'))) continue;
          const i = old.w.idx(r.x0 + x, r.y0, r.z0 + z);
          if (old.w.getAt(i) === AIR) continue;
          expected.add(i);
          expect(clean.w.getAt(i), t.id).toBe(AIR);
        }
      }
      expect(expected.size).toBeGreaterThan(10);
      let changed = 0;
      for (let i = 0; i < old.w.data.length; i++) {
        if (old.w.data[i] === clean.w.data[i]) continue;
        if (!expected.has(i)) throw new Error(`unrelated block changed at ${old.w.coords(i)}`);
        changed++;
      }
      expect(changed).toBe(expected.size);
    });
  }

  it('resumes pre-cleanup saves and preserves an explicit same-material placement, then round trips', () => {
    const old = carve(false), clean = carve(true);
    const hall = old.f.rooms.find(r => r.template === 'roots-hall')!;
    const removed = Array.from({ length: hall.w * hall.d }, (_, j): [number, number, number] => [hall.x0 + j % hall.w, hall.y0, hall.z0 + Math.floor(j / hall.w)])
      .filter(at => old.w.get(...at) !== AIR && clean.w.get(...at) === AIR);
    expect(removed.length).toBeGreaterThan(1);
    const [spot, untouched] = removed;
    const material = old.w.get(...spot);
    const plain = save(old.w);
    expect(restoreWorld(clean.w, plain).ok).toBe(true);
    expect(clean.w.get(...spot)).toBe(AIR);
    expect(clean.w.loggedCells()).toEqual([]);

    old.w.set(...spot, AIR);
    old.w.set(...spot, material); // explicitly replaced a generated block with the very same material
    const edited = save(old.w);
    expect(restoreWorld(clean.w, edited).ok).toBe(true);
    expect(clean.w.get(...spot)).toBe(material);
    expect(clean.w.get(...untouched)).toBe(AIR);
    expect(clean.w.loggedCells()).toEqual([[clean.w.idx(...spot), material]]);
    expect(save(clean.w)).toEqual(edited);

    clean.w.set(...spot, AIR); // breaking the player's restoration doesn't undo the default cleanup
    expect(clean.w.loggedCells()).toEqual([]);
    clean.w.set(...spot, MAT.brick);
    const roundTrip = carve(true);
    expect(restoreWorld(roundTrip.w, save(clean.w)).ok).toBe(true);
    expect(roundTrip.w.get(...spot)).toBe(MAT.brick);
    expect(roundTrip.w.get(...untouched)).toBe(AIR);
  });
});
