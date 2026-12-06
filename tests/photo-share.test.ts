// Share and download of one photo (issue #529, PHOTOS §6): the order of the steps and their outcomes, with the browser's
// sharing, clipboard and download stubbed. No DOM is needed: the blob, the file name and the text are plain values.
import { describe, expect, it } from 'vitest';
import { dataUrlBlob, photoFileName, sharePhoto, type ShareEnv } from '../src/game/photo-share';

const SRC = 'data:image/jpeg;base64,AAAA';
const PHOTO = { id: 'p7', floor: 3, src: SRC };
const LOCATION = { origin: 'https://example.test', pathname: '/roots/' };

function env(over: Partial<ShareEnv> & { nav?: ShareEnv['nav'] } = {}) {
  const calls = { share: [] as unknown[], write: [] as unknown[], download: [] as string[], png: [] as string[] };
  const e: ShareEnv = {
    nav: {},
    ClipboardItem: class { constructor(public items: Record<string, Blob>) {} } as unknown as ShareEnv['ClipboardItem'],
    location: LOCATION,
    toPng: async src => { calls.png.push(src); return new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }); },
    download: (_blob, name) => { calls.download.push(name); },
    ...over,
  };
  return { e, calls };
}

describe('a photo is shared by the system sheet, the clipboard or a download, in that order (issue #529)', () => {
  it('the file is named for its floor and id, and the blob is the photo\'s JPEG', () => {
    expect(photoFileName(PHOTO)).toBe('the-roots-floor-3-p7.jpg');
    const b = dataUrlBlob(SRC);
    expect(b.type).toBe('image/jpeg');
    expect(b.size).toBe(3);
  });

  it('with the sheet able to take files, it shares the photo as a JPEG file, with the game\'s title and its link', async () => {
    const shared: { files: File[]; title: string; text: string }[] = [];
    const { e, calls } = env({
      nav: {
        canShare: () => true,
        share: async d => { shared.push(d); },
      },
    });
    expect(await sharePhoto(PHOTO, e)).toBe('shared');
    expect(shared).toHaveLength(1);
    expect(shared[0].files[0].name).toBe('the-roots-floor-3-p7.jpg');
    expect(shared[0].files[0].type).toBe('image/jpeg');
    expect(shared[0].title).toBe('The Roots');
    expect(shared[0].text).toContain('https://example.test/roots/');
    expect(shared[0].text).toContain('3');
    expect(calls.download).toEqual([]);
    expect(calls.png).toEqual([]);
  });

  it('a cancel of the sheet is silent: nothing is copied or saved', async () => {
    const abort = Object.assign(new Error('cancelled'), { name: 'AbortError' });
    const { e, calls } = env({
      nav: { canShare: () => true, share: async () => { throw abort; }, clipboard: { write: async () => { calls.write.push(1); } } },
    });
    expect(await sharePhoto(PHOTO, e)).toBe('cancelled');
    expect(calls.write).toEqual([]);
    expect(calls.download).toEqual([]);
  });

  it('with no sheet, the clipboard takes a PNG of the photo', async () => {
    const written: unknown[][] = [];
    const { e, calls } = env({
      nav: { clipboard: { write: async items => { written.push(items as unknown[]); } } },
    });
    expect(await sharePhoto(PHOTO, e)).toBe('copied');
    expect(calls.png).toEqual([SRC]);
    expect(written).toHaveLength(1);
    expect(calls.download).toEqual([]);
  });

  it('when the clipboard refuses, the photo is saved to the downloads under its file name', async () => {
    const { e, calls } = env({
      nav: { clipboard: { write: async () => { throw new Error('not focused'); } } },
    });
    expect(await sharePhoto(PHOTO, e)).toBe('downloaded');
    expect(calls.download).toEqual(['the-roots-floor-3-p7.jpg']);
  });

  it('with no sheet and no clipboard at all, the photo is saved', async () => {
    const { e, calls } = env();
    expect(await sharePhoto(PHOTO, e)).toBe('downloaded');
    expect(calls.download).toEqual(['the-roots-floor-3-p7.jpg']);
  });
});
