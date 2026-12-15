import { phrase, clearLine } from '../../enemies/choreography';
import { pal } from '../palette';
import { ranged } from '../../enemies/behaviours';
import { defineEnemy, TX } from '../../enemies/types';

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
  model: [
    { size: [10 * TX, 3 * TX, 7 * TX], pos: [0, 1.5 * TX, 0], color: pal('paper.dark') },
    { size: [4 * TX, 14 * TX, 4 * TX], pos: [0, 10 * TX, 0], color: pal('paper.base') },
    { size: [8 * TX, 2 * TX, 5 * TX], pos: [0, 16 * TX, 0], color: pal('paper.dark') },
    { size: [10 * TX, 2 * TX, 7 * TX], pos: [-TX, 18 * TX, 0], color: pal('paper.hi'), rot: [0, 0, -0.06] },
    { size: [10 * TX, 2 * TX, 7 * TX], pos: [TX, 20 * TX, 0], color: pal('paper.base'), rot: [0, 0, 0.06] },
    { size: [10 * TX, 2 * TX, 7 * TX], pos: [-TX, 22 * TX, 0], color: pal('paper.hi'), rot: [0, 0, -0.06] },
    { size: [TX, 7 * TX, TX], pos: [0, 20 * TX, 4 * TX], color: pal('ink.line') },
    { size: [9 * TX, 7 * TX, 5 * TX], pos: [0, 26 * TX, 0], color: pal('paper.hi'), name: 'head' },
    { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 0, 2.75 * TX], color: pal('ink.void'), parent: 'head' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 0, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell', parent: 'head' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 0, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell', parent: 'head' },
    { size: [4 * TX, TX, TX], pos: [-2 * TX, 28 * TX, 3.5 * TX], color: pal('ink.line'), rot: [0, 0, -0.23] },
    { size: [4 * TX, TX, TX], pos: [2 * TX, 28 * TX, 3.5 * TX], color: pal('ink.line'), rot: [0, 0, 0.23] },
    { size: [11 * TX, 2 * TX, 6 * TX], pos: [0, 30 * TX, 0], color: pal('paper.dark') },
    { size: [2 * TX, 12 * TX, 2 * TX], pos: [4 * TX, 18 * TX, 6 * TX], color: pal('ink.line'), rot: [0, 0, -0.55], name: 'point' },
    { size: [2 * TX, 2 * TX, 2 * TX], pos: [TX, 13 * TX, 6 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [4 * TX, 6 * TX, 2 * TX], pos: [6 * TX, 22 * TX, 5 * TX], color: pal('cold.dim'), rot: [0, 0, -0.55] },
    { size: [3 * TX, 4 * TX, 2 * TX], pos: [7 * TX, 24 * TX, 5 * TX], color: pal('cold.body'), rot: [0, 0, -0.55] },
  ],
});
