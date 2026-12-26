import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';
import { shadowTell } from '../../../../src/content/bosses/shadow-tell';

const before: ModelPart[] = [
  { size: [8 * TX, 26 * TX, 6 * TX], pos: [0, 12 * TX, 0], color: pal('ink.void'), name: 'body' },
  { size: [6 * TX, 6 * TX, 6 * TX], pos: [0, 28 * TX, 0], color: pal('ink.void') },
  { size: [10 * TX, TX, 8 * TX], pos: [0, 6 * TX, 0], color: pal('cold.rim') },
  { size: [8 * TX, TX, TX / 2], pos: [0, 2 * TX, 3.25 * TX], color: pal('cold.dim'), glow: true, name: 'tell' },
];

let last = 0;
const pose = (view: View, t: number, action: boolean) => {
  const beat = t % 2.8, before = last;
  const tell = shadowTell(0);
  const passed = (at: number) => action && before < at && beat >= at;
  last = beat;
  if (passed(0.05)) { tell.strokes++; tell.lead = 0.55; }
  tell.ready = 9;
  for (const at of [1.7, 2.1]) {
    if (action && beat < at && beat > at - 0.4) tell.ready = Math.min(tell.ready, at - beat);
    if (passed(at)) tell.shots++;
  }
  beats(view, 0, false, 0.25, 0.35, 0);
  return { state: 'move', pulse: 0, speed: 0 };
};

export default { id: 'shadow', before, span: 3.4, center: 15 / 16, pose };
