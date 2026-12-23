import { expect, it } from 'vitest';
import acceptance from '../src/content/items/acceptance';
import { itemText } from '../src/i18n/content';
import { locale, setLocale } from '../src/i18n';

it('describes the bomb protection and heart container in both languages', () => {
  const previous = locale();
  try {
    setLocale('es');
    expect(itemText(acceptance).effect).toBe('Las explosiones de tus bombas ya no te dañan. +1 contenedor de corazón.');
    setLocale('en');
    expect(itemText(acceptance).effect).toBe('Your own bomb explosions no longer damage you. +1 heart container.');
  } finally { setLocale(previous); }
});
