import { statGlyph, formattedMod } from './stat-glyphs';
// The two places a practice is read in full (sotano-popups): the practice card that opens when it is taken (the item
// banner) and its detail in the inventory of the pause menu. Pure markup from a definition and its words, so the HUD
// (hud.ts) and the practices editor (tools/book-editor) draw exactly the same thing. The labels come from the current
// language (`t`); the practice's own words are passed in, so the editor can show words that are not saved yet.

import { fmtStat, statLabel, type StatName, type Stats } from '../core/stats';
import { fill, t, type MessageKey, type Params } from '../i18n';
import { chakraName, synergyText } from '../i18n/content';
import { copyMods, type ItemDef, type SynergyDef } from '../items/types';
import { palCss } from '../content/palette';
import { practiceNumber } from '../content/practice-order';
import { CHAKRA_LOOK, chakraOf, type ChakraId } from '../content/chakras';
import { iconDataUrl, qualityStars } from '../render/icons';
import type { Device } from '../input/bindings';
import { controlParams, forDevice } from '../input/labels';

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const th = (key: MessageKey, params?: Params) => esc(t(key, params));
export const chakraChip = (c: ChakraId) => `<em class="path" style="--p:${palCss(CHAKRA_LOOK[c].base)}">${CHAKRA_LOOK[c].glyph} ${esc(chakraName(c))}</em>`;

/** A practice's words as the cards show them (`itemText` in i18n/content). */
export interface PracticeWords { name: string; description: string; effect: string; inspiredBy?: string }
/** A practice's teaching (`practiceTeaching`): the phrase and how to live it. */
export interface PracticeLesson { quote: string; lesson: string }
export type StatChange = { stat: StatName; from: number; to: number };

/** One stat in the copy preview (#950): its effective value with no copy, one copy and two copies (absent when the
 *  practice allows a single copy). */
export type CopyPreviewRow = { stat: StatName; none: number; one: number; two?: number };
type Sheet = Readonly<Stats>;
const differs = (a: number, b: number) => Math.abs(a - b) > 1e-9;

/** The stats a practice's copies change, in `order`, from the three counterfactual sheets of `statsWithCopies`. */
export function copyPreviewRows(order: readonly StatName[], none: Sheet, one: Sheet, two: Sheet | null): CopyPreviewRow[] {
  return order.filter(n => differs(none[n], one[n]) || (two !== null && differs(one[n], two[n])))
    .map(stat => ({ stat, none: none[stat], one: one[stat], ...(two ? { two: two[stat] } : {}) }));
}

/** Stats that are switches (0 or 1): a delta in units would read as nonsense, so only the values show. */
const SWITCHES = new Set<StatName>(['ledgeGrab', 'grapple', 'missile', 'dash', 'run', 'crouch', 'twinCast', 'triad', 'spiral', 'recipes', 'walkSlow', 'flightDamage', 'freezeSphere', 'airShield', 'prescience', 'sandTravel']);

/** The copy preview of the inventory (#950): each stat the practice changes, without it → one copy → two copies, each
 *  arrow carrying that copy's own change with the stat's unit. */
export function practiceCopiesHtml(rows: readonly CopyPreviewRow[], single: boolean): string {
  const step = (stat: StatName, from: number, to: number) => {
    const d = to - from;
    const dir = !differs(from, to) ? 'same' : d > 0 ? 'up' : 'down';
    const delta = !differs(from, to) ? '±0' : SWITCHES.has(stat) ? '' : formattedMod({ stat, layer: 'add', value: d });
    return `<span class="copy-step ${dir}">→${delta ? `<small>${esc(delta)}</small>` : ''}</span><b>${esc(fmtStat(stat, to))}</b>`;
  };
  const items = rows.map(r => `<li><span aria-hidden="true">${statGlyph(r.stat)}</span><span class="fx-label">${esc(statLabel(r.stat))}</span>` +
    `<span class="copy-values"><b>${esc(fmtStat(r.stat, r.none))}</b>${step(r.stat, r.none, r.one)}${r.two === undefined ? '' : step(r.stat, r.one, r.two)}</span></li>`).join('');
  return `<section class="d-block d-copies"><h4>${th('inv.copies')}</h4>` +
    `<p class="copy-head">${th(single ? 'inv.copiesHeadSingle' : 'inv.copiesHead')}</p>` +
    (items ? `<ul class="copies">${items}</ul>` : `<p class="none">${th('inv.copiesNoStats')}</p>`) + `</section>`;
}

