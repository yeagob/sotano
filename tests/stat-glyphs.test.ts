import { describe, expect, it, afterEach } from 'vitest';
import { BASE_STATS, statLabel, type StatName } from '../src/core/stats';
import { setLocale, t } from '../src/i18n';
import { STAT_PIXELS, statGlyph, formattedMod, statLegendRow, statModsHtml } from '../src/game/stat-glyphs';
import { potionStatReadout } from '../src/game/potion-stat-readout';
import { ECHO_ITEMS } from '../src/content/echo';
import { flaskEffect } from '../src/content/potion-text';

afterEach(() => setLocale('en'));
describe('stat readouts', () => {
  it('covers the whole stat model with distinct nonempty 7×7 silhouettes', () => {
    const codes = Object.values(STAT_PIXELS);
    expect(Object.keys(STAT_PIXELS).sort()).toEqual(Object.keys(BASE_STATS).sort());
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) expect(code).toMatch(/^(?:[0-7][a-f0-9]){7}$/);
  });
  it.each(['en','es'])('names each icon for screen readers even after a language switch (%s)', lang => {
    setLocale(lang);
    for (const stat of Object.keys(BASE_STATS) as StatName[]) {
      expect(statGlyph(stat)).toContain('aria-label="'+statLabel(stat)+'"');
      expect(statGlyph(stat)).toContain('shape-rendering="crispEdges"');
    }
  });
  it.each(['en','es'])('shows every text name in the inventory legend but not compact chips (%s)', lang => {
    setLocale(lang);
    for (const stat of Object.keys(BASE_STATS) as StatName[]) {
      const row = statLegendRow(stat, BASE_STATS[stat]);
      expect(row).toContain('<span class="stat-label">'+statLabel(stat)+'</span>');
      expect(row).toContain('<dd>');
      expect(row).not.toContain('<details');
      expect(statModsHtml([{stat, layer:'add', value:1}])).not.toContain('class="stat-label"');
    }
  });
  it.each([
    ['en', 'Invulnerability', 'Shot Drop', 'invulnerability'],
    ['es', 'Invulnerabilidad', 'Caída del disparo', 'invulnerabilidad'],
  ] as const)('uses the same defensive stat name in descriptions and readouts (%s)', (lang, shield, drop, potionWord) => {
    setLocale(lang);
    expect(statLegendRow('invuln', BASE_STATS.invuln)).toContain('>' + shield + '</span>');
    expect(statModsHtml([{stat:'invuln',layer:'mul',value:1.2}])).toContain('title="' + shield + '"');
    expect(statLabel('gravity')).toBe(drop);
    expect(t('potion.tender-elixir.effect', { rooms: 60 })).toContain(potionWord);
  });
  it('distinguishes add, multiply and replace and keeps signed time units', () => {
    setLocale('en');
    expect(formattedMod({stat:'invuln',layer:'add',value:1})).toMatch(/\+1.*s/);
    expect(formattedMod({stat:'damage',layer:'mul',value:.5})).toContain('×');
    expect(formattedMod({stat:'damage',layer:'final',value:3})).toMatch(/^=/);
  });
  it('preserves both modifiers, iced duration, special mechanics and non-stat fallback', () => {
    setLocale('en');
    const clear = potionStatReadout({potion:'clear-infusion',iced:true})!;
    expect(clear).toContain('data-stat="range"');
    expect(clear).toContain('data-stat="shotSpeed"');
    expect(clear).toContain('240');
    expect(potionStatReadout({potion:'berserker-draught'})).toContain('bounce off');
    expect(potionStatReadout({potion:'echo-draught', echo:ECHO_ITEMS[0].id})).toContain('data-stat');
    expect(potionStatReadout({potion:'questioning-tincture'})).toBeNull();
    expect(potionStatReadout({potion:'plain-tonic'})).toBeNull();
  });
  it.each(['en','es'])('keeps the localized potion explanation beside stat glyphs (%s)', lang => {
    setLocale(lang);
    const flask = {potion:'clear-infusion', iced:true} as const;
    const result = potionStatReadout(flask)!;
    expect(result).toContain(flaskEffect(flask));
    const compact = potionStatReadout(flask, true)!;
    expect(compact).not.toContain(flaskEffect(flask));
    expect(compact).toContain('data-stat="range"');
    expect(compact).toContain('data-stat="shotSpeed"');
    expect(result).toContain('data-stat="range"');
    expect(result).toContain('data-stat="shotSpeed"');
    expect(result).toContain('240');
    expect(potionStatReadout({potion:'questioning-tincture'})).toBeNull();
  });

});

describe('selected practice comparison', () => {
  it('shows effective old and new values only when changed', () => {
    setLocale('es');
    expect(statLegendRow('damage', 5.5, 3.5)).toContain('3,5');
    expect(statLegendRow('damage', 5.5, 3.5)).toContain('→');
    expect(statLegendRow('damage', 5.5, 5.5)).not.toContain('→');
    expect(statLegendRow('run', 1, 0)).toContain('→');
  });
  it('shows the previous, current and next states when another copy can be held (#950)', () => {
    setLocale('en');
    const text = (html: string) => html.replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]+>/g, '');
    expect(text(statLegendRow('damage', 5.5, 3.5, 7.5))).toContain('3.50 → 5.50 (+2) → 7.50 (+2)');
    expect(text(statLegendRow('damage', 5.5, 5.5, 7.5))).toContain('5.50 → 5.50 (±0) → 7.50 (+2)');
    expect(text(statLegendRow('run', 1.4, 0, 1.6))).toMatch(/×1\.40.*→.*×1\.60/); // the pace, not only the switch
    expect(text(statLegendRow('maxHearts', 3.4, 3, 4))).toContain('3 → 3 (±0) → 4 (+1)'); // whole hearts
    expect(statLegendRow('damage', 5.5, 5.5, 5.5)).not.toContain('→');
  });
});
