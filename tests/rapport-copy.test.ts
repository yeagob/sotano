import { expect, it } from 'vitest';
import rapport from '../src/content/items/rapport';
import { itemText, practiceTeaching } from '../src/i18n/content';
import { locale, setLocale } from '../src/i18n';

it('keeps the in-game effect concise in both languages', () => {
  const previous = locale();
  try {
    setLocale('es');
    expect(itemText(rapport).effect).toBe('Cuatro intenciones cargan un cubo suelto. La quinta lo rompe (negativa) o lo coloca (positiva). Con carga máxima palpita y explota según su polaridad al chocar rápido tras un lanzamiento o patada. En vuelo, los rayos rojos dañan; los blancos aumentan la alianza o curan a tus aliados.');
    setLocale('en');
    expect(itemText(rapport).effect).toBe('Four intentions charge a loose block. The fifth breaks it (negative) or places it (positive). At full charge it pulses and explodes by its polarity on a fast throw or kick impact. In flight, red rays damage; white rays build trust or heal allies.');
  } finally { setLocale(previous); }
});

it('uses the owner-approved name, short phrase and teaching in both languages', () => {
  const previous = locale();
  try {
    setLocale('es');
    expect(itemText(rapport)).toMatchObject({ name: 'Transmitir tu energía', description: 'Que tu energía nutra a las personas y los lugares que habitas' });
    expect(practiceTeaching(rapport)).toEqual({ quote: 'Que tu energía nutra a las personas y los lugares que habitas', lesson: 'Tu energía deja huella en las personas con las que te relacionas y en los espacios que habitas. Puedes transmitirla a través de tus palabras, tus gestos y tu manera de ser. Procura que tu paso por el mundo ayude a otros a crecer' });
    setLocale('en');
    expect(itemText(rapport)).toMatchObject({ name: 'Transmit Your Energy', description: 'Let your energy nourish the people around you and the places you inhabit.' });
    expect(practiceTeaching(rapport)).toEqual({ quote: 'Let your energy nourish the people around you and the places you inhabit.', lesson: 'Your energy leaves a mark on the people you interact with and the spaces you inhabit. You can convey it through your words, your gestures and your way of being. Let your passage through the world help others grow.' });
  } finally { setLocale(previous); }
});
