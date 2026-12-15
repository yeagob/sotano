import { vault } from '../../enemies/vault';
import { pal } from '../palette';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, TX } from '../../enemies/types';

export default defineEnemy({
  id: 'perfectionism',
  name: 'Perfectionism',
  pattern: 'It has to be perfect.',
  hp: 28,
  speed: 0.8,
  size: [0.4, 1.4],
  contactDamage: 4,
  cost: 3,
  minFloor: 3,
  maxFloor: 6,
  shell: { plates: 6, plateHp: 4 },
  drops: { heart: 0.1, key: 0.05 },
  behaviour: vault('square-punch', chase({})),
  model: [
    { size: [12 * TX, 22 * TX, 7 * TX], pos: [0, 12 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
    { size: [12 * TX, 2 * TX, 7 * TX], pos: [0, 24 * TX, 0], color: pal('husk.doubt.hi') },
    { size: [10 * TX, 7 * TX, 6 * TX], pos: [0, 26 * TX, 0], color: pal('paper.base') },
    { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 26 * TX, 3.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 26 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 26 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 10 * TX, 8 * TX], pos: [-6 * TX, 24 * TX, 0], color: pal('paper.dark') },
    { size: [6 * TX, 2 * TX, 7 * TX], pos: [-5 * TX, 30 * TX, 0], color: pal('paper.hi') },
    { size: [4 * TX, 2 * TX, 6 * TX], pos: [-3 * TX, TX, 0], color: pal('husk.doubt.hi'), name: 'legL' },
    { size: [2 * TX, 10 * TX, 8 * TX], pos: [6 * TX, 24 * TX, 0], color: pal('paper.dark') },
    { size: [6 * TX, 2 * TX, 7 * TX], pos: [5 * TX, 30 * TX, 0], color: pal('paper.hi') },
    { size: [4 * TX, 2 * TX, 6 * TX], pos: [3 * TX, TX, 0], color: pal('husk.doubt.hi'), name: 'legR' },
    { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [-3 * TX, 5 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
    { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [3 * TX, 5 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
    { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [-3 * TX, 12 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
    { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [3 * TX, 12 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
    { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [-3 * TX, 19 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
    { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [3 * TX, 19 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
  ],
});
