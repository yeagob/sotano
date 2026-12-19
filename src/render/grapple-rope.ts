// The rope and the hook of Tender la mano (Lend a Hand, issue #1076, docs/design/not-built/practices/LEND-A-HAND.md).
// PROVISIONAL ART: it has not passed the gallery gate (sotano-art). A thin copper strand from the right hand to the anchor,
// and a small bone-grey hook bitten into the block's face. Unlit (MeshBasicMaterial), palette tokens only, nothing blinks.
// The rope's state is src/physics/grapple.ts; this only draws what the player's Grapple holds.

import * as THREE from 'three';
import { pal } from '../content/palette';
import type { Rope } from '../physics/grapple';

/** The rope's thickness, in blocks (a strand, readable at 14 blocks, never a beam). */
const ROPE_R = 0.03;
/** The hook's size, in blocks. */
const HOOK_R = 0.12;

const UP = new THREE.Vector3(0, 1, 0);

export class GrappleRopeView {
  private readonly rope: THREE.Mesh;
  private readonly hook: THREE.Mesh;
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();

  constructor(private readonly scene: THREE.Scene) {
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(ROPE_R, ROPE_R, 1, 5, 1, true), new THREE.MeshBasicMaterial({ color: pal('copper.base') }));
    this.hook = new THREE.Mesh(new THREE.OctahedronGeometry(HOOK_R, 0), new THREE.MeshBasicMaterial({ color: pal('bone.dim') }));
    this.rope.visible = this.hook.visible = false;
    this.rope.frustumCulled = false;
    scene.add(this.rope, this.hook);
  }

  /** Draws the rope from `hand` (world point) to the rope's anchor, or hides it with no rope. */
  update(rope: Rope | null, hand: { x: number; y: number; z: number }) {
    const on = !!rope;
    this.rope.visible = this.hook.visible = on;
    if (!rope) return;
    this.a.set(hand.x, hand.y, hand.z);
    this.b.set(rope.ax, rope.ay, rope.az);
    const d = this.a.distanceTo(this.b);
    this.rope.position.copy(this.a).add(this.b).multiplyScalar(0.5);
    this.rope.scale.set(1, Math.max(1e-3, d), 1);
    if (d > 1e-4) this.rope.quaternion.setFromUnitVectors(UP, this.b.clone().sub(this.a).normalize());
    this.hook.position.copy(this.b);
  }

  dispose() {
    this.scene.remove(this.rope, this.hook);
    for (const m of [this.rope, this.hook]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
  }
}
