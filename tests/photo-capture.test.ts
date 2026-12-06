import { describe, expect, it, vi } from 'vitest';
import { emptyCache, MAX_PHOTOS, PHOTO_CAPTURE_MAX_CHARS, PHOTO_PX, PHOTO_QUALITY, PhotoAlbum } from '../src/game/polaroid';
import { defaultMeta } from '../src/game/meta';
import { encodePhoto } from '../src/render/photo-capture';
import { decodeSave, encodeSave, FILE_LIMITS } from '../src/save/file';
import { planImport } from '../src/save/transfer';

const prefix = 'data:image/jpeg;base64,';
const fit = prefix + 'A'.repeat(PHOTO_CAPTURE_MAX_CHARS - prefix.length);

describe('full-detail Polaroids (#573)', () => {
  it('uses the 640px target and reduces compression quality only when the data URL is too large', () => {
    expect(PHOTO_PX).toBe(640);
    const toDataURL = vi.fn((_mime, quality) => quality >= PHOTO_QUALITY ? fit + 'A' : fit);
    expect(encodePhoto({ toDataURL })).toBe(fit);
    expect(toDataURL.mock.calls).toEqual([['image/jpeg', 0.88], ['image/jpeg', 0.82]]);
    expect(encodePhoto({ toDataURL: () => 'data:,' })).toBeNull();
    expect(encodePhoto({ toDataURL: () => fit + 'A' })).toBeNull();
  });

  it('retains the old album when a new photo cannot be durably stored', () => {
    let raw: string | null = null, available = true;
    const store = { read: () => raw, write: vi.fn(), checkedWrite: (s: string) => {
      if (!available) return false;
      raw = s;
      return true;
    }};
    const album = new PhotoAlbum(store);
    const legacy = { id: 'legacy', floor: 1, at: 1, src: prefix + 'AAAA' };
    expect(album.add(legacy)).not.toBeNull();
    const before = raw, readOnly = album.cache, changed = vi.fn();
    album.onChange(changed);
    available = false;
    expect(album.add({ id: 'new', floor: 2, at: 2, src: fit })).toBeNull();
    expect(album.cache).toBe(readOnly);
    expect(raw).toBe(before);
    expect(changed).not.toHaveBeenCalled();
    expect(store.write).not.toHaveBeenCalled();
    available = true;
    expect(album.add({ id: 'new', floor: 2, at: 2, src: fit })).not.toBeNull();
    expect(changed).toHaveBeenCalledOnce();
    expect(new PhotoAlbum(store).find('legacy')?.src).toBe(legacy.src);
  });

  it('keeps 24 photo slots and round trips maximum-size photo fields with the existing save envelope', async () => {
    let raw: string | null = null;
    const store = { read: () => raw, write: (s: string) => { raw = s; } };
    const album = new PhotoAlbum(store);
    for (let i = 0; i < MAX_PHOTOS; i++) expect(album.add({ id: 'p' + i, floor: i, at: i, src: fit })).not.toBeNull();
    expect(album.full).toBe(true);
    expect(new PhotoAlbum(store).cache).toEqual(album.cache);
    expect((raw ?? '').length * 2).toBeLessThan(4.2 * 1024 * 1024);
    const bytes = await encodeSave({ meta: defaultMeta(), photos: album.cache });
    expect(bytes.byteLength).toBeLessThan(FILE_LIMITS.maxBytes);
    const decoded = await decodeSave(bytes);
    expect(decoded.ok && decoded.photos).toEqual({ ...emptyCache(), photos: album.cache.photos });
    if (!decoded.ok) throw new Error('test export rejected');
    const imported = planImport(decoded, { meta: defaultMeta(), photos: emptyCache(), hasRun: false, runUnderWay: false });
    expect(imported.ok).toBe(true);
    if (!imported.ok) throw new Error('test import rejected');
    expect(imported.photos.photos).toHaveLength(MAX_PHOTOS);
    for (const p of imported.photos.photos) expect(p.src).toBe(album.find(p.id)?.src);
    const legacy = { ...album.cache.photos[0], src: prefix + 'A'.repeat(150 * 1024) };
    const mixed = planImport({ ...decoded, photos: { ...emptyCache(), photos: [legacy] } }, { meta: defaultMeta(), photos: emptyCache(), hasRun: false, runUnderWay: false });
    expect(mixed.ok && mixed.photos.photos).toEqual([legacy]);
  });
});
