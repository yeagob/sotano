import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [4 * TX, 2 * TX, 4 * TX], pos: [0, 3 * TX, 0], color: pal('living.base'), name: 'body' },
  { size: [6 * TX, TX, 4 * TX], pos: [0, 4.5 * TX, 0], color: pal('living.hi') },
  { size: [2 * TX, TX, TX], pos: [0, 3.5 * TX, 2.5 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number) {
  friend(view, t, wander(t));
  return 'wander';
}

export default { id: 'leafling', before, span: 0.85, center: 0.33, action: false, pose } as const;
