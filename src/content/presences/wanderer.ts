import listener from './listener';
import { walkCircuit } from '../../enemies/behaviours';
import { WANDERER_ARRIVE, WANDERER_PACE } from './wanderer-walk';

// The Wanderer (docs/design/built/presences/WANDERER.md). Its body is the Listener's model until it has its own art (the
// art agent's follow-up); only its identity, its words and its walk are its own. It is the only presence that moves.
export default {
  ...listener,
  id: 'wanderer',
  name: 'The Wanderer',
  pattern: 'Wisdom on the way',
  speed: WANDERER_PACE,
  behaviour: walkCircuit({ arrive: WANDERER_ARRIVE }),
};
