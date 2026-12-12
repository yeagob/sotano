// The menu's Achievements section (issue #503, docs/design/built/progression/ACHIEVEMENTS.md §5): what the save's
// achievements record shows to the player. Pure and read-only: it takes the record and gives back the page's HTML. It
// never tracks, unlocks, counts or writes; the only path that unlocks is the tracker (achievements.ts `track`), fed by
// the session keeper. The DOM side (when the section opens, the language changes) is achievements-page.ts.
//
// The catalogue defines the numbered board. Each unlock reveals the same slot in every profile.
import { ACHIEVEMENTS, ACHIEVEMENT_CAP, RETIRED_ACHIEVEMENTS, type AchievementDef } from '../content/achievements';
import { locale, t, type MessageKey, type Params } from '../i18n';
import type { AchievementState } from './achievements';

export interface EarnedEntry {
  readonly id: string;
  readonly position: number;
  readonly time: number;
}

export interface AchievementsModel {
  readonly slots: readonly (EarnedEntry | null)[];
  readonly earned: readonly EarnedEntry[];
  readonly history: readonly Omit<EarnedEntry, 'position'>[];
  readonly locked: number;
  readonly cap: number;
}

export function achievementsModel(state: Pick<AchievementState, 'achievements'>, catalogue: readonly AchievementDef[] = ACHIEVEMENTS): AchievementsModel {
  const has = (id: string) => Object.prototype.hasOwnProperty.call(state.achievements, id);
  const slots = Array.from({ length: ACHIEVEMENT_CAP }, (_, i) => {
    const id = catalogue[i]?.id;
    return id !== undefined && has(id) ? { id, position: i + 1, time: state.achievements[id] } : null;
  });
  const earned = slots.filter((entry): entry is EarnedEntry => entry !== null);
  const history = catalogue !== ACHIEVEMENTS ? [] : RETIRED_ACHIEVEMENTS
    .filter(has).map(id => ({ id, time: state.achievements[id] })).sort((a, b) => a.time - b.time);
  return { slots, earned, history, locked: ACHIEVEMENT_CAP - earned.length, cap: ACHIEVEMENT_CAP };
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
  const row = (e: Omit<EarnedEntry, 'position'>, position?: number): string => {
    const when = earnedWhen(e.time, locale(), timeZone);
    const date = when === null ? '' : `<small class="ach-when">${th('achievements.date', { when })}</small>`;
    return `<li class="ach-row" data-focus tabindex="0" data-id="${esc(e.id)}"` +
      (position === undefined ? '>' : ` data-position="${position}"><span class="ach-number" aria-label="${th('achievements.slot', { n: position })}">${position}</span>`) +
      `<i class="ach-medal" aria-hidden="true"></i>` +
      `<span class="ach-text"><b class="ach-name">${th(`achievement.${e.id}.name` as MessageKey)}${position === undefined ? ` · ${th('achievements.retired')}` : ''}</b>` +
      date + `<span class="ach-desc">${th(`achievement.${e.id}.desc` as MessageKey)}</span></span></li>`;
  };
  const lockedLabel = th('achievements.locked');
  const board = m.slots.map((e, i) => e ? row(e, i + 1) :
    `<li class="ach-slot" data-position="${i + 1}" aria-label="${th('achievements.slot', { n: i + 1 })}: ${lockedLabel}">` +
    `<span class="ach-number" aria-hidden="true">${i + 1}</span><span aria-hidden="true">?</span></li>`).join('');
  const history = m.history.length ? `<h3 class="ach-hidden-title">${th('achievements.history')}</h3>` +
    `<ul class="ach-earned">${m.history.map(e => row(e)).join('')}</ul>` : '';
  return head + `<ol class="ach-board" data-focus tabindex="0" aria-label="${th('menu.achievements')}">${board}</ol>` + history;
}
