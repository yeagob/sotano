// The great worm as the player sees it (issue #354, docs/design/built/levels/worm-desert/WORM.md): its shape is the
// data of worm-model.ts. Each segment is a plate (a box a block shorter than the spacing) and a narrower joint behind
// it, so no two faces of the worm ever share a plane (coplanar faces flicker). The head is copper, and its front is a
// great square mouth: a lip framing a dark recessed opening, with sharp teeth all round it. Unlit and baked (a lighter
// top, darker flanks and belly, ART-GUIDE §2). A drawn body: it never writes a block itself; what it digs, it digs
// through the falling sand's queue (worm-desert/README.md).

import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';
import { WORM, type SandWorm } from '../entities/sand-worm';
import {
  BODY, GAP, HEAD, JOINT, JOINT_INSET, JOINT_TOKEN, LIP, MOUTH_HALF, MOUTH_RECESS, MOUTH_TOKEN, PLATE_DRAWN, plateScale,
  TOOTH_TOKEN, mouthTeeth, jawShut, MARKER_BORDER, MARKER_FILL, MARKER_RING, MARKER_DOT, MARKER_LIFT, MARKER_PULSE_HZ,
} from './worm-model';
import { blastRedden, wormCalmShade } from '../game/worm-feedback';

const hex = (t: PalToken) => '#' + pal(t).toString(16).padStart(6, '0');
const basic = (t: PalToken) => new THREE.MeshBasicMaterial({ color: pal(t) });
/** BoxGeometry's groups: +x, -x, +y, -y, +z, -z (x runs along the spine, +x toward the head). */
const faces = (c: { top: PalToken; flank: PalToken; belly: PalToken }) => {
  const side = basic(c.flank);
  return [side, side, basic(c.top), basic(c.belly), side, side];
};

export class WormView {
  private readonly group = new THREE.Group();
  private readonly segs: THREE.Group[] = [];
  private readonly joints: THREE.MeshBasicMaterial;
  /** The joints' and the head top's calm colour now (#RRGGBB), or null for their own colour. */
  private shade: string | null = null;
  private headKey = '';
  /** The head's top face (and its lip's): it takes the calm's colour too, under the rider's eyes (#648). */
  private readonly headTop: THREE.MeshBasicMaterial;
  /** The head's flanks and belly: with its top, reddened by each swallowed blast (#648). */
  private readonly headFlank: THREE.MeshBasicMaterial;
  private readonly headBelly: THREE.MeshBasicMaterial;
  private readonly upperJaw = new THREE.Group();
  private readonly lowerJaw = new THREE.Group();
  /** The cobra's ground marker: a dark border, the warning ring, and a dot at its centre once it locks. */
  private readonly marker = new THREE.Group();
  private readonly markerFill: THREE.MeshBasicMaterial;
  private readonly markerDot: THREE.Mesh;
  private clock = 0;

  constructor(root: THREE.Object3D) {
    const R = WORM.radius, L = PLATE_DRAWN;
    const body = new THREE.BoxGeometry(L, 2 * R, 2 * R);
    const bodyMats = faces(BODY), headMats = faces(HEAD);
    this.headTop = headMats[2] as THREE.MeshBasicMaterial;
    this.headFlank = headMats[0] as THREE.MeshBasicMaterial;
    this.headBelly = headMats[3] as THREE.MeshBasicMaterial;
    this.joints = basic(JOINT_TOKEN);
    // the joint fills the block between two plates, inset on every side, and touches neither plate
    const joint = new THREE.BoxGeometry(JOINT - 2 * GAP, 2 * (R - JOINT_INSET), 2 * (R - JOINT_INSET));
    for (let k = 0; k < WORM.segments; k++) {
      const g = new THREE.Group();
      if (k === 0) this.buildHead(g, headMats);
      else g.add(new THREE.Mesh(body, bodyMats));
      if (k < WORM.segments - 1) {
        const j = new THREE.Mesh(joint, this.joints);
        j.position.x = -L / 2 - JOINT / 2;
        g.add(j);
      }
      g.scale.set(...plateScale(k));
      g.visible = false;
      this.segs.push(g);
      this.group.add(g);
    }
    // the marker is built at radius 1 and scaled to the crush's radius; it lies flat on the sand
    const flat = (geo: THREE.BufferGeometry, mat: THREE.Material) => { const mesh = new THREE.Mesh(geo, mat); mesh.rotation.x = -Math.PI / 2; return mesh; };
    const border = new THREE.MeshBasicMaterial({ color: pal(MARKER_BORDER), side: THREE.DoubleSide });
    this.markerFill = new THREE.MeshBasicMaterial({ color: pal(MARKER_FILL), side: THREE.DoubleSide, transparent: true });
    const [inner, outer, edge] = MARKER_RING;
    this.marker.add(flat(new THREE.RingGeometry(inner - edge, outer + edge, 48), border));
    const fill = flat(new THREE.RingGeometry(inner, outer, 48), this.markerFill);
    fill.position.y = 0.01;
    this.marker.add(fill);
    this.markerDot = flat(new THREE.CircleGeometry(MARKER_DOT, 24), this.markerFill);
    this.markerDot.position.y = 0.01;
    this.marker.add(this.markerDot);
    this.marker.visible = false;
    this.group.add(this.marker);
    root.add(this.group);
  }

