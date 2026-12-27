import { presenceBase } from './base';
import { walkCircuit } from '../../enemies/behaviours';
import type { Enemy, EnemyCtx } from '../../enemies/types';
import { wandererJoints, wandererLight, wandererMotion } from './wanderer-light';
import { WANDERER_ARRIVE, WANDERER_PACE } from './wanderer-walk';

const circuit = walkCircuit({ arrive: WANDERER_ARRIVE });

export default {
  ...presenceBase,
  id: 'wanderer',
  name: 'The Wanderer',
  pattern: 'Wisdom on the way',
  speed: WANDERER_PACE,
  behaviour: {
    name: 'circuit',
    update(e: Enemy, ctx: EnemyCtx) {
      // Do not complete an unseen circuit before meeting, or walk away while the invitation covers the screen.
      if (!e.tags.has('walking') || e.tags.has('wanderer-wait')) { e.wishX = 0; e.wishZ = 0; return; }
      circuit.update(e, ctx);
    },
  },
  model: wandererLight,
  joints: wandererJoints,
  motion: wandererMotion,
  face: { blink: 4.5, glance: 3.5, moods: { hurt: { open: 0.4, slant: -0.2 } } },
  surface: '01L' as const,
};
