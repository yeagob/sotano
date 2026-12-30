// The minimap (issue #302; docs/design/built/feel/HUD.md "The minimap"): the player is always on the map, a floor's
// explored rooms stay on it for the whole run, and the holes the player digs more than 2 blocks tall are drawn as
// tunnels. The pure parts live in src/game/minimap.ts; the explored rooms are driven through the real `trackPlace`.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  ARROW_BORDER, ARROW_BORDER_PX, arrowFill, arrowPoints, bandRange, COMPASS_FONT_PX, COMPASS_PX, COMPASS_TONE, FOLLOW_MARGIN, followView,
  gridPoint, gridPx, mapSpecialMarkVisible, knownRooms, MAP_BG, MAP_CELL, MAP_MAX_SCALE, MAP_PAD, mapBackingScale, mapPlace, mapPx, TUNNEL_MIN_HEIGHT, TUNNEL_MIN_PX,
  TUNNEL_TONE, TunnelLog, tunnelRect, type MapFloor, type MapView,
} from '../src/game/minimap';
import { PALETTE } from '../src/content/palette';
import { bandOf, GRID, roomOrigin, floorY, levelIndex, ROOM_ID_STRIDE, WORLD_SIZE } from '../src/world/floor';
import { originOf } from '../src/world/grid';
import { SPIRIT_MAX } from '../src/sky/types';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, sfxBoss: silent, sfxStat: silent, sfxUi: silent, sfxWorld: silent, spatial: silent, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 60_000);

const K = 2;
const Y0 = floorY(K);
const id = (i: number) => levelIndex(K) * ROOM_ID_STRIDE + i;
const AT = { ox: originOf(7), oz: originOf(7) };

/** One room of a cell, all of it open, on floor K. */
function room(i: number, gx: number, gz: number) {
  const [x0, z0] = roomOrigin(AT, gx, gz);
  return { id: id(i), floor: K, type: 'normal', template: 'plain', gx, gz, x0, z0, hx: x0, hz: z0, y0: Y0, w: 13, d: 7, height: 5, open: new Uint8Array(13 * 7).fill(1) };
}

/** Floor K: room A (cell 1,3) and room B (cell 2,3), side by side with a wall between them. */
function floor() {
  const rooms = [room(0, 1, 3), room(1, 2, 3)];
  const space = new Int16Array(49).fill(-1);
  space[1 + 3 * 7] = 0;
  space[2 + 3 * 7] = 1;
  return { plan: { w: 7, h: 7, ...AT, rooms: [{ links: {} }, { links: {} }] }, rooms, space };
}

const inside = (r: ReturnType<typeof room>) => ({ x: r.x0 + 6.5, z: r.z0 + 3.5 });

describe('the player on the map', () => {
  const f = floor() as unknown as MapFloor;
  const [a, b] = floor().rooms;

  it('sits on the room cell inside a room', () => {
    const p = mapPlace(f, inside(a).x, Y0, inside(a).z);
    expect(p).toEqual({ room: a.id, u: a.gx + 0.5, v: a.gz + 0.5 });
    // the room cell's centre is where the HUD draws the room
    const [px, pz] = mapPx(p.u, p.v);
    expect(px).toBe(MAP_CELL.gap + a.gx * (MAP_CELL.w + MAP_CELL.gap) + MAP_CELL.w / 2);
    expect(pz).toBe(MAP_CELL.gap + a.gz * (MAP_CELL.h + MAP_CELL.gap) + MAP_CELL.h / 2);
  });

  it('follows the body in the wall between two rooms, in rock and in a dug hole under the floor', () => {
    const wallX = a.x0 + a.w + 0.5;
    const wall = mapPlace(f, wallX, Y0, inside(a).z);
    expect(wall.room).toBe(-1);
    expect(wall.u).toBeGreaterThan(a.gx + 0.5);
    expect(wall.u).toBeLessThan(b.gx + 0.5);
    // a cell with no room (rock) and a hole three blocks under room A's floor
    expect(mapPlace(f, roomOrigin(AT, 4, 4)[0] + 3, Y0, roomOrigin(AT, 4, 4)[1] + 3).room).toBe(-1);
    const deep = mapPlace(f, inside(a).x, Y0 - 4, inside(a).z);
    expect(deep.room).toBe(-1);
    expect(deep.u).toBeCloseTo(gridPoint(AT, inside(a).x, 0)[0]);
  });
});

