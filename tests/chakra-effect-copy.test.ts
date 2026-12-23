import { expect, it, vi } from 'vitest';
import { CHAKRAS, chakraSynergyId } from '../src/content/chakras';
import { SYNERGIES } from '../src/content/synergies';
import { chakraEffect, synergyText } from '../src/i18n/content';
import { locale, setLocale, t } from '../src/i18n';
import { Game } from '../src/game/game';
import { Hud, type CardLine } from '../src/game/hud';
import { InventoryPanels } from '../src/game/inventory-panels';

vi.hoisted(() => {
  const g = globalThis as { matchMedia?: unknown };
  g.matchMedia ??= () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined });
});

it('uses the same practical effect for all seven opening cards and active Practices rows, in both languages', () => {
  const previous = locale();
  const values = [['15', '30'], ['15'], ['15', '20'], ['2'], ['25', '15'], ['25', '1'], ['50']];
  try {
    for (const lang of ['es', 'en'] as const) {
      setLocale(lang);
      const active = new Set(CHAKRAS.map(chakraSynergyId));
      const hud = Object.assign(Object.create(Hud.prototype), { inventoryPanels: new InventoryPanels() });
      const panel = hud.chakraTree({ inventory: { countTag: () => 4 } }, active, new Set(CHAKRAS)) as string;
      expect(panel.match(/class="on"/g)).toHaveLength(7);
      for (const [i, chakra] of CHAKRAS.entries()) {
        const power = SYNERGIES.find(s => s.id === chakraSynergyId(chakra))!;
        const effect = chakraEffect(chakra);
        expect(effect).toBe(synergyText(power).description);
        for (const value of values[i]) expect(effect).toContain(value);
        expect(panel).toContain(effect);
        const g = Object.assign(Object.create(Game.prototype), {
          rite: { chakra }, showChakraWall() {}, hud: { presenceCard: vi.fn() },
        });
        g.riteCues(['card']);
        const [name, lines, , kicker] = g.hud.presenceCard.mock.calls[0] as [string, CardLine[], unknown, string];
        expect(name).toBe(`chakra.${chakra}`);
        expect(kicker).toBe('chakra.rite.kicker');
        expect(typeof lines[0]).toBe('function');
        expect((lines[0] as () => string)()).toBe(effect);
        expect(lines[1]).toBe('chakra.rite.permanent');
      }
      for (const c of ['heart', 'throat'] as const) {
        expect(chakraEffect(c)).toContain(lang === 'es' ? 'intenciones positivas' : 'positive intentions');
      }
      expect(t('chakra.rite.permanent')).toContain(lang === 'es' ? 'partidas futuras' : 'future runs');
    }
  } finally { setLocale(previous); }
});
