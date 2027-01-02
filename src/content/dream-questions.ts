export const DREAM_QUESTION_BEINGS = [
  'alarm', 'autopilot', 'avoidance', 'backlog', 'burnout', 'comparison', 'craving', 'critic', 'cynicism', 'distraction',
  'dogma', 'doubt', 'dread', 'gloom', 'hall-of-mirrors', 'impulse', 'isolation', 'margin', 'noise', 'not-yet',
  'numbness', 'panic', 'paralysis', 'perfectionism', 'pretence', 'procrastination', 'reactivity', 'resentment',
  'rumination', 'scarcity', 'second-guessing', 'shortcut', 'shoulds', 'spark', 'sulk', 'tribunal', 'undertow', 'what-if',
  'downpour', 'furnace', 'grudge', 'hoard', 'impostor', 'inertia', 'insatiable', 'many-faces', 'old-rule', 'overwhelm',
  'resistance', 'shadow', 'threshold-guardian', 'verdict',
] as const;
export const DREAM_QUESTION_GENERAL = [
  'dream-fear', 'dream-shelter', 'dream-weight', 'dream-love', 'dream-mask', 'dream-wish', 'dream-tired', 'dream-true',
  'dream-thanks', 'dream-awake',
] as const;
export const DREAM_QUESTIONS = [...DREAM_QUESTION_BEINGS, ...DREAM_QUESTION_GENERAL] as const;
export type DreamQuestionId = (typeof DREAM_QUESTIONS)[number];
export type DreamPick = 0 | 1 | 2 | 3;
export type DreamQuestionCopy = readonly [question: string, a: string, b: string, c: string, d: string];
export type DreamQuestionCatalog = Readonly<Record<DreamQuestionId, DreamQuestionCopy>>;
