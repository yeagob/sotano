import { afterEach, describe, expect, it } from 'vitest';
import { Hud } from '../src/game/hud';
import { flaskEffect, flaskName } from '../src/content/potion-text';
import type { Flask } from '../src/content/potions';
import { potionPages } from '../src/content/book/potion-guide';
import { setLocale, t } from '../src/i18n';
import { keyLabel } from '../src/input/labels';
import { Input } from '../src/input/input';
import { potionStatReadout } from '../src/game/potion-stat-readout';

const hud = Object.create(Hud.prototype) as { carriedDetail(c: Flask | number): string; inHandBlock(f: Flask): string };
const device = Object.create(Input.prototype) as Input;
afterEach(() => { device.use('keyboard'); setLocale('en'); });
describe('the selected carried flask on the Practices screen', () => {
  for (const language of ['en', 'es'] as const) it('describes the actual selected item and uses the real drink binding in '+language, () => {
    setLocale(language);
    const stat: Flask = { potion: 'clear-infusion', iced: true };
    const special: Flask = { potion: 'questioning-tincture' };
    const h = hud.carriedDetail(stat);
    expect(h).toContain(flaskName(stat)); expect(h).toContain(potionStatReadout(stat));
    expect(h).toContain('data-stat'); expect(hud.inHandBlock(stat)).toContain(potionStatReadout(stat));
    expect(h).toContain(t('inv.consumeHint', { key: keyLabel('drink', 'keyboard') }));
    expect(h).not.toMatch(/volver al juego|return to play/i);
    const why = hud.carriedDetail(special);
    expect(why).toContain(flaskEffect(special)); expect(why).not.toContain('data-stat');
    const expected = language === 'es'
      ? 'La siguiente puerta o cofre cerrado pide una llave menos. Durante un máximo de 240 segundos.'
      : 'The next locked door or chest asks one key less. For up to 240 seconds.';
    expect(flaskEffect(special)).toBe(expected);
    const plate = potionPages(language).flatMap(page => Object.values(page.panels).flatMap(slot => Object.values(slot)))
      .find(panel => panel?.id === 'potion-guide-questioning-tincture');
    expect(plate?.layout === 'plate' ? plate.text : undefined).toBe(expected);
    expect(why).not.toContain(t('inv.choose')); expect(hud.carriedDetail(1)).toContain(t('inv.choose'));
    device.use('gamepad'); expect(hud.carriedDetail(special)).toContain(t('inv.consumeHint', { key: keyLabel('drink', 'gamepad') }));
    device.use('touch'); expect(hud.carriedDetail(special)).toContain(t('inv.consumeHint.touch'));
  });
});
