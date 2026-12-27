import type { WebGLRenderer } from 'three';
import { onLocaleChange } from '../i18n';
import { BestiaryPortraits } from '../render/bestiary-portrait';
import { metBeings, type Family, type Look, type MetBeing } from './bestiary';
import { bestiaryHtml, entryHtml, familyOf, lookKey, sameLook } from './bestiary-view';
import type { LandingMenu } from './landing-menu';

export interface BestiarySource {
  readonly renderer: WebGLRenderer;
  readonly bestiarySightings: readonly string[];
}

export function initBestiaryPage(menu: LandingMenu, record: { readonly achievements: Readonly<Record<string, number>> }, source: BestiarySource) {
  const index = document.getElementById('bestiary'), page = document.getElementById('bestiary-entry');
  if (!index || !page) return;
  const portraits = new BestiaryPortraits(source.renderer);
  let met: MetBeing[] = [], family: Family | null = null, current: MetBeing | null = null, look: Look | null = null;
  let queue: HTMLCanvasElement[] = [], frame = 0;

  const paintNext = () => {
    frame = 0;
    const canvas = queue.shift();
    if (canvas?.isConnected) {
      const b = met.find(x => x.id === canvas.dataset.portrait);
      const l = b?.looks.find(x => lookKey(x) === canvas.dataset.look);
      if (b && l) portraits.draw(canvas, b, l);
    }
    if (queue.length) frame = requestAnimationFrame(paintNext);
  };
  const near = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      near.unobserve(e.target);
      queue.push(e.target as HTMLCanvasElement);
    }
    if (queue.length && !frame) frame = requestAnimationFrame(paintNext);
  }, { rootMargin: '120px' });
  const watch = (root: HTMLElement) => { for (const c of root.querySelectorAll('canvas[data-portrait]')) near.observe(c); };

  const release = () => {
    near.disconnect();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    queue = [];
    index.replaceChildren();
    page.replaceChildren();
    portraits.release();
  };
  const drawIndex = () => {
    met = metBeings({ sightings: source.bestiarySightings, achievements: record.achievements });
    family = familyOf(met, family);
    index.innerHTML = bestiaryHtml(met, family);
    watch(index);
  };
  const siblings = () => met.filter(b => b.family === current?.family);
  const drawEntry = () => {
    if (!current || !look) return;
    page.innerHTML = entryHtml(current, look, siblings().length);
    watch(page);
  };
  const show = (b: MetBeing, focus: string) => {
    current = b;
    look = b.looks[0];
    drawEntry();
    page.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };

  index.addEventListener('click', e => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-family], [data-being]');
    if (!el) return;
    if (el.dataset.family) {
      family = el.dataset.family as Family;
      drawIndex();
      index.querySelector<HTMLElement>(`[data-family="${family}"]`)?.focus({ preventScroll: true });
      return;
    }
    current = met.find(b => b.id === el.dataset.being) ?? null;
    if (!current) return;
    look = current.looks[0];
    menu.open('bestiary-entry', el);
  });
  page.addEventListener('click', e => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-turn], [data-look-pick]');
    if (!el || !current) return;
    if (el.dataset.turn) {
      const list = siblings(), at = list.indexOf(current), step = Number(el.dataset.turn);
      show(list[(at + step + list.length) % list.length], `[data-turn="${step}"]`);
      return;
    }
    const picked = current.looks.find(l => lookKey(l) === el.dataset.lookPick);
    if (!picked || (look && sameLook(picked, look))) return;
    look = picked;
    drawEntry();
    page.querySelector<HTMLElement>(`[data-look-pick="${lookKey(picked)}"]`)?.focus({ preventScroll: true });
  });

  menu.whenShown('bestiary', () => {
    const back = current?.id;
    current = null;
    page.replaceChildren();
    if (!back || !index.childElementCount) { drawIndex(); return; }
    queueMicrotask(() => {
      const card = index.querySelector<HTMLElement>(`[data-being="${back}"]`);
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: 'center' });
    });
  });
  menu.whenShown('bestiary-entry', drawEntry);
  menu.whenLeft(['bestiary', 'bestiary-entry'], () => { current = null; release(); });
  onLocaleChange(() => {
    if (menu.current === 'bestiary') drawIndex();
    if (menu.current === 'bestiary-entry') { drawIndex(); drawEntry(); }
  });
}
