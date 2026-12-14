import { describe, expect, it } from 'vitest';
import { AIR } from '../src/content/materials';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { ACHIEVEMENTS } from '../src/content/achievements';
import { FIXED_PRACTICES } from '../src/content/tables/roots-mastery';
import { BINDING, contextsFor } from '../src/input/bindings';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { isHandedOut, isRootsGift, ItemPools } from '../src/items/pool';
import { RunRandom } from '../src/core/rng';
import { track } from '../src/game/achievements';
import { panelMount } from '../src/render/panel-layout';
import { movePhotoSelection, photoAfterDelete, photoBoardHtml, photoStripHtml } from '../src/game/photos-view';
import {
  BOARD_COLS, BOARD_ROWS, MAX_PHOTOS, PHOTO_ASPECT, PHOTO_BOARD, POLAROID_AT, POLAROID_ITEM, PhotoAlbum, SLOT_ORDER, addPhoto, emptyCache,
  freeSlot, keyOpensPhoto, keyRefusal, panelFull, parsePhotos, photoBoardBlocks, photoBoardMount, polaroidGranted, polaroidSpot,
  removePhoto, serializePhotos, slotCell, tollOpensPhoto, viewfinderRect, type PhotoCache,
  ZOOM_MAX, ZOOM_MIN, ZOOM_STEP, clampZoom, photoFov, zoomedFov, PRINT_SCALE,
  rechargeOnZoneChange, zoneChangeRecharges, cameraLedState,
} from '../src/game/polaroid';
import { boardPx, nearestPrint, photoBoardPx, printAt, printFrame, printHit } from '../src/render/photo-board';
import { buildRun } from './helpers';

const SRC = 'data:image/jpeg;base64,AAAA';

function memoryStore(initial: string | null = null) {
  let value = initial, writes = 0;
  return { read: () => value, write: (s: string) => { value = s; writes++; }, get value() { return value; }, get writes() { return writes; } };
}

function filled(n: number): PhotoCache {
  let cache = emptyCache();
  for (let i = 0; i < n; i++) cache = addPhoto(cache, { id: `p${i}`, floor: i % 9, at: i, src: SRC }).cache;
  return cache;
}

const rule = (over: Partial<Parameters<typeof tollOpensPhoto>[0]> = {}) => ({ floor: 3, held: true, spent: new Set<number>(), cache: emptyCache(), ...over });

describe('the Instant Camera is granted at mastery level 7, in a fixed place, from no pool (issue #355)', () => {
  it('a save at level 6 has no camera; level 7 and above grant it', () => {
    expect(POLAROID_AT).toBe(7);
    expect(polaroidGranted(0)).toBe(false);
    expect(polaroidGranted(6)).toBe(false);
    expect(polaroidGranted(7)).toBe(true);
    expect(polaroidGranted(100)).toBe(true);
  });

  it('is a Roots gift that no pool draws and no fixed pedestal lays', () => {
    const def = ITEM_BY_ID.get(POLAROID_ITEM)!;
    expect(def).toBeDefined();
    expect(def.pools).toEqual({ roots: 1 });
    expect(isRootsGift(def)).toBe(true);
    expect(isHandedOut(def)).toBe(true);
    expect(FIXED_PRACTICES.some(p => p.item === POLAROID_ITEM)).toBe(false);
    const pools = new ItemPools(ITEMS);
    const rng = new RunRandom(1).fork('draws');
    for (let i = 0; i < 400; i++) {
      for (const pool of ['treasure', 'vault', 'boss', 'secret', 'sky', 'covenant'] as const) expect(pools.drawRuntime(pool, rng)).not.toBe(POLAROID_ITEM);
    }
  });

  it('always floats on the same tile of the start room, an open tile no generated thing takes, at every level', () => {
    for (const seed of [1, 7, 0xbeef]) for (const level of [7, 50, 80, 100]) {
      const run = buildRun(seed, 1, undefined, { mastery: level });
      const f0 = run.floors[0];
      const start = f0.rooms.find(r => r.type === 'start')!;
      const s = polaroidSpot(start.hx, start.y0, start.hz);
      expect(s).toEqual(polaroidSpot(start.hx, start.y0, start.hz));
      const tx = Math.floor(s.x), tz = Math.floor(s.z);
      expect(run.w.get(tx, start.y0, tz)).toBe(AIR);
      expect(run.w.get(tx, start.y0 + 1, tz)).toBe(AIR);
      const taken = [...f0.practices, ...(f0.altar ? [f0.altar] : []), ...f0.keys, ...f0.bombs, ...f0.hearts, ...f0.chests]
        .map(p => `${p.x},${p.z}`);
      expect(taken).not.toContain(`${tx},${tz}`);
      const [sx, , sz] = f0.spawn;
      expect(Math.floor(sx) !== tx || Math.floor(sz) !== tz).toBe(true);
    }
  });
});

