// The rope and the hook of Tender la mano (Lend a Hand, issue #1076, docs/design/not-built/practices/LEND-A-HAND.md).
// PROVISIONAL ART: it has not passed the gallery gate (sotano-art). A thin copper strand from the right hand to the anchor,
// and a small bone-grey hook bitten into the block's face. Unlit (MeshBasicMaterial), palette tokens only, nothing blinks.
// The rope's state is src/physics/grapple.ts; this only draws what the player's Grapple holds.

import * as THREE from 'three';
import { pal } from '../content/palette';
import { ROPE_MIN, TIE_Y, type Rope } from '../physics/grapple';

/** The rope's thickness, in blocks (a strand, readable at 14 blocks, never a beam). */
const ROPE_R = 0.03;
/** The hook's size, in blocks. */
const HOOK_R = 0.12;
/** At full reel, leave only a small strand against the hook. Blend over a fraction of a block. */
const STUB_LENGTH = 0.16;
const REEL_BLEND = 0.35;
type Point = { x: number; y: number; z: number };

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

  /** Draws the right-hand strand, with `feet` locating the physical tie independently of the camera. */
  update(rope: Rope | null, hand: Point, feet: Point, preview: Point | null = null) {
    this.hook.visible = !!rope || !!preview;
    if (!rope && !preview) { this.rope.visible = false; return; }
    this.a.set(hand.x, hand.y, hand.z);
    if (rope) this.b.set(rope.ax, rope.ay, rope.az);
    else this.b.set(preview!.x, preview!.y, preview!.z);
    const d = this.a.distanceTo(this.b);
    this.hook.position.copy(this.b);
    this.rope.visible = d > 1e-4;
    if (!this.rope.visible) return;

    // Requested length can hit its floor before the body reaches the anchor. Keep the
    // full strand until *both* are close, smoothly leaving the short end at the hook.
    const tieDistance = Math.hypot(feet.x - this.b.x, feet.y + TIE_Y - this.b.y, feet.z - this.b.z);
    const full = rope ? THREE.MathUtils.smoothstep(Math.max(rope.length, tieDistance), ROPE_MIN, ROPE_MIN + REEL_BLEND) : 1;
    const drawn = THREE.MathUtils.lerp(Math.min(d, STUB_LENGTH), d, full);
    const towardAnchor = this.a.subVectors(this.b, this.a).multiplyScalar(1 / d);
    this.rope.position.copy(this.b).addScaledVector(towardAnchor, -drawn * 0.5);
    this.rope.scale.set(1, drawn, 1);
    this.rope.quaternion.setFromUnitVectors(UP, towardAnchor);
  }

  dispose() {
    this.scene.remove(this.rope, this.hook);
    for (const m of [this.rope, this.hook]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
  }
}
