import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [0, 2 * TX, 0], color: pal('ink.void'), name: 'body' },
  { size: [TX, TX, TX / 2], pos: [-0.5 * TX, 3 * TX, 1.75 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [TX, TX, TX / 2], pos: [0.5 * TX, 3 * TX, 1.75 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number) {
  friend(view, t, wander(t));
  return 'wander';
}

export default { id: 'inkmite', before, span: 0.55, center: 0.15, action: false, pose } as const;
