import { normalizeEgoMilestones, type EgoMilestoneKind } from './milestones';
import { EN_EGO } from '../../i18n/locales/ego-dialogue.en';
import { ES_EGO } from '../../i18n/locales/ego-dialogue.es';
import { EGO_VERSION, egoLocale, isRecord, normalizeEgoFacts, type EgoFacts, type EgoLocale, type EgoScript } from './protocol';

type BeatCopy = readonly [line: string, question: string, a: string, aReply: string, b: string, bReply: string];
export interface EgoNarrationCatalog {
  title: string;
  progress: string;
  continue: string;
  closing: string;
  beats: readonly BeatCopy[];
  milestones: Readonly<Record<EgoMilestoneKind, BeatCopy>>;
  counts: Readonly<Partial<Record<keyof EgoFacts, BeatCopy>>>;
}

export const egoCopy = (locale: EgoLocale): EgoNarrationCatalog => locale === 'es' ? ES_EGO : EN_EGO;
const nums = new Map<EgoLocale, Intl.NumberFormat>();
export function egoNumber(locale: EgoLocale, count: number): string {
  let number = nums.get(locale);
  if (!number) {
    number = new Intl.NumberFormat(locale);
    nums.set(locale, number);
  }
  return number.format(count);
}

export function localEgoReflection(language: string, input: unknown): EgoScript {
  const locale = egoLocale(language);
  const c = egoCopy(locale);
  const facts = normalizeEgoFacts(input);
  const markers = normalizeEgoMilestones(isRecord(input) ? input.milestones : undefined);
  const cue = (phase: 'early' | 'middle' | 'late', exclude?: EgoMilestoneKind) => {
    const actual = markers.find(m => m.phase === phase && m.kind !== exclude);
    return actual ? c.milestones[actual.kind] : undefined;
  };
  const counted = (key: keyof EgoFacts): BeatCopy | undefined => {
    const n = facts[key];
    const copy = c.counts[key];
    if (!copy || !n) {
      return undefined;
    }
    const [line, ...rest] = copy;
    return [line.replace('{n}', egoNumber(locale, n)), ...rest];
  };
  // Three chapters; each substituted question comes with its own supported fact, not a random appendix.
  // Baseline questions refer to scenes that the player necessarily passed to reach this local dialogue.
  const picks = [
    c.beats[0], cue('early') ?? counted('earlyRooms') ?? c.beats[1], c.beats[2],
    cue('middle', 'boss-allied') ?? counted('projectionsBefriended') ?? counted('potionsBrewed') ?? c.beats[3],
    counted('bossAllies') ?? (markers.some(m => m.phase === 'middle' && m.kind === 'boss-allied') ? c.milestones['boss-allied'] : c.beats[4]),
    cue('late', 'shadow-allied') ?? counted('lateRooms') ?? c.beats[5],
    c.beats[6], counted('caveSteps') ?? c.beats[7], c.beats[8], c.beats[9],
  ];
  const beats = picks.map(([line, question, a, aReply, b, bReply]) => ({
    line, question, choices: [{ label: a, reply: aReply }, { label: b, reply: bReply }] as const,
  }));
  return { version: EGO_VERSION, locale, beats, closing: c.closing, source: 'local' };
}
