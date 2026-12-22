import { formattedMod, statDelta, statDiffers, statGlyph } from './stat-glyphs';
// The two places a practice is read in full (sotano-popups): the practice card that opens when it is taken (the item
// banner) and its detail in the inventory of the pause menu. Pure markup from a definition and its words, so the HUD
// (hud.ts) and the practices editor (tools/book-editor) draw exactly the same thing. The labels come from the current
// language (`t`); the practice's own words are passed in, so the editor can show words that are not saved yet.

import { BASE_STATS, computeStats, fmtStat, statLabel, type StatName, type Stats } from '../core/stats';
import { fill, t, type MessageKey, type Params } from '../i18n';
import { chakraName, synergyText } from '../i18n/content';
import { copyLimit, copyMods, gainedCopyMods, type ItemDef, type SynergyDef } from '../items/types';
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

/** The player's effective stats while holding `copies` copies of a practice (#950). */
export type CopyState = { copies: number; stats: Readonly<Stats> };
export type StatSteps = { stat: StatName; steps: { copies: number; value: number }[] };

/** Copy counts from what is held down to none. A long pile keeps its first steps and the end, so the line stays short. */
export function stopCounts(copies: number): number[] {
  return copies <= 3 ? Array.from({ length: copies + 1 }, (_, i) => copies - i) : [copies, copies - 1, copies - 2, 0];
}

/** The steps of a practice read on its own (the book, the editor): over the base stats, from two copies when it stacks. */
export function baseCopyStates(def: ItemDef): CopyState[] {
  return stopCounts(Math.min(2, copyLimit(def))).map(copies => ({
    copies, stats: computeStats(Array.from({ length: copies }, (_, i) => gainedCopyMods(def, i, `card:${i}`)).flat()),
  }));
}

/** The stats that change along `states`, with their value at each step. */
export function practiceStatSteps(states: readonly CopyState[]): StatSteps[] {
  return (Object.keys(BASE_STATS) as StatName[])
    .map(stat => ({ stat, steps: states.map(s => ({ copies: s.copies, value: s.stats[stat] })) }))
    .filter(({ steps }) => steps.some(s => statDiffers(s.value, steps[0]!.value)));
}

/** What each value of the steps stands for, in the same order: two copies → one copy → without it. */
function stepsHead(states: readonly CopyState[]): string {
  const stacked = states.some(s => s.copies > 1);
  return states.map(({ copies }) => copies === 0 ? th('inv.withoutIt') : stacked ? th('inv.copies', { n: copies }) : th('inv.withIt')).join(' → ');
}

function statStepsHtml({ stat, steps }: StatSteps): string {
  return `<span class="fx-steps">` + steps.map(({ value }, i) => {
    const from = steps[i - 1]?.value, shown = `<strong>${esc(fmtStat(stat, value))}</strong>`;
    if (from === undefined) return `<span class="fx-step">${shown}</span>`;
    const dir = !statDiffers(from, value) ? 'same' : value > from ? 'up' : 'down', delta = statDelta(stat, from, value, false);
    return `<span class="fx-step ${dir}">→ ${shown}${delta ? ` <small>(${esc(delta)})</small>` : ''}</span>`;
  }).join('') + `</span>`;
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
 * the practice into everyday life, how to live it, and its credit), what it does in the game, and the stats it changes:
 * each with its symbol and the steps from having the practice to not having it (`states`, #950).
 */
export function practiceDetailHtml(def: ItemDef, tx: PracticeWords, lesson: PracticeLesson, copies: readonly number[] = [], icon = iconDataUrl, states: readonly CopyState[] = baseCopyStates(def)): string {
  const steps = practiceStatSteps(states);
  const mods = copyMods(def, 0);
  const fx = mods.map((m, i) => {
    const v = formattedMod(m), own = steps.find(s => s.stat === m.stat);
    const dir = m.layer === 'mul' ? (m.value >= 1 ? 'up' : 'down') : m.layer === 'final' ? 'set' : m.value >= 0 ? 'up' : 'down';
    return `<li class="${dir}"><span aria-hidden="true">${statGlyph(m.stat)}</span><span class="fx-label">${esc(statLabel(m.stat))}</span><b>${esc(v)}</b>` +
      // two modifiers of one stat share its steps, under the last of them
      `${own && !mods.slice(i + 1).some(x => x.stat === m.stat) ? statStepsHtml(own) : ''}</li>`;
  }).join('') + steps.filter(s => !mods.some(m => m.stat === s.stat)).map(s => // a synergy's, or a later copy's
    `<li><span aria-hidden="true">${statGlyph(s.stat)}</span><span class="fx-label">${esc(statLabel(s.stat))}</span>${statStepsHtml(s)}</li>`).join('');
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
    `<section class="d-block d-stats"><h4>${th('inv.stats')}</h4>${steps.length ? `<p class="fx-head">${stepsHead(states)}</p>` : ''}${fx ? `<ul class="fx">${fx}</ul>` : `<p class="none">${th('inv.noStats')}</p>`}</section></div>`;
}