/** Reading time for a pickup card: six to ten seconds based on its displayed characters. */
export function practiceBannerMillis(length: number): number {
  return Math.min(10000, 6000 + Math.max(0, length) * 10);
}


/** The inside of the practice card (#banner): icon, name, stars, meaning, effect, credit, stat changes and new synergies. */
export function practiceBannerHtml(def: ItemDef, tx: PracticeWords, changes: readonly StatChange[], synergies: readonly SynergyDef[], device: Device): string {
  const lines = changes.map(c => {
    const up = c.to > c.from;
    return `<i class="${up ? 'up' : 'down'}">${up ? '▲' : '▼'} ${statGlyph(c.stat)} ${esc(fmtStat(c.stat, c.from))} → ${esc(fmtStat(c.stat, c.to))}</i>`;
  });
  const syn = synergies.map(s => { const st = synergyText(s); return `<i class="syn">✦ ${esc(st.name)} — ${esc(st.description)}</i>`; });
  return `<div class="ribbon slate"><img src="${iconDataUrl(def, 5)}" alt=""><div>` +
    `<b>${esc(tx.name)}</b><em class="q q${def.quality}">${qualityStars(def.quality)}</em>${chakraOf(def) ? ` ${chakraChip(chakraOf(def)!)}` : ''}` +
    `<span>${esc(tx.description)}</span>` +
    `<p class="effect">${esc(fill(tx.effect, controlParams(device)))}</p>` +
    (!def.hideVisibleCredit && tx.inspiredBy ? `<small>${th('banner.inspired', { credit: tx.inspiredBy })}</small>` : '') +
    `${lines.concat(syn).join('')}<p class="dismiss">${th(forDevice('banner.practice.continue', device), controlParams(device))}</p></div></div>`;
}

/**
 * A practice in the inventory, in three blocks, always in this order (issue #202): the teaching (a phrase that carries
 * the practice into everyday life, how to live it, and its credit), what it does in the game, and the stats it changes.
 */
export function practiceDetailHtml(def: ItemDef, tx: PracticeWords, lesson: PracticeLesson, copies: readonly number[] = [], icon = iconDataUrl): string {
  const fx = copyMods(def, 0).map(m => {
    const v = formattedMod(m);
    const dir = m.layer === 'mul' ? (m.value >= 1 ? 'up' : 'down') : m.layer === 'final' ? 'set' : m.value >= 0 ? 'up' : 'down';
    return `<li class="${dir}"><span aria-hidden="true">${statGlyph(m.stat)}</span><span class="fx-label">${esc(statLabel(m.stat))}</span><b>${esc(v)}</b></li>`;
  }).join('');
  const chakra = chakraOf(def);
  const paths = chakra ? chakraChip(chakra) : '';
  const number = practiceNumber(def.id);
  return `<div class="detail" style="--c:${hex(def.color)}"><header class="d-head"><img src="${icon(def, 6)}" alt="">` +
    `<div><b class="d-name">${esc(tx.name)}</b><span class="q q${def.quality}">${qualityStars(def.quality)}</span> ${paths}` +
    (number === undefined ? '' : `<small class="practice-catalogue-id">#${number} · ${esc(def.id)}</small>`) + `</div></header>` +
    `<section class="d-block d-teach"><h4>${th('inv.teaching')}</h4><blockquote>${esc(lesson.quote)}</blockquote><p>${esc(lesson.lesson)}</p>` +
    `${!def.hideVisibleCredit && tx.inspiredBy ? `<small>${th('banner.inspired', { credit: tx.inspiredBy })}</small>` : ''}</section>` +
    `<section class="d-block d-game"><h4>${th('inv.inGame')}</h4>${lesson.quote === tx.description ? '' : `<p>${esc(tx.description)}</p>`}<p class="effect">${esc(tx.effect)}</p>` +
    `${def.stack && copies.length ? `<p class="stacks">${copies.map(n => th('inv.stacks', { n, max: def.stack!.max })).join(' · ')}</p>` : ''}</section>` +
    `<section class="d-block d-stats"><h4>${th('inv.stats')}</h4>${fx ? `<ul class="fx">${fx}</ul>` : `<p class="none">${th('inv.noStats')}</p>`}</section></div>`;
}
