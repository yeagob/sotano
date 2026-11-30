// The Wanderer's room (WANDERER.md): a room template with a closed loop the Wanderer walks. The loop is walkable, ring-shaped
// (two blocks wide) round a sunken centre, every door opens onto it, no projection is drawn in the room, and nothing is
// placed on the loop. The walk and the lap are in wanderer-walk.test.ts; this file holds only the room.

import { describe, expect, it } from 'vitest';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { LAST_FLOOR } from '../src/content/levels';
import { AIR } from '../src/content/materials';
import { ROOM_D, ROOM_TEMPLATES, ROOM_W, validateTemplate, WANDERER_ROOM, type RoomTemplate } from '../src/content/rooms';
import { wandererFloorsOf } from '../src/content/presences';
import { RunRandom } from '../src/core/rng';
import { carveFloor, createDungeonWorld, FIRST_FLOOR, planDungeon, type FloorResult } from '../src/world/floor';

const room = ROOM_TEMPLATES.find(t => t.id === WANDERER_ROOM)!;
const loop = room.circuit!;
const key = (c: number, r: number) => `${c},${r}`;
const isLoop = (c: number, r: number) => loop.some(([lc, lr]) => lc === c && lr === r);

function carve(seed: number): { w: ReturnType<typeof createDungeonWorld>; floors: FloorResult[] } {
  const rr = new RunRandom(seed);
  const dungeon = planDungeon(rr);
  const w = createDungeonWorld(rr, dungeon);
  const floors: FloorResult[] = [];
  for (let k = FIRST_FLOOR; k <= LAST_FLOOR; k++) {
    floors.push(carveFloor(w, rr, k, dungeon.plans[k], { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: ENEMY_BUDGET }));
  }
  return { w, floors };
}

describe('the Wanderer\'s room: the template', () => {
  it('is one template, valid under every rule, never drawn at random', () => {
    expect(ROOM_TEMPLATES.filter(t => t.id === WANDERER_ROOM)).toHaveLength(1);
    expect(validateTemplate(room)).toEqual([]);
    expect(room.types).toEqual([]);
    expect(room.size ?? [1, 1]).toEqual([1, 1]);
  });

  it('lies in the band of every floor the Wanderer can appear on (floors 1 to the last floor)', () => {
    expect(room.floors).toBeDefined();
    expect(room.floors![0]).toBeLessThanOrEqual(1);
    expect(room.floors![1]).toBeGreaterThanOrEqual(LAST_FLOOR);
  });

  it('is a ring two blocks wide round a sunken centre: the outer two strips walk, the centre is a dip', () => {
    for (let r = 0; r < ROOM_D; r++) for (let c = 0; c < ROOM_W; c++) {
      const ring = r <= 1 || r >= ROOM_D - 2 || c <= 1 || c >= ROOM_W - 2;
      const ch = room.rows[r][c];
      if (ring) expect(ch, key(c, r)).toBe('.');
      else expect(ch, key(c, r)).toBe('_');
    }
  });

  it('the loop is closed: every cell is walkable, no cell twice, each next to the one after it, the last next to the first', () => {
    expect(loop.length).toBe(36);
    expect(new Set(loop.map(([c, r]) => key(c, r))).size).toBe(loop.length);
    loop.forEach(([c, r], i) => {
      expect(room.rows[r][c], key(c, r)).toBe('.');
      const [nc, nr] = loop[(i + 1) % loop.length];
      expect(Math.abs(nc - c) + Math.abs(nr - r), `${key(c, r)} -> ${key(nc, nr)}`).toBe(1);
      const [pc, pr] = loop[(i + loop.length - 1) % loop.length];
      expect(Math.abs(pc - c) + Math.abs(pr - r), `${key(pc, pr)} -> ${key(c, r)}`).toBe(1);
    });
  });

  it('the loop runs along the outer strip, so the ring is two wide and the inner strip stays free beside it', () => {
    for (const [c, r] of loop) expect(r === 0 || r === ROOM_D - 1 || c === 0 || c === ROOM_W - 1, key(c, r)).toBe(true);
    expect(loop[0]).toEqual([0, 0]);
  });

  it('every door opens onto the loop (its approach tiles are on it), so no door is sealed', () => {
    const approaches: [number, number][] = [[5, 0], [6, 0], [7, 0], [5, 6], [6, 6], [7, 6], [0, 2], [0, 3], [0, 4], [12, 2], [12, 3], [12, 4]];
    for (const [c, r] of approaches) expect(isLoop(c, r), key(c, r)).toBe(true);
  });

  it('the validator refuses a broken loop, a loop that misses a door, and projections in the room', () => {
    const broken: RoomTemplate = { ...room, circuit: loop.slice(1) };
    expect(validateTemplate(broken).join()).toMatch(/not next to the cell after it/);
    const missingDoor: RoomTemplate = { ...room, circuit: loop.filter(([c, r]) => !(c === 6 && r === 0)) };
    expect(validateTemplate(missingDoor).join()).toMatch(/not on the circuit|not next to/);
    const withProjections: RoomTemplate = { ...room, types: ['normal'] };
    expect(validateTemplate(withProjections).join()).toMatch(/holds no projections/);
  });
});

describe('the Wanderer\'s room: carved on every floor it can appear', () => {
  it('each Wanderer floor holds exactly one room with the template, clear of projections, and no other room does', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const wanderers = wandererFloorsOf(new RunRandom(seed));
      const { floors } = carve(seed);
      for (const f of floors) {
        const here = f.rooms.filter(r => r.presence === 'wanderer');
        const byTemplate = f.rooms.filter(r => r.template === WANDERER_ROOM);
        expect(byTemplate.map(r => r.id)).toEqual(here.map(r => r.id));
        if (wanderers.includes(f.floor)) {
          expect(here, `seed ${seed} floor ${f.floor}`).toHaveLength(1);
          expect(here[0].template).toBe(WANDERER_ROOM);
          expect(here[0].enemies).toEqual([]);
        } else {
          expect(here).toHaveLength(0);
        }
      }
    }
  });

  it('nothing is placed in the Wanderer\'s room (no chest, key, bomb, station), and its loop is walkable air at walking height', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { w, floors } = carve(seed);
      for (const f of floors) {
        const info = f.rooms.find(r => r.presence === 'wanderer');
        if (!info) continue;
        const placed = [...f.chests, ...f.keys, ...f.bombs, ...f.pedestals, f.laboratory, f.kitchen].filter(p => p && p.room === info.id);
        expect(placed, `seed ${seed} floor ${f.floor}`).toHaveLength(0);
        for (const [c, r] of loop) {
          const x = info.x0 + c, z = info.z0 + r;
          for (let h = 0; h < 3; h++) expect(w.data[w.idx(x, info.y0 + h, z)], `seed ${seed} floor ${f.floor} loop ${key(c, r)} +${h}`).toBe(AIR);
        }
      }
    }
  });
});
