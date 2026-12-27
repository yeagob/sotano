import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ENEMIES } from '../src/content/enemies';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { allyColor } from '../src/enemies/tiers';
import { frostColour } from '../src/render/frost-tint';

function count(root: THREE.Object3D) {
  let draws = 0, triangles = 0;
  root.traverse(node => {
    if (node instanceof THREE.Mesh) {
      draws++;
      triangles += (node.geometry.getIndex()?.count ?? node.geometry.getAttribute('position').count) / 3;
    }
  });
  return { draws, triangles };
}

describe('projection model art', () => {
  it('keeps the approved roster and separately animatable fixtures', () => {
    expect(ENEMIES).toHaveLength(40);
    for (const def of ENEMIES) {
      expect(def.model.length, def.id).toBeLessThanOrEqual(24);
      const full = buildModel(def, 'red', true), batch = buildModel(def, 'red', true, true);
      expect(batch.halos.length, def.id).toBe(full.halos.length);
      expect(batch.parts.get('tier')?.length, def.id).toBe(3);
      for (const key of ['armL', 'armR', 'legL', 'legR', 'tell', 'core', 'head', 'plate']) {
        expect(batch.parts.get(key)?.length, def.id).toBe(full.parts.get(key)?.length);
      }
    }
    const perfect = ENEMIES.find(def => def.id === 'perfectionism')!;
    expect(buildModel(perfect, 'black', true, true).parts.get('plate')?.length).toBe(6);
  });

  it('keeps the same silhouette and reduces submissions for the raw art', () => {
    let fullDraws = 0, batchDraws = 0, fullTriangles = 0, batchTriangles = 0;
    for (const def of ENEMIES) {
      const full = buildModel(def), batch = buildModel(def, 'black', false, true);
      const a = new THREE.Box3().setFromObject(full.group, true), b = new THREE.Box3().setFromObject(batch.group, true);
      expect(a.max.distanceTo(b.max), def.id).toBeLessThan(1e-6);
      expect(a.min.distanceTo(b.min), def.id).toBeLessThan(1e-6);
      const before = count(full.group), after = count(batch.group);
      fullDraws += before.draws; batchDraws += after.draws;
      fullTriangles += before.triangles; batchTriangles += after.triangles;
    }
    expect(fullDraws).toBeGreaterThan(500);
    expect(batchDraws).toBeLessThan(262); // one of each in the old art, no sprites, no bars
    expect(batchTriangles).toBeLessThan(fullTriangles);
  });

  it('updates both separate and packed colours for a frozen ally and restores the hostile palette', () => {
    const def = { ...ENEMIES.find(e => e.id === 'undertow')!, surface: undefined };
    const batch = buildModel(def, 'black', false, true);
    const rigid = batch.group.children.find(node => node instanceof THREE.Mesh && node.material.vertexColors) as THREE.Mesh;
    const colors = rigid.geometry.getAttribute('color');
    const before = new THREE.Color().fromBufferAttribute(colors, 0);
    const expected = new THREE.Color(allyColor(before.getHex()));
    frostColour(expected, expected);
    paintAllied(batch, true, true);
    const after = new THREE.Color().fromBufferAttribute(colors, 0);
    expect(after.r).toBeCloseTo(expected.r);
    expect(after.g).toBeCloseTo(expected.g);
    expect(after.b).toBeCloseTo(expected.b);
    paintAllied(batch, false, false);
    expect(new THREE.Color().fromBufferAttribute(colors, 0)).toEqual(before);
  });
});
