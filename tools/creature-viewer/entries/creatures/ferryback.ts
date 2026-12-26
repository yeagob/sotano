import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, stride, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [14 * TX, 4 * TX, 10 * TX], pos: [0, 4 * TX, 0], color: pal('living.base'), name: 'body' },
  { size: [12 * TX, 2 * TX, 8 * TX], pos: [0, 7 * TX, 0], color: pal('living.hi') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-3 * TX, 5 * TX, 5.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [3 * TX, 5 * TX, 5.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number, action = false) {
  if (action && view.rig) view.rig.t = Math.floor(t / 2.6) * 6 + t % 2.6;
  const pulse = action ? 0 : wander(t);
  friend(view, t, pulse);
  stride(view, t, 0.6 * 0.6, 'arm', -0.6);
  return action ? { state: 'move', speed: 0.36, pulse } : 'wander';
}

export default { id: 'ferryback', before, span: 1.55, center: 0.36, pose } as const;
