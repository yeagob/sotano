import { boundaryJoints, boundaryLight, boundaryMotion } from './boundary-light';
import { volley } from '../../enemies/behaviours';
import { defineEnemy, type Enemy, type EnemyCtx } from '../../enemies/types';
import { still } from './still';

export const SANCTUARY_RADIUS = 2;

const throwCube = (e: Enemy, ctx: EnemyCtx) => {
  const t = ctx.target(e);
  if (t) ctx.shootAt(e, t.x, t.y + 1, t.z);
};

export default defineEnemy({
  id: 'boundary',
  kind: 'projection',
  responds: 'negative',
  name: 'The Boundary',
  pattern: 'Boundaries',
  hp: 9999,
  armor: 1,
  speed: 0,
  size: [0.5, 2.6],
  contactDamage: 0,
  cost: 99,
  minFloor: 99,
  // it throws on the same beat as before, but never swells before a cube: the wind-up is its eye, not its size
  swells: false,
  presence: true,
  behaviour: volley({ every: 2.4, shot: throwCube, then: still }),
  model: boundaryLight,
  joints: boundaryJoints,
  motion: boundaryMotion,
  face: { blink: 7, glance: 5 },
  surface: '01L',
});