/** The tangent of a half field (degrees): framing is compared by it, since a field of view is not linear in its extent. */
const tanHalf = (deg: number) => Math.tan(deg * Math.PI / 360);

describe('the camera zooms in steps and by pinch, and the photo is the square it frames (issue #499)', () => {
  it('a zoom of 1 is the player\'s own field; a closer zoom narrows it; the zoom stays within its limits', () => {
    expect(zoomedFov(62, 1)).toBeCloseTo(62, 9);
    expect(zoomedFov(62, 2)).toBeLessThan(62);
    expect(zoomedFov(62, 0.2)).toBeCloseTo(62, 9);
    expect(zoomedFov(62, 99)).toBeCloseTo(zoomedFov(62, ZOOM_MAX), 9);
    expect(clampZoom(99)).toBe(ZOOM_MAX);
    expect(clampZoom(0)).toBe(ZOOM_MIN);
    expect(clampZoom(NaN)).toBe(ZOOM_MIN);
    expect(ZOOM_MAX).toBeGreaterThan(ZOOM_MIN);
    expect(ZOOM_STEP).toBeGreaterThan(1);
  });

  it('a zoom of z divides the tangent of the half field by z: the view is a true zoom, not a crop', () => {
    expect(tanHalf(zoomedFov(62, 2))).toBeCloseTo(tanHalf(62) / 2, 9);
    expect(tanHalf(zoomedFov(62, 4))).toBeCloseTo(tanHalf(62) / 4, 9);
  });

  it('the photo covers exactly the square of the view the viewfinder shows, in landscape, portrait and square', () => {
    for (const [w, h] of [[1920, 1080], [1080, 1920], [800, 800], [844, 390], [390, 844]] as const) {
      const size = viewfinderRect(w, h).size;
      // the square's half extent on the live view is tan(live / 2) * size / h; the photo (aspect 1) has tan(photo / 2)
      expect(tanHalf(photoFov(62, w / h)), `${w}x${h}`).toBeCloseTo(tanHalf(62) * size / h, 9);
    }
    // landscape keeps the field: the square is the screen's full height
    expect(photoFov(62, 1920 / 1080)).toBeCloseTo(62, 9);
  });

  it('zooming changes the framing and the photo follows it: a closer zoom is a narrower photo, in every shape of screen', () => {
    for (const [w, h] of [[1920, 1080], [390, 844]] as const) {
      const wide = photoFov(zoomedFov(62, 1), w / h), near = photoFov(zoomedFov(62, 3), w / h);
      expect(near).toBeLessThan(wide);
      expect(tanHalf(near)).toBeCloseTo(tanHalf(photoFov(62, w / h)) / 3, 9);
    }
  });

  it('the zoom keys, the wheel and the pinch are mapped on every device, in the photo context only', () => {
    expect(BINDING.zoomIn.keyboard).toEqual({ keys: ['Equal', 'NumpadAdd'], wheel: -1 });
    expect(BINDING.zoomOut.keyboard).toEqual({ keys: ['Minus', 'NumpadSubtract'], wheel: 1 });
    expect(BINDING.zoomIn.gamepad.buttons).toEqual([12]);
    expect(BINDING.zoomOut.gamepad.buttons).toEqual([13]);
    expect(BINDING.zoomIn.touch.control).toBe('pinch');
    expect(BINDING.zoomOut.touch.control).toBe('pinch');
    for (const b of [BINDING.zoomIn, BINDING.zoomOut]) expect(contextsFor(b, 'keyboard')).toEqual(['photo']);
    // the wheel still moves the carried item in play: the zoom takes it only with the camera out
    expect(BINDING.previous.keyboard.wheel).toBe(-1);
    expect(contextsFor(BINDING.previous, 'keyboard')).toEqual(['play']);
  });
});

