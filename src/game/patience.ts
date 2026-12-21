import { HELIX_SHARE, TRIAD_SHARE, volleyShare } from '../combat/intents';
import type { IntentSpec } from './events';

const WAIT = 2;
const BANKED_SECONDS = 3;
const LIMIT = 7;

export class Patience {
  private elapsed = 0;
  get fraction(): number { return this.elapsed / WAIT; }

  tick(dt: number, held: boolean) {
    this.elapsed = held ? Math.min(WAIT, this.elapsed + Math.max(0, dt)) : 0;
  }

  reset() { this.elapsed = 0; }

  /** Only a successful ordinary shot consumes charge. Special weapon attacks keep their own rules. */
  consume(held: boolean): boolean {
    const ready = held && this.elapsed >= WAIT - 1e-9;
    this.reset();
    return ready;
  }
}

/** Fold existing volley/formation damage into a single fan so their children cannot exceed seven. */
export function patienceBurst(spec: IntentSpec, cadence: number) {
  const count = Math.max(1, Math.round(cadence * BANKED_SECONDS));
  const volley = Math.max(1, Math.round(spec.volley));
  let volleyWeight = 0;
  for (let k = 0; k < volley; k++) { volleyWeight += volleyShare(spec, k); }
  const formation = spec.formation;
  const weight = volleyWeight * (formation ? (formation.triad ? TRIAD_SHARE : 1) * (formation.spiral ? 1 + 2 * HELIX_SHARE : 3) : 1);
  const total = Math.min(LIMIT, count * volley * (formation ? 3 : 1));
  const force = count * weight / total;
  const radius = spec.radius * count * volley * (formation ? 3 : 1) / total;
  return { total, spec: { ...spec, volley: 1, leadVolleyShare: undefined, formation: undefined, damage: spec.damage * force, mining: spec.mining * force, radius } };
}
