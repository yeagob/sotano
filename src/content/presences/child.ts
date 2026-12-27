import { presenceBase } from './base';
import { childJoints, childLight, childMotion } from './child-light';

export default {
  ...presenceBase,
  id: 'child',
  name: 'The Child',
  pattern: 'Permission to make something badly',
  model: childLight,
  joints: childJoints,
  motion: childMotion,
  face: { blink: 3.5, glance: 2.5 },
  surface: '01L' as const,
};
