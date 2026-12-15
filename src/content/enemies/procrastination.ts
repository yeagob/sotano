import { commitment } from '../../enemies/commitment';
import { pal } from '../palette';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, TX, type ModelPart } from '../../enemies/types';

const models: Record<string, ModelPart[]> = {
  'procrastination': [
    { size: [9 * TX, 5 * TX, 6 * TX], pos: [-TX, 2.5 * TX, 0], color: pal('husk.doubt.base') },
    { size: [10 * TX, TX, 7 * TX], pos: [-TX, 4.5 * TX, 0], color: pal('mat.crate.dark') },
    { size: [TX, 5 * TX, 0.5 * TX], pos: [-3.25 * TX, 2.5 * TX, 3.75 * TX], color: pal('mat.crate.base') },
    { size: [9 * TX, 5 * TX, 6 * TX], pos: [TX, 7.5 * TX, 0], color: pal('husk.doubt.dark'), rot: [0, 0, -0.05] },
    { size: [10 * TX, TX, 7 * TX], pos: [TX, 9.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, -0.05] },
    { size: [TX, 5 * TX, 0.5 * TX], pos: [-1.25 * TX, 7.5 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, 0.05] },
    { size: [8 * TX, 5 * TX, 6 * TX], pos: [-0.5 * TX, 12 * TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, 0.13] },
    { size: [9 * TX, TX, 7 * TX], pos: [-0.5 * TX, 14 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, 0.13] },
    { size: [TX, 5 * TX, 0.5 * TX], pos: [-2.5 * TX, 12 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, -0.13] },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [-0.5 * TX, 11.5 * TX, 4.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 11.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [TX, 11.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [5 * TX, 1.5 * TX, TX], pos: [TX, 14.5 * TX, 4 * TX], color: pal('cold.dim'), rot: [0, 0, 0.13] },
  ],
  'procrastination-b': [
    { size: [7 * TX, 5 * TX, 6 * TX], pos: [0, 2.5 * TX, 0], color: pal('husk.doubt.base') },
    { size: [8 * TX, TX, 7 * TX], pos: [0, 4.5 * TX, 0], color: pal('mat.crate.dark') },
    { size: [TX, 5 * TX, 0.5 * TX], pos: [-1.75 * TX, 2.5 * TX, 3.75 * TX], color: pal('mat.crate.base') },
    { size: [7 * TX, 5 * TX, 6 * TX], pos: [-TX, 7.5 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, 0.14] },
    { size: [8 * TX, TX, 7 * TX], pos: [-TX, 9.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, 0.14] },
    { size: [TX, 5 * TX, 0.5 * TX], pos: [-2.75 * TX, 7.5 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, -0.14] },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [-TX, 7 * TX, 4.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2.5 * TX, 7 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0.5 * TX, 7 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 3 * TX, 2 * TX], pos: [2.5 * TX, 6 * TX, 2 * TX], color: pal('cold.dim'), rot: [0, 0, -0.4] },
  ],
  'procrastination-c': [
    { size: [6 * TX, 6 * TX, 6 * TX], pos: [0, 3 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, -0.12] },
    { size: [7 * TX, TX, 7 * TX], pos: [0, 5.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, -0.12] },
    { size: [TX, 6 * TX, 0.5 * TX], pos: [-1.5 * TX, 3 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, 0.12] },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0.25 * TX, 2.75 * TX, 4.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.25 * TX, 2.75 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.75 * TX, 2.75 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 3 * TX], pos: [-2 * TX, 7 * TX, 0], color: pal('cold.dim'), rot: [0, 0, 0.4] },
    { size: [2 * TX, 2 * TX, 3 * TX], pos: [-2 * TX, 0, 0], color: pal('husk.doubt.hi'), rot: [0, 0, 1], name: 'legL' },
    { size: [2 * TX, 2 * TX, 3 * TX], pos: [2 * TX, 0, 0], color: pal('husk.doubt.hi'), rot: [0, 0, 1], name: 'legR' },
  ],
};

const laters = (id: string, name: string, hp: number, speed: number, scale: number, split: string[] | undefined, minFloor: number, maxFloor: number, cost: number) => defineEnemy({
  id,
  name,
  pattern: 'Later',
  hp,
  speed,
  size: [0.3 * scale, 0.9 * scale],
  contactDamage: 3,
  cost,
  minFloor,
  maxFloor,
  split,
  splitOnHit: split !== undefined,
  behaviour: commitment(scale === 1 ? 'defer' : scale === 0.75 ? 'scatter' : 'last-excuse', chase({ hesitate: { every: 2.5, pause: 1 } })),
  model: models[id]!,
});

export const procrastinationC = laters('procrastination-c', 'Lesser Excuse', 8, 1.9, 0.5, undefined, 99, 99, 1);
export const procrastinationB = laters('procrastination-b', 'Excuse', 18, 1.4, 0.75, ['procrastination-c', 'procrastination-c'], 99, 99, 1);

export default laters('procrastination', 'Procrastination', 36, 0.9, 1, ['procrastination-b', 'procrastination-b'], 2, 5, 2);
