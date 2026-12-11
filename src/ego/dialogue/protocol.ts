/** Versioned, small, non-identifying input. Nothing can be inferred from a missing fact: it is omitted. */
export const EGO_BEAT_COUNT = 10;
export const EGO_VERSION = 1;
export const EGO_FACT_LIMITS = {
  floorsVisited: 10, roomsCleared: 900, bossAllies: 9, projectionsReleased: 2000,
  projectionsBefriended: 2000, potionsBrewed: 200, practicesFound: 200, caveSteps: 4000,
  earlyRooms: 300, middleRooms: 300, lateRooms: 300,
} as const;
export type EgoFacts = Partial<Record<keyof typeof EGO_FACT_LIMITS, number>>;
export type EgoLocale = 'en' | 'es';
export type EgoChoiceIndex = 0 | 1;
export interface EgoChoice { readonly label: string; readonly reply: string }
export interface EgoBeat {
  readonly line: string;
  readonly question: string;
  readonly choices: readonly [EgoChoice, EgoChoice];
}
export interface EgoScript {
  readonly version: 1;
  readonly locale: EgoLocale;
  readonly beats: readonly EgoBeat[];
  readonly closing: string;
  readonly source: 'local' | 'remote';
}

export const egoLocale = (locale: string): EgoLocale => locale.toLowerCase().split(/[-_]/)[0] === 'es' ? 'es' : 'en';
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const own = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);
const hasExactly = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).length === keys.length && keys.every(key => own(value, key));

/** Browser boundary: produce a fresh, canonical object rather than serializing any save or analytics record. */
export function normalizeEgoFacts(raw: unknown): EgoFacts {
  const clean: EgoFacts = {};
  if (!isRecord(raw)) {
    return clean;
  }
  for (const [field, max] of Object.entries(EGO_FACT_LIMITS) as [keyof EgoFacts, number][]) {
    const n = own(raw, field) ? raw[field] : undefined;
    if (typeof n === 'number' && Number.isFinite(n)) {
      clean[field] = Math.min(max, Math.max(0, Math.floor(n)));
    }
  }
  return clean;
}

/** Static request fixtures for adult-only private preview, never based on a real run. */
const SYNTHETIC = { 'roots-sample': {
  floorsVisited: 9, roomsCleared: 31, bossAllies: 9, projectionsReleased: 7,
  projectionsBefriended: 12, potionsBrewed: 4, caveSteps: 1020, earlyRooms: 5, middleRooms: 14, lateRooms: 12,
} } satisfies Record<string, EgoFacts>;
export type EgoSyntheticFixture = keyof typeof SYNTHETIC;
export interface EgoFixtureRequest { readonly version: 1; readonly locale: EgoLocale; readonly fixture: EgoSyntheticFixture }
export interface EgoRequest { readonly version: 1; readonly locale: EgoLocale; readonly facts: EgoFacts }
export function parseEgoRequest(raw: unknown): EgoRequest | null {
  if (!isRecord(raw) || !hasExactly(raw, ['version', 'locale', 'fixture']) || raw.version !== EGO_VERSION ||
      (raw.locale !== 'es' && raw.locale !== 'en') || raw.fixture !== 'roots-sample') {
    return null;
  }
  return { version: EGO_VERSION, locale: raw.locale, facts: { ...SYNTHETIC[raw.fixture] } };
}

// Plain language rendered via textContent. Invisible controls or markup are invalid in provider and save output.
const boundedText = (x: unknown, length: number): x is string =>
  typeof x === 'string' && x.length > 0 && x.length <= length && x.trim() === x && !/[<>\p{Cc}\p{Cf}]/u.test(x);

export const EGO_PROVIDER_LINE_LIMIT = 180;

/** Strict proof the provider supplied one short monologue sentence for each authored moment. */
export function decodeEgoLines(raw: unknown): readonly string[] | null {
  if (!isRecord(raw) || !hasExactly(raw, ['lines']) || !Array.isArray(raw.lines) || raw.lines.length !== EGO_BEAT_COUNT) {
    return null;
  }
  return raw.lines.every(line => boundedText(line, EGO_PROVIDER_LINE_LIMIT)) ? [...raw.lines] : null;
}

function readChoice(raw: unknown): EgoChoice | null {
  if (!isRecord(raw) || !hasExactly(raw, ['label', 'reply']) || !boundedText(raw.label, 80) || !boundedText(raw.reply, 150)) {
    return null;
  }
  return { label: raw.label, reply: raw.reply };
}

/** A save is untrusted. Never resume malformed generated copy or an invalid number of decisions. */
export function decodeEgoScript(raw: unknown): EgoScript | null {
  if (!isRecord(raw) || !hasExactly(raw, ['version', 'locale', 'beats', 'closing', 'source']) ||
      raw.version !== EGO_VERSION || (raw.locale !== 'es' && raw.locale !== 'en') ||
      (raw.source !== 'local' && raw.source !== 'remote') || !boundedText(raw.closing, 200) ||
      !Array.isArray(raw.beats) || raw.beats.length !== EGO_BEAT_COUNT) {
    return null;
  }
  const beats: EgoBeat[] = [];
  for (const candidate of raw.beats) {
    if (!isRecord(candidate) || !hasExactly(candidate, ['line', 'question', 'choices']) ||
        !boundedText(candidate.line, 240) || !boundedText(candidate.question, 130) ||
        !Array.isArray(candidate.choices) || candidate.choices.length !== 2) {
      return null;
    }
    const a = readChoice(candidate.choices[0]);
    const b = readChoice(candidate.choices[1]);
    if (!a || !b || a.label === b.label) {
      return null;
    }
    beats.push({ line: candidate.line, question: candidate.question, choices: [a, b] });
  }
  return { version: EGO_VERSION, locale: raw.locale, source: raw.source, beats, closing: raw.closing };
}
