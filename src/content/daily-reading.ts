// The daily-reading contract is independent of generation. No ACIM text is bundled here (#1261).
export const YEAR_LESSONS = 365;
export const DAILY_READING_LANGUAGE = 'en' as const;
/** Deliberately blocked until written worldwide distribution permission and owner approval exist. */
export const DAILY_READING_RELEASE_ENABLED = false;

export interface ReadingDay {
  readonly date: string;
  readonly day: number;
  readonly lesson: number;
  readonly year: number;
}
/** Local calendar date, with civil-day arithmetic independent of DST. Feb 29 repeats Feb 28: Mar 1 remains lesson 60. */
export function readingDay(date: Date): ReadingDay {
  const year = date.getFullYear(), month = date.getMonth(), day = date.getDate();
  const ordinal = 1 + (Date.UTC(year, month, day) - Date.UTC(year, 0, 1)) / 86400000;
  const leap = Date.UTC(year, 2, 1) - Date.UTC(year, 1, 1) === 29 * 86400000;
  const lesson = ordinal - (leap && (month >= 2 || month === 1 && day === 29) ? 1 : 0);
  return { year, day: ordinal, lesson, date: [year, String(month + 1).padStart(2, '0'), String(day).padStart(2, '0')].join('-') };
}

export interface ReadingLesson { readonly number: number; readonly text: string }
export interface AuthorizedReadingEdition {
  readonly edition: string;
  /** Reference to recorded, verified rights-holder approval (not credentials or correspondence). */
  readonly permissionRef: string;
  readonly territory: 'worldwide';
  readonly gamesAndDistribution: true;
  readonly exactText: true;
  readonly language: typeof DAILY_READING_LANGUAGE;
  readonly lessons: readonly ReadingLesson[];
}
/** Never fill this until rights are cleared for this precise edition, language and distribution. */
const APPROVED_EDITION: AuthorizedReadingEdition | undefined = undefined;
export function authorizedLesson(pack: AuthorizedReadingEdition | undefined, day: ReadingDay): ReadingLesson | null {
  if (!pack || !pack.permissionRef.trim() || !pack.edition.trim() || pack.territory !== 'worldwide' ||
      pack.gamesAndDistribution !== true || pack.exactText !== true || pack.language !== DAILY_READING_LANGUAGE ||
      pack.lessons.length !== YEAR_LESSONS ||
      !pack.lessons.every((lesson, i) => lesson.number === i + 1 && typeof lesson.text === 'string' && !!lesson.text.trim())) return null;
  return pack.lessons[day.lesson - 1] ?? null;
}
export function dailyLesson(day: ReadingDay): ReadingLesson | null {
  return DAILY_READING_RELEASE_ENABLED ? authorizedLesson(APPROVED_EDITION, day) : null;
}

export interface ReadingPagination { readonly pages: readonly string[]; readonly remaining: string }
/** Each page is an exact substring. Prefer paragraph/whitespace boundaries; never paraphrase, insert words or silently drop text. */
export function paginateReading(text: string, capacity: number, fits: (part: string) => boolean): ReadingPagination {
  const pages: string[] = [];
  let remaining = text;
  while (remaining && pages.length < capacity) {
    if (fits(remaining)) { pages.push(remaining); remaining = ''; break; }
    const cutPoints = [...remaining.matchAll(/\s+/gu)].map(m => m.index! + m[0].length).filter(e => e < remaining.length);
    let lo = 0, hi = cutPoints.length - 1, best = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, cut = cutPoints[mid]!;
      if (fits(remaining.slice(0, cut))) { best = cut; lo = mid + 1; } else hi = mid - 1;
    }
    if (!best) break; // an indivisible word does not fit: return remainder, rather than alter it
    pages.push(remaining.slice(0, best));
    remaining = remaining.slice(best);
  }
  return { pages, remaining };
}
