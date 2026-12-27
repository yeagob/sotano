import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, stride, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [6 * TX, 5 * TX, 6 * TX], pos: [0, 3 * TX, 0], color: pal('living.dark'), name: 'body' },
  { size: [6 * TX, TX, 6 * TX], pos: [0, 6 * TX, 0], color: pal('mat.stone.base') },
  { size: [TX, TX, TX / 2], pos: [-1.5 * TX, 4 * TX, 3.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [TX, TX, TX / 2], pos: [1.5 * TX, 4 * TX, 3.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number) {
  friend(view, t, wander(t));
  stride(view, t, 0.6, 'leg', 1);
  return 'wander';
}

export default { id: 'cinderwalker', before, span: 1.05, center: 0.26, action: false, pose } as const;
