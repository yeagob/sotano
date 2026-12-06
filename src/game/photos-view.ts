import { t, type MessageKey } from '../i18n';
import type { Device } from '../input/bindings';
import { forDevice } from '../input/labels';
import { BOARD_COLS, MAX_PHOTOS, photosBySlot, photosInOrder, type PhotoCache, type Photo } from './polaroid';

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const th = (k: MessageKey, p?: Record<string, string | number>) => esc(t(k, p));

function print(p: Photo, selected: boolean, act: string): string {
  return `<button type="button" class="print${selected ? ' sel' : ''}" data-act="${act}${esc(p.id)}" data-photo="${esc(p.id)}">` +
    `<img src="${esc(p.src)}" alt="${th('photos.alt', { n: p.floor })}" draggable="false"></button>`;
}

export function photoBoardHtml(cache: PhotoCache, selected: string | null, act = 'photo-open-'): string {
  const cells = photosBySlot(cache).map(p => p ? print(p, p.id === selected, act) : '<span class="empty"></span>').join('');
  return `<div class="board" style="--cols:${BOARD_COLS}">${cells}</div>`;
}

export function photosTabHtml(cache: PhotoCache, selected: string | null, enlarged: boolean, device: Device): string {
  const head = `<header><h2>${th('photos.title')}</h2><small>${th('photos.count', { n: cache.photos.length, max: MAX_PHOTOS })}</small>` +
    `<button type="button" class="close" data-act="inventory" aria-label="${th('inv.closeLabel')}">✕</button></header>`;
  const big = enlarged ? cache.photos.find(p => p.id === selected) : undefined;
  // the full-screen photo (issue #529): the picture is a window that zooms and pans, not a button; the X and Back close it
  const body = big
    ? `<figure class="big"><div class="stage"><div class="shot"><div class="view"><img src="${esc(big.src)}" alt="${th('photos.alt', { n: big.floor })}" draggable="false"></div></div></div>` +
      `<button type="button" class="x" data-act="photo-close" aria-label="${th('photos.closeLabel')}">✕</button>` +
      `<div class="zoom"><button type="button" data-act="photo-zoom-in" aria-label="${th('photos.zoomIn')}">+</button>` +
      `<button type="button" data-act="photo-zoom-out" aria-label="${th('photos.zoomOut')}">-</button></div>` +
      `<p class="hint">${th(forDevice('photos.viewer.hint', device))}</p>` +
      `<figcaption><button type="button" data-act="photo-share">${th('photos.share')}</button>` +
      `<button type="button" data-act="photo-download">${th('photos.download')}</button>` +
      `<button type="button" class="bad" data-act="photo-delete">${th('photos.delete')}</button>` +
      `<button type="button" data-act="photo-close">${th('photos.back')}</button></figcaption></figure>`
    : `${photoBoardHtml(cache, selected)}<p class="hint">${th(forDevice('photos.hint', device))}</p>`;
  return `<div class="card slate">${head}${body}</div>`;
}

export function photoStripHtml(cache: PhotoCache): string {
  if (!cache.photos.length) return '';
  const imgs = photosInOrder(cache).map(p => `<img src="${esc(p.src)}" alt="${th('photos.alt', { n: p.floor })}" draggable="false">`).join('');
  return `<button type="button" class="strip" data-act="tab-photos"><span>${th('photos.menu')}</span><span class="row">${imgs}</span></button>`;
}

export function movePhotoSelection(cache: PhotoCache, selected: string | null, dx: number, dy: number): string | null {
  const order = photosInOrder(cache);
  if (!order.length) return null;
  const cur = order.find(p => p.id === selected) ?? order[0];
  if (!dx && !dy) return cur.id;
  const col = cur.slot % BOARD_COLS, row = Math.floor(cur.slot / BOARD_COLS);
  let best: Photo | null = null, bestD = Infinity;
  for (const p of order) {
    if (p.id === cur.id) continue;
    const c = p.slot % BOARD_COLS, r = Math.floor(p.slot / BOARD_COLS);
    const ax = c - col, ay = r - row;
    if (dx && Math.sign(ax) !== Math.sign(dx)) continue;
    if (dy && Math.sign(ay) !== Math.sign(dy)) continue;
    const d = dx ? Math.abs(ax) * 10 + Math.abs(ay) : Math.abs(ay) * 10 + Math.abs(ax);
    if (d < bestD) { best = p; bestD = d; }
  }
  return (best ?? cur).id;
}

export function photoAfterDelete(cache: PhotoCache, deleted: string): string | null {
  const order = photosInOrder(cache);
  const i = order.findIndex(p => p.id === deleted);
  const rest = order.filter(p => p.id !== deleted);
  if (!rest.length) return null;
  return rest[Math.min(Math.max(0, i), rest.length - 1)].id;
}
