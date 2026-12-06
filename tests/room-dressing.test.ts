// The room dressing plan (render/dressing-plan.ts, issue #502): where the wall lamps, the dirt and the moss go. Read from
// real carved floors, so a template or a generator change that breaks a placement rule fails here.

import { describe, expect, it } from 'vitest';
import { ROOM_KEYS, SIDES } from '../src/content/book';
import { panelMount } from '../src/render/panel-layout';
import { clearsWallPanels, planRoomDressing, flicker, sideSpan, unit, LAMP_ROW, SOOT_TOP, type RoomDressingPlan, type WallSide } from '../src/render/dressing-plan';
import { EL_WATER, elemKind } from '../src/content/elements';
import { buildRun } from './helpers';

const SEEDS = [0xBEEF, 7, 99];
const FLOORS = 5;

function plansOf(root: number) {
  const run = buildRun(root, FLOORS);
  const out: { plan: RoomDressingPlan; room: (typeof run.floors)[number]['rooms'][number] }[] = [];
  for (const f of run.floors) for (const r of f.rooms) out.push({ plan: planRoomDressing(r, run.w), room: r });
  return { run, out };
}

describe('room dressing plan', () => {
  it('reserves every book slab in both layouts, including the border around it', () => {
    for (const key of ROOM_KEYS) for (const side of SIDES) for (const layout of ['teaching', 'easy'] as const) {
      const panel = panelMount(key, side, 20, 30, 40, layout);
      const lamp = { x: Math.floor(panel.x), y: Math.floor(panel.y), z: side === 'north' ? 40 : 46,
        side: side === 'north' ? 'z-' as const : 'z+' as const };
      expect(clearsWallPanels(lamp, [panel])).toBe(false);
      // A wick centred just outside the lettering still covers its frame.
      expect(clearsWallPanels({ ...lamp, x: panel.x + panel.w / 2 - 0.25 }, [panel])).toBe(false);
      expect(clearsWallPanels({ ...lamp, z: lamp.z + 3 }, [panel])).toBe(true);
    }
  });

  it('is the same for the same seed (no run stream is read, so nothing else moves)', () => {
    const a = plansOf(SEEDS[0]!).out.map(o => o.plan);
    const b = plansOf(SEEDS[0]!).out.map(o => o.plan);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('never writes a block: the world is the same after planning', () => {
    const run = buildRun(SEEDS[1]!, FLOORS);
    const before = run.w.data.slice(), elemBefore = run.w.elem.slice();
    for (const f of run.floors) for (const r of f.rooms) planRoomDressing(r, run.w);
    // compare bytes (a deep equality on millions of voxels is too slow for a test)
    expect(Buffer.compare(Buffer.from(run.w.data.buffer), Buffer.from(before.buffer))).toBe(0);
    expect(Buffer.compare(Buffer.from(run.w.elem.buffer), Buffer.from(elemBefore.buffer))).toBe(0);
  });

  it('hangs a lamp only in a dry room, in the middle of a wall, with solid wall behind and open floor in front', () => {
    for (const seed of SEEDS) {
      const { run, out } = plansOf(seed);
      for (const { plan, room } of out) {
        if (!plan.lamp) continue;
        const { lamp } = plan;
        expect(plan.damp, `room ${room.id} is damp and must not carry a lamp`).toBe(false);
        expect(lamp.y).toBe(room.y0 + LAMP_ROW);
        const c = lamp.x - room.x0, r = lamp.z - room.z0;
        expect(c >= 0 && c < room.w && r >= 0 && r < room.d, `room ${room.id} lamp is inside`).toBe(true);
        expect(room.open[c + r * room.w], `room ${room.id} lamp tile is open`).toBe(1);
        // the lamp's own tile is not a corner (corners stay clear for spawns and for moss)
        const inner = lamp.side === 'x-' || lamp.side === 'x+' ? r : c;
        const span = lamp.side === 'x-' || lamp.side === 'x+' ? room.d : room.w;
        expect(inner >= 2 && inner <= span - 3, `room ${room.id} lamp sits in the middle third`).toBe(true);
        // solid wall on the bracket's side, rows 1 to LAMP_ROW, and no solid block at the lamp's own tile
        const [wx, wz] = behind(lamp.x, lamp.z, lamp.side);
        for (let h = 1; h <= LAMP_ROW; h++) expect(run.w.solid(wx, room.y0 + h, wz), `room ${room.id} wall at row ${h}`).toBe(true);
        expect(run.w.solid(lamp.x, lamp.y, lamp.z), `room ${room.id} lamp tile is air`).toBe(false);
      }
    }
  });

  it('puts moss only in the corners of damp rooms, and dirt only on a wall-floor join', () => {
    for (const seed of SEEDS) {
      const { run, out } = plansOf(seed);
      for (const { plan, room } of out) {
        for (const m of plan.moss) {
          expect(plan.damp, `room ${room.id} moss needs water in it`).toBe(true);
          const c = m.x - room.x0, r = m.z - room.z0;
          expect((c === 0 || c === room.w - 1) && (r === 0 || r === room.d - 1), `room ${room.id} moss is in a corner`).toBe(true);
          expect(m.sides.length).toBeGreaterThan(0);
        }
        for (const t of plan.dirt) {
          expect(t.sides.length).toBeGreaterThan(0);
          for (const s of t.sides) {
            const [bx, bz] = behind(t.x, t.z, s);
            expect(run.w.solid(bx, room.y0, bz), `room ${room.id} dirt stands on a wall join`).toBe(true);
          }
        }
      }
    }
  });

  it('a damp room holds water in or below it, and a room with water is damp', () => {
    for (const seed of SEEDS) {
      const { run, out } = plansOf(seed);
      for (const { plan, room } of out) {
        let water = false;
        for (let r = 0; r < room.d && !water; r++) for (let c = 0; c < room.w && !water; c++) {
          if (room.open[c + r * room.w] !== 1) continue;
          for (let h = -2; h < room.height && !water; h++) {
            if (elemKind(run.w.elemAt(room.x0 + c, room.y0 + h, room.z0 + r)) === EL_WATER) water = true;
          }
        }
        expect(plan.damp, `room ${room.id}: damp exactly when water is in or below it`).toBe(water);
      }
    }
  });

  it('keeps the lamp\'s soot under the ceiling row, and puts no lamp in a room too short for that', () => {
    expect(SOOT_TOP).toBeLessThan(1);
    for (const seed of SEEDS) {
      for (const { plan, room } of plansOf(seed).out) {
        if (!plan.lamp) continue;
        expect(room.height >= LAMP_ROW + 2, `room ${room.id} is tall enough for its lamp`).toBe(true);
        // the soot's top, in blocks above the room's floor row, stays at or below the top row's floor
        expect(plan.lamp.y - room.y0 + SOOT_TOP).toBeLessThanOrEqual(room.height - 1);
      }
    }
  });

  it('puts no dirt or moss beside a doorway: every wall a tile stands against is solid on both sides along it', () => {
    for (const seed of SEEDS) {
      const { run, out } = plansOf(seed);
      for (const { plan, room } of out) {
        for (const t of [...plan.dirt, ...plan.moss]) {
          for (const s of t.sides) {
            const [bx, bz] = behind(t.x, t.z, s);
            const along: [number, number][] = s.startsWith('x') ? [[bx, bz - 1], [bx, bz + 1]] : [[bx - 1, bz], [bx + 1, bz]];
            for (const [ax, az] of along) {
              expect(run.w.solid(ax, room.y0, az), `room ${room.id}: wall beside a dressed join is an opening`).toBe(true);
            }
          }
        }
      }
    }
  });

  it('gives different rooms different dressing: lamps, dirt and damp rooms all occur', () => {
    let lamps = 0, damp = 0, dirt = 0, rooms = 0;
    for (const seed of SEEDS) {
      for (const { plan } of plansOf(seed).out) {
        rooms++;
        if (plan.lamp) lamps++;
        if (plan.damp) damp++;
        if (plan.dirt.length) dirt++;
      }
    }
    expect(rooms).toBeGreaterThan(0);
    expect(lamps).toBeGreaterThan(0);
    expect(dirt).toBeGreaterThan(0);
    expect(damp).toBeGreaterThan(0);
    expect(lamps).toBeLessThan(rooms);
  });
});

describe('room dressing motion and hashes', () => {
  it('the flame wobbles under 3 Hz (its sines are 0.9 Hz and slower), and stays in [-1, 1]', () => {
    const hz = 100, seconds = 40;
    let crossings = 0, prev = flicker(0);
    for (let i = 1; i <= hz * seconds; i++) {
      const v = flicker(i / hz);
      expect(Math.abs(v)).toBeLessThanOrEqual(1);
      if (Math.sign(v) !== Math.sign(prev) && v !== 0 && prev !== 0) crossings++;
      prev = v;
    }
    // a sine at f Hz crosses zero 2f times a second: 3 Hz allows six crossings a second
    expect(crossings / seconds).toBeLessThanOrEqual(6);
  });

  it('unit() is a stable value in [0, 1)', () => {
    for (let i = 0; i < 200; i++) {
      const v = unit(i, i * 7, 3);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
    expect(unit(1, 2, 3)).toBe(unit(1, 2, 3));
  });

  it('a side span stays inside its tile', () => {
    const sides: WallSide[] = ['x-', 'x+', 'z-', 'z+'];
    for (const s of sides) {
      const r = sideSpan(s, 0.14);
      for (const v of [r.x0, r.x1, r.z0, r.z1]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });
});

/** The solid tile behind a wall: the tile on the far side of the wall from the inward tile (x, z). */
function behind(x: number, z: number, side: WallSide): [number, number] {
  switch (side) {
    case 'x-': return [x - 1, z];
    case 'x+': return [x + 1, z];
    case 'z-': return [x, z - 1];
    case 'z+': return [x, z + 1];
  }
}
