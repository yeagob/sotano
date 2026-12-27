import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [0, 2 * TX, 0], color: pal('living.dark'), name: 'body' },
  { size: [TX, TX, TX], pos: [-1 * TX, 3.5 * TX, -1 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [TX, TX, TX], pos: [1 * TX, 3.5 * TX, -1 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [TX, TX, TX], pos: [0, 3.5 * TX, 1 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number, action = false) {
  if (action && view.rig) view.rig.t = Math.floor(t / 2.6) * 5.6 + t % 2.6;
  const pulse = action ? 0 : wander(t);
  friend(view, t, pulse);
  return action ? { state: 'move', speed: 0, pulse } : 'wander';
}

export default { id: 'star-mite', before, span: 0.7, center: 0.2, pose } as const;
