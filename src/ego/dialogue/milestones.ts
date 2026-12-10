import { isRecord } from './protocol';

/** The host records at most one authentic event in each broad chapter, never an action trail or timestamp. */
export const EGO_PHASES = ['early', 'middle', 'late'] as const;
export type EgoMilestonePhase = (typeof EGO_PHASES)[number];
export const EGO_MILESTONE_KINDS = ['first-passage', 'first-ascent', 'boss-allied', 'projection-allied', 'projection-released', 'first-brew', 'pact', 'meditation', 'secret-place', 'shadow-allied', 'origin'] as const;
export type EgoMilestoneKind = (typeof EGO_MILESTONE_KINDS)[number];
export interface EgoMilestone { readonly phase: EgoMilestonePhase; readonly kind: EgoMilestoneKind }

const phases: ReadonlySet<string> = new Set(EGO_PHASES);
const kinds: ReadonlySet<string> = new Set(EGO_MILESTONE_KINDS);

export function normalizeEgoMilestones(raw: unknown): readonly EgoMilestone[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Map<EgoMilestonePhase, EgoMilestone>();
  for (const item of raw.slice(0, 6)) {
    if (!isRecord(item) || Object.keys(item).length !== 2 ||
        typeof item.phase !== 'string' || typeof item.kind !== 'string' || !phases.has(item.phase) || !kinds.has(item.kind)) {
      continue;
    }
    const phase = item.phase as EgoMilestonePhase;
    const existing = seen.get(phase);
    const priority = (kind: string) => kind === 'first-ascent' || kind === 'boss-allied' ? 1 : 0;
    if (!existing || priority(item.kind) > priority(existing.kind)) {
      seen.set(phase, { phase, kind: item.kind as EgoMilestoneKind });
    }
  }
  return EGO_PHASES.flatMap(phase => seen.get(phase) ?? []);
}
