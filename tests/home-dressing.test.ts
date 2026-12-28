import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { ROOM_TEMPLATES } from '../src/content/rooms';
import { AIR } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { roomKeyOf } from '../src/game/roots-keeper';
import { photoBoardMount } from '../src/game/polaroid';
import { chakraWallMount, pageStoneMount, panelMount } from '../src/render/panel-layout';
import { DAILY_READING_KEEPOUT, HomeDressing } from '../src/render/home-dressing';
import { carveFloor, createDungeonWorld, openHole, planDungeon } from '../src/world/floor';

function roots(easyRoots: boolean) {
  const rr = new RunRandom(12345), dungeon = planDungeon(rr), w = createDungeonWorld(rr, dungeon);
  const f = carveFloor(w, rr, 0, dungeon.plans[0]!, { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: ENEMY_BUDGET, easyRoots, clearRootsDressing: true, rootsExitAltarBehind: true });
  return { w, f };
}

function dress(easy: boolean) {
  const { w, f } = roots(easy), scene = new THREE.Scene(), home = new HomeDressing(scene);
  const variant = easy ? 'easy' as const : 'teaching' as const;
  for (const r of f.rooms) {
    const key = roomKeyOf(r), at = [r.hx, r.y0, r.hz] as const;
    const mounts = [panelMount(key, 'north', ...at, variant), panelMount(key, 'south', ...at, variant)];
    if (key === 'roots-hall') mounts.push(photoBoardMount(...at), pageStoneMount(...at), chakraWallMount(...at));
    home.addRoom(key, r, w, mounts);
  }
  return { w, f, scene, home };
}

const worlds = { teaching: roots(false), easy: roots(true) };

describe('the home on floor 0', () => {
  for (const easy of [false, true]) {
    it(`${easy ? 'easy' : 'teaching'}: dresses every room and changes no block`, () => {
      const { w, home, f } = dress(easy);
      const bare = (easy ? worlds.easy : worlds.teaching).w;
      expect(Buffer.compare(Buffer.from(w.data.buffer), Buffer.from(bare.data.buffer))).toBe(0);
      expect(home.stats).toHaveLength(f.rooms.length);
      for (const s of home.stats) {
        expect(s.placed, String(s.room)).toBeGreaterThan(2);
        expect(s.built, String(s.room)).toBeGreaterThan(150);
      }
      if (!easy) expect(home.stats.flatMap(s => s.missed.filter(m => !m.endsWith(' 0')).map(m => `${s.room} ${m}`))).toEqual([]);
      home.dispose();
    });

    it(`${easy ? 'easy' : 'teaching'}: leaves the reserved entrance of the hall free`, () => {
      const { scene, home, f } = dress(easy);
      const hall = f.rooms.find(r => roomKeyOf(r) === 'roots-hall')!, k = DAILY_READING_KEEPOUT;
      scene.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        const p = o.geometry.getAttribute('position');
        for (let i = 0; i < p.count; i += 4) {
          const q = [0, 1, 2, 3].map(j => new THREE.Vector3().fromBufferAttribute(p, i + j).add(o.position));
          const x0 = Math.min(...q.map(v => v.x)) - hall.x0, x1 = Math.max(...q.map(v => v.x)) - hall.x0;
          const y0 = Math.min(...q.map(v => v.y)) - hall.y0, y1 = Math.max(...q.map(v => v.y)) - hall.y0, z = Math.min(...q.map(v => v.z)) - hall.z0;
          const deep = Math.max(...q.map(v => v.z)) - hall.z0;
          if (z < 0 || z > 0.9 || y1 < 0.05 || deep < 0.02) continue;
          expect(x1 <= k.u0 + 0.01 || x0 >= k.u1 - 0.01 || y0 >= k.v1 - 0.01).toBe(true);
        }
      });
      home.dispose();
    });
  }

  it('keeps the first lap plain and dresses a room for the second, back and forth', () => {
    const { f, scene, home } = dress(false), group = scene.children[0]!;
    const placed = () => home.stats.reduce((n, s) => n + s.placed, 0), full = placed();
    for (const r of f.rooms) home.setLevel(roomKeyOf(r), 'first');
    const first = placed(), layers = group.children.length;
    expect(first).toBeLessThan(full / 2);
    for (const s of home.stats) expect(s.placed, String(s.room)).toBeGreaterThan(0);
    expect(group.children.filter(c => c.visible)).toHaveLength(f.rooms.length);
    for (const r of f.rooms) home.setLevel(roomKeyOf(r), 'full');
    expect(placed()).toBe(full);
    expect(group.children).toHaveLength(layers);
    expect(group.children.filter(c => c.visible)).toHaveLength(f.rooms.length);
    home.dispose();
  });

  it('leaves no boards over the way down once it opens, with the clock stopped', () => {
    const { w, f, scene, home } = dress(false), hole = f.hole!;
    const over = () => {
      const eye = new THREE.Raycaster(new THREE.Vector3(hole.x + hole.size / 2 + 0.1, hole.yTop + 2, hole.z + hole.size / 2 + 0.1), new THREE.Vector3(0, -1, 0), 0, 2);
      scene.updateMatrixWorld(true);
      return eye.intersectObject(scene, true).length;
    };
    expect(over()).toBeGreaterThan(0);
    openHole(w, hole);
    home.rebuild('roots-door');
    expect(over()).toBe(0);
    home.dispose();
  });

  it('takes a piece away with the block that holds it', () => {
    const { w, f, scene, home } = dress(false);
    const hall = f.rooms.find(r => roomKeyOf(r) === 'roots-hall')!;
    const count = () => { let n = 0; scene.traverse(o => { if (o instanceof THREE.Mesh) n += o.geometry.index!.count; }); return n; };
    const before = count();
    w.writeBlock(w.idx(hall.x0 + 9, hall.y0, hall.z0 - 1), AIR);
    home.update(1);
    expect(count()).toBeLessThan(before);
    home.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
