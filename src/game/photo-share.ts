// Share and download of one photo (issue #529, PHOTOS §6). The smallest helper: #486 (sharing with branding and
// hand-offs) extends it later without changing the viewer. Only the player's press calls it, never automatically.
import { t } from '../i18n';
import { distributionShareUrl } from './distribution';

export interface SharedPhoto { readonly id: string; readonly floor: number; readonly src: string }

/** What the share did: the sheet opened, the picture went to the clipboard, or it was saved; or the player cancelled. */
export type ShareOutcome = 'shared' | 'copied' | 'downloaded' | 'cancelled';

/** The browser's sharing and clipboard, as the helper uses them. Injected so a test can stub them. */
export interface ShareEnv {
  nav: {
    canShare?(data: { files: File[] }): boolean;
    share?(data: { files: File[]; title: string; text: string }): Promise<void>;
    clipboard?: { write(items: ClipboardItem[]): Promise<void> };
  };
  ClipboardItem?: new (items: Record<string, Blob>) => ClipboardItem;
  location: { origin: string; pathname: string };
  /** A PNG of the photo: browsers refuse a JPEG on the clipboard. */
  toPng(src: string): Promise<Blob>;
  download(blob: Blob, name: string): void;
}

export function photoFileName(p: SharedPhoto): string {
  return `the-roots-floor-${p.floor}-${p.id}.jpg`;
}

/** The blob of a `data:` URL (the photo's JPEG). */
export function dataUrlBlob(src: string): Blob {
  const comma = src.indexOf(',');
  const head = comma < 0 ? src : src.slice(0, comma);
  const body = comma < 0 ? '' : src.slice(comma + 1);
  const mime = /^data:([^;,]+)/.exec(head)?.[1] ?? 'image/jpeg';
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: mime });
}

/**
 * Shares a photo, in order: the system sheet with the photo as a file; else the clipboard as a PNG; else a download.
 * A cancel of the sheet (AbortError) is silent. Any other failure of a step moves to the next one.
 */
export async function sharePhoto(p: SharedPhoto, env: ShareEnv): Promise<ShareOutcome> {
  const blob = dataUrlBlob(p.src);
  const name = photoFileName(p);
  const nav = env.nav;
  const file = typeof File === 'function' ? new File([blob], name, { type: 'image/jpeg' }) : null;
  if (file && nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({
        files: [file],
        title: t('photos.share.title'),
        text: t('photos.share.text', { n: p.floor, url: distributionShareUrl(env.location.origin + env.location.pathname) ?? '' }).trimEnd(),
      });
      return 'shared';
    } catch (e) {
      if ((e as { name?: string })?.name === 'AbortError') return 'cancelled';
    }
  }
  if (nav.clipboard?.write && env.ClipboardItem) {
    try {
      const png = await env.toPng(p.src);
      await nav.clipboard.write([new env.ClipboardItem({ 'image/png': png })]);
      return 'copied';
    } catch {
      // the clipboard refused (no focus, no secure context): the download below keeps the photo
    }
  }
  env.download(blob, name);
  return 'downloaded';
}

/** The photo redrawn as a PNG, in the browser: an image loaded and drawn to a canvas. */
export function pngOf(src: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d')!.drawImage(img, 0, 0);
      c.toBlob(b => (b ? resolve(b) : reject(new Error('no png'))), 'image/png');
    };
    img.onerror = () => reject(new Error('no image'));
    img.src = src;
  });
}
