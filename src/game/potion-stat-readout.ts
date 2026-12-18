// A numerical flask can use symbols. Special mechanics still need an explanation.
import { flaskSeconds, POTIONS, type Flask } from '../content/potions';
import { flaskEffect } from '../content/potion-text';
import { echoStats } from '../content/echo';
import { berserkStats } from '../entities/hearts';
import { fmtNum, t } from '../i18n';
import { statModsHtml } from './stat-glyphs';

/** Labelled recipe chips are compact; the recipe detail owns its separate full-effect text. */
export function potionStatReadout(f: Flask, labels = false): string | null {
  const def = POTIONS[f.potion];
  const mods = def.berserk ? berserkStats(1).map(m => ({...m, layer: 'mul' as const})) :
    def.echo ? echoStats(f.echo) : def.stats;
  if (!mods?.length) return null;
  const hint = def.berserk ? t('potion.berserkGlyphHint') :
    f.potion === 'stride-tonic' || f.potion === 'folding-tincture' ? t(f.potion === 'stride-tonic' ? 'potion.strideGlyphHint' : 'potion.foldingGlyphHint') : '';
  const safeHint = hint.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const effect = labels ? '' : flaskEffect(f).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return `${effect ? effect + ' · ' : ''}${statModsHtml(mods, labels)} · ${t('unit.seconds', { n: fmtNum(flaskSeconds(f), 0) })}${safeHint ? ' · ' + safeHint : ''}`;
}
