import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { BOSSES } from '../src/content/bosses';
import { ROOM_TEMPLATES } from '../src/content/rooms';
import { MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { AllyHome, FOLD_SECONDS, UNFOLD_SECONDS, type AllyHomeWish } from '../src/render/ally-home';
import { ALLY_THEMES } from '../src/render/ally-home-rooms';
import { RoomDressing } from '../src/render/room-dressing';
import { createLightStore, RoomLight, SOURCES_PER_ROOM } from '../src/render/room-light';
import { carveFloor, createDungeonWorld, holeContains, planDungeon } from '../src/world/floor';

const TRIANGLES = 36000;
const pen = { fillStyle: '', globalAlpha: 1, beginPath() {}, arc() {}, fill() {} };
(globalThis as Record<string, unknown>).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) };

function arena(floor: number, seed = 12345) {
  const rr = new RunRandom(seed), dungeon = planDungeon(rr), w = createDungeonWorld(rr, dungeon);
  const f = carveFloor(w, rr, floor, dungeon.plans[floor]!, { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: ENEMY_BUDGET });
  return { w, f, room: f.rooms.find(r => r.type === 'boss')! };
}

function setup(floor: number, still = false) {
  const { w, f, room } = arena(floor), scene = new THREE.Scene(), light = new RoomLight(1e9, createLightStore()), dressing = new RoomDressing(scene, light);
  dressing.addFloor(floor, f.rooms, w);
  const opened = vi.fn(), home = new AllyHome(scene, w, light, dressing, { still: () => still, opened });
  const wish: AllyHomeWish = { room, boss: f.boss ?? 'inertia', hx: room.hx, hz: room.hz, doors: room.doors, from: { x: room.x0 + room.w / 2, y: room.y0, z: room.z0 + room.d / 2 }, keep: (x, z) => !!f.hole && holeContains(f.hole, x, z) };
  const run = (seconds: number, on: boolean) => { for (let t = 0; t < seconds; t += 1 / 60) home.update(1 / 60, on ? wish : null); };
  const build = () => { for (let i = 0; i < 2000 && !home.state?.ready; i++) home.update(0, wish); };
  return { w, f, room, scene, light, dressing, home, wish, run, build, opened };
}

describe('the home of an allied boss', () => {
  it('gives every boss a home of its own', () => {
    for (const b of BOSSES) expect(ALLY_THEMES[b.id], b.id).toBeDefined();
  });

  for (let floor = 1; floor <= 9; floor++) it(`furnishes the boss room of floor ${floor} within its budget and changes no block`, () => {
    const { w, home, build } = setup(floor), before = w.data.slice(), elements = w.elem.slice();
    build();
    const s = home.state!;
    expect(s.placed).toBeGreaterThan(4);
    expect(s.fires).toBeGreaterThan(0);
    expect(s.fires).toBeLessThanOrEqual(SOURCES_PER_ROOM);
    expect(s.triangles).toBeLessThan(TRIANGLES);
    expect(Buffer.compare(Buffer.from(w.data.buffer), Buffer.from(before.buffer))).toBe(0);
    expect(Buffer.compare(Buffer.from(w.elem.buffer), Buffer.from(elements.buffer))).toBe(0);
    home.dispose();
  });

  it('unfolds on every visit and folds away when the boss is no longer an ally', () => {
    const { home, run, build, opened, light, scene } = setup(1), sources = light.sourceCount, children = scene.children.length;
    build();
    expect(home.state!.share).toBeLessThan(0.01);
    run(UNFOLD_SECONDS / 2, true);
    expect(home.state!.share).toBeGreaterThan(0.4);
    expect(home.state!.share).toBeLessThan(0.6);
    run(UNFOLD_SECONDS, true);
    expect(home.state!.share).toBe(1);
    expect(light.sourceCount).toBeGreaterThan(sources);
    run(FOLD_SECONDS + 0.1, false);
    expect(home.state!.share).toBe(0);
    expect(light.sourceCount).toBe(sources);
    run(UNFOLD_SECONDS + 0.1, true);
    expect(home.state!.share).toBe(1);
    expect(opened).toHaveBeenCalledTimes(2);
    home.dispose();
    expect(scene.children.length).toBe(children);
    expect(light.sourceCount).toBe(sources);
    expect(light.homeRoom).toBeUndefined();
  });

  it('stands at once under reduced motion', () => {
    const { home, build, run } = setup(1, true);
    build();
    run(1 / 60, true);
    expect(home.state!.share).toBe(1);
    home.dispose();
  });

  it('covers the marks of the fight and shows a new one', () => {
    const { w, room, wish, scene, light, dressing } = setup(1);
    const cells: [number, number][] = [];
    for (let c = 0; c < room.w; c++) for (let r = 0; r < room.d; r++) if (!wish.keep(room.x0 + c + 0.5, room.z0 + r + 0.5) && w.solid(room.x0 + c, room.y0 - 1, room.z0 + r) && !w.solid(room.x0 + c, room.y0, room.z0 + r) && w.get(room.x0 + c, room.y0 - 1, room.z0 + r) !== MAT.pedestal) cells.push([c, r]);
    const at = (i: number) => w.idx(room.x0 + cells[i]![0], room.y0 - 1, room.z0 + cells[i]![1]);
    w.damaged.set(at(0), 5);
    const home = new AllyHome(scene, w, light, dressing), shown = () => { let n = 0; scene.traverse(o => { if (o instanceof THREE.Mesh && o.geometry.getAttribute('homeAnchor')) n += o.geometry.index!.count; }); return n; };
    for (let i = 0; i < 2000 && !home.state?.ready; i++) home.update(0, wish);
    home.update(1, wish);
    const whole = shown();
    w.damaged.set(at(0), 4);
    home.update(1, wish);
    expect(shown()).toBeLessThan(whole);
    home.dispose();
  });
});
