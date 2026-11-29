// Releasing a realm that is not current (docs/architecture/REALMS.md; owner, 2026-11-28: only the current realm stays
// loaded). The run keeps the realm's state as data (its voxels, its pickups and projections, its deities), and lets go of
// everything that only shows it: the chunk meshes are destroyed (they are built again from the voxels), and every other
// geometry, material and texture under the realm's root is disposed, which frees what the GPU holds for it. three.js
// uploads a disposed object again the next time it is drawn, so the realm comes back as it was when it is current again.

import type * as THREE from 'three';

/** What a realm set needs for release and restore: its root and its chunk renderer. */
export interface Releasable {
  root: THREE.Object3D;
  chunks: { releaseMeshes(): void; remeshAll(): void };
}

/** Every geometry, material and texture under `root`, once each. */
export function gpuResources(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.geometry) geometries.add(m.geometry);
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    for (const mat of mats) {
      materials.add(mat);
      for (const v of Object.values(mat)) if (v && (v as THREE.Texture).isTexture) textures.add(v as THREE.Texture);
    }
  });
  return { geometries, materials, textures };
}

/** Lets a realm that is no longer current go: chunk meshes destroyed, everything else under its root freed on the GPU. */
export function releaseRealm(set: Releasable) {
  set.chunks.releaseMeshes();
  const { geometries, materials, textures } = gpuResources(set.root);
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
  for (const t of textures) t.dispose();
  set.root.visible = false;
}

/** Makes a released realm current again: its chunks mesh again (the gate or the spinner waits for them). */
export function restoreRealm(set: Releasable) {
  set.chunks.remeshAll();
  set.root.visible = true;
}
