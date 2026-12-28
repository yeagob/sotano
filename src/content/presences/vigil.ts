import { presenceBase } from './base';
import { vigilJoints, vigilLight, vigilMotion } from './vigil-light';

export const VIGIL_SEAT = { x: 4.4, z: 6.5 } as const;
export const VIGIL_STUMP = 0.54;

export default {
  ...presenceBase,
  id: 'vigil',
  name: 'Morpheus',
  pattern: 'The keeper of your dreams',
  model: vigilLight,
  joints: vigilJoints,
  motion: vigilMotion,
  size: [0.4, 1.75] as [number, number],
  surface: '01L' as const,
};
