import { hook } from '../items/types';

export const BEFRIEND_HOOK = 'befriend';

/** One shared positive-on-impact behavior for Making Friends and the Heart/Throat powers. */
export const befriend = () => hook('actorDamage', e => {
  if (e.ally) e.befriend = true;
}, { id: BEFRIEND_HOOK, priority: 40, target: 'projection' });
