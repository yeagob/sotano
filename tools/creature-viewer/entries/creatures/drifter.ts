import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [14 * TX, 2 * TX, 12 * TX], pos: [0, 2 * TX, 0], color: pal('living.hi'), name: 'body' },
  { size: [10 * TX, TX, 8 * TX], pos: [0, 3.5 * TX, 0], color: pal('living.base') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-3 * TX, 2 * TX, 6.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [3 * TX, 2 * TX, 6.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number) {
  friend(view, t, wander(t));
  return 'wander';
}

export default { id: 'drifter', before, span: 1.9, center: 0.17, action: false, pose } as const;
