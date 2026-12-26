import { presenceBase } from './base';
import { cartographerJoints, cartographerLight, cartographerMotion } from './cartographer-light';

export default {
  ...presenceBase,
  id: 'cartographer',
  name: 'The Cartographer',
  pattern: 'Knowing where you stand',
  model: cartographerLight,
  joints: cartographerJoints,
  motion: cartographerMotion,
  surface: '01L' as const,
};