  /** The head: its body, a lip frame at its front, the dark inside of the mouth set back in it, and the teeth. */
  private buildHead(g: THREE.Group, mats: THREE.Material[]) {
    const R = WORM.radius, L = PLATE_DRAWN, d = LIP.depth, w = LIP.width, h = MOUTH_HALF;
    const back = new THREE.Mesh(new THREE.BoxGeometry(L - d, 2 * R, 2 * R), mats);
    back.position.x = -d / 2;
    g.add(back);
    // the lip: four bars round the opening, the same copper as the head
    const fx = L / 2 - d / 2;
    // the jaws: the upper lip and its teeth, the lower lip and its teeth, which close on each other in a bite
    g.add(this.upperJaw, this.lowerJaw);
    const bar = (parent: THREE.Object3D, sy: number, sz: number, py: number, pz: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(d, sy, sz), mats);
      m.position.set(fx, py, pz);
      parent.add(m);
    };
    bar(this.upperJaw, w, 2 * R, R - w / 2, 0);
    bar(this.lowerJaw, w, 2 * R, -(R - w / 2), 0);
    bar(g, 2 * h, w, 0, R - w / 2);
    bar(g, 2 * h, w, 0, -(R - w / 2));
    // the dark inside, recessed behind the face, a hair inside the lip so no face is shared
    const inside = new THREE.Mesh(new THREE.BoxGeometry(d - MOUTH_RECESS, 2 * (h - GAP), 2 * (h - GAP)), basic(MOUTH_TOKEN));
    inside.position.x = L / 2 - d + (d - MOUTH_RECESS) / 2;
    g.add(inside);
    // the teeth: four-sided cones (sharp), set on the lip's inner edge, pointing in and leaning out of the face
    const toothMat = basic(TOOTH_TOKEN), up = new THREE.Vector3(0, 1, 0);
    for (const t of mouthTeeth()) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45, t.length, 4), toothMat);
      const dir = new THREE.Vector3(t.dx, t.dy, t.dz);
      cone.quaternion.setFromUnitVectors(up, dir);
      cone.position.set(t.x + dir.x * t.length / 2, t.y + dir.y * t.length / 2, t.z + dir.z * t.length / 2);
      (t.dy < 0 ? this.upperJaw : t.dy > 0 ? this.lowerJaw : g).add(cone);
    }
  }

  update(worm: SandWorm | null) {
    const segs = worm?.segments ?? [];
    for (let k = 0; k < this.segs.length; k++) {
      const g = this.segs[k], s = segs[k];
      g.visible = !!s;
      if (!s) continue;
      g.position.set(s.x, s.top - WORM.radius, s.z);
      g.rotation.set(0, Math.atan2(-s.hz, s.hx), 0);
    }
    // the calm on the worm itself (#648): its joints and its head's top go from cold to gold as positive intentions calm
    // it; once tame the joints stay gold and the head's top goes back to its copper
    const shade = wormCalmShade(worm);
    if (shade !== this.shade) { this.shade = shade; this.joints.color.set(shade ?? pal(JOINT_TOKEN)); }
    // the swallowed blasts redden the whole head, +100 red a blast, over its own colour or the calm's (#648)
    const head = wormCalmShade(worm, false), blasts = worm?.mouthBlasts ?? 0, key = `${head}|${blasts}`;
    if (key !== this.headKey) {
      this.headKey = key;
      this.headTop.color.set(blastRedden(head ?? hex(HEAD.top), blasts));
      this.headFlank.color.set(blastRedden(hex(HEAD.flank), blasts));
      this.headBelly.color.set(blastRedden(hex(HEAD.belly), blasts));
    }
    // the bite: the jaws close on each other as the jaw value falls to 0 (worm-model.ts jawShut)
    const shut = jawShut(worm?.jaw ?? 1);
    this.upperJaw.position.y = -shut;
    this.lowerJaw.position.y = shut;
    // the cobra's mark on the ground: where the head will fall, pulsing slowly (2 Hz, under the 3 Hz rule)
    const m = worm?.marker ?? null;
    this.marker.visible = !!m;
    if (m) {
      this.clock += 1 / 60;
      this.marker.position.set(m.x, m.y + MARKER_LIFT, m.z);
      this.marker.scale.setScalar(m.r);
      this.markerFill.opacity = 0.75 + 0.25 * Math.sin(this.clock * Math.PI * 2 * MARKER_PULSE_HZ);
      this.markerDot.visible = m.locked;
    }
  }

  dispose() {
    this.group.removeFromParent();
  }
}
