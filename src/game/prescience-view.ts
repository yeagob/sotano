import { locale, t } from '../i18n';
import type { CompassBearing, PrescienceFrame } from './prescience-compass';
import { isCastle, placeName, type WayCue } from './guides';
import type { OuterLandmarkKey } from '../world/outer-landmark';

const PLACES = ['ice', 'mountain', 'desert', 'port'] as const;
const GLYPH: Record<OuterLandmarkKey, string> = { ice: '❄', mountain: '▲', desert: '◆', port: '≈' };

interface Cue {
  readonly box: HTMLElement;
  readonly arrow: HTMLElement;
  readonly label: HTMLElement;
}

function cue(parent: HTMLElement, name: string, icon: string, showText = true): Cue {
  const box = document.createElement('span');
  const arrow = document.createElement('span');
  const glyph = document.createElement('span');
  const label = document.createElement('span');
  box.className = 'prescience-cue';
  box.dataset.destination = name;
  box.setAttribute('role', 'img');
  arrow.className = 'prescience-arrow';
  glyph.className = 'prescience-symbol';
  glyph.textContent = icon;
  glyph.setAttribute('aria-hidden', 'true');
  arrow.setAttribute('aria-hidden', 'true');
  label.className = 'prescience-label';
  label.hidden = !showText;
  label.setAttribute('aria-hidden', 'true'); // label of the cue is exposed once, on the box
  box.append(arrow, glyph, label);
  parent.append(box);
  return { box, arrow, label };
}

function paint(c: Cue, bearing: CompassBearing | undefined, name: string) {
  c.box.hidden = bearing === undefined;
  if (bearing === undefined) return;
  if (c.label.textContent !== name) c.label.textContent = name;
  const arrived = bearing === null;
  const a11y = arrived ? t('map.prescience.here', { name }) : name;
  if (c.box.getAttribute('aria-label') !== a11y) c.box.setAttribute('aria-label', a11y);
  if (c.box.title !== a11y) c.box.title = a11y;
  c.arrow.classList.toggle('here', arrived);
  const rotate = arrived ? '' : `rotate(${bearing}deg)`;
  if (c.arrow.style.transform !== rotate) c.arrow.style.transform = rotate;
}

/** One compact, passive HUD. No input binding or camera state; the normal HUD hides it in photos and menus. */
export class PrescienceView {
  private readonly markers = new Map<OuterLandmarkKey, Cue>();
  private local?: Cue;
  private tree?: Cue;
  private way?: Cue;
  private key = '';

  constructor(private readonly root: HTMLElement | null) {
    if (!root) return;
    const markers = document.createElement('div'), context = document.createElement('div');
    markers.className = 'prescience-markers';
    context.className = 'prescience-context';
    for (const place of PLACES) this.markers.set(place, cue(markers, place, GLYPH[place], false));
    this.local = cue(context, 'local', '');
    this.tree = cue(context, 'tree', '');
    this.way = cue(context, 'way', '✦');
    root.append(markers, context);
  }

  update(frame: PrescienceFrame | null, way: WayCue | null = null) {
    if (!this.root || !this.local || !this.tree || !this.way) return;
    this.root.hidden = frame === null && way === null;
    if (this.root.hidden) return;
    const key = `${locale()}:${way?.id}:${String(way?.bearing)}:${frame?.local}:${String(frame?.tree)}:${PLACES.map(p => String(frame?.markers[p])).join(':')}`;
    if (this.key === key) return;
    this.key = key;
    this.way.box.querySelector('.prescience-symbol')!.textContent = way && isCastle(way.id) ? GLYPH[way.id] : '✦';
    paint(this.way, way?.bearing, way ? t(placeName(way.id)) : '');
    this.root.querySelector<HTMLElement>('.prescience-markers')!.hidden = frame === null;
    this.root.setAttribute('aria-label', t('map.prescience'));
    for (const place of PLACES) {
      const c = this.markers.get(place)!;
      c.box.classList.toggle('current', place === frame?.local);
      paint(c, frame?.markers[place], t(`map.prescience.${place}`));
    }
    const localName = frame?.local ? t(`map.prescience.${frame.local}`) : '';
    paint(this.local, frame?.local ? frame.markers[frame.local] : undefined, localName);
    paint(this.tree, frame?.tree, t('map.prescience.tree'));
  }
}
