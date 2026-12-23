import * as THREE from 'three';
import { CRYSTAL_COUNT, type CrystalPose } from '../combat/freeze-crystals';
import { pal } from '../content/palette';

/** Three small faceted crystals are world meshes: visible in flight, occluded by terrain, never tied to a HUD icon. */
export class FreezeCrystalView {
  private readonly stones: THREE.Mesh[];
  constructor(scene: THREE.Scene) {
    const geo = new THREE.OctahedronGeometry(0.13);
    const material = new THREE.MeshBasicMaterial({ color: pal('el.water.foam') });
    this.stones = Array.from({ length: CRYSTAL_COUNT }, () => {
      const mesh = new THREE.Mesh(geo, material);
      mesh.scale.y = 1.65;
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    });
  }

  update(points: readonly CrystalPose[], time: number) {
    for (const [i, mesh] of this.stones.entries()) {
      const p = points[i];
      mesh.visible = !!p;
      if (!p) continue;
      mesh.position.set(p.x, p.y, p.z);
      mesh.rotation.set(p.orbiting ? time * 0.75 : time * 2, time * 2 + i, 0.3);
    }
  }

  clear() { this.update([], 0); }
}
