import * as THREE from 'three';
import vigil from '../content/presences/vigil';
import { vigilJoints, vigilLight, vigilMotion, vigilSpark, vigilSparkJoints, vigilSparkMotion } from '../content/presences/vigil-light';
import { buildModel } from '../entities/enemies';
import type { EnemyDef } from '../enemies/types';

export class VigilFlame {
  private readonly view;
  private readonly motion;

  constructor(private readonly root: THREE.Object3D, whole = false) {
    this.motion = whole ? vigilMotion : vigilSparkMotion;
    this.view = buildModel({ ...vigil, model: whole ? vigilLight : vigilSpark, joints: whole ? vigilJoints : vigilSparkJoints, motion: this.motion } as EnemyDef);
    root.add(this.view.group);
  }

  update(dt: number, at: { x: number; y: number; z: number; face: number }, size = 1) {
    const { group, rig } = this.view;
    group.position.set(at.x, at.y, at.z);
    group.rotation.y = at.face;
    group.scale.setScalar(Math.max(0.001, size));
    rig?.play(this.motion, { dt, state: 'move', stage: 0, move: -1, act: 0, pulse: 0, speed: 0, health: 1, flash: 0, allied: false, kin: 'peace', imagination: true }, null);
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
