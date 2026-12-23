import { expect, it } from 'vitest';
import { ITEM_BY_ID } from '../src/content/items';
import { itemText } from '../src/i18n/content';
import { locale, setLocale } from '../src/i18n';

it('uses simple 14% and 7% notation in every consumption practice with this progression', () => {
  const previous = locale();
  const ids = ['distillation', 'grace', 'harahachibu', 'herbalism', 'mindfuleating', 'nourishment', 'teaceremony', 'spagyric'];
  try {
    for (const lang of ['es', 'en'] as const) {
      setLocale(lang);
      for (const id of ids) {
        const effect = itemText(ITEM_BY_ID.get(id)!).effect;
        expect(effect, id).toMatch(/14\s?%/);
        expect(effect, id).toMatch(/7\s?%/);
        expect(effect, id).not.toMatch(/percentage points|puntos porcentuales/);
        if (id !== 'spagyric') expect(effect, id).toMatch(/56\s?%/);
      }
    }
  } finally { setLocale(previous); }
});
