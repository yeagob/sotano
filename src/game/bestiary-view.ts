import { t, type MessageKey } from '../i18n';
import {
  beingAbout, beingIdentity, beingName, beingPlace, beingResponds, BEINGS, FAMILIES, looksOf,
  type Being, type Family, type Look, type MetBeing,
} from './bestiary';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const CARD_PX = 192;
export const ENTRY_PX = 384;

export const lookKey = (l: Look) => `${l.tier}${l.ally ? '-ally' : ''}`;
export const sameLook = (a: Look, b: Look) => a.tier === b.tier && a.ally === b.ally;

const portrait = (id: string, look: Look, px: number) =>
  `<canvas class="bst-portrait" data-portrait="${esc(id)}" data-look="${lookKey(look)}" width="${px}" height="${px}" aria-hidden="true"></canvas>`;

const blank = (label: MessageKey) =>
  `<div class="bst-card bst-blank" role="img" aria-label="${esc(t(label))}"><span aria-hidden="true">?</span></div>`;

export function familyOf(met: readonly MetBeing[], wanted: Family | null): Family | null {
  if (wanted && met.some(b => b.family === wanted)) return wanted;
  return FAMILIES.find(f => met.some(b => b.family === f)) ?? null;
}

export function bestiaryHtml(met: readonly MetBeing[], wanted: Family | null, beings: readonly Being[] = BEINGS): string {
  const family = familyOf(met, wanted);
  if (!family) {
    return `<p class="bst-note" data-focus tabindex="0">${esc(t('bestiary.empty'))}</p>`
      + `<div class="bst-grid">${blank('bestiary.unknown').repeat(4)}</div>`;
  }
  const known = FAMILIES.filter(f => met.some(b => b.family === f));
  const tabs = known.map(f =>
    `<button type="button" data-family="${f}" aria-pressed="${f === family}">${esc(t(`bestiary.family.${f}` as MessageKey))}</button>`).join('')
    + `<span class="bst-tab-blank" role="img" aria-label="${esc(t('bestiary.unknownFamily'))}">?</span>`.repeat(FAMILIES.length - known.length);
  const shown = met.filter(b => b.family === family);
  const cards = beings.filter(b => b.family === family).map(slot => {
    const b = shown.find(m => m.id === slot.id);
    return b ? `<button type="button" class="bst-card" data-being="${esc(b.id)}">${portrait(b.id, b.looks[0], CARD_PX)}<span class="bst-name">${esc(beingName(b))}</span></button>`
      : blank('bestiary.unknown');
  }).join('');
  return `<p class="bst-note">${esc(t('bestiary.intro'))}</p>`
    + `<div class="bst-tabs" role="group" aria-label="${esc(t('bestiary.families'))}" data-grid>${tabs}</div>`
    + `<p class="bst-count">${esc(t('bestiary.met', { n: shown.length }))}</p>`
    + `<div class="bst-grid" data-grid>${cards}</div>`;
}

const fact = (title: MessageKey, text: string | null) =>
  text ? `<div class="bst-fact"><h3>${esc(t(title))}</h3><p>${esc(text)}</p></div>` : '';

const lookName = (l: Look) =>
  `${t(`bestiary.look.${l.tier}`)} · ${t(l.ally ? 'bestiary.look.ally' : 'bestiary.look.hostile')}`;

function looksHtml(b: MetBeing, look: Look): string {
  const all = looksOf(b);
  if (all.length < 2) return '';
  const slots = all.map(l => b.looks.some(s => sameLook(s, l))
    ? `<button type="button" class="bst-look" data-look-pick="${lookKey(l)}" aria-pressed="${sameLook(l, look)}">${esc(lookName(l))}</button>`
    : `<span class="bst-look bst-look-blank" role="img" aria-label="${esc(t('bestiary.look.unknown'))}">?</span>`).join('');
  return `<div class="bst-looks"><h3>${esc(t('bestiary.looks'))}</h3><div class="bst-look-grid" data-grid>${slots}</div></div>`;
}

export function entryHtml(b: MetBeing, look: Look, siblings: number): string {
  const identity = beingIdentity(b), about = beingAbout(b);
  const turn = siblings > 1
    ? `<div class="bst-turn"><button type="button" data-turn="-1"><span aria-hidden="true">‹</span> ${esc(t('bestiary.previous'))}</button>`
      + `<button type="button" data-turn="1">${esc(t('bestiary.next'))} <span aria-hidden="true">›</span></button></div>` : '';
  return `${turn}<article class="bst-entry"><div class="bst-stage">${portrait(b.id, look, ENTRY_PX)}</div>`
    + `<div class="bst-text"><p class="bst-family">${esc(t(`bestiary.family.${b.family}` as MessageKey))}</p>`
    + `<h2>${esc(beingName(b))}</h2>${identity ? `<p class="bst-identity">${esc(identity)}</p>` : ''}`
    + `<div class="bst-facts" data-focus tabindex="0">${about ? `<p class="bst-about">${esc(about)}</p>` : ''}`
    + `${fact('bestiary.where', beingPlace(b))}${fact('bestiary.responds', beingResponds(b))}</div>`
    + `${looksHtml(b, look)}</div></article>`;
}
