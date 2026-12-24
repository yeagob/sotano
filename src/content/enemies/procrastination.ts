import { commitment } from '../../enemies/commitment';
import {
  excuseLight, lesserExcuseLight, lesserExcuseMotion, procrastinationJoints, procrastinationLight, procrastinationMotion, procrastinationSnore,
} from './procrastination-light';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, type ModelPart } from '../../enemies/types';

const models: Record<string, ModelPart[]> = {
  'procrastination': procrastinationLight,
  'procrastination-b': excuseLight,
  'procrastination-c': lesserExcuseLight,
};

const laters = (id: keyof typeof procrastinationJoints, name: string, hp: number, speed: number, scale: number, split: string[] | undefined, minFloor: number, maxFloor: number, cost: number) => defineEnemy({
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
  joints: procrastinationJoints[id],
  motion: scale === 1 ? procrastinationSnore : scale === 0.75 ? procrastinationMotion : lesserExcuseMotion,
  surface: '01L',
});

export const procrastinationC = laters('procrastination-c', 'Lesser Excuse', 8, 1.9, 0.5, undefined, 99, 99, 1);
export const procrastinationB = laters('procrastination-b', 'Excuse', 18, 1.4, 0.75, ['procrastination-c', 'procrastination-c'], 99, 99, 1);

export default laters('procrastination', 'Procrastination', 36, 0.9, 1, ['procrastination-b', 'procrastination-b'], 2, 5, 2);
