import { vault } from '../../enemies/vault';
import { reactivityLight } from './reactivity-light';
import { charge } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'reactivity',
  name: 'Reactivity',
  pattern: 'How dare you!',
  hp: 48,
  speed: 1,
  size: [0.42, 0.9],
  contactDamage: 4,
  cost: 3,
  minFloor: 5,
  maxFloor: 6,
  drops: { heart: 0.1, bomb: 0.1 },
  breaks: { tier: 1, power: 6 },
  behaviour: vault('snap-back', charge({ aim: 0.7, speed: 4.8, run: 1.8, stun: 1.5, range: 9, cooldown: 1.2 })),
  model: reactivityLight,
  surface: '01L',
});
