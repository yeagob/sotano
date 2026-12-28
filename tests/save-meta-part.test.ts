// The save file's meta and photos parts (RUN-SAVE §8, §11): the record's reading through parseMeta (versions 1 and 2
// migrated, a newer version refused by the import plan, each bad field on its own), the photos part, and the photo union.

import { describe, expect, it } from 'vitest';
import { defaultMeta, parseMeta, type LoadedMeta } from '../src/game/meta';
import { emptyCache, MAX_PHOTOS, type Photo, type PhotoCache } from '../src/game/polaroid';
import { PHOTO_MAX_CHARS, parsePhotos } from '../src/save/meta-part';
import { planImport, type LocalSave, type OkDecode } from '../src/save/transfer';

const SRC = 'data:image/jpeg;base64,AAAA';
const photo = (id: string, slot: number, at: number): Photo => ({ id, slot, floor: 1, at, src: SRC });

function local(over: Partial<LocalSave> = {}): LocalSave {
  return { meta: defaultMeta(), photos: emptyCache(), hasRun: false, runUnderWay: false, ...over };
}

function file(parts: { meta: unknown; photos?: unknown; run?: unknown }): OkDecode {
  return { ok: true, fileVersion: 1, ...parts };
}

describe('the meta part: the record as the store reads it', () => {
  it('migrates a version 1 record: staircase and metAt kept, no progress', () => {
    const m = parseMeta({ v: 1, staircase: true, metAt: 555 });
    expect(m).toEqual({ v: 4, staircase: true, metAt: 555, roots: { page: 1 }, achievements: {}, counts: {} });
  });

  it('migrates a version 2 record: a page from 5 on moves two on, a page from 2 on moves one, page 1 stays', () => {
    expect(parseMeta({ v: 2, staircase: false, roots: { page: 5 }, achievements: {}, counts: {} }).roots.page).toBe(7);
    expect(parseMeta({ v: 2, staircase: false, roots: { page: 4 }, achievements: {}, counts: {} }).roots.page).toBe(5);
    expect(parseMeta({ v: 2, staircase: false, roots: { page: 1 }, achievements: {}, counts: {} }).roots.page).toBe(1);
  });

  it('reads each bad field of a version 3 record as its default, and keeps the good ones', () => {
    const m = parseMeta({
      v: 3,
      staircase: 'yes',
      roots: { page: -2 },
      achievements: { a: 'x', b: 10, c: Number.NaN },
      counts: { c1: 1.5, c2: -1, c3: 2 },
      fade: { floor: 0, kept: { kind: 'bomb', count: 1 } },
      extra: 'dropped',
    });
    expect(m.staircase).toBe(false);
    expect(m.roots.page).toBe(1);
    expect(m.achievements).toEqual({ b: 10 });
    expect(m.counts).toEqual({ c3: 2 });
    expect(m.fade).toBeUndefined();
    expect(m).not.toHaveProperty('extra');
  });

  it('reads anything that is not a record as the default', () => {
    for (const raw of [null, undefined, 'x', 3, [], {}, { v: 0 }, { v: 1.5 }]) {
      expect(parseMeta(raw)).toEqual(defaultMeta());
    }
  });

  it('reads a newer version as the default in read-only mode', () => {
    expect(parseMeta({ v: 5, staircase: true })).toEqual({ ...defaultMeta(), readOnly: true });
  });
});

describe('the photos part', () => {
  it('reads an unknown version as empty', () => {
    expect(parsePhotos({ v: 2, photos: [photo('a', 0, 1)] })).toEqual(emptyCache());
    expect(parsePhotos('not an object')).toEqual(emptyCache());
    expect(parsePhotos({ v: 1 })).toEqual(emptyCache());
  });

  it('keeps each valid photo and skips the bad ones one by one', () => {
    const got = parsePhotos({
      v: 1,
      photos: [
        photo('ok', 0, 1),
        { id: 'no-src', slot: 1, floor: 1, at: 1, src: 'https://example.com/x.jpg' },
        { id: 'bad-slot', slot: 99, floor: 1, at: 1, src: SRC },
        { id: 'ok', slot: 2, floor: 1, at: 1, src: SRC },        // a repeated id
        photo('same-slot', 0, 2),                                 // a repeated slot
        { id: 'huge', slot: 3, floor: 1, at: 1, src: `data:image/jpeg;base64,${'A'.repeat(PHOTO_MAX_CHARS)}` },
        photo('kept', 4, 3),
      ],
    });
    expect(got.photos.map(p => p.id)).toEqual(['ok', 'kept']);
  });

  it('keeps at most MAX_PHOTOS in file order', () => {
    const many = Array.from({ length: MAX_PHOTOS + 5 }, (_, i) => photo(`p${i}`, i, i));
    const got = parsePhotos({ v: 1, photos: many });
    expect(got.photos).toHaveLength(MAX_PHOTOS);
    expect(got.photos[0].id).toBe('p0');
  });
});

