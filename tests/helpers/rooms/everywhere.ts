import { MATERIALS, sameMaterial, MAT } from '../../../src/content/materials';
import { doorApproach, flipped, type RoomTemplate } from '../../../src/content/rooms';
import { DOOR_CLEARANCE } from '../../../src/game/omens';
import type { RoomInfo } from '../../../src/world/floor';
import type { RoomBox } from './box';
import { Explorer, spotKey, type Spot } from './explorer';

export type AreaKind = 'floor' | 'top' | 'hung';
export interface Area { from: string[]; cells: Spot[]; kind: AreaKind; foes: number; back: boolean; sealed: boolean }
export interface DoorSpot { side: string; spot: Spot }

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export const failsRule = (a: { sealed: boolean; foes: number }) => !a.sealed || a.foes > 0;

function kindOf(box: RoomBox, s: Spot): AreaKind {
  if (s.y <= 0 || s.swim) return 'floor';
  for (let y = s.y - 1; y >= 0; y--) if (!box.solid(s.x, y, s.z)) return 'hung';
  return 'top';
}

export function foesRise(box: RoomBox, doors: readonly DoorSpot[], s: Spot): boolean {
  return s.y === 0 && box.solid(s.x, -1, s.z) && !box.elem(s.x, 0, s.z) && !box.elem(s.x, -1, s.z)
    && doors.every(d => Math.hypot(d.spot.x - s.x, d.spot.z - s.z) >= DOOR_CLEARANCE);
}

const FITTED = /ore$|^chest|^alembic$|^kitchen$/;

function zone(box: RoomBox, template: RoomTemplate, s: Spot): boolean {
  const under = box.get(s.x, s.y - 1, s.z);
  if (s.swim || s.y <= 0) return true;
  if (FITTED.test(MATERIALS[under].key)) return false;
  return !sameMaterial(under, MAT.rootbark) || kindOf(box, s) !== 'hung' || !!template.layers?.some(l => l.rows.some(r => r.includes('t')));
}

const flips = (room: RoomInfo, x: number, z: number): [number, number] => [room.flipX ? room.w - 1 - x : x, room.flipZ ? room.d - 1 - z : z];

export function doorSpots(template: RoomTemplate, room: RoomInfo, walk: Explorer): DoorSpot[] {
  return Object.entries(doorApproach(flipped(template, room.flipX, room.flipZ))).flatMap(([side, tiles]) => {
    const spot = walk.spots.get(`${tiles![1][0]},0,${tiles![1][1]}`);
    return spot ? [{ side, spot }] : [];
  });
}

function airFrom(box: RoomBox, doors: readonly DoorSpot[]): Set<string> {
  const queue = doors.map(d => [d.spot.x, d.spot.y, d.spot.z]), seen = new Set(queue.map(c => c.join()));
  for (const [x, y, z] of queue) for (const [dx, dy, dz] of [...SIDES.map(([a, b]) => [a, 0, b]), [0, 1, 0], [0, -1, 0]]) {
    const c = [x + dx, y + dy, z + dz], k = c.join();
    if (seen.has(k) || c[1] < -5 || c[1] >= box.height || box.solid(c[0], c[1], c[2])) continue;
    seen.add(k);
    queue.push(c);
  }
  return seen;
}

function grouped(box: RoomBox, doors: readonly DoorSpot[], walk: Explorer, missed: ReadonlyMap<string, string[]>, back: boolean, nooks: readonly [number, number][]): Area[] {
  const areas: Area[] = [], left = new Set(missed.keys()), air = airFrom(box, doors);
  for (const first of missed.keys()) {
    if (!left.delete(first)) continue;
    const from = missed.get(first)!, cells = [walk.spots.get(first)!];
    for (const s of cells) for (const [dx, dz] of SIDES) for (const n of walk.column(s.x + dx, s.z + dz)) {
      const k = spotKey(n);
      if (Math.abs(n.y - s.y) > 1 || missed.get(k)?.join() !== from.join() || !left.delete(k)) continue;
      cells.push(n);
    }
    const kinds = cells.map(s => kindOf(box, s));
    areas.push({
      from, cells, back, foes: cells.filter(s => foesRise(box, doors, s)).length,
      kind: kinds.includes('floor') ? 'floor' : kinds.includes('top') ? 'top' : 'hung',
      sealed: nooks.some(([x, z]) => cells.some(s => Math.abs(s.x - x) + Math.abs(s.z - z) <= 1)) && cells.every(s => !air.has(spotKey(s))),
    });
  }
  return areas;
}

export function outOfReach(box: RoomBox, template: RoomTemplate, room: RoomInfo, walk = new Explorer(box)): Area[] {
  const doors = doorSpots(template, room, walk), opened = box.opened(), open = opened && new Explorer(opened);
  const missed = new Map<string, string[]>(), trapped = new Map<string, string[]>(), all = new Set<string>();
  for (const { side, spot } of doors) {
    const seen = walk.reach([spot]), start = open?.spots.get(spotKey(spot)), more = start ? open!.reach([start]) : seen;
    for (const [k, s] of walk.spots) if (seen.has(k) || more.has(k)) all.add(k); else if (zone(box, template, s)) missed.set(k, [...missed.get(k) ?? [], side]);
  }
  const free = new Set(doors.map(d => spotKey(d.spot)));
  for (const k of all) {
    const out = (e: Explorer | null) => { const s = e?.spots.get(k); return !!s && [...e!.reach([s], q => free.has(spotKey(q)))].some(q => free.has(q)); };
    if (free.has(k) || out(walk) || out(open)) free.add(k);
    else trapped.set(k, []);
  }
  const nooks = (template.nooks ?? []).map(([c, r]) => flips(room, c, r));
  return [...grouped(box, doors, walk, missed, false, nooks), ...grouped(box, doors, walk, trapped, true, nooks)];
}

const NAMES: Record<AreaKind, string> = { floor: 'ground', top: 'top', hung: 'platform' };
const TURN: Record<string, string> = { N: 'S', S: 'N', E: 'W', W: 'E' };

export function areaAsDrawn(a: Area, room: RoomInfo): { from: string[]; col: number; row: number; h: number; size: number; kind: AreaKind; foes: number; back: boolean; sealed: boolean } {
  const s = a.cells[0], [col, row] = flips(room, s.x, s.z);
  const from = a.from.map(d => ('NS'.includes(d) ? room.flipZ : room.flipX) ? TURN[d] : d).sort();
  return { from, col, row, h: s.y, size: a.cells.length, kind: a.kind, foes: a.foes, back: a.back, sealed: a.sealed };
}

export function describeArea(a: Area, room: RoomInfo): string {
  const d = areaAsDrawn(a, room), where = `${NAMES[d.kind]} ${d.col},${d.row} h${d.h} (${d.size} places${d.foes ? `, projections rise in ${d.foes}` : ''})`;
  return d.back ? `no way back on foot from the ${where}` : `out of reach on foot from ${d.from.join(', ')}: ${where}`;
}
