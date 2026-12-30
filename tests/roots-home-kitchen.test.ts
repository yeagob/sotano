import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { ROOM_TEMPLATES } from '../src/content/rooms';
import { RunRandom } from '../src/core/rng';
import { ROOTS_KITCHEN_GENERATION, ROOTS_MINIMUM_GENERATION } from '../src/core/seed';
import { carveFloor, createDungeonWorld, floorFingerprint, planDungeon } from '../src/world/floor';

function carve(seed: number, version: number, easyRoots: boolean, mastery: number) {
  const rr = new RunRandom(seed, version);
  const plan = planDungeon(rr);
  const w = createDungeonWorld(rr, plan);
  const opt = { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: ENEMY_BUDGET, easyRoots, mastery, rootsHome: true, rootsExitAltarBehind: true, clearRootsDressing: true };
  const f = carveFloor(w, rr, 0, plan.plans[0]!, opt);
  const f1 = carveFloor(w, rr, 1, plan.plans[1]!, opt);
  return { w, f, f1 };
}

describe('the working kitchen in the Roots home', () => {
  it.each([false, true])('reserves the same reachable nook in both layouts (easy=%s), without losing mastery rewards', { timeout: 120000 }, easy => {
    for (const [seed, mastery] of [[42, 0], [1, 15], [0xBEEF, 100]] as const) {
      const old = carve(seed, ROOTS_MINIMUM_GENERATION, easy, mastery);
      const now = carve(seed, ROOTS_KITCHEN_GENERATION, easy, mastery);
      const { w, f } = now;
      expect(old.f.kitchen).toBeNull();
      const kitchen = f.kitchen!;
      const room = f.rooms.find(r => r.id === kitchen.room)!;
      expect(room.template).toBe(easy ? 'roots-dig-easy' : 'roots-dig');
      expect([kitchen.x, kitchen.y, kitchen.z, kitchen.facing]).toEqual([room.x0 + 12, room.y0, room.z0 + 5, 'west']);
      expect(w.get(kitchen.x, kitchen.y, kitchen.z)).toBe(MAT.kitchen);
      expect(w.get(kitchen.x, kitchen.y + 1, kitchen.z)).toBe(AIR);
      expect(w.solid(kitchen.x, kitchen.y - 1, kitchen.z)).toBe(true);
      expect(kitchen.meals?.map(m => m.potion)).toEqual(['meal-hearty']);
      const reserved = [kitchen, ...kitchen.meals!];
      for (const cell of reserved) {
        expect(w.solid(cell.x, cell.y - 1, cell.z)).toBe(true);
        expect(w.get(cell.x, cell.y + 1, cell.z)).toBe(AIR);
        expect([...f.keys, ...f.bombs, ...f.hearts, ...f.chests, ...f.practices, ...f.pedestals].some(p => p.x === cell.x && p.z === cell.z)).toBe(false);
        expect(f.doors.some(d => cell.x >= d.x0 && cell.x <= d.x1 && cell.z >= d.z0 && cell.z <= d.z1)).toBe(false);
      }
      for (const meal of kitchen.meals!) expect(w.get(meal.x, meal.y, meal.z)).toBe(AIR);
      for (const x of [room.x0 + 8, room.x0 + 9]) expect(w.get(x, room.y0, kitchen.z)).toBe(AIR);
      expect([f.keys.length, f.bombs.length, f.hearts.length, f.chests.length, f.practices.length]).toEqual([old.f.keys.length, old.f.bombs.length, old.f.hearts.length, old.f.chests.length, old.f.practices.length]);
      expect(f.spawn).toEqual(old.f.spawn);
      expect(f.hole).toEqual(old.f.hole);
      expect(f.doors).toEqual(old.f.doors);
      expect(now.f1.kitchen).toEqual(old.f1.kitchen);
      expect(floorFingerprint(w, 1)).toBe(floorFingerprint(old.w, 1));
    }
  });
});

it('faces the existing range into the room and keeps its model inside the station voxel footprint', async () => {
  const THREE = await import('three');
  const { Kitchens } = await import('../src/entities/kitchens');
  const { HomeDressing } = await import('../src/render/home-dressing');
  const { panelMount } = await import('../src/render/panel-layout');
  const { chalkKeepouts } = await import('../src/render/chalk');
  const { w, f } = carve(42, ROOTS_KITCHEN_GENERATION, false, 15);
  const k = f.kitchen!, r = f.rooms.find(r => r.id === k.room)!;
  const scene = new THREE.Scene(), kitchens = new Kitchens(scene);
  const range = kitchens.add(k.x, k.y, k.z, k.facing);
  scene.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(range);
  expect(bounds.min.x).toBeGreaterThanOrEqual(k.x - 1e-5);
  expect(bounds.max.x).toBeLessThanOrEqual(k.x + 1 + 1e-5);
  expect(bounds.min.z).toBeGreaterThanOrEqual(k.z - 1e-5);
  expect(bounds.max.z).toBeLessThanOrEqual(k.z + 1 + 1e-5);
  const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(range.quaternion);
  expect(facing.x).toBeCloseTo(-1);
  expect(facing.z).toBeCloseTo(0);
  const home = new HomeDressing(scene);
  const mounts = [panelMount('roots-dig', 'north', r.hx, r.y0, r.hz, 'teaching'), panelMount('roots-dig', 'south', r.hx, r.y0, r.hz, 'teaching')];
  home.addRoom('roots-dig', r, w, mounts, chalkKeepouts('roots-dig'), 'first', true);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  for (const level of ['first', 'full'] as const) {
    home.setLevel('roots-dig', level);
    scene.updateMatrixWorld(true);
    const homeGroup = scene.children.find(o => o.name === 'home')!;
    const active = homeGroup.children.find(o => o.visible)!;
    const contacts: number[] = [];
    active.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      const p = o.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i += 4) {
        box.makeEmpty();
        for (let j = 0; j < 4; j++) box.expandByPoint(v.fromBufferAttribute(p, i + j).applyMatrix4(o.matrixWorld));
        if (box.max.x > k.x + .04 && box.min.x < k.x + .96 && box.max.z > k.z + .04 && box.min.z < k.z + .96 && box.max.y > k.y + .04 && box.min.y < bounds.max.y) contacts.push(i);
      }
    });
    expect(contacts, `decorative geometry in the range: ${level}`).toEqual([]);
  }
  home.dispose(); kitchens.dispose();
});
