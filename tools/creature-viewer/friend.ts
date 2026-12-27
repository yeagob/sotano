import { Color } from 'three';
import { pal } from '../../src/content/palette';
import type { buildModel } from '../../src/entities/enemies';
import { FRIENDLY_GLOW, friendlyBreath } from '../../src/render/friendly-light';

export type View = ReturnType<typeof buildModel>;
const core = pal('light.core');
const hit = new Color(pal('cold.dim')).multiplyScalar(0.5);
const hot = new Color(pal('cold.white'));

export const wander = (t: number) => 0.5 - 0.5 * Math.sin(t * 3);

export function friend(view: View, t: number, pulse: number, swell = pulse) {
  view.group.scale.set(1 + 0.35 * swell, 1 + 0.2 * swell, 1 + 0.35 * swell);
  view.tells.forEach((m, i) => m.color.copy(view.tellBase[i]).lerp(hot, pulse));
  if (view.frost || view.mats[0].emissive.equals(hit)) return;
  const strength = FRIENDLY_GLOW * friendlyBreath(t, 1);
  for (const material of view.mats) material.emissive.setHex(core).multiplyScalar(strength);
}

export function stride(view: View, t: number, speed: number, limb: 'arm' | 'leg', reach: number) {
  const walk = Math.sin(t * 9) * Math.min(1, speed / 2) * 0.5 * reach;
  for (const part of view.parts.get(limb + 'L') ?? []) part.rotation.x = walk;
  for (const part of view.parts.get(limb + 'R') ?? []) part.rotation.x = -walk;
}
