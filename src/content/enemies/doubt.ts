import { pal } from '../palette';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, TX } from '../../enemies/types';

// Doubt, "Are you sure?" (docs/art/DECISIONS.md §8.8). It wants you to not fail; it keeps you
// still because still is safe. Medium, dark husk, glyph "?": a hunched torso on a dragging sack of
// stones, head hooked forward, forearms crossed over its chest (it holds its own elbows). One family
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
  behaviour: chase({ lunge: 1.5, hesitate: { every: 1.4, pause: 0.5 }, reach: 0.5 }),
  breaks: { tier: 0, power: 2 },
  // it keeps you still because still is safe: it won't follow you into your feelings (it walks
  // around the water), and its sack of stones drags it down when it falls in
  elements: { water: { path: 'avoid', speed: 0.35 } },
  model: [
    { size: [9 * TX, 6 * TX, 6 * TX], pos: [0, 3 * TX, 0], color: pal('husk.doubt.dark') },
    { size: [8 * TX, 7 * TX, 6 * TX], pos: [-1 * TX, 8 * TX, 0], color: pal('husk.doubt.base') },
    { size: [9 * TX, 7 * TX, 7 * TX], pos: [0.5 * TX, 14 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, -0.09], name: 'head' },
    { size: [9 * TX, TX, 7 * TX], pos: [0.8 * TX, 17.5 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.09] },
    { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 0, 4.25 * TX], color: pal('ink.void'), rot: [0, 0, 0.09], parent: 'head' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2.48988176 * TX, -0.22469632 * TX, 4.75 * TX], color: pal('cold.white'), rot: [0, 0, 0.09], glow: true, name: 'tell', parent: 'head' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.49392912 * TX, 0.13481776 * TX, 4.75 * TX], color: pal('cold.white'), rot: [0, 0, 0.09], glow: true, name: 'tell', parent: 'head' },
    { size: [2 * TX, 6 * TX, 3 * TX], pos: [-5 * TX, 9 * TX, 2 * TX], color: pal('husk.doubt.base'), rot: [0, 0, 0.3], name: 'armL' },
    { size: [6 * TX, 2 * TX, 2 * TX], pos: [-2.5 * TX, 8 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, -0.43] },
    { size: [2 * TX, 6 * TX, 3 * TX], pos: [5 * TX, 9 * TX, 2 * TX], color: pal('husk.doubt.base'), rot: [0, 0, -0.3], name: 'armR' },
    { size: [6 * TX, 2 * TX, 2 * TX], pos: [2.5 * TX, 8 * TX, 5 * TX], color: pal('cold.dim'), rot: [0, 0, 0.43] },
    { size: [2 * TX, 2 * TX, 2 * TX], pos: [-3 * TX, 22 * TX, 0], color: pal('cold.rim') },
    { size: [7 * TX, 2 * TX, 2 * TX], pos: [-0.5 * TX, 23.5 * TX, 0], color: pal('cold.rim') },
    { size: [2 * TX, 4 * TX, 2 * TX], pos: [2.5 * TX, 21 * TX, 0], color: pal('cold.rim') },
    { size: [3 * TX, 2 * TX, 2 * TX], pos: [TX, 19.5 * TX, 0], color: pal('cold.rim') },
  ],
});