describe('photo mode opens at each toll but the Roots floor', () => {
  it('paying the toll of any floor below the Roots opens it; the Roots floor does not', () => {
    expect(tollOpensPhoto(rule({ floor: 0 }))).toBe(false);
    for (let k = 1; k <= 8; k++) expect(tollOpensPhoto(rule({ floor: k })), `floor ${k}`).toBe(true);
  });

  it('needs the camera held', () => {
    expect(tollOpensPhoto(rule({ held: false }))).toBe(false);
    expect(keyRefusal(rule({ held: false }))).toBe('notHeld');
  });

  it('once the floor photo is spent, by the key or by the toll, the toll does not open it again on that floor', () => {
    const spent = new Set([3]);
    expect(tollOpensPhoto(rule({ spent }))).toBe(false);
    expect(keyOpensPhoto(rule({ spent }))).toBe(false);
    expect(keyRefusal(rule({ spent }))).toBe('spent');
    expect(tollOpensPhoto(rule({ spent, floor: 4 }))).toBe(true);
  });

  it('the key works on any floor, the Roots too, once per floor', () => {
    expect(keyOpensPhoto(rule({ floor: 0 }))).toBe(true);
    expect(keyOpensPhoto(rule({ floor: 0, spent: new Set([0]) }))).toBe(false);
  });

  it('a full wall opens nothing, by the toll or by the key', () => {
    const cache = filled(MAX_PHOTOS);
    expect(panelFull(cache)).toBe(true);
    expect(tollOpensPhoto(rule({ cache }))).toBe(false);
    expect(keyOpensPhoto(rule({ cache }))).toBe(false);
    expect(keyRefusal(rule({ cache }))).toBe('full');
  });

  it('the camera is square, and its view is the centred square of the screen', () => {
    expect(PHOTO_ASPECT).toBe(1);
    expect(viewfinderRect(1920, 1080)).toEqual({ x: 420, y: 0, size: 1080 });
    expect(viewfinderRect(800, 800)).toEqual({ x: 0, y: 0, size: 800 });
  });

  it('one shot hangs exactly one photo', () => {
    const store = memoryStore();
    const album = new PhotoAlbum(store);
    expect(album.add({ id: 'a', floor: 2, at: 1, src: SRC })).toBe(SLOT_ORDER[0]);
    expect(album.count).toBe(1);
    expect(store.writes).toBe(1);
    expect(album.add({ id: 'a', floor: 2, at: 1, src: SRC })).toBeNull();
    expect(album.count).toBe(1);
  });

  it('the camera, the photo key and the erase are mapped on keyboard and mouse, gamepad and touch', () => {
    expect(BINDING.photo.keyboard.keys).toEqual(['KeyP']);
    expect(BINDING.photo.gamepad.buttons?.length).toBe(1);
    expect(BINDING.photo.touch.control).toBe('menuButton');
    expect(BINDING.erase.keyboard.keys).toContain('Delete');
    expect(BINDING.erase.gamepad.buttons?.length).toBe(1);
    expect(BINDING.erase.touch.control).toBe('menuButton');
    expect(BINDING.cast.keyboard.mouse).toEqual([0]);
  });
});

