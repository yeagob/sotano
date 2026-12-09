// The menu's Achievements section (issue #503, docs/design/built/progression/ACHIEVEMENTS.md §5): what the save's
// achievements record shows to the player. Pure and read-only: it takes the record and gives back the page's HTML. It
// never tracks, unlocks, counts or writes; the only path that unlocks is the tracker (achievements.ts `track`), fed by
// the session keeper. The DOM side (when the section opens, the language changes) is achievements-page.ts.
//
// The page is a ladder of mastery levels: the counter `N / 100`, then each earned achievement in the order it was earned
// (its level, its name, the date and time it was earned in the language on screen, and its condition, the catalogue's
// `desc`), then one locked slot with a question mark for every level not yet earned, up to 100. The locked slots say
// nothing about what they hide, so the pending levels of issue #179 are slots like the others.

import { ACHIEVEMENTS, ACHIEVEMENT_CAP, RETIRED_BOOK_ACHIEVEMENTS, type AchievementDef } from '../content/achievements';
import { locale, t, type MessageKey, type Params } from '../i18n';
import type { AchievementState } from './achievements';

/** One earned achievement as the section lists it. `time` is the unlock time the save holds (ms since the epoch). */
export interface EarnedEntry {
  readonly id: string;
  /** Its place on the ladder: 1 for the first earned. */
  readonly level: number;
  readonly time: number;
  readonly retired?: true;
}

export interface AchievementsModel {
  /** The earned achievements, oldest first, at most 100. */
  readonly earned: readonly EarnedEntry[];
  /** The slots still locked: 100 minus the earned ones. */
  readonly locked: number;
  readonly cap: number;
}

/**
 * The section's content from the record. Known retired book IDs are shown only if already earned, like `mastery`.
 * Ordered by unlock time, ties in catalogue order; capped at 100. The record is read,
 * never changed.
 */
export function achievementsModel(state: Pick<AchievementState, 'achievements'>, catalogue: readonly AchievementDef[] = ACHIEVEMENTS): AchievementsModel {
  const own = (id: string) => Object.prototype.hasOwnProperty.call(state.achievements, id);
  const ids = catalogue.map(def => ({ id: def.id, retired: false }));
  if (catalogue === ACHIEVEMENTS) ids.push(...RETIRED_BOOK_ACHIEVEMENTS.map(id => ({ id, retired: true })));
  const found = ids
    .map(({ id, retired }, order) => ({ id, retired, order, time: own(id) ? state.achievements[id] : NaN }))
    .filter(e => own(e.id))
    .sort((a, b) => (a.time - b.time) || (a.order - b.order))
    .slice(0, ACHIEVEMENT_CAP);
  const earned = found.map((e, i): EarnedEntry => ({ id: e.id, level: i + 1, time: e.time, ...(e.retired ? { retired: true as const } : {}) }));
  return { earned, locked: ACHIEVEMENT_CAP - earned.length, cap: ACHIEVEMENT_CAP };
}

const formats = new Map<string, Intl.DateTimeFormat>();
/** The largest time a JavaScript Date holds (ms since the epoch); past it, `Intl.DateTimeFormat.format` throws. */
const MAX_DATE_MS = 8.64e15;

/**
 * The date and time an achievement was earned, in the language on screen and the player's own time zone: "Dec 5, 2026,
 * 3:04 PM" in English, "5 dic 2026, 15:04" in Spanish. Null for a time the save cannot vouch for (not a positive date).
 */
export function earnedWhen(time: number, code: string = locale(), timeZone?: string): string | null {
  if (!Number.isFinite(time) || time <= 0 || time > MAX_DATE_MS) return null;
  const k = `${code}|${timeZone ?? ''}`;
  let f = formats.get(k);
  if (!f) {
    f = new Intl.DateTimeFormat(code, { dateStyle: 'medium', timeStyle: 'short', ...(timeZone ? { timeZone } : {}) });
    formats.set(k, f);
  }
  return f.format(time);
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const th = (key: MessageKey, params?: Params) => esc(t(key, params));

/**
 * The section's HTML in the language on screen. Every earned row and the locked grid can take focus (`data-focus`), so
 * the arrows, the pad's stick and Tab move down the page and scroll it (landing-menu.ts `controls`).
 */
export function achievementsHtml(state: Pick<AchievementState, 'achievements'>, timeZone?: string): string {
  const m = achievementsModel(state);
  const percent = Math.round((m.earned.length / m.cap) * 100);
  const head =
    `<p class="ach-count" aria-label="${th('achievements.countLabel', { n: m.earned.length, cap: m.cap })}">` +
    `<b>${th('achievements.count', { n: m.earned.length, cap: m.cap })}</b>` +
    `<i class="ach-bar" aria-hidden="true"><i style="width:${percent}%"></i></i></p>`;
  const rows = m.earned.map(e => {
    const when = earnedWhen(e.time, locale(), timeZone);
    const line = when === null ? th('achievements.level', { level: e.level }) : th('achievements.earnedAt', { level: e.level, when });
    return `<li class="ach-row" data-focus tabindex="0" data-id="${esc(e.id)}">` +
      `<i class="ach-medal" aria-hidden="true"></i>` +
      `<span class="ach-text"><b class="ach-name">${th(`achievement.${e.id}.name` as MessageKey)}${e.retired ? ` · ${th('achievements.retired')}` : ''}</b>` +
      `<small class="ach-when">${line}</small>` +
      `<span class="ach-desc">${th(`achievement.${e.id}.desc` as MessageKey)}</span></span></li>`;
  }).join('');
  const earned = m.earned.length
    ? `<ol class="ach-earned">${rows}</ol>`
    : `<p class="ach-none">${th('achievements.none')}</p>`;
  if (m.locked === 0) return head + earned;
  const lockedLabel = th('achievements.locked');
  const slots = Array.from({ length: m.locked }, () => `<li class="ach-slot" title="${lockedLabel}">?</li>`).join('');
  const hidden =
    `<h3 class="ach-hidden-title">${th('achievements.hidden', { n: m.locked })}</h3>` +
    `<ul class="ach-locked" data-focus tabindex="0" aria-label="${th('achievements.hidden', { n: m.locked })}">${slots}</ul>`;
  return head + earned + hidden;
}