describe('the dug tunnels', () => {
  const air = () => true;
  const [lo, hi] = bandRange(K);

  it('band range is the band bandOf gives', () => {
    expect(bandOf(lo)).toBe(K);
    expect(bandOf(hi)).toBe(K);
    expect(bandOf(lo - 1)).toBe(K + 1);
    expect(bandOf(hi + 1)).toBe(K - 1);
  });

  it('a hole 2 blocks tall is not drawn; one more block makes it a tunnel', () => {
    const t = new TunnelLog();
    t.dig(30, Y0, 40); t.dig(30, Y0 + 1, 40);
    expect(t.tiles(lo, hi, air)).toEqual([]);
    const v = t.version;
    t.dig(30, Y0 + 2, 40);
    expect(t.version).toBeGreaterThan(v);
    expect(t.tiles(lo, hi, air)).toEqual([[30, 40]]);
    expect(TUNNEL_MIN_HEIGHT).toBe(3);
  });

  it('counts only blocks one above the other that are still open', () => {
    const t = new TunnelLog();
    // three dug blocks with a gap: two runs of 1 and 2
    t.dig(10, Y0, 10); t.dig(10, Y0 + 2, 10); t.dig(10, Y0 + 3, 10);
    expect(t.tiles(lo, hi, air)).toEqual([]);
    // a tunnel the player fills back in leaves the map
    t.dig(11, Y0, 10); t.dig(11, Y0 + 1, 10); t.dig(11, Y0 + 2, 10);
    expect(t.tiles(lo, hi, air)).toEqual([[11, 10]]);
    expect(t.tiles(lo, hi, (_x, y) => y !== Y0 + 1)).toEqual([]);
  });

  it('a shaft dug through the floor shows on both floors it crosses, and a new run clears it', () => {
    const t = new TunnelLog();
    for (let y = Y0 - 4; y < Y0; y++) t.dig(50, y, 20);
    const [lo2, hi2] = bandRange(K + 1);
    expect(t.tiles(lo, hi, air)).toEqual([[50, 20]]);
    expect(t.tiles(lo2, hi2, air)).toEqual([[50, 20]]);
    const [lo0, hi0] = bandRange(K - 1);
    expect(t.tiles(lo0, hi0, air)).toEqual([]);
    t.clear();
    expect(t.tiles(lo, hi, air)).toEqual([]);
  });
});

/** WCAG relative luminance and contrast ratio of two palette hexes (the measure tests/art.test.ts uses). */
function luminance(hex: string): number {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}

describe('the map reads on its dark background (issue #305)', () => {
  const bg = PALETTE[MAP_BG];

  it('the arrow has a light border that stands out from the background', () => {
    expect(ARROW_BORDER).not.toBe(MAP_BG);
    expect(ARROW_BORDER_PX).toBeGreaterThanOrEqual(1);
    expect(contrast(PALETTE[ARROW_BORDER], bg)).toBeGreaterThanOrEqual(7);
  });

  it('outside a room the arrow is a light colour, never black; inside it stays dark on the paper cell', () => {
    expect(contrast(PALETTE[arrowFill(false)], bg)).toBeGreaterThanOrEqual(4.5);
    expect(arrowFill(false)).not.toBe('ink.void');
    expect(contrast(PALETTE[arrowFill(true)], PALETTE['bone.paper'])).toBeGreaterThanOrEqual(4.5);
  });

  it('a tunnel tile is clearly lighter than the background and at least 2 px on a side', () => {
    expect(luminance(PALETTE[TUNNEL_TONE])).toBeGreaterThan(luminance(bg));
    expect(contrast(PALETTE[TUNNEL_TONE], bg)).toBeGreaterThanOrEqual(4.5);
    const [, , w, h] = tunnelRect(AT, 90, 76);
    expect(Math.min(w, h)).toBeGreaterThanOrEqual(TUNNEL_MIN_PX);
    expect(TUNNEL_MIN_PX).toBeGreaterThanOrEqual(2);
  });
});

describe('the rock around the grid is on the map (issue #305)', () => {
  it('a tunnel tile in the outer margin of the widest floor, on every side, lands inside the padded canvas', () => {
    const [padX, padZ] = MAP_PAD;
    const W = GRID * (MAP_CELL.w + MAP_CELL.gap) + MAP_CELL.gap, H = GRID * (MAP_CELL.h + MAP_CELL.gap) + MAP_CELL.gap;
    // the world's first column and the last column of the margin past the grid's south-east corner
    for (const [x, z] of [[0, 0], [WORLD_SIZE.sx - 1, WORLD_SIZE.sz - 1]]) {
      const [x0, z0, w, h] = tunnelRect({ ox: originOf(GRID), oz: originOf(GRID) }, x, z);
      expect(x0 + padX).toBeGreaterThanOrEqual(0);
      expect(z0 + padZ).toBeGreaterThanOrEqual(0);
      expect(x0 + w).toBeLessThanOrEqual(W + padX);
      expect(z0 + h).toBeLessThanOrEqual(H + padZ);
    }
  });
});

