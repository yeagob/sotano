import { ENEMY_BUDGET } from '../../../src/content/enemies';
import { centreOf, doorApproach, flipped, ROOM_TEMPLATES, WANDERER_TEMPLATE } from '../../../src/content/rooms';
import { RunRandom } from '../../../src/core/rng';
import { carveFloor, createDungeonWorld, planDungeon, type FloorResult, type RoomInfo } from '../../../src/world/floor';
import { OPPOSITE, type Side } from '../../../src/world/floorplan';
import type { VoxelWorld } from '../../../src/world/world';
import { RoomBox } from './box';
import { Explorer, spotKey, type Spot } from './explorer';

export interface Cut { room: string; type: string; from: string; to: string }
export interface PeacefulRoute { ok: boolean; rooms: string[]; cuts: Cut[] }

interface Step { room: RoomInfo; at: string; way: string[] }

const TEMPLATES = new Map([...ROOM_TEMPLATES, WANDERER_TEMPLATE].map(t => [t.id, t]));
const START = 'start', EXIT = 'exit', KEY = 'key';

class Walk {
  private readonly explorers: Explorer[];
  private readonly from = new Map<string, boolean>();

  constructor(world: VoxelWorld, private readonly room: RoomInfo, private readonly floor: FloorResult) {
    const box = RoomBox.copy(world, room), opened = box.opened();
    this.explorers = [box, ...(opened ? [opened] : [])].map(b => new Explorer(b));
  }

  private spots(explorer: Explorer, place: string): Spot[] {
    const { room, floor } = this, t = flipped(TEMPLATES.get(room.template)!, room.flipX, room.flipZ);
    if (place === START) return explorer.column(Math.floor(floor.spawn[0]) - room.x0, Math.floor(floor.spawn[2]) - room.z0).slice(0, 1);
    if (place === EXIT) {
      const hole = floor.hole, [cx, cz] = centreOf(t);
      if (hole?.room !== room.id) return [...explorer.column(cx, cz)];
      const out: Spot[] = [];
      for (let z = hole.z - 1; z <= hole.z + hole.size; z++) for (let x = hole.x - 1; x <= hole.x + hole.size; x++) out.push(...explorer.column(x - room.x0, z - room.z0));
      return out;
    }
    if (place === KEY) return floor.keys.filter(k => k.room === room.id).flatMap(k => explorer.column(k.x - room.x0, k.z - room.z0).filter(s => Math.abs(s.y + room.y0 - k.y) <= 1));
    return (doorApproach(t)[place as Side] ?? []).flatMap(([x, z]) => { const s = explorer.spots.get(`${x},0,${z}`); return s ? [s] : []; });
  }

  joins(from: string, to: string): boolean {
    const key = `${from} ${to}`;
    let ok = this.from.get(key);
    if (ok === undefined) this.from.set(key, ok = this.explorers.some(e => {
      const goals = new Set(this.spots(e, to).map(spotKey));
      return [...e.reach(this.spots(e, from), s => goals.has(spotKey(s)))].some(k => goals.has(k));
    }));
    return ok;
  }
}

export function peacefulRoute(world: VoxelWorld, floor: FloorResult): PeacefulRoute {
  const byId = new Map(floor.rooms.map(r => [r.id, r])), doors = new Map(floor.doors.map(d => [d.id, d]));
  const walks = new Map<number, Walk>(), start = floor.rooms.find(r => r.type === 'start')!;
  const walk = (r: RoomInfo) => { let w = walks.get(r.id); if (!w) walks.set(r.id, w = new Walk(world, r, floor)); return w; };
  const keyRooms = new Set(floor.keys.map(k => k.room)), seen = new Set<string>(), cuts: Cut[] = [];
  const queue: Step[] = [{ room: start, at: START, way: [start.template] }], shut: (Step & { side: Side })[] = [];
  let held = false;
  const pass = ({ room, at, way }: Step, side: Side) => {
    const door = doors.get(room.doors[side]!)!, next = byId.get(door.rooms[0] === room.id ? door.rooms[1] : door.rooms[0])!;
    if (walk(room).joins(at, side)) queue.push({ room: next, at: OPPOSITE[side], way: [...way, next.template] });
    else cuts.push({ room: room.template, type: room.type, from: at, to: side });
  };
  for (let q = queue.shift(); q; q = queue.shift()) {
    const { room, at, way } = q, key = `${room.id} ${at}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (room.type === 'boss') {
      if (walk(room).joins(at, EXIT)) return { ok: true, rooms: way, cuts };
      cuts.push({ room: room.template, type: room.type, from: at, to: EXIT });
      continue;
    }
    if (!held && keyRooms.has(room.id) && walk(room).joins(at, KEY)) {
      held = true;
      for (const s of shut) pass(s, s.side);
    }
    for (const side of Object.keys(room.doors) as Side[]) {
      const door = doors.get(room.doors[side]!);
      if (side === at || !door) continue;
      if (door.locked && !held) shut.push({ room, at, way, side });
      else pass(q, side);
    }
  }
  return { ok: false, rooms: [], cuts };
}

export function* floorsOf(seed: number, floors: readonly number[]): Generator<{ floor: number; world: VoxelWorld; result: FloorResult }> {
  const rr = new RunRandom(seed), dungeon = planDungeon(rr), world = createDungeonWorld(rr, dungeon);
  for (const k of floors) yield { floor: k, world, result: carveFloor(world, rr, k, dungeon.plans[k], { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: ENEMY_BUDGET }) };
}
