import { presenceBase } from './base';
import { menderJoints, menderLight, menderMotion } from './mender-light';

export default {
  ...presenceBase,
  id: 'mender',
  name: 'The Mender',
  pattern: 'Repair, with the seam shown',
  model: menderLight,
  joints: menderJoints,
  motion: menderMotion,
  face: { blink: 5.5, glance: 4, moods: { calm: { open: 0.95, cheek: 0.16 } } },
  surface: '01L' as const,
};
