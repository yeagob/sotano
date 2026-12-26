import { presenceBase } from './base';
import { walkCircuit } from '../../enemies/behaviours';
import type { Enemy, EnemyCtx } from '../../enemies/types';
import { WANDERER_ARRIVE, WANDERER_PACE } from './wanderer-walk';

const circuit = walkCircuit({ arrive: WANDERER_ARRIVE });

// The Wanderer (docs/design/built/presences/WANDERER.md). Its body is the Listener's model until it has its own art (the
// art agent's follow-up); only its identity, its words and its walk are its own. It is the only presence that moves.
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
};
