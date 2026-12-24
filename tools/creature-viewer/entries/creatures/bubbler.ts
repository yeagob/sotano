import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, stride, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [5 * TX, 3 * TX, 6 * TX], pos: [0, 4 * TX, 0], color: pal('living.base'), name: 'body' },
  { size: [2 * TX, 3 * TX, 2 * TX], pos: [0, 4 * TX, -4 * TX], color: pal('living.dark') },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [0, 4 * TX, 4 * TX], color: pal('living.hi') },
  { size: [TX, TX, TX / 2], pos: [-1 * TX, 5 * TX, 4.5 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [TX, TX, TX / 2], pos: [1 * TX, 5 * TX, 4.5 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number) {
  friend(view, t, wander(t));
  stride(view, t, 0.9 * 0.6, 'arm', -0.6);
  return 'wander';
}

export default { id: 'bubbler', before, span: 1.0, center: 0.27, action: false, pose } as const;
