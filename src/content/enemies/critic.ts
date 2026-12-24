import { phrase, clearLine } from '../../enemies/choreography';
import { criticJoints, criticLight, criticMotion } from './critic-light';
import { ranged } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

// The Inner Critic, "the Lectern": "That's not good enough." (docs/art/DECISIONS.md §8.9). It
// wants you to be accepted, so it judges you first. Tall, pale husk, glyph "Γ": no legs, no torso,
// no hands, never flesh. A stack of ruled pages on a post, a mask with two slits, a quill whose
// cold nib is its tell, and on its back an ✗: it judges first because it fears judgement most.
// Units are texels (1/16 block).
export default defineEnemy({
  id: 'critic',
  name: 'Inner Critic',
  pattern: 'The judging voice',
  hp: 18,
  speed: 1.5,
  size: [0.28, 1.9],
  contactDamage: 4,
  cost: 2,
  minFloor: 1,
  drops: { heart: 0.1, key: 0.08, bomb: 0.06 },
  behaviour: phrase('verdict', ranged({ keep: 6, cooldown: 2.4, windup: 0.6 }), {
    reach: 10, tell: 0.62, recover: 2, move: 'orbit',
    action(e, ctx, { t }) { if (clearLine(ctx, e.body, t)) ctx.shootAt(e, t.x, t.y + 1, t.z); }
  }),
  // a stack of paper: fire burns it twice as hard, and soaked pages slow it to a shuffle
  elements: { fire: { harm: 2, path: 'avoid' }, lava: { harm: 2, path: 'avoid' }, water: { speed: 0.45, path: 'cross' } },
  surface: '01L',
  model: criticLight,
  joints: criticJoints,
  motion: criticMotion,
});
