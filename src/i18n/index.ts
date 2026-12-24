// Localization: every word the player reads goes through here (docs/architecture/LOCALIZATION.md).
// English is the source language; other locales are catalogs of the same shape. A missing
// message falls back to English, so a gap in a translation never breaks the game.
//
// This module is a leaf: it never reads game state, and nothing in the simulation reads it.
// Changing language mid-run cannot change the run.

import { EN, type MessageKey } from './locales/en';
import { LOCALES, type Catalog, type Message } from './locales';
import { preferredLocales } from './startup';

export type { MessageKey } from './locales/en';
export type Params = Record<string, string | number>;

export { STORAGE_KEY } from './startup';
const BY_CODE = new Map(LOCALES.map(l => [l.code, l]));

let current: Catalog = EN;
const listeners = new Set<() => void>();

/** The active locale's code ('en', 'es'…). */
export const locale = () => current.code;
/** The active catalog (content translations live here; see i18n/content.ts). */
export const catalog = () => current;

/** URL override, explicit stored selection, browser language, then English. */
export function detectLocale(env: { search?: string; saved?: string | null; browserLanguage?: string }): string {
  return preferredLocales(env.search, env.saved, env.browserLanguage).find(code => BY_CODE.has(code)) ?? EN.code;
}

/** Switches language and notifies (saving the choice and the DOM are i18n/dom.ts's job). */
export function setLocale(code: string) {
  const next = BY_CODE.get(code) ?? EN;
  if (next === current) return;
  current = next;
  for (const fn of listeners) fn();
}

/** Called after every language change (re-render anything that shows text). Returns an unsubscribe. */
export function onLocaleChange(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/**
 * The message `key` in the current locale. `{name}` placeholders take `params.name` (numbers
 * are formatted for the locale). Plural messages pick their form from `params.count ?? params.n`.
 * The result is plain text: escape it before putting it into HTML.
 */
export function t(key: MessageKey, params?: Params): string {
  return translate(current, key, params);
}

/** Fixed-language content is formatted in its own locale without changing the player's UI language. */
export function tInLocale(code: string, key: MessageKey, params?: Params): string {
  return translate(BY_CODE.get(code) ?? EN, key, params);
}

function translate(selected: Catalog, key: MessageKey, params?: Params): string {
  const msg: Message | undefined = selected.messages[key] ?? EN.messages[key];
  return fill(pick(msg ?? key, params, selected.code), params, selected.code);
}

function pick(msg: Message, params: Params | undefined, code: string): string {
  if (typeof msg === 'string') return msg;
  const n = Number(params?.count ?? params?.n ?? 0);
  return msg[plurals(code).select(n)] ?? msg.other;
}

/** Replaces `{name}` placeholders (numbers formatted for the locale). */
export function fill(text: string, params?: Params, code = current.code) {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (all, name: string) => {
    const v = params[name];
    return v === undefined ? all : typeof v === 'number' ? fmtNum(v, undefined, code) : v;
  });
}

const pluralCache = new Map<string, Intl.PluralRules>();
function plurals(code: string) {
  let p = pluralCache.get(code);
  if (!p) { p = new Intl.PluralRules(code); pluralCache.set(code, p); }
  return p;
}

const numCache = new Map<string, Intl.NumberFormat>();
/**
 * A number in the current locale ('1.25' / '1,25'). With `digits`, exactly that many decimals;
 * without, up to two.
 */
export function fmtNum(v: number, digits?: number, code = current.code): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '—';
  const k = `${code}:${digits ?? ''}`;
  let f = numCache.get(k);
  if (!f) {
    f = new Intl.NumberFormat(code, digits === undefined
      ? { maximumFractionDigits: 2, useGrouping: false }
      : { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false });
    numCache.set(k, f);
  }
  return f.format(v);
}

/** Every shipped locale, for the language selector. */
export const locales = () => LOCALES.map(l => ({ code: l.code, name: l.name }));
