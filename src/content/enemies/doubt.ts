import { doubtJoints, doubtLight, doubtMotion } from './doubt-light';
import { reconsider } from '../../enemies/reconsider';
import { defineEnemy } from '../../enemies/types';

// Doubt, "Are you sure?" (docs/art/DECISIONS.md §8.8). It wants you to not fail; it keeps you
// still because still is safe. Medium, dark husk, glyph "?": a hunched torso dragging a sack of
// stones, head caught inside a stone question mark whose dot it hugs to its chest. One family
// eye: 2×2 cold lights in dark sockets that can't hold your gaze. Units are texels (1/16 block).
export default defineEnemy({
  id: 'doubt',
  name: 'Doubt',
  pattern: 'Self-doubt',
  hp: 24,
  speed: 1.7,
  size: [0.32, 1.6],
  contactDamage: 4,
  cost: 1,
  minFloor: 1,
  drops: { heart: 0.12, key: 0.04, bomb: 0.05 },
  behaviour: reconsider,
  breaks: { tier: 0, power: 2 },
  // it keeps you still because still is safe: it won't follow you into your feelings (it walks
  // around the water), and its sack of stones drags it down when it falls in
  elements: { water: { path: 'avoid', speed: 0.35 } },
  model: doubtLight,
  joints: doubtJoints,
  motion: doubtMotion,
  surface: '01L',
});
