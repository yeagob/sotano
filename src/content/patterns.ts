import type { PathName } from './palette';

export const PATTERN_PATH: Readonly<Record<string, PathName>> = {
  doubt: 'mind', 'second-guessing': 'mind', paralysis: 'mind',
  critic: 'mind', margin: 'mind', tribunal: 'mind',
  distraction: 'mind', noise: 'mind',
  cynicism: 'mind', dogma: 'mind', rumination: 'mind', shoulds: 'mind', 'what-if': 'mind',
  panic: 'will', alarm: 'will', dread: 'will',
  procrastination: 'will', backlog: 'will',
  autopilot: 'will', burnout: 'will', scarcity: 'will', shortcut: 'will',
  comparison: 'emotion', 'hall-of-mirrors': 'emotion',
  avoidance: 'emotion', gloom: 'emotion', isolation: 'emotion', numbness: 'emotion', pretence: 'emotion',
  resentment: 'emotion', sulk: 'emotion', undertow: 'emotion',
  perfectionism: 'body', 'not-yet': 'body',
  craving: 'body', impulse: 'body', reactivity: 'body', spark: 'body',
};

export const LINEAGE: Readonly<Record<string, string>> = {
  doubt: 'doubt', 'second-guessing': 'doubt', paralysis: 'doubt',
  critic: 'critic', margin: 'critic', tribunal: 'critic',
  panic: 'panic', alarm: 'panic', dread: 'panic',
  procrastination: 'procrastination', backlog: 'procrastination',
  comparison: 'comparison', 'hall-of-mirrors': 'comparison',
  distraction: 'distraction', noise: 'distraction',
  perfectionism: 'perfectionism', 'not-yet': 'perfectionism',
};

export const pathOf = (pattern: string): PathName | null => PATTERN_PATH[pattern] ?? null;
export const lineageOf = (pattern: string): string | null => LINEAGE[pattern] ?? null;

export type PartFamily = Exclude<PathName, 'milagros'>;

/** Ingredient affinities for non-projections, without assigning them a projection path. */
const NON_PROJECTION_PART_PATH: Readonly<Partial<Record<string, PartFamily>>> = {
  'ice-giant': 'will', 'mountain-goat': 'body', 'golden-eagle': 'body',
  'harbour-ray': 'emotion', 'harbour-shark': 'mind',
  wonder: 'mind', rootling: 'body', mossling: 'emotion', chirper: 'mind', delver: 'body',
  bubbler: 'body', ferryback: 'will', drifter: 'mind', inkmite: 'mind', cinderwalker: 'will',
  huddler: 'emotion', leafling: 'emotion', 'star-mite': 'emotion',
};

export function partFamilyOf(source: string): PartFamily | null {
  const path = NON_PROJECTION_PART_PATH[source] ?? pathOf(source);
  return path === 'milagros' ? null : path;
}
