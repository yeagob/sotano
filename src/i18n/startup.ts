export const STORAGE_KEY = 'sotano.locale';

export function preferredLocales(search = '', saved?: string | null, browserLanguage?: string): string[] {
  return [new URLSearchParams(search).get('lang'), saved, browserLanguage]
    .flatMap(value => value ? [value.toLowerCase().split(/[-_]/)[0]!] : []);
}

/** Use the browser's primary language, not a secondary language in its preference list. */
export function browserLanguage(): string | undefined {
  // Basic Launch has no SDK locale: the portal requires English fallback, not the browser locale.
  if (CRAZYGAMES_BUILD) return 'en';
  return navigator.language || navigator.languages?.[0];
}

/** Used before the full game loads, including when its import fails. */
export function savedLocale(): string | null {
  try { return localStorage.getItem(STORAGE_KEY); }
  catch { return null; }
}