describe('the map redraws while a hole grows', () => {
  it('every new dug block changes the version the HUD keys its redraw on', () => {
    const t = new TunnelLog();
    const seen = new Set([t.version]);
    for (let y = 0; y < 5; y++) { t.dig(5, floorY(K) - y, 5); seen.add(t.version); }
    expect(seen.size).toBe(6);
    // breaking the same block twice is not a change
    const v = t.version; t.dig(5, floorY(K), 5);
    expect(t.version).toBe(v);
  });
});

describe('explored rooms stay on the map (trackPlace)', () => {
  /** The game's place step with floor K, the player in room A, A explored. */
  function rig() {
    const g: any = Object.create(Game.prototype);
    const f = floor();
    const shown: Set<number>[] = [];
    Object.assign(g, {
      realm: 'dungeon', depth: K, maxDepth: K, room: id(0), visited: new Set([id(0)]),
      spirit: SPIRIT_MAX, fallPracticeLost: null, gate: { busy: false }, restartT: 0, expelT: 0, revealT: -1,
      floors: new Map([[K, f]]), bossRooms: new Map(), roomState: new Map(),
      player: { room: id(0), body: { x: 0, y: Y0, z: 0 } },
      bus: { emit: (_k: string, e: object) => e, clearDeferred() {} },
      potions: { endFloor: () => [] }, potionsEnded() {}, activate() {}, carve() {},
      // no beings: the allies' door and floor rules (#327) have nothing to move
      rooms: new Map(), enemies: { list: [], crossDoor() {} },
      hud: { setFloor() {}, toast() {}, setRoom: (_f: unknown, _r: number, v: Set<number>) => shown.push(new Set(v)) },
    });
    return { g, f, shown };
  }
  const at = (g: any, x: number, y: number, z: number) => { Object.assign(g.player.body, { x, y, z }); g.trackPlace(1 / 60); };

  it('a hole dug under room A into the next band, then a wall dug into room B, keeps room A explored', () => {
    const { g, f, shown } = rig();
    const [a, b] = f.rooms;
    // three blocks down: the body is in floor K + 1's band (a new deepest floor)
    at(g, inside(a).x, Y0 - 3, inside(a).z);
    expect(g.maxDepth).toBe(K + 1);
    // back up and through the wall into room B
    at(g, inside(a).x, Y0, inside(a).z);
    at(g, a.x0 + a.w + 0.5, Y0, inside(a).z);
    at(g, inside(b).x, Y0, inside(b).z);
    expect(g.room).toBe(b.id);
    expect([...g.visited].sort()).toEqual([a.id, b.id]);
    expect(shown.at(-1)).toEqual(new Set([a.id, b.id]));
  });

  it('a room entered again is not a first visit after the floor below was reached', () => {
    const { g, f } = rig();
    const [a, b] = f.rooms;
    const firsts: boolean[] = [];
    g.bus.emit = (k: string, e: any) => { if (k === 'roomEnter') firsts.push(e.firstVisit); return e; };
    at(g, inside(b).x, Y0, inside(b).z);
    at(g, inside(a).x, Y0 - 3, inside(a).z);
    at(g, inside(a).x, Y0, inside(a).z);
    expect(firsts).toEqual([true, false]);
  });
});

describe('the surface map follows the player (owner, 2026-11-28)', () => {
  const SIZE: [number, number] = [114, 79];
  /** The target sits inside the window with the margin clear on both sides. */
  const clear = (v: MapView, t: [number, number]) => [
    t[0] - v.x >= SIZE[0] * FOLLOW_MARGIN - 1e-9 && t[0] - v.x <= SIZE[0] * (1 - FOLLOW_MARGIN) + 1e-9,
    t[1] - v.y >= SIZE[1] * FOLLOW_MARGIN - 1e-9 && t[1] - v.y <= SIZE[1] * (1 - FOLLOW_MARGIN) + 1e-9,
  ];

  it('is centred on the player the first time', () => {
    expect(followView(null, [500, 300], SIZE)).toEqual({ x: 500 - 57, y: 300 - 39.5 });
  });

  it('holds still while the player stays clear of the margin', () => {
    const v = followView(null, [500, 300], SIZE);
    expect(followView(v, [510, 305], SIZE)).toEqual(v);
  });

  it('advances only when the player nears an edge, and keeps the margin ahead of him', () => {
    const v = followView(null, [500, 300], SIZE);
    const edge = v.x + SIZE[0] * (1 - FOLLOW_MARGIN);
    const moved = followView(v, [edge + 1, 300], SIZE);
    expect(moved.x).toBeGreaterThan(v.x);
    expect(moved.x + SIZE[0] * (1 - FOLLOW_MARGIN)).toBeCloseTo(edge + 1);
    expect(moved.y).toBe(v.y);
    // walking back the other way moves it too, so the player never leaves the window
    const back = followView(v, [v.x + SIZE[0] * FOLLOW_MARGIN - 1, 300], SIZE);
    expect(back.x).toBeLessThan(v.x);
  });

  it('a long walk out of the grid keeps the player inside the window at every step', () => {
    let v: MapView | null = null;
    // the grid is 114 px wide: walk 600 px east and up to 360 px north-west in small steps
    for (let i = 0; i <= 600; i++) {
      const t: [number, number] = [-40 + i, 150 - i * 0.6];
      v = followView(v, t, SIZE);
      expect(clear(v, t)).toEqual([true, true]);
    }
  });

  it('a teleport re-centres the window rather than dragging it from the edge', () => {
    const v = followView(null, [0, 0], SIZE);
    const far = followView(v, [4000, -900], SIZE);
    expect(far.x).toBeCloseTo(4000 - 57);
    expect(far.y).toBeCloseTo(-900 - 39.5);
  });

  it('the window is the floor grid\'s own size, without the rock border', () => {
    expect(gridPx({ w: 7, h: 7 })).toEqual([7 * 16 + 2, 7 * 11 + 2]);
  });
});

