import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, stride, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [5 * TX, 4 * TX, 5 * TX], pos: [0, 3 * TX, 0], color: pal('living.base'), name: 'body' },
  { size: [5 * TX, 2 * TX, 3 * TX], pos: [0, 5 * TX, 2 * TX], color: pal('mat.dirt.base') },
  { size: [3 * TX, 2 * TX, TX], pos: [0, 2 * TX, 3.5 * TX], color: pal('mat.dirt.hi') },
  { size: [TX, TX, TX / 2], pos: [-1 * TX, 5 * TX, 2.5 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [TX, TX, TX / 2], pos: [1 * TX, 5 * TX, 2.5 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number) {
  const pulse = wander(t);
  friend(view, t, pulse);
  stride(view, t, 1.1 * 0.6, 'leg', 1);
  return 'wander';
}

export default { id: 'delver', before, span: 0.84, center: 0.215, action: false, pose } as const;
