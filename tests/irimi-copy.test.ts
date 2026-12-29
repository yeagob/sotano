import { expect, it } from 'vitest';
import irimi from '../src/content/items/irimi';
import { itemText } from '../src/i18n/content';
import { locale, setLocale } from '../src/i18n';

it('ends Irimi’s in-game description at the blocks breaking in both languages', () => {
  const previous = locale();
  try {
    setLocale('es');
    expect(itemText(irimi).effect).toBe('Doble toque en una dirección (doble empujón del stick, o el botón del cuerpo en el móvil) para impulsarte 4,5 bloques en esa dirección. Impulso hacia delante mirando hacia arriba para subir (hasta 3,5 bloques). Mantén pulsado para volar rápido; suelta para frenar. Intocable mientras impulsas: cada proyección que atraviesas recibe 7 de daño, y los bloques a tu paso se rompen.');
    setLocale('en');
    expect(itemText(irimi).effect).toBe('Double-tap a direction (double-flick the stick, or the body button on a phone) to dash 4.5 blocks that way. Dash forward while looking up to rise (up to 3.5 blocks). Hold to keep flying fast; release to stop. Untouchable while dashing: each projection you pass through takes 7 damage, and the blocks in your way break.');
  } finally { setLocale(previous); }
});
