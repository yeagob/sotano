import { phrase, lane } from '../../enemies/choreography';
import { pal } from '../palette';
import { flit } from './distraction';
import { defineEnemy, TX } from '../../enemies/types';

export default defineEnemy({
  id: 'noise',
  name: 'Noise',
  pattern: 'Ooh! And that! And that!',
  hp: 8,
  speed: 2.4,
  size: [0.2, 0.2],
  contactDamage: 2,
  cost: 3,
  minFloor: 4,
  maxFloor: 9,
  drops: { heart: 0.03 },
  behaviour: phrase('one-buzz', flit, {
    reach: 7, tell: 0.48, recover: 1.8, move: 'cross', airtime: 1.6, tellShape: 'double', queued: true,
    action(e, ctx, { t }, lead) { lane(e, ctx, t, lead, 6, 2, 0.38, 0.2, 0.2); }
  }),
  model: [
    { size: [6 * TX, 4 * TX, 5 * TX], pos: [0, 2 * TX, 0], color: pal('husk.doubt.hi') },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 2 * TX, 2.75 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 2 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 2 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [TX, 3 * TX, 3 * TX], pos: [-4 * TX, 2 * TX, 0], color: pal('cold.dim') },
    { size: [TX, 5 * TX, 3 * TX], pos: [-5 * TX, TX, 0], color: pal('cold.rim') },
    { size: [TX, 2 * TX, 3 * TX], pos: [-6 * TX, 3 * TX, 0], color: pal('cold.dim') },
    { size: [TX, 3 * TX, 3 * TX], pos: [4 * TX, 2 * TX, 0], color: pal('cold.dim') },
    { size: [TX, 5 * TX, 3 * TX], pos: [5 * TX, 3 * TX, 0], color: pal('cold.rim') },
    { size: [TX, 2 * TX, 3 * TX], pos: [6 * TX, TX, 0], color: pal('cold.dim') },
  ],
});
