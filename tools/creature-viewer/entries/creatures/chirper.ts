// Frozen model only, from 3d49443. The game never imports this comparison.
import { BufferGeometry, Color, Euler, Float32BufferAttribute, Points, PointsMaterial, Quaternion, Vector3 } from 'three';
import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';
import { FRIENDLY_GLOW, friendlyBreath } from '../../../../src/render/friendly-light';

const before: ModelPart[] = [
  { size: [3 * TX, 2 * TX, 4 * TX], pos: [0, 3 * TX, 0], color: pal('living.dark'), name: 'body' },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [0, 5 * TX, 2 * TX], color: pal('living.base') },
  { size: [TX / 2, 4 * TX, TX / 2], pos: [-1 * TX, 7 * TX, 3 * TX], color: pal('living.dark'), rot: [0.3, 0, 0.2] },
  { size: [TX / 2, 4 * TX, TX / 2], pos: [1 * TX, 7 * TX, 3 * TX], color: pal('living.dark'), rot: [0.3, 0, -0.2] },
  { size: [TX, TX, TX / 2], pos: [-0.5 * TX, 5.5 * TX, 4.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [TX, TX, TX / 2], pos: [0.5 * TX, 5.5 * TX, 4.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

type View = ReturnType<typeof buildModel>;
const core = pal('light.core');
const hit = new Color(pal('cold.dim')).multiplyScalar(0.5);
const hot = new Color(pal('cold.white'));

// Two square specks follow the rising trail in the archived study. One draw,
// depth tested, no halo, no additional source in the game's lighting budget.
function bindMotes(view: View) {
  if (!view.parts.has('wingL')) return;
  const pos = new Float32BufferAttribute(new Float32Array(6), 3);
  const rgba = new Float32BufferAttribute(new Float32Array(8), 4);
  const mesh = new Points(new BufferGeometry().setAttribute('position', pos).setAttribute('color', rgba),
    new PointsMaterial({ size: 0.045, color: pal('living.glow'), vertexColors: true, transparent: true, depthWrite: false }));
  mesh.frustumCulled = false;
  view.group.add(mesh);
  return (t: number) => {
    mesh.visible = !view.frost && !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!mesh.visible) return;
    for (let i = 0; i < 2; i++) {
      const u = (i * 0.618 + t * 0.32) % 1;
      const x = (1 - 2 * i) * (3.9 + u * 2.2);
      pos.setXYZ(i, TX * (x + 0.55 * Math.sin(t + i)), TX * (2 + 7 * u), TX * (i * 2 - 2));
      rgba.setXYZW(i, 1, 1, 1, Math.sin(Math.PI * u) * 0.82);
    }
    pos.needsUpdate = rgba.needsUpdate = true;
  };
}
const joints = [
  ['wingL', -1, 4.2, 0.65], ['wingR', 1, 4.2, 0.65],
  ['antennaL', -0.85, 5.75, 2.13], ['antennaR', 0.85, 5.75, 2.13],
  ['jaw', 0, 4.15, 2.7],
] as const;

// Capture the bind pose once per view. Repeated scrubbing must never accumulate angles.
function bind(view: View) {
  const turns = joints.map(([name, x, y, z]) => {
    const pivot = new Vector3(x, y, z).multiplyScalar(TX);
    const turn = new Quaternion(), rotation = new Euler();
    const parts = (view.parts.get(name) ?? []).map(mesh => ({
      mesh, offset: mesh.position.clone().sub(pivot), rest: mesh.quaternion.clone(),
    }));
    return (angle: number) => {
      turn.setFromEuler(rotation.set(name === 'jaw' ? angle : 0, 0, name === 'jaw' ? 0 : angle));
      for (const { mesh, offset, rest } of parts) {
        mesh.position.copy(offset).applyQuaternion(turn).add(pivot);
        mesh.quaternion.multiplyQuaternions(turn, rest);
      }
    };
  });
  return { turns, motes: bindMotes(view) };
}
const bindings = new WeakMap<View, ReturnType<typeof bind>>();

function pose(view: View, t: number, action: boolean) {
  let rig = bindings.get(view);
  if (!rig) bindings.set(view, rig = bind(view));
  // Preview only. The real room decides whether the animal can sing.
  const call = action ? Math.sin(Math.PI * Math.min(1, (t % 2.6) / 0.48)) ** 2 : 0;
  const beat = 0.24 * Math.sin(13 * t) + 0.16 * call;
  rig.turns[0](-beat);
  rig.turns[1](beat);
  rig.turns[2](0.12 * Math.sin(4 * t) + 0.2 * call);
  rig.turns[3](0.11 * Math.sin(4 * t + 0.7) - 0.2 * call);
  rig.turns[4](0.32 * call);
  view.group.rotation.x = 0.06 * Math.sin(4 * t) - 0.18 * call;
  rig.motes?.(t);
  const pulse = 0.5 + 0.5 * Math.sin(t * 3);
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  view.tells.forEach((m, i) => m.color.copy(view.tellBase[i]).lerp(hot, pulse));
  if (!view.frost && !view.mats[0].emissive.equals(hit)) {
    const strength = FRIENDLY_GLOW * friendlyBreath(t, 1);
    for (const material of view.mats) material.emissive.setHex(core).multiplyScalar(strength);
  }
  return call > 0.001 ? 'chirp' : 'wander';
}

export default { id: 'chirper', status: 'proposal', before, span: 0.91, center: 0.31, pose } as const;
