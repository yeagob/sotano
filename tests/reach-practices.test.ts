import { afterEach, describe, expect, it } from 'vitest';
import { ITEM_BY_ID } from '../src/content/items';
import { computeStats, BASE_STATS, type StatMod } from '../src/core/stats';
import { itemText, practiceTeaching } from '../src/i18n/content';
import { practiceDetailHtml } from '../src/game/practice-card';
import { setLocale } from '../src/i18n';

// Three practices that did not add reach before (issue #162, owner decision on PR #171): each adds
// one block of block reach through the existing `reach` stat. Grounding's reviewed prose describes its contact and launch changes; its stats list shows the retained reach.
const REACH_PRACTICES = ['selfefficacy', 'secondbrain', 'grounding'] as const;

afterEach(() => setLocale('en'));

/** The stat mods a practice gives while it is held (its own `stats` list, tagged with its id). */
function mods(id: string): StatMod[] {
  return (ITEM_BY_ID.get(id)?.stats ?? []).map(s => ({ ...s, source: id }));
}

describe('reach practices (issue #162)', () => {
  it('each of the three adds exactly one block of reach through the reach stat', () => {
    for (const id of REACH_PRACTICES) {
      const reach = (ITEM_BY_ID.get(id)?.stats ?? []).filter(s => s.stat === 'reach');
      expect(reach, id).toEqual([{ stat: 'reach', layer: 'add', value: 1 }]);
      expect(computeStats(mods(id)).reach, id).toBe(BASE_STATS.reach + 1);
    }
  });

  it('holding one of them takes the starting reach of 4 to 5 blocks', () => {
    expect(BASE_STATS.reach).toBe(4);
    for (const id of REACH_PRACTICES) expect(computeStats(mods(id)).reach, id).toBe(5);
  });

  it('keeps the practice own effects next to the reach (Second Brain carry, Grounding kick)', () => {
    expect(computeStats(mods('secondbrain')).carry).toBe(BASE_STATS.carry + 2);
    expect(computeStats(mods('grounding')).kick).toBe(BASE_STATS.kick * 2);
    // mining and damage stay at base for the reach practices that do not touch them
    for (const id of REACH_PRACTICES) {
      const s = computeStats(mods(id));
      expect(s.mining, id).toBe(BASE_STATS.mining);
      expect(s.damage, id).toBe(BASE_STATS.damage);
    }
  });

  it('the other effect descriptions continue to state the reach in both languages', () => {
    for (const id of REACH_PRACTICES.filter(id => id !== 'grounding')) {
      const def = ITEM_BY_ID.get(id)!;
      expect(def.effect, id).toMatch(/(?:Placement reach|Reach) \+1 block\.$/);
      setLocale('es');
      expect(itemText(def).effect, id).toMatch(/Alcance(?: de colocación)? \+1 bloque\.$/);
      setLocale('en');
    }
  });
  it('Grounding retains the reach in its stats section without altering the approved effect', () => {
    const def = ITEM_BY_ID.get('grounding')!;
    for (const lang of ['en', 'es'] as const) {
      setLocale(lang);
      const html = practiceDetailHtml(def, itemText(def), practiceTeaching(def), [], () => '');
      expect(html).toMatch(/stat-reach|reach|alcance/i);
    }
    expect(computeStats(mods('grounding')).reach).toBe(BASE_STATS.reach + 1);
  });
});
