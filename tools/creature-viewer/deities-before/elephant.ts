import type * as THREE from 'three';
import { pal } from '../../../src/content/palette';
import type { ModelPart } from '../../../src/enemies/types';
import type { DeityShow, Parts } from '../../../src/sky/types';
import type { ElephantMind } from '../../../src/sky/creatures/deities/elephant';

const part = (name: string, size: ModelPart['size'], pos: ModelPart['pos'], color: number, more: Partial<ModelPart> = {}): ModelPart =>
  ({ name, size, pos, color, ...more });

export const ELEPHANT_BODY: readonly ModelPart[] = [
  part('body', [1, 0.875, 1.125], [0, 0.6875, 0], pal('plush.elephant.body')),
  part('legFL', [0.3125, 0.3125, 0.3125], [-0.3125, -0.4375, 0.375], pal('plush.elephant.dark'), { parent: 'body' }),
  part('legFR', [0.3125, 0.3125, 0.3125], [0.3125, -0.4375, 0.375], pal('plush.elephant.dark'), { parent: 'body' }),
  part('legBL', [0.3125, 0.3125, 0.3125], [-0.3125, -0.4375, -0.375], pal('plush.elephant.dark'), { parent: 'body' }),
  part('legBR', [0.3125, 0.3125, 0.3125], [0.3125, -0.4375, -0.375], pal('plush.elephant.dark'), { parent: 'body' }),
];
export const ELEPHANT_HEAD: readonly ModelPart[] = [
  part('head', [2.1875, 1.6875, 1.5], [0, 1.3125, 0.25], pal('plush.elephant.body'), { parent: 'body' }),
  part('brow', [1.875, 0.25, 0.0625], [0, 0.5, 0.78125], pal('plush.elephant.hi'), { parent: 'head', inlay: true }),
  part('earL', [0.1875, 1.875, 1.5], [-1.1875, -0.0625, -0.25], pal('plush.elephant.body'), { parent: 'head' }),
  part('earInL', [0.0625, 1.5, 1.125], [-0.125, 0, 0.0625], pal('plush.elephant.ear'), { parent: 'earL', inlay: true }),
  part('earR', [0.1875, 1.875, 1.5], [1.1875, -0.0625, -0.25], pal('plush.elephant.body'), { parent: 'head' }),
  part('earInR', [0.0625, 1.5, 1.125], [0.125, 0, 0.0625], pal('plush.elephant.ear'), { parent: 'earR', inlay: true }),
  part('eyeL', [0.1875, 0.1875, 0.0625], [-0.5625, 0.25, 0.78125], pal('plush.elephant.eye'), { parent: 'head', inlay: true }),
  part('eyeR', [0.1875, 0.1875, 0.0625], [0.5625, 0.25, 0.78125], pal('plush.elephant.eye'), { parent: 'head', inlay: true }),
  part('tuskL', [0.125, 0.125, 0.4375], [-0.375, -0.625, 0.9375], pal('plush.elephant.tusk'), { parent: 'head', tilt: 0.35 }),
  part('tuskR', [0.125, 0.125, 0.4375], [0.375, -0.625, 0.9375], pal('plush.elephant.tusk'), { parent: 'head', tilt: 0.35 }),
  part('trunk', [0.5, 0.25, 0.5], [0, -0.5, 0.8125], pal('plush.elephant.body'), { parent: 'head' }),
  part('trunk2', [0.4375, 0.5625, 0.4375], [0, -0.375, 0], pal('plush.elephant.body'), { parent: 'trunk' }),
  part('trunk3', [0.375, 0.5, 0.375], [0, -0.5, 0], pal('plush.elephant.hi'), { parent: 'trunk2' }),
  part('tip', [0.3125, 0.25, 0.3125], [0, -0.375, 0.0625], pal('plush.elephant.dark'), { parent: 'trunk3' }),
];

const EAR_OUT = 0.5;

const TRUNK: Readonly<Record<string, number>> = {
  'curl-up': -2.2, raise: -2.7, 'lift-stone': -1.8, 'swing-back': 0.7, blow: 0.15, sweep: -0.4,
  press: 0.05, lower: 0.1, reach: -0.7, beat: -0.2, Won: 0.2,
};

export function poseElephant(parts: Parts, ratio: number, m: ElephantMind | null, _show?: DeityShow) {
  const t = m?.clock ?? 0, pt = m?.poseT ?? 0, name = m?.pose ?? 'Idle';
  const set = (n: string, f: (o: THREE.Object3D) => void) => {
    const o = parts.get(n);
    if (o) f(o);
  };
  let open = 0;
  if (name === 'Listening' || name === 'Rallying' || name === 'raise') open = 0.7;
  else if (name === 'beat') open = 0.35 + 0.35 * Math.sin(2 * Math.PI * 1.5 * pt);
  else if (name === 'Hurt') open = 0.5 * Math.sin(Math.PI * Math.min(1, pt / 0.3));
  const hang = 0.35 * ratio;
  set('earL', o => { o.rotation.y = EAR_OUT + open; o.rotation.z = hang; });
  set('earR', o => { o.rotation.y = -(EAR_OUT + open); o.rotation.z = -hang; });
  let trunk = TRUNK[name] ?? 0.12 * Math.sin(2 * Math.PI * 0.4 * t);
  if (name === 'sweep') trunk += 0.4 * Math.sin(2 * Math.PI * 1.2 * pt);
  if (name === 'Recovering') trunk = 0.05 + 0.05 * Math.sin(2 * Math.PI * 0.5 * t);
  set('trunk', o => { o.rotation.x = trunk; });
  set('trunk2', o => { o.rotation.x = trunk < -1 ? -0.4 : 0.1; });
  const low = name === 'lower' ? 0.3 : name === 'press' ? 0.15 : name === 'Won' ? 0.12 : 0;
  set('head', o => { o.rotation.x = low; });
  const sway = name === 'Idle' || name === 'Watching' ? 0.05 * Math.sin(2 * Math.PI * 0.5 * t) : 0;
  set('body', o => { o.rotation.z = sway; o.rotation.y = m?.yaw ?? 0; });
}
