import type { RunRandom } from '../core/rng';
import type { OuterLandmarkFactory } from './outer-landmark';

/** Final composition owns the version gate. Never turn landmarks on implicitly in an existing generator. */
export function outerLandmarkFactoryForRun(_run: RunRandom): OuterLandmarkFactory | undefined {
  return undefined;
}
