import { palCss } from '../content/palette';
import { downloadBlob } from './download';
import { distributionShareUrl } from './distribution';

export const PANEL_SITE = 'theroots.localplayer.dev';

/** Keep the whole original sheet. The header, margins and footer scale with it, never with the phone's viewport. */
export function panelCardSize(width: number, height: number) {
  const w = Math.max(1080, Math.min(1800, width + 96));
  const pad = Math.round(w * 0.045);
  const scale = Math.min((w - pad * 2) / width, 2048 / height);
  const pw = Math.round(width * scale), ph = Math.round(height * scale);
  const hw = Math.round(w * 0.63), hh = Math.round(hw * 778 / 2022);
  const py = pad + hh + Math.round(pad * 0.6);
  return { w, h: py + ph + pad * 2, pad, hw, hh, py, pw, ph };
}

let header: Promise<HTMLImageElement> | undefined;
function loadHeader() {
  return header ??= new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => { header = undefined; reject(new Error('header unavailable')); };
    img.src = import.meta.env.BASE_URL + 'header1.png';
  });
}

/** Frame the exact same localized panel that is on screen. No HUD/chrome, network service or re-typesetting. */
export async function makePanelCard(sheet: CanvasImageSource, width: number, height: number): Promise<File> {
  const art = await loadHeader();
  const { w, h, pad, hw, hh, py, pw, ph } = panelCardSize(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d')!;
  g.drawImage(art, 0, 0, w, h);
  g.globalAlpha = .94; g.fillStyle = palCss('shareCard.back'); g.fillRect(0, 0, w, h); g.globalAlpha = 1;
  const inset = Math.round(pad * 0.34);
  g.strokeStyle = palCss('shareCard.rim'); g.lineWidth = 3; g.strokeRect(inset, inset, w-2*inset, h-2*inset);
  g.strokeStyle = palCss('shareCard.inner'); g.lineWidth = 2; g.strokeRect(inset+8, inset+8, w-2*inset-16, h-2*inset-16);
  g.fillStyle = palCss('shareCard.corner');
  for (const x of [inset, w-inset-12]) for (const y of [inset, h-inset-12]) g.fillRect(x,y,12,12);
  g.drawImage(art, (w-hw)/2, pad, hw, hh);
  g.strokeStyle = palCss('shareCard.edge'); g.strokeRect((w-pw)/2-3, py-3, pw+6,ph+6);
  g.drawImage(sheet, (w-pw)/2, py, pw, ph);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = Math.round(pad * .54) + 'px sans-serif';
  const link = distributionShareUrl('https://' + PANEL_SITE);
  if (link) { g.fillStyle = palCss('shareCard.link'); g.fillText(link.replace(/^https:\/\//, ''), w/2, py+ph+pad*.8); }
  const blob = await new Promise<Blob>((resolve,reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('PNG unavailable')), 'image/png'));
  return new File([blob], 'the-roots-panel.png', { type: 'image/png' });
}

/** Call directly from the gesture: preparing the PNG before the press preserves native share activation. */
export async function sharePanelFile(file: File, nav = navigator, save = downloadBlob) {
  try {
    if (nav.share && nav.canShare?.({ files: [file] })) {
      const link = distributionShareUrl('https://' + PANEL_SITE);
      await nav.share({ files: [file], title: 'The Roots', ...(link ? { text: link } : {}) }); return;
    }
  } catch (e) { if ((e as Error)?.name === 'AbortError') return; }
  save(file, file.name);
}
