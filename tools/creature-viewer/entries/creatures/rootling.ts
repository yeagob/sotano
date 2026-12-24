import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, stride, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [4 * TX, 3 * TX, 4 * TX], pos: [0, 3 * TX, 0], color: pal('living.base'), name: 'body' },
  { size: [4 * TX, TX, 4 * TX], pos: [0, 6 * TX, 0], color: pal('living.hi') },
  { size: [TX, 3 * TX, TX], pos: [-1.5 * TX, 0, 1 * TX], color: pal('living.dark'), name: 'legL' },
  { size: [TX, 3 * TX, TX], pos: [1.5 * TX, 0, -1 * TX], color: pal('living.dark'), name: 'legR' },
  { size: [TX, TX, TX / 2], pos: [-1 * TX, 4 * TX, 2.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [TX, TX, TX / 2], pos: [1 * TX, 4 * TX, 2.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number, action = false) {
  if (action && view.rig) view.rig.t = Math.floor(t / 2.2) * 4.4 + t % 2.2;
  const pulse = action ? 0 : wander(t);
  friend(view, t, pulse);
  stride(view, t, action ? 0 : 0.9 * 0.6, 'leg', 1);
  return action ? { state: 'move', speed: 0, pulse } : 'wander';
}

export default { id: 'rootling', before, span: 1.23, center: 0.32, pose } as const;
