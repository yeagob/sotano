import { presenceBase } from './base';
import { listenerJoints, listenerLight, listenerMotion } from './listener-light';

export default {
  ...presenceBase,
  id: 'listener',
  name: 'The Listener',
  pattern: 'Being heard',
  model: listenerLight,
  joints: listenerJoints,
  motion: listenerMotion,
  surface: '01L' as const,
};