describe('a change of biome gives the floor\'s photo back (issue #899)', () => {
  it('entering or leaving the desert, the ice or the mountain recharges the photo, in both directions', () => {
    for (const zone of ['desert', 'ice', 'mountain']) {
      const spent = new Set([3]);
      expect(keyRefusal(rule({ spent }))).toBe('spent');
      expect(rechargeOnZoneChange(spent, 3, null, zone), `entering ${zone}`).toBe(true);
      expect(keyOpensPhoto(rule({ spent }))).toBe(true);
      expect(tollOpensPhoto(rule({ spent }))).toBe(true);
      spent.add(3);
      expect(rechargeOnZoneChange(spent, 3, zone, null), `leaving ${zone}`).toBe(true);
      expect(keyRefusal(rule({ spent }))).toBe('none');
    }
  });

  it('moving from one recharge zone to another recharges too', () => {
    const spent = new Set([3]);
    expect(rechargeOnZoneChange(spent, 3, 'desert', 'ice')).toBe(true);
    spent.add(3);
    expect(rechargeOnZoneChange(spent, 3, 'ice', 'mountain')).toBe(true);
    spent.add(3);
    expect(rechargeOnZoneChange(spent, 3, 'mountain', 'desert')).toBe(true);
    expect(keyRefusal(rule({ spent }))).toBe('none');
  });

  it('staying in one biome recharges nothing: the photo stays spent', () => {
    for (const zone of [null, 'desert', 'ice', 'mountain', 'port']) {
      const spent = new Set([3]);
      expect(rechargeOnZoneChange(spent, 3, zone, zone), `staying in ${zone}`).toBe(false);
      expect(keyRefusal(rule({ spent }))).toBe('spent');
    }
  });

  it('any other change of place recharges too: the port, the open land, the sky, the dimension, a teleport', () => {
    for (const [from, to] of [[null, 'port'], ['port', null], ['dungeon:desert', 'dungeon:port'], ['dungeon:', 'sky:'], ['dungeon:', 'dimension:'], ['dimension:', 'dungeon:']] as const) {
      const spent = new Set([3]);
      expect(zoneChangeRecharges(from, to), `${from} to ${to}`).toBe(true);
      expect(rechargeOnZoneChange(spent, 3, from, to), `${from} to ${to}`).toBe(true);
      expect(keyRefusal(rule({ spent }))).toBe('none');
    }
  });

  it('a realm change that stays in the same zone recharges nothing', () => {
    const spent = new Set([3]);
    expect(rechargeOnZoneChange(spent, 3, 'dungeon:desert', 'dungeon:desert')).toBe(false);
    expect(keyRefusal(rule({ spent }))).toBe('spent');
  });

  it('only the floor the player stands on is recharged; the other spent floors stay spent', () => {
    const spent = new Set([3, 4]);
    expect(rechargeOnZoneChange(spent, 3, 'desert', null)).toBe(true);
    expect(keyRefusal(rule({ floor: 3, spent }))).toBe('none');
    expect(keyRefusal(rule({ floor: 4, spent }))).toBe('spent');
  });

  it('a floor with no photo spent gives nothing back, and a full wall takes no photo even when recharged', () => {
    expect(rechargeOnZoneChange(new Set<number>(), 3, null, 'ice')).toBe(false);
    const full = new Set([3]);
    expect(rechargeOnZoneChange(full, 3, null, 'ice')).toBe(true);
    expect(keyRefusal(rule({ spent: full, cache: filled(MAX_PHOTOS) }))).toBe('full');
  });
});

