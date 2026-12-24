import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [8 * TX, 6 * TX, 8 * TX], pos: [0, 3 * TX, 0], color: pal('living.base'), name: 'body' },
  { size: [6 * TX, 2 * TX, 6 * TX], pos: [0, 8 * TX, 0], color: pal('living.hi') },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [-3 * TX, 8 * TX, 1 * TX], color: pal('living.hi') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-2 * TX, 4 * TX, 4.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [2 * TX, 4 * TX, 4.25 * TX], color: pal('living.glow'), glow: true, name: 'tell' },
];

function pose(view: View, t: number, action: boolean) {
  if (action && view.rig) view.rig.t = Math.floor(t / 3) * 4.8 + t % 3;
  const pulse = wander(t);
  friend(view, t, pulse, action ? 0.4 + 0.35 * Math.sin(t * 4) : pulse);
  return action ? 'rest' : 'wander';
}

export default { id: 'mossling', before, span: 1.26, center: 0.31, pose } as const;
