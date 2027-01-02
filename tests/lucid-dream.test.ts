// Lucid Dream (docs/design/built/practices/MIRACLES.md, miracle #122). The pure rules (game/phase.ts): the numbers and the
// rescue that ends a phase inside a block. The item's pickup hook runs through the real bus and inventory with a
// stand-in host. The flight and the game's own rules have their own files. Random positions use a fixed seed.

import { describe, expect, it } from 'vitest';
import luciddream from '../src/content/items/luciddream';
import { ITEM_BY_ID } from '../src/content/items';
import { validateItem } from '../src/items/validate';
import { isHandedOut } from '../src/items/pool';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { lucidExtension, RESCUE_RADIUS, rescueSpot } from '../src/game/phase';
import { boxHits } from '../src/physics/voxel-collide';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { ROOM_TEMPLATES } from '../src/content/rooms';
import { EL_LAVA, EL_WATER, elemKind } from '../src/content/elements';
import { RunRandom } from '../src/core/rng';
import { carveFloor, createDungeonWorld, planDungeon } from '../src/world/floor';

/** A seeded generator, so the random cases are the same every run. */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/** The world's box in these tests: 20 × 10 × 20 cells. Outside it everything is solid. */
const W = { x0: 0, y0: 0, z0: 0, x1: 19, y1: 9, z1: 19 };
const inW = (x: number, y: number, z: number) => x >= W.x0 && x <= W.x1 && y >= W.y0 && y <= W.y1 && z >= W.z0 && z <= W.z1;