describe('planImport: the meta part and the refusals', () => {
  it('refuses a file whose meta version is higher than this build', () => {
    expect(planImport(file({ meta: { v: 5, staircase: true } }), local())).toEqual({ ok: false, reason: 'newer' });
  });

  it('refuses an import into a read-only record here', () => {
    const readOnly: LoadedMeta = { ...defaultMeta(), readOnly: true };
    expect(planImport(file({ meta: { v: 3 } }), local({ meta: readOnly }))).toEqual({ ok: false, reason: 'readOnly' });
  });

  it('merges a version 1 file record, migrated', () => {
    const plan = planImport(file({ meta: { v: 1, staircase: true } }), local());
    expect(plan.ok && plan.meta.staircase).toBe(true);
    expect(plan.ok && plan.meta.v).toBe(4);
  });
});

describe('planImport: the photos union', () => {
  it('keeps the newest 24 of the union by id, and moves nothing the player already has', () => {
    const localPhotos: PhotoCache = { v: 1, photos: Array.from({ length: 20 }, (_, i) => photo(`l${i}`, i, i + 1)) };
    // 10 file photos: 4 of them are new and newer, 6 repeat the oldest of the local ones (same ids)
    const filePhotos = {
      v: 1,
      photos: [
        ...Array.from({ length: 6 }, (_, i) => photo(`l${i}`, i, i + 1)),
        ...Array.from({ length: 4 }, (_, i) => photo(`f${i}`, 20 + i, 100 + i)),
      ],
    };
    const plan = planImport(file({ meta: { v: 3 }, photos: filePhotos }), local({ photos: localPhotos }));
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.photos.photos).toHaveLength(MAX_PHOTOS);
    const ids = plan.photos.photos.map(p => p.id);
    // the union is 24 photos exactly, so none is dropped
    expect(new Set(ids).size).toBe(24);
    // the local photos keep their slots
    for (const p of localPhotos.photos) expect(plan.photos.photos.find(q => q.id === p.id)?.slot).toBe(p.slot);
  });

  it('drops the oldest when the union passes 24 and keeps the newest', () => {
    const localPhotos: PhotoCache = { v: 1, photos: Array.from({ length: 20 }, (_, i) => photo(`l${i}`, i, i + 1)) };
    // 10 newer file photos on slots 0 to 9, which the local photos hold (the file's own slots are distinct)
    const filePhotos = { v: 1, photos: Array.from({ length: 10 }, (_, i) => photo(`f${i}`, i, 100 + i)) };
    const plan = planImport(file({ meta: { v: 3 }, photos: filePhotos }), local({ photos: localPhotos }));
    if (!plan.ok) throw new Error('refused');
    expect(plan.photos.photos).toHaveLength(MAX_PHOTOS);
    const kept = new Set(plan.photos.photos.map(p => p.id));
    // the oldest of the 30 (the local photos at 1 to 6) are the ones dropped
    for (let i = 0; i < 6; i++) expect(kept.has(`l${i}`)).toBe(false);
    expect(kept.has('l6')).toBe(true);
  });

  it('gives a file photo another free slot when its own slot is taken', () => {
    const plan = planImport(
      file({ meta: { v: 3 }, photos: { v: 1, photos: [photo('f', 0, 50)] } }),
      local({ photos: { v: 1, photos: [photo('l', 0, 1)] } }),
    );
    if (!plan.ok) throw new Error('refused');
    const slots = plan.photos.photos.map(p => p.slot).sort((a, b) => a - b);
    expect(slots).toHaveLength(2);
    expect(new Set(slots).size).toBe(2);
    expect(plan.photos.photos.find(p => p.id === 'l')?.slot).toBe(0);
  });
});
