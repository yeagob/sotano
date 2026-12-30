import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Chests, OPEN_TIME } from '../src/entities/chests';
import { buildChest, disposeChest, type ChestModel } from '../src/render/chest-model';

const flags = vi.hoisted(() => ({ qualityBatches: false }));
vi.mock('../src/render/quality-flags', () => flags);

// The chest's plank textures and glows need a canvas; the test only reads mesh geometry.
(globalThis as { document?: unknown }).document ??= {
  createElement: () => ({
    width: 0, height: 0,
    getContext: () => new Proxy({}, { get: (_t, p) => (p === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }),
  }),
};

function rigidMeshes(model: ChestModel) {
  return [
    ...model.root.children[0]!.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh),
    ...model.lid.children[0]!.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh),
  ];
}

function draws(meshes: readonly THREE.Mesh[]) {
  return meshes.reduce((n, m) => n + (Array.isArray(m.material) ? m.geometry.groups.length : 1), 0);
}

/** Compare every triangle with its material, UVs, winding and normals in the final model pose. */
function surfaces(model: ChestModel) {
  model.root.updateMatrixWorld(true);
  const a: { key: string; coords: number[] }[] = [];
  const n = new THREE.Vector3(), p = new THREE.Vector3(), normalToWorld = new THREE.Matrix3();
  // Bucket only for correspondence; the actual floats are checked separately below.
  const canonical = (values: number[]) => values.map(v => Math.round(v * 1e4 + .123)).join(',');
  for (const mesh of rigidMeshes(model)) {
    const { index, groups, attributes } = mesh.geometry;
    const pos = attributes.position!, norm = attributes.normal!, uv = attributes.uv!;
    normalToWorld.getNormalMatrix(mesh.matrixWorld);
    const record = (material: THREE.Material, start: number, count: number) => {
      for (let i = start; i < start + count; i += 3) {
        const verts = [i, i + 1, i + 2].map(j => {
          const v = index ? index.getX(j) : j;
          p.set(pos.getX(v), pos.getY(v), pos.getZ(v)).applyMatrix4(mesh.matrixWorld);
          n.set(norm.getX(v), norm.getY(v), norm.getZ(v)).applyNormalMatrix(normalToWorld);
          return [p.x, p.y, p.z, n.x, n.y, n.z, uv.getX(v), uv.getY(v)];
        });
        const coords = verts.flat();
        a.push({ key: material.uuid + ':' + canonical(coords), coords });
      }
    };
    if (Array.isArray(mesh.material)) {
      for (const g of groups) record(mesh.material[g.materialIndex!]!, g.start, g.count);
    } else {
      record(mesh.material, 0, index?.count ?? pos.count);
    }
  }
  return a.sort((one, two) => one.key.localeCompare(two.key));
}

describe('Diamond Castle chest batches', () => {
  for (const keys of [0, 1, 2, 3]) for (const practice of [false, true]) {
    it('keeps every opaque triangle and material through the lid swing (' + keys + ', ' + practice + ')', () => {
      const old = buildChest({ keys, practice });
      const batched = buildChest({ keys, practice, batchShell: true });
      expect(draws(rigidMeshes(batched))).toBeLessThan(draws(rigidMeshes(old)) / 3);
      expect(batched.lid.position.toArray()).toEqual(old.lid.position.toArray());
      expect(batched.keyholes).toHaveLength(keys);
      expect(batched.lock?.children.length).toBe(old.lock?.children.length);
      expect(batched.inner.children.length).toBe(old.inner.children.length);
      expect(batched.inner.visible).toBe(false);
      for (const angle of [0, -.5, -1.9]) {
        old.lid.rotation.x = batched.lid.rotation.x = angle;
        const before = surfaces(old), after = surfaces(batched);
        expect(after.map(plane => plane.key)).toEqual(before.map(plane => plane.key));
        let maxDiff = 0;
        for (let i = 0; i < before.length; i++) {
          const a = before[i]!.coords, b = after[i]!.coords;
          for (let j = 0; j < a.length; j++) maxDiff = Math.max(maxDiff, Math.abs(a[j]! - b[j]!));
        }
        expect(maxDiff).toBeLessThan(1e-6);
      }
      disposeChest(old);
      disposeChest(batched);
    });
  }

  it.each([false, true])('keeps castle batches and only extends batching under parity=%s', parity => {
    flags.qualityBatches = parity;
    const scene = new THREE.Scene();
    const chests = new Chests(scene);
    const spec = { x: 1, y: 1, z: 1, keys: 1 as const, item: null, room: -1 };
    const diamond = chests.add({ ...spec, outerId: 'desert:gallery-0' }, Math.PI / 2);
    const diamond2 = chests.add({ ...spec, keys: 3, outerId: 'desert:outer-0' }, 0, true);
    const ice = chests.add({ ...spec, outerId: 'ice:test' }, 0);
    const dungeon = chests.add(spec, 0);
    const guarded = chests.add({ ...spec, keys: 0, guard: true, item: 'kaizen' }, 0);
    expect(draws(rigidMeshes(ice.model))).toBe(parity ? 7 : 53);
    expect(draws(rigidMeshes(dungeon.model))).toBe(parity ? 7 : 53);
    expect(guarded.holes).toHaveLength(1);
    expect(draws(rigidMeshes(guarded.model))).toBe(parity ? 8 : 55);
    if (parity) {
      expect(rigidMeshes(ice.model)[0]!.geometry).toBe(rigidMeshes(diamond.model)[0]!.geometry);
      expect(dungeon.holes[0]!.mat).not.toBe(diamond.holes[0]!.mat);
    }
    expect(draws(rigidMeshes(diamond.model))).toBe(7);
    expect(rigidMeshes(diamond2.model)[0]!.geometry).toBe(rigidMeshes(diamond.model)[0]!.geometry);
    expect(diamond.model.root.rotation.y).toBeCloseTo(Math.PI / 2);
    const unlit = diamond.holes[0]!.mat.color.clone();
    chests.update(.29, 0);
    expect(diamond.holes[0]!.mat.color.equals(unlit)).toBe(true);
    chests.update(.14, 1);
    expect(diamond.holes[0]!.mat.color.equals(unlit)).toBe(false);
    expect(chests.open(diamond)).toBe(chests.open(diamond2));
    chests.update(OPEN_TIME + .4, 0);
    expect(diamond.model.lid.rotation.x).toBeCloseTo(-1.9);
    expect(diamond2.model.lid.rotation.x).toBeCloseTo(-.5);
    expect(diamond.model.lock?.visible).toBe(false);
    expect(diamond.model.inner.visible).toBe(true);
    let disposed = false;
    const shared = rigidMeshes(diamond.model)[0]!.geometry;
    shared.addEventListener('dispose', () => { disposed = true; });
    chests.remove(diamond);
    expect(diamond.model.root.parent).toBeNull();
    expect(rigidMeshes(diamond2.model)[0]!.geometry).toBe(shared);
    expect(disposed).toBe(false);
    chests.remove(guarded);
    chests.remove(dungeon);
    chests.remove(ice);
    chests.remove(diamond2);
  });
});