describe('heading and compass (owner, 2026-11-28)', () => {
  // the arrow's tip as Player.forward reads it: yaw 0 looks at -z (north, the top), yaw π/2 at -x (west, the left)
  const tip = (yaw: number) => arrowPoints(100, 100, yaw)[0];

  it('yaw 0 points up (north), a quarter turn left points left (west), a half turn points down (south)', () => {
    const [x0, y0] = tip(0);
    expect(y0).toBeLessThan(100);
    expect(x0).toBeCloseTo(100);
    const [xw, yw] = tip(Math.PI / 2);
    expect(xw).toBeLessThan(100);
    expect(yw).toBeCloseTo(100);
    expect(tip(Math.PI)[1]).toBeGreaterThan(100);
  });

  it('the compass letters are legible on the map\'s background, and fit their strip', () => {
    expect(contrast(PALETTE[COMPASS_TONE], PALETTE[MAP_BG])).toBeGreaterThanOrEqual(4.5);
    expect(COMPASS_PX).toBeGreaterThanOrEqual(COMPASS_FONT_PX);
  });
});

describe('the canvas is drawn sharp at its shown size (issue #872)', () => {
  it('a whole factor that covers the shown width in screen pixels, at 1 and at 2 pixel ratio', () => {
    expect(mapBackingScale(360, 194, 1)).toBe(2);
    expect(mapBackingScale(180, 100, 1)).toBe(2);
    expect(mapBackingScale(180, 100, 2)).toBe(4);
    expect(mapBackingScale(130, 100, 2)).toBe(3);
  });

  it('never below 1, and never above MAP_MAX_SCALE', () => {
    expect(mapBackingScale(50, 194, 1)).toBe(1);
    expect(mapBackingScale(900, 100, 3)).toBe(MAP_MAX_SCALE);
  });

  it('a map not shown (width 0) or without a size gets 1', () => {
    expect(mapBackingScale(0, 194, 2)).toBe(1);
    expect(mapBackingScale(360, 0, 1)).toBe(1);
  });

  it('the backing store always holds at least the shown size in screen pixels, up to the cap', () => {
    for (let shown = 60; shown <= 900; shown += 37) {
      for (const dpr of [1, 1.25, 2, 3]) {
        for (const logical of [98, 146, 194, 260]) {
          const k = mapBackingScale(shown, logical, dpr);
          expect(k).toBeGreaterThanOrEqual(1);
          expect(k).toBeLessThanOrEqual(MAP_MAX_SCALE);
          if (k < MAP_MAX_SCALE) expect(k * logical).toBeGreaterThanOrEqual(shown * dpr - 1e-3);
        }
      }
    }
  });
});


describe('Kali floor plan only (#1170)', () => {
  it('reveals room layout without special markers unless visited or Prescience active', () => {
    const floor = { rooms: [{id: 1}, {id: 2}, {id: 3}], pedestals: [], chests: [] };
    expect([...knownRooms(floor, new Set([1]), false, () => [])]).toEqual([1]);
    expect([...knownRooms(floor, new Set([1]), true, () => [])]).toEqual([1, 2, 3]);
    expect(mapSpecialMarkVisible(false, true, false)).toBe(false);
    expect(mapSpecialMarkVisible(false, true, true)).toBe(true);
    expect(mapSpecialMarkVisible(true, true, false)).toBe(true);
    expect(mapSpecialMarkVisible(false, false, false)).toBe(true);
  });
});
