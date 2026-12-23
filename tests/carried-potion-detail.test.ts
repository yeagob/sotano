import { afterEach, describe, expect, it } from 'vitest';
import { Hud } from '../src/game/hud';
import { flaskEffect, flaskName } from '../src/content/potion-text';
import type { Flask } from '../src/content/potions';
import { setLocale, t } from '../src/i18n';
import { keyLabel } from '../src/input/labels';
import { potionStatReadout } from '../src/game/potion-stat-readout';

const hud = Object.create(Hud.prototype) as { carriedDetail(c: Flask | number): string; inHandBlock(f: Flask): string };
afterEach(() => setLocale('en'));
describe('the selected carried flask on the Practices screen', () => {
  for (const language of ['en', 'es']) it('describes the actual selected item and uses the real drink binding in '+language, () => {
    setLocale(language);
    const stat: Flask = { potion: 'clear-infusion', iced: true };
    const special: Flask = { potion: 'questioning-tincture' };
    const h = hud.carriedDetail(stat);
    expect(h).toContain(flaskName(stat)); expect(h).toContain(potionStatReadout(stat));
    expect(h).toContain('data-stat'); expect(hud.inHandBlock(stat)).toContain(potionStatReadout(stat));
    expect(h).toContain(t('inv.consumeInPlay', { key: keyLabel('drink', 'keyboard') }));
    const why = hud.carriedDetail(special);
    expect(why).toContain(flaskEffect(special)); expect(why).not.toContain('data-stat');
    expect(why).not.toContain(t('inv.choose')); expect(hud.carriedDetail(1)).toContain(t('inv.choose'));
  });
});
