// The photos tab's markup (issue #529, PHOTOS §1, §2): the full-screen photo is a window that zooms, its X and Back close
// it, and its actions are the four buttons of the bottom bar. Text exists in English and Spanish.
import { describe, expect, it } from 'vitest';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { photosTabHtml } from '../src/game/photos-view';
import type { PhotoCache } from '../src/game/polaroid';

const SRC = 'data:image/jpeg;base64,AAAA';
const cache: PhotoCache = { v: 1, photos: [{ id: 'a', slot: 0, floor: 2, at: 1, src: SRC }, { id: 'b', slot: 1, floor: 4, at: 2, src: SRC }] };

describe('the full-screen photo markup (issue #529)', () => {
  const html = photosTabHtml(cache, 'b', true, 'keyboard');
  const big = html.slice(html.indexOf('<figure'), html.indexOf('</figure>') + '</figure>'.length);

  it('the picture is a window, not a button: a click on it never closes the photo', () => {
    expect(big).toContain('<div class="view"><img');
    expect(big).not.toMatch(/<button[^>]*data-act="photo-close"[^>]*><img/);
    expect(big).not.toContain('class="shot" data-act');
  });

  it('it has the X in the corner, and the bar: Share, Download, Delete for ever and Back, in that order', () => {
    expect(big).toMatch(/class="x" data-act="photo-close"/);
    const bar = big.slice(big.indexOf('<figcaption'));
    const order = ['photo-share', 'photo-download', 'photo-delete', 'photo-close'].map(a => bar.indexOf(`data-act="${a}"`));
    expect(order.every(i => i >= 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
  });

  it('it has the two zoom buttons, + and -', () => {
    expect(big).toContain('data-act="photo-zoom-in"');
    expect(big).toContain('data-act="photo-zoom-out"');
  });

  it('the photo shown is the selected one, and the grid is not in the markup', () => {
    expect(big).toContain(`src="${SRC}"`);
    expect(big).toContain('alt="A photo from floor 4"');
    expect(html).not.toContain('class="board"');
  });

  it('the hint names the keys of the device, and the grid keeps its own hint', () => {
    expect(big).toContain(EN.messages['photos.viewer.hint']);
    expect(photosTabHtml(cache, 'b', true, 'gamepad')).toContain(EN.messages['photos.viewer.hint.pad']);
    expect(photosTabHtml(cache, 'b', false, 'keyboard')).toContain(EN.messages['photos.hint']);
  });

  it('every word of the viewer and the share exists in both languages', () => {
    const keys = [
      'photos.share', 'photos.download', 'photos.closeLabel', 'photos.zoomIn', 'photos.zoomOut',
      'photos.viewer.hint', 'photos.viewer.hint.pad', 'photos.viewer.hint.touch',
      'photos.share.title', 'photos.share.text', 'photos.copied', 'photos.downloaded', 'photos.shareFallback',
      'photos.hint', 'controls.share', 'controls.download', 'controls.viewZoomIn', 'controls.viewZoomOut',
    ];
    for (const k of keys) {
      expect(EN.messages as Record<string, unknown>, `${k} in English`).toHaveProperty(k);
      expect(ES.messages as Record<string, unknown>, `${k} in Spanish`).toHaveProperty(k);
    }
  });
});