describe('Lucid Dream is a three-second miracle that lets the body fly through every block', () => {
  it('is a valid quality-3 Miracles practice, gated by the Sun unlock', () => {
    expect(validateItem(luciddream)).toEqual([]);
    expect(ITEM_BY_ID.get('luciddream')).toBe(luciddream);
    expect(luciddream.pools).toEqual({ unlock: 1 });
    expect(isHandedOut(luciddream)).toBe(true);
    expect(luciddream.tags).toEqual(expect.arrayContaining(['milagros', 'miracle']));
    expect(luciddream.quality).toBe(3);
  });

  it('its effect states the numbers, and its name, effect and teaching exist in both languages with the same numbers', () => {
    expect(luciddream.effect).toContain('3 seconds');
    expect(luciddream.effect).toContain('2 more seconds');
    const es = (ES.content.items as Record<string, { name: string; effect: string }>).luciddream;
    expect(es.name).toBeTruthy();
    expect(es.effect).toContain('3 s');
    expect(es.effect).toContain('2 s');
    expect((EN.messages as Record<string, string>)['teach.luciddream.quote']).toBeTruthy();
    expect((ES.messages as Record<string, string>)['teach.luciddream.quote']).toBeTruthy();
    expect((EN.messages as Record<string, string>)['teach.luciddream.lesson']).toBeTruthy();
    expect((ES.messages as Record<string, string>)['teach.luciddream.lesson']).toBeTruthy();
    expect((EN.messages as Record<string, string>)['hud.phase.left']).toBeTruthy();
    expect((ES.messages as Record<string, string>)['hud.phase.left']).toBeTruthy();
  });

  it('adds two seconds per extra copy and linked key, without a cap', () => {
    expect([0, 1, 2, 8].map(n => lucidExtension(1, n))).toEqual([3, 5, 7, 19]);
    expect([0, 1, 2].map(n => lucidExtension(2, n))).toEqual([5, 7, 9]);
  });

  it('the rescue ends in a free cell of the world from 400 seeded random positions inside blocks', () => {
    const rnd = lcg(122);
    for (let n = 0; n < 400; n++) {
      const blocks = new Set<string>();
      for (let z = W.z0; z <= W.z1; z++) for (let x = W.x0; x <= W.x1; x++) for (let y = W.y0; y <= W.y1; y++) {
        if (rnd() < 0.35) blocks.add(`${x},${y},${z}`);
      }
      const solid = (x: number, y: number, z: number) => !inW(x, y, z) || blocks.has(`${x},${y},${z}`);
      const feet = { x: rnd() * 20, y: rnd() * 10, z: rnd() * 20 };
      const at = rescueSpot(solid, feet, 0.3, 1.8, 6);
      if (!at) throw new Error(`no free spot at case ${n}`);
      expect(inW(Math.floor(at.x), Math.floor(at.y), Math.floor(at.z))).toBe(true);
      expect(boxHits(solid, at.x, at.y, at.z, 0.3, 1.8)).toBe(false);
    }
  });

  it('the rescue picks the nearest free spot (checked against a brute-force search of the same cube)', () => {
    const rnd = lcg(7), R = 6;
    for (let n = 0; n < 60; n++) {
      const blocks = new Set<string>();
      for (let z = 0; z < 14; z++) for (let x = 0; x < 14; x++) for (let y = 0; y < 8; y++) {
        if (rnd() < 0.3) blocks.add(`${x},${y},${z}`);
      }
      const solid = (x: number, y: number, z: number) => !inW(x, y, z) || blocks.has(`${x},${y},${z}`);
      const feet = { x: 2 + rnd() * 10, y: rnd() * 6, z: 2 + rnd() * 10 };
      const at = rescueSpot(solid, feet, 0.3, 1.8, R);
      expect(at).not.toBeNull();
      // the score of a standing cell (cx, cy, cz): its centre's distance to the feet, plus a penalty without ground
      const score = (cx: number, cy: number, cz: number) => {
        const ground = solid(cx, cy - 1, cz);
        return (cx + 0.5 - feet.x) ** 2 + (cy - feet.y) ** 2 + (cz + 0.5 - feet.z) ** 2 + (ground ? 0 : 16);
      };
      const fx = Math.floor(feet.x), fy = Math.floor(feet.y), fz = Math.floor(feet.z);
      let best = Infinity;
      for (let z = fz - R; z <= fz + R; z++) for (let y = fy - R; y <= fy + R; y++) for (let x = fx - R; x <= fx + R; x++) {
        if (boxHits(solid, x + 0.5, y, z + 0.5, 0.3, 1.8)) continue;
        best = Math.min(best, score(x, y, z));
      }
      expect(score(Math.floor(at!.x), at!.y, Math.floor(at!.z))).toBeCloseTo(best, 9);
    }
  });

  it('a body deep in rock is taken to the air it can reach within the radius, and nothing is found beyond it', () => {
    const air = new Set(['30,5,5', '30,6,5', '30,7,5']);
    const solid = (x: number, y: number, z: number) => !air.has(`${x},${y},${z}`);
    const at = rescueSpot(solid, { x: 5.5, y: 5, z: 5.5 }, 0.3, 1.8);
    expect(at).toEqual({ x: 30.5, y: 5, z: 5.5 });
    expect(rescueSpot(solid, { x: 5.5, y: 5, z: 5.5 }, 0.3, 1.8, 10)).toBeNull();
    expect(RESCUE_RADIUS).toBeGreaterThanOrEqual(25);
  });

  it('the rescue skips free cells under liquid and cells that drop into it', () => {
    const solid = (x: number, y: number, z: number) => y < 0 || (x < 10 && y < 4) || z !== 5 || x > 20;
    const liquid = (x: number, y: number, z: number) => z === 5 && x >= 10 && x <= 14 && y >= 0 && y < 2;
    const feet = { x: 9.5, y: 0, z: 5.5 };
    const before = rescueSpot(solid, feet, 0.3, 1.8)!;
    expect(liquid(Math.floor(before.x), before.y, 5)).toBe(true);
    expect(rescueSpot(solid, feet, 0.3, 1.8, RESCUE_RADIUS, liquid)).toEqual({ x: 9.5, y: 4, z: 5.5 });
    expect(rescueSpot(solid, feet, 0.3, 1.8, 2, liquid)).toBeNull();
  });

  it('on a real floor 9, a flight that ends under the rooms never leads into the lava sea', () => {
    const rr = new RunRandom(7), dungeon = planDungeon(rr), w = createDungeonWorld(rr, dungeon);
    const f = carveFloor(w, rr, 9, dungeon.plans[9]!, { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: ENEMY_BUDGET });
    const solid = (x: number, y: number, z: number) => !w.inside(x, y, z) || w.solid(x, y, z);
    const liquid = (x: number, y: number, z: number) => [EL_WATER, EL_LAVA].includes(elemKind(w.elemAt(x, y, z)));
    const wet = (at: { x: number; y: number; z: number } | null) => !at || [0, 1].some(d => liquid(Math.floor(at.x), at.y + d, Math.floor(at.z)));
    let before = 0, after = 0;
    for (const r of f.rooms) for (let x = r.x0; x < r.x0 + r.w; x += 3) for (let z = r.z0; z < r.z0 + r.d; z += 3) {
      const feet = { x: x + 0.5, y: r.y0 - 3, z: z + 0.5 };
      if (!boxHits(solid, feet.x, feet.y, feet.z, 0.3, 1.8)) continue;
      if (wet(rescueSpot(solid, feet))) before++;
      if (wet(rescueSpot(solid, feet, 0.3, 1.8, RESCUE_RADIUS, liquid))) after++;
    }
    expect(before).toBeGreaterThan(0);
    expect(after).toBe(0);
  });
});
