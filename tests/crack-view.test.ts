import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { MAT, AIR, mat } from '../src/content/materials';
import { VoxelWorld } from '../src/world/world';
import { Mountains } from '../src/world/mountains';
import { RunRandom } from '../src/core/rng';
import { CRACK_RENDER_ORDER, CrackView, HoleMarks } from '../src/render/debris-view';

vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0,
  getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) });

describe('block damage crack rendering', () => {
  it('renders partially damaged outside terrain and inside blocks, and clears on replacement', () => {
    const w = new VoxelWorld(48, 48, 48);
    w.terrain = new Mountains(new RunRandom(42).fork('mountains'), 24, 24, 30, w);
    const scene = new THREE.Scene(), view = new CrackView(scene);
    const inside = [5, 28, 7] as const, outside = [-1, 28, 7] as const;
    w.set(...inside, MAT.stone);
    w.set(...outside, MAT.stone);
    expect(w.get(...outside)).toBe(MAT.stone);
    expect(w.coords(w.damageKey(...outside))).toEqual([...outside]);
    expect(w.getAt(w.damageKey(...outside))).toBe(MAT.stone);
    w.damaged.set(w.damageKey(...outside), mat(MAT.stone).hp * .7);
    w.damaged.set(w.damageKey(...inside), mat(MAT.stone).hp * .4);
    expect(() => view.update(w)).not.toThrow();
    const layers = scene.children as THREE.InstancedMesh[];
    expect(layers.reduce((n, l) => n + l.count, 0)).toBe(2);
    const stage = layers[1]; const matrix = new THREE.Matrix4();
    stage.getMatrixAt(0, matrix);
    expect(new THREE.Vector3().setFromMatrixPosition(matrix).toArray()).toEqual([-.5, 28.5, 7.5]);
    w.set(...outside, AIR); w.set(...inside, AIR); view.update(w);
    expect(layers.reduce((n, l) => n + l.count, 0)).toBe(0);
  });

  it('draws no crack on the blocks a hidden predicate names (issue #1000), and their damage stays', () => {
    const w = new VoxelWorld(48, 48, 48);
    const scene = new THREE.Scene(), view = new CrackView(scene);
    const hidden = w.idx(5, 28, 7), shown = w.idx(6, 28, 7);
    w.set(5, 28, 7, MAT.stone); w.set(6, 28, 7, MAT.stone);
    w.damaged.set(hidden, mat(MAT.stone).hp * .4);
    w.damaged.set(shown, mat(MAT.stone).hp * .4);
    view.update(w, i => i === hidden);
    const layers = scene.children as THREE.InstancedMesh[];
    expect(layers.reduce((n, l) => n + l.count, 0)).toBe(1);
    expect(w.damaged.get(hidden)).toBeCloseTo(mat(MAT.stone).hp * .4);
  });

  it('hides only the boss-hole marks on the seal (issue #1000): a player\'s crack on the seal is drawn, damage stays', () => {
    const w = new VoxelWorld(48, 48, 48);
    const scene = new THREE.Scene(), view = new CrackView(scene), marks = new HoleMarks();
    const max = mat(MAT.stone).hp;
    const boss = w.idx(5, 28, 7), player = w.idx(6, 28, 7), square = w.idx(7, 28, 7);
    w.set(5, 28, 7, MAT.stone); w.set(6, 28, 7, MAT.stone); w.set(7, 28, 7, MAT.stone);
    // the boss's fall stages a crack on the circular seal, the player hits another seal block, and a square hole's stage
    w.damaged.set(boss, max * .4); marks.stage(boss, max, max * .4, true);
    w.damaged.set(player, max * .4); marks.playerWrote(player);
    w.damaged.set(square, max * .4); marks.stage(square, max, max * .4, false);
    view.update(w, i => marks.has(i));
    const layers = scene.children as THREE.InstancedMesh[];
    // the player's seal crack and the square hole's crack are drawn; the boss's seal mark is not
    expect(layers.reduce((n, l) => n + l.count, 0)).toBe(2);
    expect(marks.has(boss)).toBe(true);
    expect(marks.has(player)).toBe(false);
    expect(w.damaged.get(boss)).toBeCloseTo(max * .4);
    expect(w.damaged.get(player)).toBeCloseTo(max * .4);
  });

  it('a player\'s hit on a boss-marked seal block takes the mark away, so its crack shows', () => {
    const w = new VoxelWorld(48, 48, 48);
    const scene = new THREE.Scene(), view = new CrackView(scene), marks = new HoleMarks();
    const max = mat(MAT.stone).hp, boss = w.idx(5, 28, 7);
    w.set(5, 28, 7, MAT.stone);
    w.damaged.set(boss, max * .4); marks.stage(boss, max, max * .4, true);
    marks.playerWrote(boss);
    view.update(w, i => marks.has(i));
    const layers = scene.children as THREE.InstancedMesh[];
    expect(layers.reduce((n, l) => n + l.count, 0)).toBe(1);
  });

  it('keeps a boss mark on a seal while the hole stays shut (issue #1000): repeated stages at the clamped value leave it', () => {
    const w = new VoxelWorld(48, 48, 48);
    const scene = new THREE.Scene(), view = new CrackView(scene), marks = new HoleMarks();
    const max = mat(MAT.stone).hp, boss = w.idx(5, 28, 7), x = max * .4;
    w.set(5, 28, 7, MAT.stone);
    w.damaged.set(boss, x); marks.stage(boss, max, x, true);
    expect(marks.has(boss)).toBe(true);
    // the boss is defeated and the hole stays shut: every frame stages the same clamped value (before == after)
    for (let frame = 0; frame < 5; frame++) marks.stage(boss, x, x, true);
    expect(marks.has(boss)).toBe(true);
    view.update(w, i => marks.has(i));
    const layers = scene.children as THREE.InstancedMesh[];
    expect(layers.reduce((n, l) => n + l.count, 0)).toBe(0);
    expect(w.damaged.get(boss)).toBeCloseTo(x);
  });

  it('a seal block the boss never lowers is never marked, however often it is staged at its own value', () => {
    const w = new VoxelWorld(48, 48, 48);
    const marks = new HoleMarks();
    const max = mat(MAT.stone).hp, i = w.idx(5, 28, 7), x = max * .4;
    for (let frame = 0; frame < 5; frame++) marks.stage(i, x, x, true);
    expect(marks.has(i)).toBe(false);
  });

  it('draws the cracks before every see-through thing in front of them, the holograms of the Roots too', () => {
    const scene = new THREE.Scene();
    new CrackView(scene);
    const layers = scene.children as THREE.InstancedMesh[];
    expect(layers.length).toBeGreaterThan(0);
    // a hologram's halo and beam draw at -1 and its sheet at 0 (render/panel-holo.ts)
    expect(CRACK_RENDER_ORDER).toBeLessThan(-1);
    for (const l of layers) expect(l.renderOrder).toBe(CRACK_RENDER_ORDER);
  });

  it('inverts outside keys across each boundary without colliding with array indexes', () => {
    const w = new VoxelWorld(48, 48, 48);
    for (const [x, y, z] of [[-1, 30, -1], [49, 30, 7], [7, 30, 49], [-640, 42, 700]]) {
      const key = w.damageKey(x, y, z);
      expect(key).toBeLessThan(0);
      expect(w.coords(key)).toEqual([x, y, z]);
    }
  });
});
