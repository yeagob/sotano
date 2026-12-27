import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, live, type View } from './resistance';

const before: ModelPart[] = [
  { size: [22 * TX, 22 * TX, 22 * TX], pos: [0, 16 * TX, 0], color: pal('husk.doubt.base'), name: 'body' },
  { size: [22 * TX, 2 * TX, 22 * TX], pos: [0, 27 * TX, 0], color: pal('husk.doubt.hi') },
  { size: [4 * TX, TX, TX / 2], pos: [-4 * TX, 19 * TX, 11.25 * TX], color: pal('ink.void') },
  { size: [4 * TX, TX, TX / 2], pos: [4 * TX, 19 * TX, 11.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, TX, TX / 2], pos: [-4 * TX, 19.5 * TX, 11.5 * TX], color: pal('cold.dim'), glow: true, name: 'tell' },
  { size: [2 * TX, TX, TX / 2], pos: [4 * TX, 19.5 * TX, 11.5 * TX], color: pal('cold.dim'), glow: true, name: 'tell' },
];

const pose = (view: View, t: number, action: boolean) => {
  const state = beats(view, t, action, 0.7, 0.8, 0.6, 0.1);
  return { ...live(view, state), speed: state === 'act' ? 10 : state === 'move' ? 1.5 : 0 };
};

export default { id: 'inertia', before, span: 3.7, center: 14 / 16, pose };
