import { pal } from '../../../src/content/palette';
import type { ModelPart } from '../../../src/enemies/types';
import type { DeityShow, Parts } from '../../../src/sky/types';

const T = 1 / 16;
const box = (size: [number, number, number], pos: [number, number, number], color: number, more: Partial<ModelPart> = {}): ModelPart =>
  ({ size: size.map(v => v * T) as [number, number, number], pos: pos.map(v => v * T) as [number, number, number], color, ...more });

function koalaModel() {
  const fur = pal('plush.koala.base'), dark = pal('plush.koala.dark'), hi = pal('plush.koala.hi'), cream = pal('plush.koala.cream');
  const body: ModelPart[] = [
    box([4, 48, 4], [0, 24, -9], pal('mat.skywood.base'), { name: 'branch' }),
    box([16, 16, 14], [0, 12, 0], fur, { name: 'body' }),
    box([10, 10, 1], [0, 12, 7.5], cream, { name: 'chest', inlay: true }),
    box([6, 5, 7], [-5, 2.5, 2], dark, { name: 'legL' }),
    box([6, 5, 7], [5, 2.5, 2], dark, { name: 'legR' }),
    box([4, 12, 4], [-9, 16, -4], fur, { name: 'armL', rot: [-0.6, 0, 0.25] }),
    box([4, 12, 4], [9, 16, -4], fur, { name: 'armR', rot: [-0.6, 0, -0.25] }),
    box([3, 2, 3], [-6, 18, -9], pal('plush.koala.claw'), { name: 'clawL' }),
    box([3, 2, 3], [6, 18, -9], pal('plush.koala.claw'), { name: 'clawR' }),
  ];
  const head: ModelPart[] = [
    box([35, 26, 26], [0, 35, 1], fur, { name: 'head' }),
    box([12, 12, 4], [-18, 47, 0], hi, { name: 'earL' }),
    box([12, 12, 4], [18, 47, 0], hi, { name: 'earR' }),
    box([8, 8, 1], [-18, 47, 2.5], cream, { name: 'earInL', inlay: true }),
    box([8, 8, 1], [18, 47, 2.5], cream, { name: 'earInR', inlay: true }),
    box([8, 11, 4], [0, 32, 15], pal('plush.koala.nose'), { name: 'nose' }),
    box([5, 2, 1], [-8, 38, 14.5], pal('plush.koala.lid'), { name: 'lidL', inlay: true }),
    box([5, 2, 1], [8, 38, 14.5], pal('plush.koala.lid'), { name: 'lidR', inlay: true }),
    box([20, 1, 1], [0, 22.5, 14.5], pal('plush.koala.outline'), { name: 'chin', inlay: true }),
  ];
  return { body, head };
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export function koalaProgress(parts: Parts, ratio: number, _show?: DeityShow) {
  const l = parts.get('armL'), r = parts.get('armR');
  if (l) l.rotation.z = 0.25 + 1.1 * clamp01(ratio * 3);
  if (r) r.rotation.z = -0.25 - 1.1 * clamp01(ratio * 3 - 1);
  const open = 1 + 1.5 * clamp01(ratio * 3 - 2);
  for (const k of ['lidL', 'lidR']) { const lid = parts.get(k); if (lid) lid.scale.y = open; }
}

export const KOALA_MODEL = koalaModel();
