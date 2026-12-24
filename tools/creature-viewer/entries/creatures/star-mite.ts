import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [0, 2 * TX, 0], color: pal('living.dark'), name: 'body' },
  { size: [TX, TX, TX], pos: [-1 * TX, 3.5 * TX, -1 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [TX, TX, TX], pos: [1 * TX, 3.5 * TX, -1 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [TX, TX, TX], pos: [0, 3.5 * TX, 1 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number) {
  friend(view, t, wander(t));
  return 'wander';
}

export default { id: 'star-mite', before, span: 0.7, center: 0.2, action: false, pose } as const;
