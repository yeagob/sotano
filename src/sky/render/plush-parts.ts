import { pal, type PalToken } from '../../content/palette';
import { TX } from '../../enemies/types';
import type { PlushPart } from './plush';
import type { FaceKit, Point } from './plush-pose';

export const box = (size: Point, pos: Point, t: PalToken, more: Partial<PlushPart> = {}): PlushPart => ({
  ...more, size: [size[0] * TX, size[1] * TX, size[2] * TX], pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX], color: pal(t),
  ...(more.off ? { off: [more.off[0] * TX, more.off[1] * TX, more.off[2] * TX] as const } : {}),
  ...(more.cut ? { cut: more.cut * TX } : {}),
  ...(more.bevel ? { bevel: more.bevel * TX } : {}),
});
export const pair = (make: (s: number) => PlushPart[]): PlushPart[] => [...make(-1), ...make(1)];
export const side = (s: number, name: string) => name + (s < 0 ? 'L' : 'R');

export function arc(x: number, s: number, t: PalToken, parent: string): PlushPart[] {
  return [
    box([3.4, 1.6, 1], [x, s * 1.3, 0], t, { parent, matte: true }),
    box([3.6, 1.6, 0.9], [x - 2.7, s * 0.1, 0], t, { parent, matte: true, rot: [0, 0, s * 0.8] }),
    box([3.6, 1.6, 0.9], [x + 2.7, s * 0.1, 0], t, { parent, matte: true, rot: [0, 0, s * -0.8] }),
  ];
}

export interface FaceSpec {
  x: number; y: number; z: number; w: number; h: number;
  iris: PalToken; eye: PalToken; shine: PalToken; lid: PalToken; line: PalToken;
  mouth: PalToken; tongue: PalToken; mouthAt: readonly [number, number]; mouthWide: number;
  cheek: Point; blush: PalToken; joined?: boolean;
}

export function face(f: FaceSpec): PlushPart[] {
  const [my, mz] = f.mouthAt, w = f.mouthWide;
  return [
    box([0, 0, 0], [0, f.y, f.z], f.lid, { name: 'eyes', parent: 'head' }),
    ...pair(s => [
      box([f.w, f.h, 1.4], [s * f.x, 0, 0], f.iris, { parent: 'eyes', matte: true }),
      box([f.w - 1.8, f.h - 1.4, 1], [s * f.x, 0, 0.6], f.eye, { parent: 'eyes', matte: true }),
      box([2.2, 2.2, 0.6], [s * f.x - 0.65, f.h * 0.2, 1.1], f.shine, { parent: 'eyes', matte: true }),
      box([1.1, 1.1, 0.6], [s * f.x + 1.1, f.h * -0.2, 1.1], f.shine, { parent: 'eyes', matte: true }),
    ]),
    ...(f.joined ? [box([0, 0, 0], [0, f.y + f.h / 2 + 0.3, f.z + 1.1], f.lid, { name: 'lids', parent: 'head' }), ...pair(s => [box([f.w + 1.7, f.h + 0.8, 1.6], [s * f.x, -(f.h + 0.8) / 2, 0], f.lid, { parent: 'lids' })])] : pair(s => [box([f.w + 1.7, f.h + 0.8, 1.6], [s * f.x, f.y + f.h / 2 + 0.3, f.z + 1.1], f.lid, { name: side(s, 'lid'), parent: 'head', off: [0, -(f.h + 0.8) / 2, 0] })])),
    box([0, 0, 0], [0, f.y - 0.4, f.z + 0.2], f.lid, { name: 'joy', parent: 'head' }),
    ...pair(s => arc(s * f.x, 1, f.line, 'joy')),
    box([0, 0, 0], [0, f.y - 1.2, f.z + 1.9], f.lid, { name: 'doze', parent: 'head' }),
    ...pair(s => arc(s * f.x, -1, f.line, 'doze')),
    ...(f.joined ? [] : [box([w, 1.5, 4], [0, my, mz], f.mouth, { name: 'mouth', parent: 'head', off: [0, -0.75, 0], matte: true })]),
    box([0, 0, 0], [0, my, mz], f.lid, { name: 'grin', parent: 'head' }),
    box([w + 2.6, 1.4, 4], [0, -0.2, 0], f.line, { parent: 'grin', matte: true }),
    box([w + 0.8, 3.4, 4.2], [0, -1.8, 0], f.mouth, { parent: 'grin', matte: true }),
    box([w * 0.66, 1.4, 4.6], [0, -2.6, 0], f.tongue, { parent: 'grin', matte: true }),
    ...pair(s => [
      box([1.5, 1.6, 3.4], [s * (w / 2 + 1.6), 0.7, 0], f.line, { parent: 'grin', matte: true }),
      box([4.6, 2.8, 1.6], [s * f.cheek[0], f.cheek[1] - my, f.cheek[2] - mz], f.blush, { parent: 'grin' }),
    ]),
  ];
}

export const FACE: FaceKit = { eyes: 'eyes', lids: ['lidL', 'lidR'], joy: 'joy', grin: 'grin', doze: 'doze', hides: ['mouth'], reach: [0.7, 0.5] };
export const FACE_JOINED: FaceKit = { ...FACE, lids: ['lids'], hides: [] };
