import { presenceBase } from './base';
import { tricksterJoints, tricksterLight, tricksterMotion } from './trickster-light';

export default {
  ...presenceBase,
  id: 'trickster',
  name: 'The Trickster',
  pattern: 'The shortcut that teaches',
  model: tricksterLight,
  joints: tricksterJoints,
  motion: tricksterMotion,
  surface: '01L' as const,
};
