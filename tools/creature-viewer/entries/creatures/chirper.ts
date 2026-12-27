// Frozen model only, from 3d49443. The game never imports this comparison.
import { Color } from 'three';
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

function pose(view: View, t: number, action = false) {
  if (action && view.rig) view.rig.t = Math.floor(t / 2.4) * 5.2 + t % 2.4;
  const pulse = action ? 0 : 0.5 - 0.5 * Math.sin(t * 3);
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  view.tells.forEach((m, i) => m.color.copy(view.tellBase[i]).lerp(hot, pulse));
  if (!view.frost && !view.mats[0].emissive.equals(hit)) {
    const strength = FRIENDLY_GLOW * friendlyBreath(t, 1);
    for (const material of view.mats) material.emissive.setHex(core).multiplyScalar(strength);
  }
  return action ? { state: 'move', speed: 0, pulse } : 'wander';
}

export default { id: 'chirper', before, span: 0.91, center: 0.31, pose } as const;
