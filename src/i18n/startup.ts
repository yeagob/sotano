export const STORAGE_KEY = 'sotano.locale';

export function preferredLocales(search = '', saved?: string | null): string[] {
  return [new URLSearchParams(search).get('lang'), saved]
    .flatMap(value => value ? [value.toLowerCase().split(/[-_]/)[0]!] : []);
}

/** Used before the full game loads, including when its import fails. */
export function savedLocale(): string | null {
  try { return localStorage.getItem(STORAGE_KEY); }
  catch { return null; }
}
