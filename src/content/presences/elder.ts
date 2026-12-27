import { presenceBase } from './base';
import { elderJoints, elderLight, elderMotion } from './elder-light';

export default {
  ...presenceBase,
  id: 'elder',
  name: 'The Elder',
  pattern: 'What was taught, and what still holds',
  model: elderLight,
  joints: elderJoints,
  motion: elderMotion,
  surface: '01L' as const,
};