describe('the camera\'s charge light follows the camera (issue #899)', () => {
  it('is shown only while the camera is held', () => {
    expect(cameraLedState(rule({ held: false })).shown).toBe(false);
    expect(cameraLedState(rule({ held: true })).shown).toBe(true);
  });

  it('is lit while a photo can be taken on this floor, and unlit once it is spent or the wall is full', () => {
    expect(cameraLedState(rule()).lit).toBe(true);
    expect(cameraLedState(rule({ spent: new Set([3]) })).lit).toBe(false);
    expect(cameraLedState(rule({ cache: filled(MAX_PHOTOS) })).lit).toBe(false);
    expect(cameraLedState(rule({ held: false })).lit).toBe(false);
  });

  it('follows a recharge: the light goes out when the photo is spent and lights again on a change of zone', () => {
    const spent = new Set<number>();
    expect(cameraLedState(rule({ spent })).lit).toBe(true);
    spent.add(3);
    expect(cameraLedState(rule({ spent })).lit).toBe(false);
    expect(rechargeOnZoneChange(spent, 3, 'dungeon:desert', 'sky:')).toBe(true);
    expect(cameraLedState(rule({ spent })).lit).toBe(true);
  });
});

describe('the photo wall of the Roots', () => {
  it('fills the sides first: the two outer columns, then the next two, inward', () => {
    expect(SLOT_ORDER).toHaveLength(MAX_PHOTOS);
    expect(new Set(SLOT_ORDER).size).toBe(MAX_PHOTOS);
    expect(BOARD_COLS * BOARD_ROWS).toBe(MAX_PHOTOS);
    const cols = SLOT_ORDER.map(s => slotCell(s).col);
    expect(cols.slice(0, 4)).toEqual([0, 0, 0, 0]);
    expect(cols.slice(4, 8)).toEqual([5, 5, 5, 5]);
    expect(cols.slice(8, 16)).toEqual([1, 1, 1, 1, 4, 4, 4, 4]);
    expect(cols.slice(16)).toEqual([2, 2, 2, 2, 3, 3, 3, 3]);
    let cache = emptyCache();
    for (let i = 0; i < 8; i++) {
      const r = addPhoto(cache, { id: `p${i}`, floor: 1, at: i, src: SRC });
      expect([0, BOARD_COLS - 1]).toContain(slotCell(r.slot!).col);
      cache = r.cache;
    }
  });

  it('a photo let go frees its slot, and the next photo takes the first free slot by the same rule', () => {
    let cache = filled(5);
    cache = removePhoto(cache, 'p1');
    expect(freeSlot(cache)).toBe(SLOT_ORDER[1]);
  });

  it('hangs on the wall the player faces at the start, to the right of the page panel, without touching it or the corner', () => {
    const x0 = 100, y0 = 20, z0 = 300;
    const board = photoBoardMount(x0, y0, z0);
    const page = panelMount('roots-hall', 'south', x0, y0, z0, 'teaching');
    const easy = panelMount('roots-hall', 'south', x0, y0, z0, 'easy');
    expect(board.rotY).toBe(page.rotY);
    expect(Math.abs(board.z - page.z)).toBeLessThan(0.05);
    for (const p of [page, easy]) expect(board.x + board.w / 2).toBeLessThan(p.x - p.w / 2);
    expect(board.x - board.w / 2).toBeGreaterThan(x0);
    expect(board.x + board.w / 2).toBeLessThan(x0 + 4.5);
    expect(board.y - board.h / 2).toBeGreaterThan(y0 + 0.5);
    expect(board.y + board.h / 2).toBeLessThan(y0 + 5);
    expect(PHOTO_BOARD.w).toBeGreaterThan(0);
  });

  it('stands on whole wall blocks of the start room on every seed and layout, clear of the door', () => {
    for (const seed of [1, 7, 0xbeef]) for (const easyRoots of [false, true]) {
      const run = buildRun(seed, 1, undefined, { easyRoots });
      const start = run.floors[0].rooms.find(r => r.type === 'start')!;
      for (const [x, y, z] of photoBoardBlocks(start.hx, start.y0, start.hz)) expect(run.w.get(x, y, z), `${x},${y},${z}`).not.toBe(AIR);
      for (let x = start.hx; x < start.hx + 4; x++) for (let y = start.y0 + 1; y < start.y0 + 4; y++)
        expect(run.w.get(x, y, start.hz + 6), `in front ${x},${y}`).toBe(AIR);
    }
  });

  it('is drawn only from the first photo: the board and the menu strip are empty without photos', () => {
    expect(photoStripHtml(emptyCache())).toBe('');
    expect(photoStripHtml(filled(2))).toContain('data-act="tab-photos"');
    expect(photoBoardHtml(filled(2), null).match(/class="print/g)).toHaveLength(2);
  });
});

describe('the photo cache survives across runs', () => {
  it('a new album on the same store reads the same photos, in the same slots', () => {
    const store = memoryStore();
    const a = new PhotoAlbum(store);
    a.add({ id: 'a', floor: 1, at: 1, src: SRC });
    a.add({ id: 'b', floor: 2, at: 2, src: SRC });
    const b = new PhotoAlbum(store);
    expect(b.cache).toEqual(a.cache);
    expect(photoStripHtml(b.cache).match(/<img/g)).toHaveLength(2);
  });

  it('reads a broken, foreign or oversized cache safely', () => {
    expect(parsePhotos(null)).toEqual(emptyCache());
    expect(parsePhotos('not json')).toEqual(emptyCache());
    expect(parsePhotos(JSON.stringify({ v: 9, photos: [] }))).toEqual(emptyCache());
    const bad = { v: 1, photos: [{ id: 'x', slot: 99, src: SRC }, { id: 'y', slot: 0, src: 'javascript:1' }, { id: 'z', slot: 0, src: SRC, floor: 3, at: 4 }, { id: 'w', slot: 0, src: SRC }] };
    expect(parsePhotos(JSON.stringify(bad)).photos.map(p => p.id)).toEqual(['z']);
    const many = { v: 1, photos: Array.from({ length: 40 }, (_, i) => ({ id: `p${i}`, slot: i % 24, src: SRC })) };
    expect(parsePhotos(JSON.stringify(many)).photos).toHaveLength(24);
    expect(parsePhotos(serializePhotos(filled(3)))).toEqual(filled(3));
  });
});

describe('the prints are half as large again, and a positive intention on one opens it (issue #500)', () => {
  const { w: W, h: H } = photoBoardPx();
  const cell = { w: (W - 2 * PHOTO_BOARD.margin) / BOARD_COLS, h: (H - 2 * PHOTO_BOARD.margin) / BOARD_ROWS };
  /** The mount a board hung at (x0, y0, z0) has: the same one the game keeps. */
  const mount = photoBoardMount(10, 20, 30);
  /** The world point on the board's face under a canvas point (px). */
  const worldAt = (u: number, v: number) => ({ x: mount.x + mount.w / 2 - u / W * mount.w, y: mount.y + mount.h / 2 - v / H * mount.h });
  const at = (slot: number, id: string, floor = 1): PhotoCache => ({ v: 1, photos: [{ id, slot, floor, at: 1, src: SRC }] });

  it('each print is PRINT_SCALE times the size it had, and every print stays inside the board', () => {
    expect(PRINT_SCALE).toBe(1.5);
    for (let slot = 0; slot < BOARD_COLS * BOARD_ROWS; slot++) {
      const f = printFrame(slot, W, H);
      const before = Math.floor(Math.min(cell.w * 0.74, cell.h * 0.66));
      expect(f.photo, `slot ${slot}`).toBeGreaterThanOrEqual(Math.floor(before * 1.45));
      expect(f.photo, `slot ${slot}`).toBeLessThanOrEqual(Math.ceil(before * 1.55));
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.y).toBeGreaterThanOrEqual(0);
      expect(f.x + f.w).toBeLessThanOrEqual(W);
      expect(f.y + f.h).toBeLessThanOrEqual(H);
    }
  });

  it('the board is turned to the player: its left is the world\'s +x side and its top the world\'s +y', () => {
    const centre = boardPx(mount, mount.x, mount.y, W, H);
    expect(centre.u).toBeCloseTo(W / 2, 6);
    expect(centre.v).toBeCloseTo(H / 2, 6);
    const topLeft = boardPx(mount, mount.x + mount.w / 2, mount.y + mount.h / 2, W, H);
    expect(topLeft.u).toBeCloseTo(0, 6);
    expect(topLeft.v).toBeCloseTo(0, 6);
    const bottomRight = boardPx(mount, mount.x - mount.w / 2, mount.y - mount.h / 2, W, H);
    expect(bottomRight.u).toBeCloseTo(W, 6);
    expect(bottomRight.v).toBeCloseTo(H, 6);
  });

  it('a point at a print\'s centre finds that print, and a point on the bare board finds none', () => {
    for (let slot = 0; slot < BOARD_COLS * BOARD_ROWS; slot++) {
      const f = printFrame(slot, W, H);
      const cache = at(slot, `p${slot}`);
      expect(printAt(cache, f.x + f.w / 2, f.y + f.h / 2, W, H)?.id, `slot ${slot}`).toBe(`p${slot}`);
    }
    expect(printAt(at(0, 'a'), 2, 2, W, H)).toBeNull();
    expect(printAt(emptyCache(), W / 2, H / 2, W, H)).toBeNull();
  });

  it('where two neighbours overlap, the one drawn last (the higher slot) is the one the point finds', () => {
    const left = printFrame(0, W, H), right = printFrame(1, W, H);
    expect(right.x).toBeLessThan(left.x + left.w);   // they overlap
    const cache: PhotoCache = { v: 1, photos: [{ id: 'left', slot: 0, floor: 1, at: 1, src: SRC }, { id: 'right', slot: 1, floor: 2, at: 2, src: SRC }] };
    const u = (Math.max(right.x, left.x) + Math.min(left.x + left.w, right.x + right.w)) / 2;
    const v = left.y + left.h / 2;
    expect(printAt(cache, u, v, W, H)?.id).toBe('right');
  });

  it('a positive hit on the wall\'s face finds the print it shows, and the album keeps every photo', () => {
    const cache: PhotoCache = { v: 1, photos: [{ id: 'a', slot: 0, floor: 1, at: 1, src: SRC }, { id: 'b', slot: 5, floor: 2, at: 2, src: SRC }, { id: 'c', slot: 1, floor: 3, at: 3, src: SRC }] };
    const before = JSON.stringify(cache);
    const f = printFrame(5, W, H);
    const hit = worldAt(f.x + f.w / 2, f.y + f.h / 2);
    expect(printHit(cache, mount, hit.x, hit.y, W, H)?.id).toBe('b');
    // a point off the board, or on the board's margin, finds nothing
    expect(printHit(cache, mount, mount.x + mount.w, mount.y, W, H)).toBeNull();
    expect(printHit(cache, mount, worldAt(2, 2).x, worldAt(2, 2).y, W, H)).toBeNull();
    // the lookup changes nothing: a photo leaves the wall only from the menu
    expect(JSON.stringify(cache)).toBe(before);
  });
});

describe('a shot at the photo wall meets the nearest print (issue #529)', () => {
  const { w: W, h: H } = photoBoardPx();
  const SRC = 'data:image/jpeg;base64,AAAA';
  const cacheOf = (slots: [number, string][]): PhotoCache => ({ v: 1, photos: slots.map(([slot, id], i) => ({ id, slot, floor: i + 1, at: i + 1, src: SRC })) });

  it('the print under the point wins; a point on the margin or off the board takes the nearest print centre; an empty wall has none', () => {
    const c = cacheOf([[0, 'a'], [7, 'b']]);
    const f = printFrame(7, W, H);
    expect(nearestPrint(c, f.x + f.w / 2, f.y + f.h / 2, W, H)?.id).toBe('b');
    expect(nearestPrint(c, 2, 2, W, H)?.id).toBe('a');
    expect(nearestPrint(c, -50, -50, W, H)?.id).toBe('a');
    expect(nearestPrint(c, W + 40, H + 40, W, H)?.id).toBe('b');
    expect(nearestPrint(emptyCache(), 2, 2, W, H)).toBeNull();
  });

  it('where two prints overlap, the one drawn last is the one the shot meets', () => {
    const left = printFrame(0, W, H), right = printFrame(1, W, H);
    const c = cacheOf([[0, 'left'], [1, 'right']]);
    const u = (Math.max(right.x, left.x) + Math.min(left.x + left.w, right.x + right.w)) / 2;
    expect(nearestPrint(c, u, left.y + left.h / 2, W, H)?.id).toBe('right');
  });
});

describe('a good look enlarges, a bad one deletes for ever', () => {
  it('a single delete removes exactly one photo, and nothing brings it back', () => {
    const store = memoryStore();
    const album = new PhotoAlbum(store);
    for (const id of ['a', 'b', 'c']) album.add({ id, floor: 1, at: 1, src: SRC });
    expect(album.remove('b')).toBe(true);
    expect(album.cache.photos.map(p => p.id)).toEqual(['a', 'c']);
    expect(album.remove('b')).toBe(false);
    expect(new PhotoAlbum(store).find('b')).toBeUndefined();
    expect(store.value).not.toContain('"b"');
    expect(album.count).toBe(2);
  });

  it('after a delete the selection moves to a photo that is still there; moving walks the wall', () => {
    const cache = filled(4);
    expect(photoAfterDelete(cache, 'p0')).toBe('p1');
    expect(photoAfterDelete(filled(1), 'p0')).toBeNull();
    expect(movePhotoSelection(cache, 'p0', 1, 0)).toBe('p0');
    const wide = filled(5);
    expect(slotCell(wide.photos.find(p => p.id === movePhotoSelection(wide, 'p0', 1, 0))!.slot).col).toBe(BOARD_COLS - 1);
    expect(movePhotoSelection(cache, 'p0', 0, 1)).toBe('p1');
  });
});

describe('the full wall achievement', () => {
  it('is one catalogue entry: the 24th photo hung unlocks photos.panel.full, once', () => {
    expect(ACHIEVEMENTS.filter(a => a.on === 'photoPanelFull')).toEqual([{ id: 'photos.panel.full', on: 'photoPanelFull' }]);
    const first = track({ achievements: {}, counts: {} }, 'photoPanelFull', { photos: MAX_PHOTOS }, 1);
    expect(first.unlocked.map(d => d.id)).toEqual(['photos.panel.full']);
    expect(track(first.state, 'photoPanelFull', { photos: MAX_PHOTOS }, 2).unlocked).toEqual([]);
  });
});

describe('every word in English and Spanish', () => {
  const keys = [
    'tab.photos', 'photos.title', 'photos.count', 'photos.hint', 'photos.hint.pad', 'photos.hint.touch', 'photos.back', 'photos.delete', 'photos.alt',
    'photos.menu', 'photos.take', 'photos.putAway', 'viewfinder.hint', 'viewfinder.hint.pad', 'viewfinder.hint.touch', 'toast.photo.taken',
    'toast.photo.spent', 'toast.photo.full', 'toast.photo.gone', 'controls.photo', 'controls.photo.key', 'controls.photo.pad', 'controls.photo.touch',
    'controls.erase', 'controls.erase.key', 'controls.erase.pad', 'controls.erase.touch', 'achievement.photos.panel.full.name',
    'controls.zoomIn', 'controls.zoomIn.key', 'controls.zoomIn.pad', 'controls.zoomIn.touch',
    'controls.zoomOut', 'controls.zoomOut.key', 'controls.zoomOut.pad', 'controls.zoomOut.touch',
    'achievement.photos.panel.full.desc', 'teach.instant-camera.quote', 'teach.instant-camera.lesson',
  ];
  it('has each key in both catalogs', () => {
    for (const c of [EN, ES]) for (const k of keys) expect((c.messages as Record<string, string>)[k], k).toBeTruthy();
  });
});
