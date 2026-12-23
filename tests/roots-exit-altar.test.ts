import { describe, expect, it } from 'vitest';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { AIR, MAT } from '../src/content/materials';
import { ROOM_TEMPLATES } from '../src/content/rooms';
import { RunRandom } from '../src/core/rng';
import { captureWorld, restoreWorld } from '../src/save/run-world';
import { carveFloor, createDungeonWorld, floorFingerprint, planDungeon } from '../src/world/floor';

function carve(behind: boolean | undefined, seed: number, easyRoots: boolean, mastery: number) {
  const rr = new RunRandom(seed), dungeon = planDungeon(rr);
  const w = createDungeonWorld(rr, dungeon);
  w.enableLog();
  const options = { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: ENEMY_BUDGET,
    clearRootsDressing: true, rootsExitAltarBehind: behind, easyRoots, mastery };
  const f = carveFloor(w, rr, 0, dungeon.plans[0], options);
  return { w, f };
}

describe('the Roots descent before the altar', () => {
  for (const [seed, easy, mastery] of [[42, false, 0], [0xBEEF, true, 100]] as const) {
    it('moves exactly one pedestal and leaves the shaft, the other rewards and the rest of the world unchanged', { timeout: 120000 }, () => {
      const old = carve(undefined, seed, easy, mastery), next = carve(true, seed, easy, mastery);
      const rm = next.f.rooms.find(r => r.template === 'roots-door')!;
      const prev = old.f.pedestals.find(p => p.room === rm.id)!;
      const after = next.f.pedestals.find(p => p.room === rm.id)!;
      const hole = next.f.hole!;
      expect(rm.doors.N).toBeDefined();
      expect(Object.keys(rm.doors)).toEqual(['N']);
      expect(prev.z).toBeLessThan(hole.z);
      expect(after.z).toBeGreaterThanOrEqual(hole.z + hole.size);
      expect(after).toEqual({ ...prev, z: prev.z + 4 });
      expect(next.f).toEqual({ ...old.f, pedestals: old.f.pedestals.map(p => p.room === rm.id ? after : p) });
      expect(next.w.get(prev.x, prev.y - 1, prev.z)).toBe(AIR);
      expect(next.w.get(after.x, after.y - 1, after.z)).toBe(MAT.pedestal);
      // A clear path via the left side of the shaft to the altar, without needing a jump.
      for (let z = rm.z0; z <= after.z; z++) {
        expect(next.w.get(hole.x - 1, rm.y0, z)).toBe(AIR);
        expect(next.w.get(hole.x - 1, rm.y0 - 1, z)).not.toBe(AIR);
      }
      const changed = new Set([old.w.idx(prev.x, prev.y - 1, prev.z), old.w.idx(after.x, after.y - 1, after.z)]);
      for (let i = 0; i < old.w.data.length; i++) {
        if (old.w.generatedAt(i) !== next.w.generatedAt(i)) {
          if (!changed.delete(i)) throw new Error('Unrelated generated block moved: ' + old.w.coords(i));
        }
      }
      expect(changed.size).toBe(0);
      expect(floorFingerprint(next.w, 0)).not.toEqual(floorFingerprint(old.w, 0));
      const saved = captureWorld({ w: old.w, floors: [0], stories: [], terrain: null });
      expect(restoreWorld(old.w, saved)).toMatchObject({ ok: true });
      expect(restoreWorld(next.w, saved)).toMatchObject({ ok: false, reason: 'fingerprint' });
    });
  }
});
