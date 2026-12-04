// The save file's meta and photos parts (RUN-SAVE §8). The meta part is read by the record's own reading (parseMeta in
// src/game/meta.ts, so a file and the store read alike); the photos part keeps each photo on its own. Pure.

import { cleanPhoto, MAX_PHOTOS, PHOTOS_VERSION, type Photo, type PhotoCache } from '../game/polaroid';

export { parseMeta } from '../game/meta';

/** One photo over 200 KB (its data URL's length, in characters) is dropped (RUN-SAVE §8). */
export const PHOTO_MAX_CHARS = 200 * 1024;

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/**
 * Reads the photos part as the album holds it, `{ v: 1, photos: [...] }`. A version other than the album's reads as
 * empty. Each photo is checked on its own: a broken one, one over the size cap, a repeated id or slot is skipped;
 * at most MAX_PHOTOS are kept, in file order. Never throws.
 */
export function parsePhotos(raw: unknown): PhotoCache {
  const empty: PhotoCache = { v: PHOTOS_VERSION, photos: [] };
  try {
    if (!isObj(raw) || raw.v !== PHOTOS_VERSION || !Array.isArray(raw.photos)) return empty;
    const photos: Photo[] = [];
    const slots = new Set<number>();
    const ids = new Set<string>();
    for (const x of raw.photos) {
      if (photos.length >= MAX_PHOTOS) break;
      const p = cleanPhoto(x);
      if (!p || p.src.length > PHOTO_MAX_CHARS || slots.has(p.slot) || ids.has(p.id)) continue;
      slots.add(p.slot);
      ids.add(p.id);
      photos.push(p);
    }
    return { v: PHOTOS_VERSION, photos };
  } catch {
    return empty;
  }
}
