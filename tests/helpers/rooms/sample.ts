import { ENEMY_BUDGET } from '../../../src/content/enemies';
import { FLOOR_DESIGNS, versionsOf } from '../../../src/content/floors';
import { ROOM_TEMPLATES, type RoomTemplate } from '../../../src/content/rooms';
import { RunRandom } from '../../../src/core/rng';
import { ElementSim } from '../../../src/world/elements';
import { carveFloor, createDungeonWorld, planDungeon, type RoomInfo } from '../../../src/world/floor';
import { MAX_PROPS, planProps } from '../../../src/render/ambience-props';
import { AIR } from '../../../src/content/materials';
import type { VoxelWorld } from '../../../src/world/world';
import { RoomBox } from './box';

export interface RoomSample { template: RoomTemplate; floor: number; seed: number; room: RoomInfo; carved: RoomBox; settled: RoomBox; lit: number; faces: number; props: number }

export const CHOSEN = ['normal', 'path', 'challenge'];
const FIXED = ROOM_TEMPLATES.filter(t => !t.types.some(type => CHOSEN.includes(type)));
export const FILLER: RoomTemplate = { id: 'filler', types: ['normal', 'path', 'challenge'], weight: 1e-6, rows: Array(7).fill('.............') };
const SEEDS = 40, SETTLE = 150;

export const versionsOn = (floor: number, only?: ReadonlySet<string>): RoomTemplate[] =>
  FLOOR_DESIGNS.find(d => d.floor === floor)!.rooms.flatMap(versionsOf).filter(t => !only?.size || only.has(t.id) || only.has(t.family ?? t.id));

function facesOf(w: VoxelWorld, r: RoomInfo): number {
  let faces = 0;
  for (let z = r.z0 - 1; z <= r.z0 + r.d; z++) for (let y = r.y0 - 4; y <= r.y0 + r.height + 1; y++) for (let x = r.x0 - 1; x <= r.x0 + r.w; x++) {
    if (w.genGet(x, y, z) !== AIR) continue;
    for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (w.genGet(x + i, y + j, z + k) !== AIR) faces++;
  }
  return faces;
}

export function sampleRooms(floors: readonly number[], only?: ReadonlySet<string>): { samples: RoomSample[]; missing: string[] } {
  const left = new Map(floors.map(k => [k, new Map(versionsOn(k, only).map(t => [t.id, t]))]));
  const samples: RoomSample[] = [];
  for (let seed = 1; seed <= SEEDS && [...left.values()].some(m => m.size); seed++) {
    const rr = new RunRandom(seed * 7717), dungeon = planDungeon(rr), w = createDungeonWorld(rr, dungeon);
    const taken: { template: RoomTemplate; floor: number; room: RoomInfo; carved: RoomBox; faces: number; props: number }[] = [];
    for (const [k, wanted] of left) {
      if (!wanted.size) continue;
      const plain = [...wanted.values()].map(t => ({ ...t, family: undefined, weight: 1 }));
      const f = carveFloor(w, rr, k, dungeon.plans[k], { templates: [...plain, FILLER, ...FIXED], pedestalItem: () => null, enemies: ENEMY_BUDGET });
      for (const room of f.rooms) {
        const template = wanted.get(room.template);
        if (!template || room.presence) continue;
        wanted.delete(room.template);
        const open = new Uint8Array(room.w * room.d).fill(1);
        taken.push({ template, floor: k, room, carved: RoomBox.copy(w, room), faces: facesOf(w, room), props: planProps({ ...room, open }, w).length });
      }
    }
    let lit = 0;
    const sim = new ElementSim(w, {
      seed, blocked: (x, y, z) => w.solid(x, y, z), ignite: () => { lit++; return true; },
      burnOut: (x, y, z) => { w.set(x, y, z, AIR); return true; }, react: (_a, _b, _c, _r, m) => m, fx: () => {},
    });
    for (const { room: r } of taken) sim.wakeBox(r.x0 - 1, r.y0 - 4, r.z0 - 1, r.x0 + r.w, r.y0 + r.height, r.z0 + r.d);
    for (let i = 0; i < SETTLE; i++) sim.step();
    for (const q of taken) samples.push({ ...q, seed: seed * 7717, settled: RoomBox.copy(w, q.room), lit });
  }
  const order = new Map(floors.flatMap(k => versionsOn(k, only)).map((t, i) => [t.id, i]));
  samples.sort((a, b) => order.get(a.template.id)! - order.get(b.template.id)!);
  return { samples, missing: [...left.values()].flatMap(m => [...m.keys()]) };
}

export { MAX_PROPS };
