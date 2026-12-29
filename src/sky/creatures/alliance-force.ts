import type { DamageKind } from '../../core/damage';

export const REFERENCE_ALLIANCE_FORCE = 15;
export const POSITIVE_BLAST_ALLIANCE_FORCE = 20 * REFERENCE_ALLIANCE_FORCE;

export const allianceForce = (kind: DamageKind, force: number): number =>
  kind === 'explosion' ? POSITIVE_BLAST_ALLIANCE_FORCE : Number.isFinite(force) ? Math.max(0, force) : 0;
