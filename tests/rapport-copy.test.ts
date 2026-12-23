import { expect, it } from 'vitest';
import rapport from '../src/content/items/rapport';
import { itemText } from '../src/i18n/content';
import { locale, setLocale } from '../src/i18n';

it('keeps the in-game effect concise in both languages', () => {
  const previous = locale();
  try {
    setLocale('es');
    expect(itemText(rapport).effect).toBe('Las intenciones negativas cargan los cubos sueltos. El tercer impacto detona el cubo como una bomba, donde las bombas funcionan. Al patear o lanzar un cubo cargado, electrocuta a las proyecciones hostiles mientras se mueve.');
    setLocale('en');
    expect(itemText(rapport).effect).toBe('Negative intentions charge loose blocks. The third hit detonates the block like a bomb, where bombs work. Kicked or thrown charged blocks zap hostile projections while moving.');
  } finally { setLocale(previous); }
});
