import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { MAT, AIR, mat } from '../src/content/materials';
import { VoxelWorld } from '../src/world/world';
import { Mountains } from '../src/world/mountains';
import { RunRandom } from '../src/core/rng';
import { CrackView } from '../src/render/debris-view';
import { Tablets } from '../src/render/tablets';
import { SHEET_RENDER_ORDER } from '../src/render/panel-holo';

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

  it('draws a wall panel before the crack layers and writes its depth, so a crack behind the sign stays hidden (#567)', () => {
    const scene = new THREE.Scene();
    new Tablets(scene).mountRoom('roots-hall', 0, 0, 0);
    new CrackView(scene);
    const group = scene.children.find((c): c is THREE.Group => c instanceof THREE.Group)!;
    const sheets = group.children as THREE.Mesh[];
    const layers = scene.children.filter((c): c is THREE.InstancedMesh => c instanceof THREE.InstancedMesh);
    expect(sheets.length).toBe(2);
    expect(layers.length).toBeGreaterThan(0);
    for (const sheet of sheets) {
      expect(sheet.renderOrder).toBe(SHEET_RENDER_ORDER);
      expect((sheet.material as THREE.Material).depthWrite).toBe(true);
      for (const layer of layers) {
        expect(layer.renderOrder).toBeGreaterThan(sheet.renderOrder);
        expect((layer.material as THREE.Material).depthWrite).toBe(false);
      }
      // the sheet's halo and beam are transparent and drawn before the sheet, so its depth never hides them
      sheet.traverse(o => {
        const material = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (o === sheet || !material?.transparent) return;
        expect(o.renderOrder).toBeLessThan(sheet.renderOrder);
      });
    }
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
