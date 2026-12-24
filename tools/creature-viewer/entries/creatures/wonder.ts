import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { friend, stride, wander, type View } from '../../friend';

const before: ModelPart[] = [
  { size: [3 * TX, 3 * TX, 5 * TX], pos: [0, 4 * TX, 0], color: pal('paper.base'), name: 'body' },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [0, 5 * TX, 3 * TX], color: pal('paper.hi'), name: 'head' },
  { size: [TX / 2, TX, TX], pos: [-1 * TX, 5.5 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [TX / 2, TX, TX], pos: [1 * TX, 5.5 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [6 * TX, TX, 5 * TX], pos: [-4.5 * TX, 5 * TX, 0], color: pal('paper.hi'), name: 'armL', rot: [0, 0, 0.3] },
  { size: [6 * TX, TX, 5 * TX], pos: [4.5 * TX, 5 * TX, 0], color: pal('paper.hi'), name: 'armR', rot: [0, 0, -0.3] },
  { size: [5 * TX, TX / 2, 3 * TX], pos: [-4 * TX, 5.25 * TX, -1 * TX], color: pal('paper.dark') },
  { size: [5 * TX, TX / 2, 3 * TX], pos: [4 * TX, 5.25 * TX, -1 * TX], color: pal('paper.dark') },
];

function pose(view: View, t: number, action: boolean) {
  const pulse = wander(t);
  friend(view, t, pulse);
  stride(view, t, action ? 1.4 : 1.4 * 0.6, 'arm', -0.6);
  return { state: action ? 'flee' : 'wander', speed: action ? 1.4 : 0.84, pulse };
}

export default { id: 'wonder', before, span: 1.2, center: 0.36, pose } as const;
