import * as THREE from 'three';
import vigil from '../content/presences/vigil';
import { vigilMotion } from '../content/presences/vigil-light';
import { buildModel } from '../entities/enemies';

export class VigilFlame {
  private readonly view = buildModel(vigil);

  constructor(private readonly root: THREE.Object3D) { root.add(this.view.group); }

  update(dt: number, at: { x: number; y: number; z: number; face: number }, size = 1) {
    const { group, rig } = this.view;
    group.position.set(at.x, at.y, at.z);
    group.rotation.y = at.face;
    group.scale.setScalar(Math.max(0.001, size));
    rig?.play(vigilMotion, { dt, state: 'move', stage: 0, move: -1, act: 0, pulse: 0, speed: 0, health: 1, flash: 0, allied: false, kin: 'peace', imagination: true }, null);
  }

  dispose() {
    this.root.remove(this.view.group);
    this.view.group.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
  }
}
