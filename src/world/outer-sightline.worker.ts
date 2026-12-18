import { RunRandom } from '../core/rng';
import { Mountains } from './mountains';
import { outerLandmarkFactoryForRun } from './outer-landmark-content';
import type { OuterLandmarkKey } from './outer-landmark';
import { meshOuterSightline } from './outer-sightline-mesh';
import type { TreeLandmarkSource } from './tree-landmark';

export type OuterSightlineRequest = { source: TreeLandmarkSource; key: OuterLandmarkKey };
let terrain: Mountains | null = null;
self.onmessage = ({ data: { source: s, key } }: MessageEvent<OuterSightlineRequest>) => {
  const run = new RunRandom(s.seed, s.generation);
  terrain ??= new Mountains(run.fork('mountains'), s.sx >> 1, s.sz >> 1, s.surfaceY, s, outerLandmarkFactoryForRun(run), s.generation);
  const m = meshOuterSightline(terrain, key);
  if (m) (self as unknown as Worker).postMessage(m, [m.positions.buffer, m.uvs.buffer, m.colors.buffer, m.indices.buffer, m.ground.buffer, ...(m.summit ? [m.summit.buffer] : [])]);
};
