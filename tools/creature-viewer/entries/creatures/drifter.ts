import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [14 * TX, 2 * TX, 12 * TX], pos: [0, 2 * TX, 0], color: pal('living.hi'), name: 'body' },
  { size: [10 * TX, TX, 8 * TX], pos: [0, 3.5 * TX, 0], color: pal('living.base') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-3 * TX, 2 * TX, 6.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [3 * TX, 2 * TX, 6.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number, action = false) {
  if (action && view.rig) view.rig.t = Math.floor(t / 2.6) * 5 + t % 2.6;
  const pulse = action ? 0 : wander(t);
  friend(view, t, pulse);
  return action ? { state: 'move', speed: 0, pulse } : 'wander';
}

export default { id: 'drifter', before, span: 1.9, center: 0.17, pose } as const;
