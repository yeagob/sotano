export { buildEgoReflection } from './client';
export { createEgoDialogue, decodeEgoSnapshot, type EgoSnapshot, type EgoView } from './cursor';
export { localEgoReflection } from './narration';
export { mountEgoDialogue, type EgoDialogueOverlay, type EgoDialogueOverlayOptions } from './overlay';
export { decodeEgoScript, normalizeEgoFacts, EGO_BEAT_COUNT, type EgoBeat, type EgoChoiceIndex, type EgoFacts, type EgoLocale, type EgoScript } from './protocol';

export { createEgoJournal, cleanEgoJournalSummary, decodeEgoJournal, decodeEgoJournalHandle, summarizeEgoJournal, EGO_JOURNAL_KEY, EGO_JOURNAL_MAX_RUNS, JOURNAL_ZONES, JOURNAL_SECRET_PLACES, JOURNAL_PACTS, type EgoJournalHandle, type EgoJournalSummary, type EgoJournalEntry, type EgoJournalStorage, type JournalZone, type JournalPact, type JournalMeditation, type JournalOutcome } from './journal';
export { normalizeEgoMilestones, EGO_PHASES, EGO_MILESTONE_KINDS, type EgoMilestone, type EgoMilestonePhase, type EgoMilestoneKind } from './milestones';

export { prepareRequiredEgoPreview, mountEgoPreviewFailure, type EgoPreviewFailure, type EgoPreviewResult, type EgoPreviewFailureOptions, type EgoPreviewRequest } from './preview';
