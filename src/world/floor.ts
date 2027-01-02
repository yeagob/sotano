// The dungeon: ten floors stacked in one voxel world, carved from floor plans and room templates.
// See docs/architecture/ROOMS.md (rooms, doors), docs/architecture/LEVELS.md (the thirteen levels)
// and docs/architecture/ENTITIES.md §2 (stacking). What each floor is: src/content/levels.ts.
//
// Vertical layout (y), floor k = 0 (the roots, top) … 9 (the frozen bottom), each on a 16-block band:
//
//  168–427    open sky: you can build up to SKY_LIMIT blocks above the grass (the tree, L5)
//  167        grass (surface, open sky above)
//  159–166    dirt
//  152–156    floor 0 interiors   (ceiling 157–158, brick floor 150–151)
//  136–140    floor 1 interiors
//   …         one band of 16 per floor
//    8–12     floor 9 interiors
//    1–7      the lava sea, its surface at 8 (floor 9's walking level): the deepstone and obsidian of the rock, made sea (OUTER-VOID.md)
//    0        bedrock
//
// Rocks between floors get harder with depth (each level's `strata`). Each floor is a 7×7 grid of rooms on a 15×9 pitch
// (13×7 interior + 2-block shared walls). The next floor's start room sits right under the
// boss room above, and a 2×2 shaft joins them when the boss room opens.

import { dwellerFloorOf, elderFloorOf, placeMessengers, placePresences, tricksterFloorOf, wandererRoomOf, type RoomPresence } from '../content/presences';
import { SANCTUARY_RADIUS } from '../content/presences/boundary';
import { AIR, MAT } from '../content/materials';
import { elemKind, isSource, EL_FIRE, EL_LAVA, EL_WATER, SOURCE } from '../content/elements';
import { FIRST_FLOOR, LAST_FLOOR, level, LEVELS, type LevelDef } from '../content/levels';
import { ARCH_H, CELL_ARCH, CELL_ELEMENT, CELL_PLUG, CELL_STACK, TUTORIAL_CELLS, WANDERER_TEMPLATE, cellAt, ceilingAt, DECOR_CHARS, familyOf, homeAt, MAX_PIT, ROCK, ROOM_D, ROOM_H, ROOM_W, templateDims, wayAcross, type RoomTemplate } from '../content/rooms';
import { CHEST_LOCK, ITEM_IN_CHEST, ROOM_CHEST } from '../content/tables/chests';
import { ambienceOf, ambiencesOf, isOwnRoom, onFloor } from '../content/floors';
import type { Ambience } from '../content/floors/types';
import { NOOK_GIFT } from '../content/tables/nooks';
import { ROCK_THEME, type RockTheme } from '../content/tables/floors';
import { rootsRewards, type RootsCurve } from '../content/tables/roots-mastery';
import type { HeartKind } from '../content/heart-art';
import { CHALLENGE_ROOM, DECOR_SLOTS, REINFORCE, ROOM_MOOD, type RoomMood } from '../content/tables/rooms';
import { usesQuietDeep, usesRootsKitchen } from '../core/seed';
import type { PotionId } from '../content/potions';
import { hash3, type Rng, type RunRandom } from '../core/rng';
import { branchesOf, DEFAULT_PLAN, generatePlan, OPPOSITE, sizeOf, TREE_ENTRY, TUTORIAL_LAYOUT, treeCell, treePlan, tutorialPlan, type FloorPlan, type PlanRoom, type RoomType, type Side } from './floorplan';
import { boxOf, GRID, MARGIN, originOf, PITCH_X, PITCH_Z } from './grid';
import type { OuterLandmarkFactory } from './outer-landmark';
import { Mountains } from './mountains';
import { LAVA_FLOOR, LAVA_TOP } from './void';
import { carveSecretRoom, pickSecretCell, type SecretRoom } from './secret-room';
import { dressCentralTemple, prepareTempleLanding } from './central-temple';
import { cutOff, opensNone, plainAround, type FootingRoom } from './footing';
import { VoxelWorld } from './world';

/** How many floors go down (0 … LAST_FLOOR). */
export const FLOORS = LEVELS.length;
export { FIRST_FLOOR, LAST_FLOOR };
export const BAND = 16;
export { GRID, MARGIN, PITCH_X, PITCH_Z };
export const DOOR_H = 3;
export const SURFACE_Y = floorY(FIRST_FLOOR) + 15; // 167
/** How many blocks of open sky sit above the grass (the build limit). It is depth 0 to anything that
 *  asks how deep you are (`depthOf`), and the band `SURFACE` to the structure (`bandOf`). */
export const SKY_LIMIT = 260;
export const WORLD_SIZE = { ...boxOf(GRID), sy: SURFACE_Y + 1 + SKY_LIMIT };
/** Global room id = levelIndex(floor) × ROOM_ID_STRIDE + room index in that floor's plan; doors
 *  likewise. Always positive (tree floors below 0 will fit too). */
export const ROOM_ID_STRIDE = 100;
export const levelIndex = (floor: number) => floor + 4;

/** The band above floor 0: the dirt, the grass and the open sky (the tree, later). */
export const SURFACE = -1;

/** The floors that hold a laboratory: one alembic in one normal room each (potions BREWING-RULES §1). */
export const LABORATORY_FLOORS = [2, 4, 6, 8];
/** The procedurally placed kitchens: one tile in one normal room on the odd floors the laboratory skips. */
export const KITCHEN_FLOORS = [1, 3, 5, 7];
/** The chance that a floor holds one extra alembic or kitchen (issue #853), a 13 to 50 %
 *  range. 20 % is about one floor in five, so an average run gets one or two extras among its eight station floors. */
export const EXTRA_STATION_CHANCE = 0.2;
/** The floors that may hold an extra station: the tutorial (0) and the last zone's floor (9) hold none. */
const EXTRA_STATION_FLOORS = [1, 2, 3, 4, 5, 6, 7, 8];

/** First air layer inside the rooms of floor k (0 = the roots, at the top). */
export function floorY(k: number) { return 8 + (LAST_FLOOR - k) * BAND; }

/** Which floor's band a height belongs to (0–9), or SURFACE above floor 0's band. */
export function bandOf(y: number): number {
  const k = LAST_FLOOR - Math.floor((y - 6) / BAND);
  return k < FIRST_FLOOR ? SURFACE : Math.min(LAST_FLOOR, k);
}

/** How deep a height is for anything that asks (items, the HUD): the surface counts as 0. */
export function depthOf(y: number): number { return Math.max(FIRST_FLOOR, bandOf(y)); }

export type DoorKind = 'normal' | 'treasure' | 'boss' | 'vault' | 'challenge';

export interface RoomInfo {
  /** Global id (levelIndex(floor) × ROOM_ID_STRIDE + index). */
  id: number;
  floor: number;
  type: RoomType;
  gx: number; gz: number;
  /** Interior corner (inclusive) in world blocks of its whole space, and the floor height. */
  x0: number; y0: number; z0: number;
  /** Interior corner of its home cell (the room on the map): its doors, its centre, its tablets. */
  hx: number; hz: number;
  /** Interior height in blocks (ROOM_H unless the template asks for more; vaults rise above it). */
  height: number;
  /** Interior width (x) and depth (z) in blocks of its space: 13 × 7 for one cell, up to 28 × 16. */
  w: number; d: number;
  /** Which tiles of that box are room (1) and which the rock keeps (0), row by row. */
  open: Uint8Array;
  template: string;
  flipX: boolean; flipZ: boolean;
  /** Rolled per room: biases decor slots; 'reinforced' hardens obstacles inside. */
  mood: RoomMood;
  doors: Partial<Record<Side, number>>;
  /** Enemy ids that will spawn on the first visit (normal rooms). */
  enemies: string[];
  ambience?: string;
  /** A Presence that lives here (the Gardener on floor 0, a Listener on the Tree floors). */
  presence?: RoomPresence;
}

export interface DoorSpec {
  id: number;
  rooms: [number, number];
  kind: DoorKind;
  locked: boolean;
  /** Axis you walk along to pass through it. */
  axis: 'x' | 'z';
  /** Doorway cells (inclusive). */
  x0: number; x1: number; y0: number; y1: number; z0: number; z1: number;
}

/** An unbreakable chest block (docs/design/built/chests/CHESTS.md). Opening it spends `keys` keys (0 = free). */
export interface ChestSpec {
  room: number; x: number; y: number; z: number;
  keys: number;
  /** Present only for the surface landmarks, keyed independently of dungeon activation order. */
  outerId?: string;
  /** The practice reserved for it when it stands where a pedestal would (null: it holds loot rolled when opened). */
  item: string | null;
  /** The Roots' tutorial treasure asks for an optional meditation before it opens. */
  meditation?: boolean;
  /** Kept by the Boundary of its vault: it opens for a real-world mission, not for keys (docs/design/built/presences/BOUNDARY.md). */
  guard?: boolean;
  /** A free chest of the Roots (REWARDS §5): how many draws of the chest table it gives when opened, inclusive. */
  draws?: { readonly min: number; readonly max: number };
}

export interface FloorResult {
  floor: number;
  boss: string | null;
  plan: FloorPlan;
  rooms: RoomInfo[];
  doors: DoorSpec[];
  spawn: [number, number, number];
  /** Pedestal items are drawn at carve time so a seed always gives the same items.
   *  `boss`: the boss room's pedestal, whose practice only appears once the boss is overcome.
   *  `chest`: the practice is shut in a chest (listed in `chests`) instead of floating in the open. */
  pedestals: { room: number; x: number; y: number; z: number; item: string | null; boss: boolean; chest: boolean }[];
  chests: ChestSpec[];
  keys: { room: number; x: number; y: number; z: number }[];
  bombs: { room: number; x: number; y: number; z: number }[];
  /** Where the hole to the next floor opens (boss room), if there is a next floor. */
  hole: { room: number; x: number; z: number; size: number; shape?: 'circle'; yTop: number; yBottom: number } | null;
  /** Under the last floor: the chamber of silence (L4), or null. */
  silence: { x0: number; z0: number; x1: number; z1: number; y0: number; y1: number } | null;
  /** The laboratory's two-cell alembic; x is the hearth, x + 1 the condenser. Laboratory floors only, or null. */
  laboratory: { room: number; x: number; y: number; z: number } | null;
  /** The kitchen: one tile, or null. */
  kitchen: { room: number; x: number; y: number; z: number; facing?: 'west'; meals?: readonly { x: number; y: number; z: number; potion: PotionId }[] } | null;
  /** An extra station rolled after the guaranteed ones (generation 61 and later, issue #853): an alembic (two cells, x the
   *  hearth) or a kitchen (one tile), on any station floor it is rolled for, or null. */
  extra: { kind: 'laboratory' | 'kitchen'; room: number; x: number; y: number; z: number } | null;
  /** Floor 0 only (the Roots, REWARDS §5): loose hearts, each with the kind the mastery table gives it. */
  hearts: { room: number; x: number; y: number; z: number; kind: HeartKind }[];
  /** Floor 0 only (REWARDS §4): extra practice pedestals. The block is set; the practice is drawn at run start. */
  practices: { room: number; x: number; y: number; z: number }[];
  /** Floor 0 only (REWARDS §4): the altar's pedestal in the start room, or null. Its practice is drawn at run start. */
  altar: { room: number; x: number; y: number; z: number } | null;
  /** The room (plan index) whose space holds each grid cell, -1 for rock: rooms may spread into
   *  empty cells around their own, which the map never shows (docs/architecture/LEVELS.md §10). */
  space: Int16Array;
  /** The secret room (issue #414), on the floor where the Cartographer waits; null on every other floor. */
  secret: SecretRoom | null;
}

export function roomOrigin(plan: { ox: number; oz: number }, gx: number, gz: number): [number, number] {
  return [MARGIN + 2 + (plan.ox + gx) * PITCH_X, MARGIN + 2 + (plan.oz + gz) * PITCH_Z];
}

/** Grid cell under a world position (may be outside the plan). */
export function cellOf(plan: { ox: number; oz: number }, x: number, z: number): [number, number] {
  return [Math.floor((x - MARGIN - 1) / PITCH_X) - plan.ox, Math.floor((z - MARGIN - 1) / PITCH_Z) - plan.oz];
}

/**
 * The whole run's structure, decided when the run starts (docs/architecture/RNG.md §3):
 * every floor's plan (floor k+1 starts under floor k's boss room) and every floor's rock theme.
 * Voxels are carved later, one floor ahead, from these decisions only.
 */
export interface DungeonPlan {
  plans: FloorPlan[];          // index = floor (0 … LAST_FLOOR)
  themes: RockTheme[];         // index = floor
}

export function planDungeon(rr: RunRandom): DungeonPlan {
  const plans: FloorPlan[] = [], themes: RockTheme[] = [];
  for (let k = FIRST_FLOOR; k <= LAST_FLOOR; k++) {
    const above = plans[k - 1];
    const boss = above?.rooms.find(r => r.type === 'boss');
    const lv = level(k);
    const below = LEVELS[k + 1];
    let plan: FloorPlan;
    if (lv.tutorial) {
      plan = tutorialPlan();
    } else if (lv.kind === 'tree') {
      // Tree floors alternate north–south so each crown lies over the next kingdom
      // the last Tree floor ends in the great pit (a wide crown over a 4×4 shaft)
      plan = treePlan(treeIndex(k) % 2 === 1, lv.vaults, below?.kind !== 'tree', below?.kind !== 'tree');
    } else if (below?.kind === 'tree') {
      // the floor above the first Tree floor grows from its way down, right over the kingdom
      plan = generatePlan(rr.fork('plan', k, lv.kind), { ...DEFAULT_PLAN, ...lv.plan }, treeCell(TREE_ENTRY, treeIndex(k + 1) % 2 === 1), true);
    } else {
      // the boss room must be able to spread east or west into a large room
      const o = originOf(lv.plan.size);
      const start: [number, number] | undefined = boss ? [above.ox + boss.gx - o, above.oz + boss.gz - o] : undefined;
      plan = generatePlan(rr.fork('plan', k, lv.kind), { ...DEFAULT_PLAN, ...lv.plan, w: lv.plan.size, h: lv.plan.size, wideBoss: true, hub: true }, start);
    }
    plan.ox = plan.oz = originOf(lv.plan.size);
    // deep floors keep no vault (the catalogue of practices must last the run): it stays a quiet room
    let quiet: PlanRoom | undefined;
    if (!lv.vaults) for (const r of plan.rooms) if (r.type === 'vault') { r.type = 'normal'; quiet = r; }
    // hostile floors may keep a challenge room, a dead end when there is one, never next to the start
    if (!lv.tutorial) {
      const ch = rr.fork('plan', k, 'challenge');
      if (CHALLENGE_ROOM.roll(ch, { floor: k })) {
        const start = plan.rooms[plan.start];
        const ok = plan.rooms.filter(r => r.type === 'normal' && sizeOf(r)[0] * sizeOf(r)[1] === 1 && !Object.values(start.links).includes(r.id));
        const dead = ok.filter(r => Object.keys(r.links).length === 1);
        const branch = branchesOf(plan.rooms, plan.start);
        const taken = new Set(plan.rooms.filter(r => r.type !== 'normal' && r.type !== 'path' && r.type !== 'start').map(r => branch[r.id]));
        const free = lv.kind === 'random' ? dead.filter(r => !taken.has(branch[r.id])) : [];
        const pool = quiet && ok.includes(quiet) ? [quiet] : free.length ? free : dead.length ? dead : ok;
        if (pool.length) pool[ch.int(0, pool.length - 1)].type = 'challenge';
      }
    }
    plans.push(plan);
    themes.push(ROCK_THEME.roll(rr.fork('floor', k, 'theme'), { floor: k })!);
  }
  return { plans, themes };
}

export interface FittedRoom { t: RoomTemplate; flipX: boolean; flipZ: boolean; layout: Rng }

/**
 * The plan room that the Wanderer walks on floor k (WANDERER.md), or -1. It is a normal room one cell wide, chosen from
 * the floor's own fork before any room is carved: its template is the circuit (WANDERER_ROOM), which is not drawn at random.
 */
export function wandererRoomIn(rr: RunRandom, k: number, plan: FloorPlan): number {
  const cells = plan.rooms.filter(pr => { const [sx, sz] = sizeOf(pr); return pr.type === 'normal' && sx === 1 && sz === 1; }).map(pr => pr.id);
  return wandererRoomOf(rr, k, cells);
}

/**
 * The quiet rooms of floor k (issue #488, docs/design/built/levels/floors/PACING.md), in the order they were chosen: normal
 * rooms left without projections so that a walk from the start never meets more than `calm` fighting rooms in a row. Read
 * from the plan alone (no draw): a breadth-first walk from the start counts the fights since the last calm room, and the
 * normal room that would pass `calm` turns quiet. The Wanderer's room is quiet already. Boss and challenge rooms always
 * fight. Empty on floors without `calm` and on generations before QUIET_DEEP_GENERATION.
 */
export function quietRoomsIn(rr: RunRandom, k: number, plan: FloorPlan): number[] {
  const calm = level(k).calm;
  if (!calm || !usesQuietDeep(rr.genVersion)) return [];
  const wanderer = wandererRoomIn(rr, k, plan);
  const fights = (r: PlanRoom) => r.type === 'boss' || r.type === 'challenge' || ((r.type === 'normal' || r.type === 'path') && r.id !== wanderer);
  const run = new Array<number>(plan.rooms.length).fill(-1);
  const quiet: number[] = [];
  run[plan.start] = 0;
  const queue = [plan.start];
  while (queue.length) {
    const i = queue.shift()!;
    for (const j of Object.values(plan.rooms[i].links) as number[]) {
      if (run[j] >= 0) continue;
      const r = plan.rooms[j];
      let n = fights(r) ? run[i] + 1 : 0;
      if (n > calm && r.type === 'normal' && r.id !== wanderer) { quiet.push(j); n = 0; }
      run[j] = n;
      queue.push(j);
    }
  }
  return quiet;
}

const ROOMS_PER_ZONE = 7;
const OWN_LEAN = 2;

export function zoneRooms(rr: RunRandom, k: number, plan: FloorPlan): (string | undefined)[] {
  const zones: (string | undefined)[] = plan.rooms.map(() => undefined);
  const ambiences = ambiencesOf(k);
  if (!ambiences.length) return zones;
  const rng = rr.fork('floor', k, 'ambience');
  const stepsFrom = (from: number) => {
    const steps = plan.rooms.map(() => Infinity), queue = [from];
    steps[from] = 0;
    for (const i of queue) for (const j of Object.values(plan.rooms[i].links) as number[]) {
      if (steps[j] !== Infinity) continue;
      steps[j] = steps[i] + 1;
      queue.push(j);
    }
    return steps;
  };
  const rest = ambiences.slice(1).map(a => a.key);
  for (let i = rest.length - 1; i > 0; i--) { const j = rng.int(0, i); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const order = [ambiences[0].key, ...rest];
  const count = Math.max(order.length, Math.round(plan.rooms.length / ROOMS_PER_ZONE));
  const nearest = stepsFrom(plan.start), seeds = [plan.start];
  while (seeds.length < count) {
    const far = Math.max(...nearest);
    if (far === 0) break;
    const seed = rng.pick(plan.rooms.filter(r => nearest[r.id] === far)).id;
    seeds.push(seed);
    stepsFrom(seed).forEach((d, i) => { nearest[i] = Math.min(nearest[i], d); });
  }
  const owner = plan.rooms.map(() => -1), grown = seeds.map((seed, n) => { owner[seed] = n; return [seed]; });
  const size = (n: number) => grown.reduce((sum, z, m) => sum + (m % order.length === n % order.length ? z.length : 0), 0);
  const edge = (n: number) => grown[n].flatMap(i => (Object.values(plan.rooms[i].links) as number[]).filter(j => owner[j] < 0));
  for (;;) {
    const open = seeds.map((_, n) => n).filter(n => edge(n).length).sort((a, b) => size(a) - size(b) || grown[a].length - grown[b].length || a - b);
    if (!open.length) break;
    const next = edge(open[0])[0];
    owner[next] = open[0];
    grown[open[0]].push(next);
  }
  return owner.map(n => order[n % order.length]);
}

export interface RouteStep { room: number; from: Side | 'P'; to: Side | 'H' }

export function routeToBoss(plan: FloorPlan): RouteStep[] {
  const boss = plan.rooms.find(r => r.type === 'boss');
  if (!boss) return [];
  const from = (locked: boolean) => {
    const came = new Map<number, number>([[plan.start, plan.start]]), queue = [plan.start];
    for (const i of queue) if (locked || plan.rooms[i].type !== 'vault') for (const j of Object.values(plan.rooms[i].links) as number[]) if (!came.has(j)) { came.set(j, i); queue.push(j); }
    return came;
  };
  const open = from(false), came = open.has(boss.id) ? open : from(true);
  const rooms = [boss.id];
  while (rooms[0] !== plan.start) rooms.unshift(came.get(rooms[0])!);
  const side = (room: number, other: number | undefined) => (Object.entries(plan.rooms[room].links) as [Side, number][]).find(([, j]) => j === other)?.[0];
  return rooms.map((room, n) => ({ room, from: side(room, rooms[n - 1]) ?? 'P', to: side(room, rooms[n + 1]) ?? 'H' }));
}

function waysThrough(t: RoomTemplate, flipX: boolean, flipZ: boolean, { from, to }: RouteStep): [number, number, number][][] {
  const there = wayAcross(t, flipX, flipZ, from, to), back = from === 'P' || to === 'H' ? [] : wayAcross(t, flipX, flipZ, to, from);
  return there && back ? [there, back] : [];
}

/**
 * Every room's template and flips on floor k, and the space each takes, from the plan and the
 * floor's own forks only (nothing is carved). The boss room claims the empty cells east and west of
 * it first, and on floor 0 and below it always gets a large template unless its boss asks for a
 * small room (`bossRoomIsLarge`).
 */
export function fitTemplates(rr: RunRandom, k: number, plan: FloorPlan, templates: readonly RoomTemplate[], bossSmallRoom = false, easyRoots = false): { space: Int16Array; fitted: Map<number, FittedRoom> } {
  const lv = level(k);
  const bossRoom = lv.tutorial ? undefined : plan.rooms.find(r => r.type === 'boss');
  const allot = allotSpace(plan, rr.fork('floor', k, 'space'), bossRoom?.id, !!lv.plan.bossBlock);
  const space = new Int16Array(plan.grid);
  const fitted = new Map<number, FittedRoom>();
  const wanderer = wandererRoomIn(rr, k, plan);
  const calm = quietRoomsIn(rr, k, plan);
  const zones = zoneRooms(rr, k, plan);
  const used = new Map<string, number>();
  const route = new Map(lv.tutorial ? [] : routeToBoss(plan).map(step => [step.room, step]));
  for (const pr of plan.rooms) {
    const layout = rr.fork('floor', k, 'room', pr.id, 'layout');
    const mirror = (t: RoomTemplate) => t.mirror !== false && pr.type !== 'start';
    const cell = lv.tutorial ? TUTORIAL_CELLS[TUTORIAL_LAYOUT[pr.gz][pr.gx]] : undefined;
    const zone = zones[pr.id];
    const step = pr.id === wanderer ? undefined : route.get(pr.id);
    const flipsFor = (t: RoomTemplate) => flipsThatFit(t, pr, allot, plan.w, plan.h, mirror(t)).filter(([x, z]) => !step || waysThrough(t, x, z, step).length > 0);
    const fits = (t: RoomTemplate) => (!t.ambiences || (zone !== undefined && t.ambiences.includes(zone))) && flipsFor(t).length > 0;
    // the easy layout (EASY-LAYOUT §7) takes the cell's easy template; the cell's own flips stay
    // the Wanderer's room takes its own circuit template, never drawn at random (WANDERER.md)
    const fixed = pr.id === wanderer
      ? WANDERER_TEMPLATE
      : cell && templates.find(q => q.id === (easyRoots && cell.easy ? cell.easy : cell.template));
    const large = pr === bossRoom && bossRoomIsLarge(k, bossSmallRoom);
    const holds = calm.includes(pr.id) ? templates.filter(q => !q.types.includes(pr.type) || !onFloor(q, k) || freeSpots(q, false, false).length > 0) : templates;
    const t = fixed || pickTemplate(holds, pr.type, k, layout, pr.size, fits, lv.bigRooms, large, lv.tutorial ? undefined : used);
    used.set(familyOf(t), (used.get(familyOf(t)) ?? 0) + 1);
    const flips = flipsFor(t);
    const [flipX, flipZ] = fixed ? [false, !!cell?.flipZ] : flips.length ? flips[layout.int(0, flips.length - 1)] : [false, false];
    for (const [cx, cz] of spaceCells(t, pr, flipX, flipZ)) space[cx + cz * plan.w] = pr.id;
    fitted.set(pr.id, { t, flipX, flipZ, layout });
  }
  return { space, fitted };
}

/** Which Tree floor this is, counting from the first (0, 1, 2…): odd ones are mirrored. */
const treeIndex = (k: number) => k - LEVELS.findIndex(l => l.kind === 'tree');

/** Global id of room `index` on `floor`. */
export const roomGid = (floor: number, index: number) => levelIndex(floor) * ROOM_ID_STRIDE + index;

export interface PedestalSlot { key: string; pool: 'treasure' | 'vault' | 'boss'; maxQuality?: number }

/** Rooms whose pedestal gets a practice reserved at run start, in (floor, room) order, and the
 *  pool each draws from (docs/architecture/RNG.md §3.4). Boss rooms hold the boss's practice; on
 *  the tutorial floor there is no boss (its last room is only the way down) and every pedestal
 *  holds a gentle practice from the treasure pool (owner: quality 1–3). */
export function pedestalSlots(dungeon: DungeonPlan): PedestalSlot[] {
  const slots: PedestalSlot[] = [];
  dungeon.plans.forEach((plan, k) => {
    const lv = level(k);
    for (const r of plan.rooms) if (r.type === 'treasure' || r.type === 'vault' || r.type === 'boss') {
      const cell = lv.tutorial ? TUTORIAL_CELLS[TUTORIAL_LAYOUT[r.gz][r.gx]] : undefined;
      slots.push({ key: String(roomGid(k, r.id)), pool: lv.tutorial ? 'treasure' : r.type, maxQuality: cell ? cell.maxQuality : lv.maxQuality });
    }
  });
  return slots;
}

/**
 * The lava sea under the dungeon (the same sea as the Void's, OUTER-VOID.md): every rock cell from world y 1 up to the
 * sea's top (y 7) becomes sea, an air cell with a lava source; the bedrock at y 0 stays. It is written before the floors
 * are carved (they are carved lazily, on activation), so a room's brick floor at y 6 and 7 is carved over it, and floor
 * 9's air (y 8 and up) is never touched. Written straight into the arrays: a static sea wakes nothing.
 */
function fillSea(w: VoxelWorld) {
  const src = elemByteOf(EL_LAVA);
  for (let y = SURFACE_Y + LAVA_FLOOR; y <= SURFACE_Y + LAVA_TOP; y++) for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) {
    const i = w.idx(x, y, z);
    if (w.generatedAt(i) === MAT.bedrock || w.generatedAt(i) === AIR) continue;
    w.writeBlock(i, AIR);
    w.elem[i] = src;
  }
}

function wearTrail(w: VoxelWorld, terrain: Mountains) {
  for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) {
    const m = terrain.trailAt(x, z), i = w.idx(x, SURFACE_Y, z);
    if (m !== AIR && w.generatedAt(i) === MAT.grass) w.writeBlock(i, m);
  }
}

export function createDungeonWorld(rr: RunRandom, dungeon: DungeonPlan, outer?: OuterLandmarkFactory, finiteExterior = false): VoxelWorld {
  const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
  const terrain = new Mountains(rr.fork('mountains'), w.sx >> 1, w.sz >> 1, SURFACE_Y, w, outer, finiteExterior);
  w.generate(() => {
    fillRock(w, [rr.fork('rock', 0).u32(), rr.fork('rock', 1).u32()], dungeon.themes);
    growTreeRoots(w, rr.fork('tree', 'underground-roots'), dungeon.plans);
    fillSea(w);
    wearTrail(w, terrain);
  });
  // the surface and its mountains, centred on the giant tree's axis (GiantTree: sx >> 1, sz >> 1):
  // a formula, streamed round the viewer by the chunk renderer (`outerChunksNear`)
  w.terrain = terrain;
  return w;
}

/** How many primary roots leave the trunk's foot, and on which floor's band each one ends (index = floor): many end
 *  on floors 1 to 3, fewer on 4, and eight reach floor 5. Eleven leave each quarter of the trunk (the count must stay a
 *  multiple of four); which one ends where is shuffled per seed. */
const ROOT_ENDS = [4, 8, 9, 8, 7, 8];
const LAST_ROOTS_FLOOR = ROOT_ENDS.length - 1;
const LAST_ROOTS_SHARE = 0.75;
/** Half the footprint of the rooms of floors 0 to 5 round the tree's axis (7 cells of 15 × 9, less a margin):
 *  a root that ends outside it would never cross a room. */
const ROOT_REACH_X = 49, ROOT_REACH_Z = 28;

/**
 * The tree's underground roots (issue #579), written into the rock before any room is carved, so a room cuts them
 * open and its walls, ceiling and floor show the section. Each primary root leaves the trunk's foot at the grass,
 * winds down and outwards to an end drawn inside the rooms' footprint, and narrows from a thick tube to a single
 * block; each sprouts one or two offshoots on the way. They are dense under the trunk and on floors 1 to 3, thin out
 * on floor 4 and eight of them reach floor 5; nothing goes below floor 5's band. Given the floors' plans, each
 * primary root ends inside a room of its last floor. Every block touches the trunk's foot through the root it grew
 * from. This fork reads the plans but cannot perturb them or the reservations.
 */
export function growTreeRoots(w: VoxelWorld, rng: Rng, plans?: readonly FloorPlan[]) {
  const cx = w.sx >> 1, cz = w.sz >> 1;
  const deepest = bandRows(5)[0];
  const put = (x: number, y: number, z: number) => {
    if (!w.inside(x, y, z)) return;
    const i = w.idx(x, y, z);
    if (w.generatedAt(i) !== MAT.bedrock) w.writeBlock(i, MAT.rootbark);
  };
  /** One tube from (x0, top, z0) down to the row `bottom`, ending near (tx, tz). The first row's centre must touch
   *  the parent: the walk between centres runs on the new row, right under the previous centre. Returns the centre
   *  of each row, top first. */
  const tube = (x0: number, z0: number, top: number, bottom: number, tx: number, tz: number, thick: number) => {
    const rows = top - bottom, path: [number, number][] = [];
    const waves = rng.range(0.6, 1.6), phase = rng.range(0, Math.PI * 2), sway = rng.range(2, 5);
    const dx0 = tx - x0, dz0 = tz - z0, len = Math.hypot(dx0, dz0) || 1;
    let px = x0, pz = z0;
    for (let r = 0; r <= rows; r++) {
      const t = rows ? r / rows : 1, y = top - r;
      // Most of the sideways travel happens high up; a sideways sway bends the tube without moving its ends.
      const ease = 1 - (1 - t) * (1 - t);
      const s = sway * Math.sin(t * Math.PI * 2 * waves + phase) * Math.sin(t * Math.PI);
      const x = Math.round(x0 + dx0 * ease - dz0 / len * s), z = Math.round(z0 + dz0 * ease + dx0 / len * s);
      if (r > 0) while (px !== x || pz !== z) {
        put(px, y, pz);
        if (px !== x) px += Math.sign(x - px); else pz += Math.sign(z - pz);
      }
      const radius = Math.max(0, Math.ceil(thick * (1 - t) ** 0.55) - 1);
      for (let dz = -radius; dz <= radius; dz++) for (let dx = -radius; dx <= radius; dx++)
        if (dx * dx + dz * dz <= radius * radius + 1) put(x + dx, y, z + dz);
      px = x; pz = z;
      path.push([x, z]);
    }
    return path;
  };
  const clampX = (x: number) => Math.max(cx - ROOT_REACH_X, Math.min(cx + ROOT_REACH_X, x));
  const clampZ = (z: number) => Math.max(cz - ROOT_REACH_Z, Math.min(cz + ROOT_REACH_Z, z));
  const ends: number[] = [];
  ROOT_ENDS.forEach((n, floor) => { for (let i = 0; i < n; i++) ends.push(floor); });
  for (let i = ends.length - 1; i > 0; i--) { const j = rng.int(0, i); [ends[i], ends[j]] = [ends[j], ends[i]]; }
  const perQuadrant = ends.length / 4, start = 32.5;
  for (let k = 0; k < ends.length; k++) {
    // The trunk's wall is at radius 31.5–34.5; its four cardinal doors keep 0.28 rad of clear wall on each side.
    const angle = Math.floor(k / perQuadrant) * Math.PI / 2 + 0.32 + (k % perQuadrant) * (Math.PI / 2 - 0.64) / (perQuadrant - 1)
      + rng.range(-0.03, 0.03);
    const x0 = Math.round(cx + Math.cos(angle) * start), z0 = Math.round(cz + Math.sin(angle) * start);
    const [lo, hi] = bandRows(ends[k]);
    const bottom = ends[k] === 0 ? rng.int(lo, lo + 6) : ends[k] === 5 ? rng.int(deepest, deepest + 3) : rng.int(lo, hi);
    // The end lies outwards or back under the trunk, roughly along the root's own direction; when the floors' plans
    // are known it lies inside one of the rooms of its floor, the one nearest that direction of three drawn, so the
    // tip is cut open by a room and not lost in the rock between them.
    const a = angle + rng.range(-0.6, 0.6), reach = rng.range(6, 52);
    let tx = clampX(Math.round(cx + Math.cos(a) * reach)), tz = clampZ(Math.round(cz + Math.sin(a) * reach * 0.62));
    const plan = plans?.[ends[k]];
    if (plan && ends[k] > 0 && plan.rooms.length) {
      let best = -1, bestTurn = Infinity;
      for (let c = 0; c < 3; c++) {
        const r = plan.rooms[rng.int(0, plan.rooms.length - 1)], [ox, oz] = roomOrigin(plan, r.gx, r.gz);
        const d = Math.atan2(oz + (ROOM_D >> 1) - cz, ox + (ROOM_W >> 1) - cx) - angle;
        const turn = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
        if (turn < bestTurn) { bestTurn = turn; best = r.id; }
      }
      const r = plan.rooms.find(q => q.id === best)!, [ox, oz] = roomOrigin(plan, r.gx, r.gz);
      tx = ox + rng.int(1, ROOM_W - 2); tz = oz + rng.int(1, ROOM_D - 2);
    }
    const thick = 2.6 + 1.4 * (SURFACE_Y - bottom) / (SURFACE_Y - deepest);
    const path = tube(x0, z0, SURFACE_Y, bottom, tx, tz, thick);
    // One or two offshoots part from the root and wander off on their own, thinner and shorter.
    const forks = 1 + rng.int(0, 1);
    for (let f = 0; f < forks && path.length > 12; f++) {
      const at = rng.int(6, Math.min(path.length - 4, 60));
      const [fx, fz] = path[at], top = SURFACE_Y - at;
      const fb = Math.max(deepest, top - rng.int(14, 40));
      const fa = rng.range(0, Math.PI * 2), fr = rng.range(10, 28);
      tube(fx, fz, top - 1, fb, clampX(Math.round(fx + Math.cos(fa) * fr)), clampZ(Math.round(fz + Math.sin(fa) * fr)), 1.8);
    }
    if (k % 2) continue;
    // Shallow roots curve inward under the hollow trunk and enter the upper earthen rooms' shells.
    // Their first cell touches the parent root; room carving subsequently removes all walkable cells.
    const [inwardX, inwardZ] = path[3];
    let ix = inwardX, iz = inwardZ;
    for (let step = 1; step <= 14; step++) {
      const t = step / 14;
      const distance = start - 11 * t * t * (3 - 2 * t);
      const x = Math.round(cx + Math.cos(angle) * distance);
      const z = Math.round(cz + Math.sin(angle) * distance);
      const y = SURFACE_Y - 3 - step;
      while (true) {
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          // Cross-shaped sections keep the root uneven at the exposed edge.
          if (dx * dx + dz * dz > 1 || !w.inside(ix + dx, y, iz + dz)) continue;
          const i = w.idx(ix + dx, y, iz + dz);
          if (w.generatedAt(i) !== MAT.bedrock) w.writeBlock(i, MAT.rootbark);
        }
        if (ix === x && iz === z) break;
        if (ix !== x) ix += Math.sign(x - ix);
        else iz += Math.sign(z - iz);
      }
    }
  }
}

/** The rows of floor k's band: the sixteen rows `bandOf` gives to k (floor 0's band is 150 to 165). */
export function bandRows(k: number): [number, number] {
  const y0 = 6 + BAND * (LAST_FLOOR - k);
  return [y0, y0 + BAND - 1];
}

/**
 * A 32-bit fingerprint of floor k's band of the array's blocks: FNV-1a over the generated material of each cell (what
 * the generator gave it: `VoxelWorld.generatedAt`), row by row. Taken right after the floor is carved, it tells a
 * resumed run whether its regenerated floor is the one that was saved (RUN-SAVE §9.3): a generator change that is not
 * bumped shows up here before a save is applied. Elements are not hashed: flows and placements change them without a
 * log entry, so their state is not a function of the seed alone (RUN-SAVE §3).
 */
export function floorFingerprint(w: VoxelWorld, k: number): number {
  const [y0, y1] = bandRows(k);
  let h = 0x811c9dc5;
  for (let y = y0; y <= y1; y++) for (let z = 0; z < w.sz; z++) {
    const from = w.idx(0, y, z);
    for (let i = from, end = from + w.sx; i < end; i++) h = Math.imul(h ^ w.generatedAt(i), 0x01000193);
  }
  return h >>> 0;
}

/** Enemy roster per room: what can appear and how many, by floor. */
export interface EnemyBudget { pick(rng: Rng, floor: number, cells?: number, difficulty?: number): string[] }

export interface CarveOptions {
  templates: readonly RoomTemplate[];
  /** The item reserved for a pedestal room at run start (global room id), or null. */
  pedestalItem(room: number): string | null;
  enemies: EnemyBudget;
  /** The floor's boss asks for a small room (`EnemyDef.smallRoom`); otherwise its room is large. */
  bossSmallRoom?: boolean;
  /** The player's mastery level (0 to 100), read by floor 0 only (REWARDS). Default 0. Generation never reads the save:
   *  the game passes the level it read at run start. */
  mastery?: number;
  /** Which curve of the mastery table floor 0 reads (issue #902): the current one by default, the old one for a run
   *  resumed from a snapshot written before it (`rootsCurveOf`). */
  rootsCurve?: RootsCurve;
  /** New Roots layout: a centred 3×3 shaft and pedestal beyond it; omitted on legacy worlds. */
  rootsExitAltarBehind?: boolean;
  rootsHome?: boolean;
  /** The run's global difficulty (#352, enemies/difficulty.ts), from the mastery level the game read at run start: it
   *  adds projections to each room's roster on the same room fork. Default 1: every roster as before. */
  difficulty?: number;
  /** The depth the last run faded on (the save's `fade`, read at run start by the game): the Echo waits on that floor.
   *  Undefined when no Echo waits. It only picks which floor holds the Echo; the room is still chosen by the seed. */
  echoFloor?: number;
  /** Floor 0 only (EASY-LAYOUT §7): carve the easy layout of the Roots, which the game asks for from page 2 on.
   *  Default false: the teaching layout, byte for byte as before. Read at run start; no random decision depends on it. */
  easyRoots?: boolean;
  /** Cleans incidental Roots dressing after the legacy, fingerprinted carve. */
  clearRootsDressing?: boolean;
}

/** The floors from which every boss fights in a large room: floor 0 and every floor below it. */
export const LARGE_BOSS_ROOMS_FROM = 0;

/**
 * Must this floor's boss room be large (a template of two cells or more)? On floor 0 and below,
 * always, unless the boss itself asks for a small room (`EnemyDef.smallRoom`, issue #131).
 */
export function bossRoomIsLarge(floor: number, smallRoom = false): boolean {
  return floor >= LARGE_BOSS_ROOMS_FROM && !smallRoom;
}

/**
 * Carves floor k into the world from its pre-decided plan. Every room draws from its own forks
 * (`floor/k/room/i/layout` for template → flipX → flipZ → mood → decor slots row by row, and
 * `floor/k/room/i/roster`), so changing one room never changes another.
 */
/** Carves floor k into the array. Generation: every write is a generation write, never logged, even while the play
 *  log is on (floors are carved on activation, during play). */
export function carveFloor(w: VoxelWorld, rr: RunRandom, k: number, plan: FloorPlan, opt: CarveOptions): FloorResult {
  const dressing = k === 0 && opt.clearRootsDressing ? new Map<number, number>() : undefined;
  const result = w.generate(() => {
    const floor = carveFloorInto(w, rr, k, plan, opt, dressing);
    protectGeneratedWood(w, ...bandRows(k));
    return floor;
  });
  for (const [i, material] of dressing ?? []) w.retireDressing(i, material);
  return result;
}

const GENERATION_WOOD = new Set([MAT.crate, MAT.log, MAT.bough, MAT.rootbark, MAT.oldbark, MAT.root]);

/** At carve time, make only the wooden face next to a permanent initial heat source stone.
 *  Flowing lava and transient flames are simulation state, not generation inputs. */
export function protectGeneratedWood(w: VoxelWorld, lo: number, hi: number): void {
  const xStride = w.sx, zStride = w.sx * w.sy;
  const hot = (i: number) => {
    const byte = w.elem[i], kind = elemKind(byte);
    return isSource(byte) && (kind === EL_FIRE || kind === EL_LAVA);
  };
  for (let z = 0; z < w.sz; z++) for (let y = lo; y <= hi; y++) {
    for (let x = 0, i = w.idx(0, y, z); x < w.sx; x++, i++) {
      if (!GENERATION_WOOD.has(w.generatedAt(i))) continue;
      if ((x > 0 && hot(i - 1)) || (x + 1 < w.sx && hot(i + 1))
        || (y > 0 && hot(i - xStride)) || (y + 1 < w.sy && hot(i + xStride))
        || (z > 0 && hot(i - zStride)) || (z + 1 < w.sz && hot(i + zStride))) {
        w.writeGeneratedBaseline(i, MAT.stone);
      }
    }
  }
}

function carveFloorInto(w: VoxelWorld, rr: RunRandom, k: number, plan: FloorPlan, opt: CarveOptions, dressing?: Map<number, number>): FloorResult {
  const y0 = floorY(k), y1 = y0 + ROOM_H - 1;
  const keyRng = rr.fork('floor', k, 'key');
  const gid = (i: number) => roomGid(k, i);
  const lv = level(k);

  const rooms: RoomInfo[] = [];
  const doors: DoorSpec[] = [];
  const pedestals: FloorResult['pedestals'] = [];
  const keySpots: FloorResult['keys'] = [];
  const chests: ChestSpec[] = [];
  const freeByRoom = new Map<number, [number, number][]>();   // world (x, z) of tiles where a chest or a key may lie
  let spawn: [number, number, number] = [0, y0, 0];
  let holeAt: [number, number, number] | null = null;
  // the laboratory's room is drawn from the floor's own fork, before any room is carved
  // a floor holds the alembic (even laboratory floors) or the kitchen (odd kitchen floors), never both
  const stationKind: 'laboratory' | 'kitchen' | null = LABORATORY_FLOORS.includes(k) ? 'laboratory' : KITCHEN_FLOORS.includes(k) ? 'kitchen' : null;
  const labRng = rr.fork('floor', k, stationKind ?? 'laboratory');
  // the Wanderer's room (WANDERER.md) is the one room with no station, chest or key: its loop stays clear
  const wanderer = wandererRoomIn(rr, k, plan);
  // quiet rooms hold no projections and always a chest: a breath, a find and a choice between fights (#488)
  const quiet = new Set(quietRoomsIn(rr, k, plan));
  const normalRooms = plan.rooms.filter(p => p.type === 'normal' && p.id !== wanderer);
  const labRoom = stationKind && !lv.tutorial && normalRooms.length ? labRng.pick(normalRooms).id : -1;
  const stationMat = stationKind === 'kitchen' ? MAT.kitchen : MAT.alembic;
  let laboratory: FloorResult['laboratory'] = null;
  let kitchen: FloorResult['kitchen'] = null;
  const width = stationKind === 'laboratory' ? 2 : 1;
  const placeStation = (at: NonNullable<FloorResult['laboratory']>) => {
    for (let dx = 0; dx < width; dx++) w.writeBlock(w.idx(at.x + dx, at.y, at.z), stationMat);
    if (stationKind === 'kitchen') kitchen = at; else laboratory = at;
  };
  const placed = () => laboratory ?? kitchen;
  const labTiles: { x: number; y: number; z: number; room: number }[] = [];

  // the root bark the rock holds in this floor's band before anything is carved (issue #579); floor 0, the Roots'
  // teaching floor, keeps its rooms clear
  const rootCells = k > 0 && !lv.tutorial ? rootsInBand(w, k) : null;

  // 0. every room's template and flips, and the space it takes: the empty cells are shared out first
  //    from the plan and the floor's own fork, so a room's choice never depends on another room's
  const { space, fitted } = fitTemplates(rr, k, plan, opt.templates, opt.bossSmallRoom, !!opt.easyRoots);
  const zones = zoneRooms(rr, k, plan);
  const looks = plan.rooms.map(pr => roomLook(lv, pr.type === 'boss' ? undefined : ambienceOf(k, zones[pr.id])));
  const spots = plan.rooms.map(pr => {
    const { t, flipX, flipZ } = fitted.get(pr.id)!;
    const [hx, hz] = roomOrigin(plan, pr.gx, pr.gz), [oc, or] = homeAt(t, flipX, flipZ), [RW, RD] = templateDims(t);
    const open = (col: number, row: number) => col >= 0 && row >= 0 && col < RW && row < RD && cellAt(t, col, row, flipX, flipZ) !== ROCK;
    return { x0: hx - oc, z0: hz - or, RW, RD, height: t.height ?? ROOM_H, open };
  });
  for (const reach of [2, 1]) for (const pr of plan.rooms) {
    const { x0, z0, RW, RD, height, open } = spots[pr.id], look = looks[pr.id];
    for (let row = -2; row < RD + 2; row++) for (let col = -2; col < RW + 2; col++) {
      if (open(col, row)) continue;
      let near = false;
      for (let dz = -reach; dz <= reach && !near; dz++) for (let dx = -reach; dx <= reach && !near; dx++) near = open(col + dx, row + dz);
      if (!near) continue;
      const x = x0 + col, z = z0 + row, post = look.post && (Math.abs(col - (RW >> 1)) + Math.abs(row - (RD >> 1))) % look.post.every === 0;
      fillShell(w, x, y0 - 2, z, y0 + height + 1, post ? look.post!.material : look.wall);
      if (reach === 1 && look.base !== look.wall) fillShell(w, x, y0, z, y0, look.base);
    }
  }

  // 1. room shells and interiors
  for (const pr of plan.rooms) {
    const pal = looks[pr.id];
    const { t, flipX, flipZ, layout } = fitted.get(pr.id)!;
    const [hx, hz] = roomOrigin(plan, pr.gx, pr.gz);
    const [oc, or] = homeAt(t, flipX, flipZ);
    const x0 = hx - oc, z0 = hz - or;
    const [RW, RD] = templateDims(t);
    const height = t.height ?? ROOM_H;
    const fights = pr.type === 'normal' || pr.type === 'path';
    const mood: RoomMood = fights ? ROOM_MOOD.roll(layout, { floor: k })! : 'normal';
    const chestRng = rr.fork('floor', k, 'room', pr.id, 'chest');
    let openTiles = 0;
    const openMask = new Uint8Array(RW * RD);
    for (let row = 0; row < RD; row++) for (let col = 0; col < RW; col++) {
      const ch = cellAt(t, col, row, flipX, flipZ);
      if (ch === ROCK) continue;
      openTiles++;
      openMask[col + row * RW] = 1;
      const x = x0 + col, z = z0 + row;
      // the height above ROOM_H, shaped into a vault or a dome
      const top = y1 + ceilingRise(t.ceiling ?? 'flat', height - ROOM_H, col, row, RW, RD);
      fillShell(w, x, y0 - 2, z, y0 - 1, pal.floor);
      if (pal.patch && hash3(PATCH_SEED + gid(pr.id), x >> 1, 0, z >> 1) < pal.patch.share) fillShell(w, x, y0 - 1, z, y0 - 1, pal.patch.material);
      fillBox(w, x, y0, z, x, top, z, AIR);
      fillShell(w, x, top + 1, z, y0 + height + 1, pal.ceiling);
      const s = CELL_STACK[ch];
      if (s) {
        // built pieces take the floor's palette: '#' and a plug's upper wall are walls, the rest trim
        const built = (m: number, wall: boolean) => (m === MAT.brick ? (wall ? pal.pillar : pal.trim) : zoned(m, k));
        const harden = (m: number) => (mood === 'reinforced' ? hardened(m) : m);
        const m = harden(built(s.m, ch === '#'));
        // '#' reaches the ceiling (whatever its height); 'X' stops two blocks under it
        const n = ch === '#' ? top - y0 + 1 : ch === 'X' ? top - y0 - 1 : s.h;
        for (let h = 0; h < n; h++) w.writeBlock(w.idx(x, y0 + h, z), m);
        // Keep the blocks used to practise mending. Elsewhere, a lone dirt glyph is loose dressing,
        // never a structural stack or a dirt plug (D/E). Keep all teaching crates and built trim.
        if (dressing && ch === 'd' && t.id !== 'roots-mend') dressing.set(w.idx(x, y0, z), m);
        // a plug's wall goes on above its dirt
        const plug = CELL_PLUG[ch];
        if (plug) for (let h = s.h; h < top - y0 + 1 - plug.under; h++) w.writeBlock(w.idx(x, y0 + h, z), harden(built(plug.m, true)));
      }
      const arch = CELL_ARCH[ch];
      if (arch) for (let h = ARCH_H; h < top - y0 + 1 - arch.under; h++) w.writeBlock(w.idx(x, y0 + h, z), mood === 'reinforced' ? hardened(arch.m === MAT.brick ? pal.pillar : arch.m) : arch.m === MAT.brick ? pal.pillar : arch.m);
      const el = CELL_ELEMENT[ch];
      if (el) carveElement(w, x, y0, z, el, !!lv.frozen, pal.floor);
      for (const layer of t.layers ?? []) {
        const lc = cellAt({ ...t, rows: layer.rows }, col, row, flipX, flipZ), ly = y0 + layer.y;
        const ls = CELL_STACK[lc];
        if (ls) {
          const m = ls.m === MAT.brick ? pal.trim : zoned(ls.m, k);
          w.writeBlock(w.idx(x, ly, z), mood === 'reinforced' ? hardened(m) : m);
        }
        else if (lc === 'f') w.elem[w.idx(x, ly, z)] = elemByteOf(EL_FIRE);
        else if (lc === 'w' && lv.frozen) w.writeBlock(w.idx(x, ly, z), MAT.ice);
        else if (lc === 'w') w.elem[w.idx(x, ly, z)] = elemByteOf(EL_WATER);
      }
      if (DECOR_CHARS.has(ch)) {
        // decor slot: rolled in row order from the room's own layout fork
        const key = DECOR_SLOTS[mood][ch as '?' | '~' | '!'].roll(layout, { floor: k });
        if (key) {
          const i = w.idx(x, y0, z), material = zoned(MAT[key], k);
          w.writeBlock(i, material);
          dressing?.set(i, material);
        }
      }
      if (ch === 'P') spawn = [x + 0.5, y0, z + 0.5];
      if (ch === 'T') {
        const boss = pr.type === 'boss' && !lv.tutorial;
        const item = opt.pedestalItem(gid(pr.id));
        // the vault's centre practice is kept by the Boundary: a chest that opens for a real-world mission
        const guarded = pr.type === 'vault' && !lv.tutorial;
        // the boss's practice is earned, never locked away; most others wait in a chest
        const meditationChest = lv.tutorial && pr.type === 'treasure';
        const inChest = guarded || meditationChest || (!boss && !lv.tutorial && chestRng.chance(ITEM_IN_CHEST));
        // The fixed Roots exit has only its north entrance. Move its pedestal from row 1 to row 5,
        // leaving the H marker, template, free-spot lotteries and every RNG fork unchanged.
        const pedestalZ = lv.tutorial && t.id === 'roots-door' && opt.rootsExitAltarBehind ? z + 4 : z;
        if (pedestalZ === z) w.writeBlock(w.idx(x, y0, z), inChest ? MAT.chest : MAT.pedestal);
        if (inChest && guarded) chests.push({ room: gid(pr.id), x, y: y0, z, keys: 0, item: null, guard: true });
        else if (inChest) chests.push({
          room: gid(pr.id), x, y: y0, z, keys: meditationChest ? 0 : CHEST_LOCK.roll(chestRng, { floor: k })!,
          item: meditationChest ? null : item, ...(meditationChest ? { meditation: true } : {}),
        });
        pedestals.push({ room: gid(pr.id), x, y: y0 + 1, z: pedestalZ, item: guarded ? null : item, boss, chest: inChest });
      }
      if (ch === 'K') keySpots.push({ room: gid(pr.id), x, y: y0, z });
      if (ch === 'H') holeAt = [x, y0, z];
    }
    // The target tile must be written after all room cells have been carved.
    if (lv.tutorial && t.id === 'roots-door' && opt.rootsExitAltarBehind) {
      const p = pedestals.find(p => p.room === gid(pr.id))!;
      w.writeBlock(w.idx(p.x, p.y - 1, p.z), MAT.pedestal);
    }
    if (pr.type === 'vault' && !lv.tutorial) {
      let spots = freeSpots(t, flipX, flipZ);
      const ring = (c: number, r: number) => Math.max(Math.abs(c - (ROOM_W - 1) / 2), Math.abs(r - (ROOM_D - 1) / 2)) === SANCTUARY_RADIUS;
      for (const [c, r] of spots) if (ring(c, r)) w.writeBlock(w.idx(x0 + c, y0, z0 + r), MAT.pedestal);
    }
    if (pr.type === 'normal') {
      // a free-standing chest in many rooms; the rest of the open tiles stay free for keys
      let spots = pr.id === wanderer ? [] : freeSpots(t, flipX, flipZ);
      const footed: FootingRoom = { x0, y0, z0, hx, hz, w: RW, d: RD, height, open: openMask };
      for (const [c, r] of spots) labTiles.push({ x: x0 + c, y: y0, z: z0 + r, room: gid(pr.id) });
      if (pr.id === labRoom) {
        const candidates = width === 1 ? spots : spots.filter(([c, r]) => spots.some(([u, v]) => u === c + 1 && v === r));
        if (candidates.length) {
          const blocks = keepsFooting(w, footed);
          const [col, row] = pickWhere(labRng, candidates, ([c, r]) => blocks(x0 + c, y0, z0 + r, stationMat, width));
          placeStation({ room: gid(pr.id), x: x0 + col, y: y0, z: z0 + row });
          spots = spots.filter(([c, r]) => r !== row || c < col || c >= col + width);
        }
      }
      if (spots.length && !lv.tutorial && (chestRng.chance(ROOM_CHEST) || quiet.has(pr.id))) {
        const blocks = keepsFooting(w, footed);
        const [col, row] = pickWhere(chestRng, spots, ([c, r]) => blocks(x0 + c, y0, z0 + r, MAT.chest));
        w.writeBlock(w.idx(x0 + col, y0, z0 + row), MAT.chest);
        chests.push({ room: gid(pr.id), x: x0 + col, y: y0, z: z0 + row, keys: CHEST_LOCK.roll(chestRng, { floor: k })!, item: null });
        spots = spots.filter(([c, r]) => c !== col || r !== row);
      }
      if (lv.tutorial && opt.rootsHome && usesRootsKitchen(rr.genVersion) && (t.id === 'roots-dig' || t.id === 'roots-dig-easy')) {
        const row = 5, col = 12;
        const meals = [
          { x: x0 + col - 1, y: y0, z: z0 + row, potion: 'meal-hearty' as const },
        ];
        kitchen = { room: gid(pr.id), x: x0 + col, y: y0, z: z0 + row, facing: 'west', meals };
        w.writeBlock(w.idx(kitchen.x, kitchen.y, kitchen.z), MAT.kitchen);
        spots = spots.filter(([c, r]) => r !== row || c < col - 1 || c > col);
      }
      freeByRoom.set(gid(pr.id), spots.map(([c, r]) => [x0 + c, z0 + r]));
    }
    rooms.push({
      id: gid(pr.id), floor: k, type: pr.type, ...(zones[pr.id] && pr.type !== 'boss' ? { ambience: zones[pr.id] } : {}), gx: pr.gx, gz: pr.gz, x0, y0, z0, hx, hz, height, w: RW, d: RD, open: openMask, template: t.id, flipX, flipZ, mood, doors: {},
      // the tutorial floor is peaceful: no roster at all
      // a bigger room holds more of them (the roster budget grows with its open floor, a cell at a time); the difficulty adds more
      // the Wanderer's room holds no projections (its loop stays clear)
      enemies: fights && !lv.tutorial && pr.id !== wanderer && !quiet.has(pr.id) ? opt.enemies.pick(rr.fork('floor', k, 'room', pr.id, 'roster'), k, Math.max(1, Math.round(openTiles / (ROOM_W * ROOM_D))), opt.difficulty ?? 1) : [],
      presence: pr.type === 'vault' && !lv.tutorial ? 'boundary' : pr.id === wanderer ? 'wanderer' : undefined,
    });
  }

  placePresences(rooms, k, rr.fork('floor', k, 'presence'), usesQuietDeep(rr.genVersion));
  const cartographerFloor = dwellerFloorOf(rr, 'cartographer');
  // the Trickster (a dead end of its seeded floor) and the Echo (where the last run faded, from the save), after the Listener;
  // the Wanderer's room was set above, before the rooms were carved (wandererRoomIn)
  placeMessengers(rooms, k, rr.fork('floor', k, 'messenger'), {
    deadEnds: plan.rooms.map(pr => Object.keys(pr.links).length === 1),
    tricksterFloor: tricksterFloorOf(rr),
    echoFloor: opt.echoFloor,
    elderFloor: elderFloorOf(rr),
    cartographerFloor,
    childFloor: dwellerFloorOf(rr, 'child'),
  });

  // 2. doorways between linked rooms (each pair once: only east and south links)
  for (const pr of plan.rooms) {
    for (const side of ['E', 'S'] as Side[]) {
      const other = pr.links[side];
      if (other === undefined) continue;
      const a = rooms[pr.id], b = rooms[other];
      const special = [a.type, b.type].find(t => t === 'treasure' || t === 'boss' || t === 'vault' || t === 'challenge');
      // on the tutorial floor every door is open: no padlock, and the way down is a plain door
      let kind: DoorKind = (special as DoorKind) ?? 'normal';
      if (lv.tutorial && kind === 'boss') kind = 'normal';
      if (lv.tutorial && kind === 'vault') kind = 'treasure';
      const id = gid(doors.length);
      const dy1 = y0 + DOOR_H - 1;
      const spec: DoorSpec = side === 'E'
        ? { id, rooms: [a.id, b.id], kind, locked: kind === 'vault', axis: 'x',
            x0: a.hx + ROOM_W, x1: a.hx + ROOM_W + 1, y0, y1: dy1, z0: a.hz + 2, z1: a.hz + 4 }
        : { id, rooms: [a.id, b.id], kind, locked: kind === 'vault', axis: 'z',
            x0: a.hx + 5, x1: a.hx + 7, y0, y1: dy1, z0: a.hz + ROOM_D, z1: a.hz + ROOM_D + 1 };
      if (a.template === 'central-temple') {
        spec.z0 = b.hz - 2;
        spec.z1 = b.hz - 1;
      }
      carveDoorway(w, spec);
      doors.push(spec);
      a.doors[side] = id;
      b.doors[OPPOSITE[side]] = id;
    }
  }

  // 2b. every wall around a locked door is made of obsidian: very hard to break, never impossible
  for (const d of doors) if (d.locked) for (const id of d.rooms) {
    const rm = rooms.find(r => r.id === id)!;
    if (rm.type === 'vault') hardenShell(w, rm, [...new Set([...looks.flatMap(shellOf), MAT.rootbark])]);
  }

  // 3. a key in a normal room if there is a locked door (prefer K spots)
  const keys: FloorResult['keys'] = [];
  const bombs: FloorResult['bombs'] = [];
  const hearts: FloorResult['hearts'] = [];
  const practices: FloorResult['practices'] = [];
  let altar: FloorResult['altar'] = null;
  if (doors.some(d => d.locked)) {
    const normal = new Set(rooms.filter(rm => rm.type === 'normal').map(rm => rm.id));
    const spots = keySpots.filter(s => normal.has(s.room));
    if (spots.length) keys.push(keyRng.pick(spots));
    else {
      const rm = keyRng.pick(rooms.filter(x => x.type === 'normal'));
      keys.push({ room: rm.id, x: rm.hx + 6, y: y0, z: rm.hz + 3 });
    }
  }
  const nookRng = rr.fork('floor', k, 'nooks');
  const nookFeet: [number, number][] = [], nookKeys: FloorResult['keys'] = [];
  for (const pr of plan.rooms) {
    const { t, flipX, flipZ } = fitted.get(pr.id)!, rm = rooms[pr.id];
    for (const [c, r, h] of t.nooks ?? []) {
      const x = rm.x0 + (flipX ? rm.w - 1 - c : c), z = rm.z0 + (flipZ ? rm.d - 1 - r : r), y = y0 + h;
      nookFeet.push([x, z]);
      if (w.genGet(x, y - 1, z) !== AIR) w.writeBlock(w.idx(x, y - 1, z), MAT.palestone);
      const rolled = NOOK_GIFT.roll(nookRng, { floor: k })!;
      const gift = (rolled === 'ore' || rolled === 'chest') && !keepsFooting(w, rm)(x, y, z, rolled === 'ore' ? MAT[lv.ore] : MAT.chest) ? 'bomb' : rolled;
      if (rm.presence || keys.some(q => q.x === x && q.z === z)) continue;
      const at = { room: rm.id, x, y, z };
      if (gift === 'key') nookKeys.push(at);
      else if (gift === 'bomb') bombs.push(at);
      else if (gift === 'heart') hearts.push({ ...at, kind: 'red' });
      else if (gift === 'ore') w.writeBlock(w.idx(x, y, z), MAT[lv.ore]);
      else if (gift === 'chest') {
        w.writeBlock(w.idx(x, y, z), MAT.chest);
        chests.push({ ...at, keys: CHEST_LOCK.roll(nookRng, { floor: k })!, item: null });
      }
    }
  }
  // 3b. keys for the chests: about three for every four the floor's chests ask (the rest come out of
  //     chests themselves, or from clearing rooms), left on open tiles of normal rooms
  const chestKeys = Math.ceil(0.75 * chests.reduce((s, c) => s + c.keys, 0));
  const extraRng = rr.fork('floor', k, 'chestkeys');
  const homes = [...freeByRoom.keys()].filter(id => freeByRoom.get(id)!.length);
  keys.push(...nookKeys.slice(0, chestKeys));
  for (let i = nookKeys.length; i < chestKeys && homes.length; i++) {
    const room = extraRng.pick(homes), spots = freeByRoom.get(room)!;
    const [x, z] = extraRng.pick(spots);
    keys.push({ room, x, y: y0, z });
    if (spots.length > 1) spots.splice(spots.findIndex(([sx, sz]) => sx === x && sz === z), 1);
  }
  if (lv.tutorial) {
    // The Roots (REWARDS §2–§5): what the mastery level lays on floor 0. Each kind draws from its own fork,
    // in this order: extra practices, the altar, the second Sanctuary, free chests, keys, bombs, hearts.
    // Each takes free tiles only (never a door approach, the centre, the shaft or beside a marker), and a room
    // holds at most one practice pedestal and one free chest. The Sanctuary chest and the way-down pedestal are untouched.
    const roots = rootsRewards(opt.mastery ?? 0, opt.rootsCurve);
    const lessons = [...freeByRoom.keys()];
    const freeIn = (pr: PlanRoom): [number, number][] => {
      const f = fitted.get(pr.id)!, rm = rooms[pr.id];
      return freeSpots(f.t, f.flipX, f.flipZ).map(([c, r]): [number, number] => [rm.x0 + c, rm.z0 + r]);
    };
    const rPractice = rr.fork('floor', k, 'roots', 'practice-spot');
    const rAltar = rr.fork('floor', k, 'roots', 'altar-spot');
    const rSanctuary = rr.fork('floor', k, 'roots', 'sanctuary-spot');
    const rChest = rr.fork('floor', k, 'roots', 'chest');
    const rOneOf = rr.fork('floor', k, 'roots', 'oneof');
    const rKey = rr.fork('floor', k, 'roots', 'key');
    const rBomb = rr.fork('floor', k, 'roots', 'bomb');
    const rHeart = rr.fork('floor', k, 'roots', 'heart');
    const laid = (room: number, x: number, z: number) => ({ room, x, y: y0, z });

    const pedestalRooms: number[] = [];
    for (let i = 0; i < roots.extraPractices; i++) {
      const spot = takeFree(rPractice, freeByRoom, lessons.filter(id => !pedestalRooms.includes(id)));
      if (!spot) break;
      pedestalRooms.push(spot.room);
      w.writeBlock(w.idx(spot.x, y0, spot.z), MAT.pedestal);
      practices.push(laid(spot.room, spot.x, spot.z));
    }

    const start = plan.rooms.find(r => r.type === 'start')!;
    if (roots.altar) {
      const spots = freeIn(start);
      if (spots.length) {
        const [x, z] = rAltar.pick(spots);
        w.writeBlock(w.idx(x, y0, z), MAT.pedestal);
        altar = laid(gid(start.id), x, z);
      }
    }

    if (roots.secondSanctuary) {
      const way = plan.rooms.find(r => r.type === 'boss')!;
      const spots = freeIn(way);
      if (spots.length) {
        const [x, z] = rSanctuary.pick(spots);
        w.writeBlock(w.idx(x, y0, z), MAT.chest);
        chests.push({ room: gid(way.id), x, y: y0, z, keys: 0, item: null, meditation: true });
      }
    }

    const chestRooms: number[] = [];
    for (let i = 0; i < roots.freeChests; i++) {
      const spot = takeFree(rChest, freeByRoom, lessons.filter(id => !chestRooms.includes(id)));
      if (!spot) break;
      chestRooms.push(spot.room);
      w.writeBlock(w.idx(spot.x, y0, spot.z), MAT.chest);
      chests.push({ room: spot.room, x: spot.x, y: y0, z: spot.z, keys: 0, item: null, draws: { ...roots.chestDraws } });
    }

    // level 0 lays exactly one of a key or a bomb, drawn once; from level 1 the table's counts
    const oneOf = roots.oneOfKeyOrBomb ? rOneOf.pick(['key', 'bomb'] as const) : null;
    for (let i = 0; i < roots.keys + (oneOf === 'key' ? 1 : 0); i++) {
      const spot = takeFree(rKey, freeByRoom, lessons);
      if (!spot) break;
      keys.push(laid(spot.room, spot.x, spot.z));
    }
    for (let i = 0; i < roots.bombs + (oneOf === 'bomb' ? 1 : 0); i++) {
      const spot = takeFree(rBomb, freeByRoom, lessons);
      if (!spot) break;
      bombs.push(laid(spot.room, spot.x, spot.z));
    }
    for (const kind of roots.hearts) {
      const spot = takeFree(rHeart, freeByRoom, lessons);
      if (!spot) break;
      hearts.push({ ...laid(spot.room, spot.x, spot.z), kind });
    }
  }

  // 4. where the hole to the next floor will open: the boss room's H (its 2×2 shaft lands in
  //    the next floor's start room, which is generated under it)
  let hole: FloorResult['hole'] = null;
  let silence: FloorResult['silence'] = null;
  if (k === LAST_FLOOR) {
    // below the frozen bottom: silence, a sealed chamber on the bedrock under the last way down
    // (air y 1–4, a roof of rock at 5 under the floor's own slab, docs/architecture/LEVELS.md §8)
    const boss = rooms.find(rm => rm.type === 'boss')!;
    const [hx, , hz] = holeAt ?? [boss.hx + 6, y0, boss.hz + 3];
    silence = { x0: boss.x0, z0: boss.z0, x1: boss.x0 + boss.w - 1, z1: boss.z0 + boss.d - 1, y0: 1, y1: 4 };
    fillBox(w, silence.x0, 1, silence.z0, silence.x1, 4, silence.z1, AIR);
    hole = { room: boss.id, x: hx, z: hz, size: 2, yTop: y0 - 1, yBottom: 1 };
  }
  if (k < LAST_FLOOR) {
    const boss = rooms.find(rm => rm.type === 'boss')!;
    const [hx, , hz] = holeAt ?? [boss.hx + 6, y0, boss.hz + 3];
    // the great pit: a wide crown opens a 4×4 shaft centred on its own cell (it lands on the
    // centre of the start room below, whose templates keep that clear)
    const [bsx, bsz] = sizeOf(plan.rooms[boss.id % ROOM_ID_STRIDE]);
    const great = bsx * bsz > 1;
    // New Roots layouts put the 3×3 seal around H (its centre tile), over the unchanged landing.
    // The old layout keeps the two-by-two shaft and its saved voxel edits.
    hole = lv.tutorial && opt.rootsExitAltarBehind
      ? { room: boss.id, x: hx - 1, z: hz - 1, size: 3, yTop: y0 - 1, yBottom: floorY(k + 1) + ROOM_H }
      : boss.template === 'central-temple'
      ? { room: boss.id, x: hx - 5, z: hz - 5, size: 11, shape: 'circle', yTop: y0 - 1, yBottom: floorY(k + 1) + ROOM_H }
      : great ? { room: boss.id, x: hx - 1, z: hz - 1, size: 4, yTop: y0 - 1, yBottom: floorY(k + 1) + ROOM_H }
      : { room: boss.id, x: hx, z: hz, size: 2, yTop: y0 - 1, yBottom: floorY(k + 1) + ROOM_H };
  }
  if (lv.lava && hole) carveLavaBelow(w, rr.fork('floor', k, 'lava'), y0, lv.lava, hole);

  for (const rm of rooms) markRoomDirty(w, rm);
  const onOther = (t: { x: number; z: number }) =>
    keys.some(k => k.x === t.x && k.z === t.z) || bombs.some(b => b.x === t.x && b.z === t.z) || (spawn[0] === t.x + 0.5 && spawn[2] === t.z + 0.5);
  const standsWell = (m: number, wide: number) => (t: { x: number; y: number; z: number; room: number }) => keepsFooting(w, rooms.find(r => r.id === t.room)!)(t.x, t.y, t.z, m, wide);
  if (labRoom >= 0 && !placed()) {
    const free = labTiles.filter(t => w.genGet(t.x, t.y, t.z) === AIR && !onOther(t));
    const available = new Set(free.map(t => w.idx(t.x, t.y, t.z)));
    const candidates = width === 1 ? free : free.filter(t => available.has(w.idx(t.x + 1, t.y, t.z)));
    if (candidates.length) placeStation(pickWhere(labRng, candidates, standsWell(stationMat, width)));
  }
  // 4b. the tree's roots break into the rooms they cross (issue #579): what the carving emptied grows back, within
  //     the rules of `rootsThroughRooms`, around everything laid above
  if (rootCells) {
    const keep: [number, number][] = [
      ...keys, ...bombs, ...hearts, ...practices, ...chests, ...pedestals, ...(altar ? [altar] : []),
      ...(laboratory ? [laboratory] : []), ...(laboratory && width === 2 ? [{ x: laboratory.x + 1, z: laboratory.z }] : []), ...(kitchen ? [kitchen] : []),
    ].map(p => [p.x, p.z]);
    keep.push([Math.floor(spawn[0]), Math.floor(spawn[2])], ...nookFeet);
    if (hole) for (let dz = 0; dz < hole.size; dz++) for (let dx = 0; dx < hole.size; dx++) keep.push([hole.x + dx, hole.z + dz]);
    const eligible = rooms.filter(rm => (rm.type === 'normal' || rm.type === 'path') && !rm.presence && !fitted.get(rm.id % ROOM_ID_STRIDE)!.t.layers?.length);
    const kept = (rm: RoomInfo) => k < LAST_ROOTS_FLOOR || hash3(k, rm.x0, rm.y0, rm.z0) < LAST_ROOTS_SHARE;
    const ways = new Map(routeToBoss(plan).map(step => {
      const rm = rooms[step.room], { t, flipX, flipZ } = fitted.get(step.room)!;
      return [rm.id, waysThrough(t, flipX, flipZ, step).flatMap(way => way.map(([c, r], i): [number, number, number] => [rm.x0 + c, rm.z0 + r, Math.max(...way.slice(Math.max(0, i - 1), i + 2).map(([, , h]) => h))]))];
    }));
    const grow = (some: RoomInfo[]) => rootsThroughRooms(w, some, doors, keep, rootCells, ways);
    const rooted = grow(eligible.filter(kept));
    for (const rm of rooted.length ? rooted : grow(eligible)) markRoomDirty(w, rm);
  }
  // 4c. an extra station (issue #853): one roll per station floor, from its own fork, after every
  //     guaranteed placement and the roots. A coin toss picks the kind (a second one of a type the floor has, or the first of
  //     the other type). It takes a free tile of a normal room; an alembic also needs the free tile beside it in that room.
  let extra: FloorResult['extra'] = null;
  if (!lv.tutorial && EXTRA_STATION_FLOORS.includes(k)) {
    const extraRng = rr.fork('floor', k, 'extra');
    if (extraRng.chance(EXTRA_STATION_CHANCE)) {
      const kind = extraRng.pick(['laboratory', 'kitchen'] as const);
      const free = labTiles.filter(t => w.genGet(t.x, t.y, t.z) === AIR && !onOther(t));
      const key = (x: number, z: number, room: number) => `${x},${z},${room}`;
      const freeKeys = new Set(free.map(t => key(t.x, t.z, t.room)));
      const candidates = kind === 'kitchen' ? free : free.filter(t => freeKeys.has(key(t.x + 1, t.z, t.room)));
      if (candidates.length) {
        const mat = kind === 'kitchen' ? MAT.kitchen : MAT.alembic, wide = kind === 'kitchen' ? 1 : 2;
        const at = pickWhere(extraRng, candidates, standsWell(mat, wide));
        for (let dx = 0; dx < wide; dx++) w.writeBlock(w.idx(at.x + dx, at.y, at.z), mat);
        extra = { kind, room: at.room, x: at.x, y: at.y, z: at.z };
      }
    }
  }
  // the sea's top reaches the bottom of floor 9 (fillSea wrote it first): a block carved over a sea cell drops its element
  if (k === LAST_FLOOR) {
    for (let y = 0; y <= SURFACE_Y + LAVA_TOP; y++) for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) {
      const i = w.idx(x, y, z);
      if (w.generatedAt(i) !== AIR) w.elem[i] = 0;
    }
  }
  if (hole?.shape === 'circle') dressCentralTemple(w, rooms.find(r => r.id === hole.room)!, hole);
  if (k === 6) prepareTempleLanding(w, rooms[plan.start]);
  // 5. the secret room, last: an empty cell of its floor, from its own fork, so nothing above moves (#414)
  let secret: SecretRoom | null = null;
  if (k === cartographerFloor && rooms.some(rm => rm.presence === 'cartographer')) {
    const cell = pickSecretCell(rr, k, plan, space);
    if (cell) {
      const [hx, hz] = roomOrigin(plan, cell[0], cell[1]);
      secret = carveSecretRoom(w, k, cell[0], cell[1], hx, hz, y0);
    }
  }
  const bedroom = opt.rootsHome ? rooms.find(rm => rm.template === 'roots-seal') : undefined;
  if (bedroom) {
    const x = bedroom.hx + 9, z0 = bedroom.hz + 2, z1 = z0 + 2, y1 = y0 + DOOR_H - 1;
    fillBox(w, x, y0, z0, x, y1, z1, AIR);
    doors.push({ id: gid(doors.length), rooms: [bedroom.id, bedroom.id], kind: 'normal', locked: true, axis: 'x', x0: x, x1: x, y0, y1, z0, z1 });
  }
  return { floor: k, boss: null, plan, rooms, doors, spawn, pedestals, chests, keys, bombs, hearts, practices, altar, hole, silence, laboratory, kitchen, extra, space, secret };
}

/**
 * A room's shell and interior from its template, at interior corner (x0, y0, z0): the brick shell,
 * the air, stacks, element cells, layers and the decor slots (rolled from `layout` in row order).
 * Returns the marker tiles (P, T, K, H) in row order, in world blocks; the caller decides what
 * they hold. Shared by the floor generator and the sandbox (docs/architecture/SANDBOX.md).
 */
export function carveInterior(w: VoxelWorld, t: RoomTemplate, x0: number, y0: number, z0: number, flipX: boolean, flipZ: boolean, mood: RoomMood, layout: Rng, k: number): { ch: string; x: number; z: number }[] {
  const RW = t.rows[0].length, RD = t.rows.length;
  const x1 = x0 + RW - 1, z1 = z0 + RD - 1, y1 = y0 + ROOM_H - 1;
  const height = t.height ?? ROOM_H;
  const frozen = !!level(k).frozen;
  const markers: { ch: string; x: number; z: number }[] = [];
  fillBox(w, x0 - 2, y0 - 2, z0 - 2, x1 + 2, y0 + height + 1, z1 + 2, MAT.brick);
  fillBox(w, x0, y0, z0, x1, y1, z1, AIR);
  for (let row = 0; row < RD; row++) for (let col = 0; col < RW; col++) {
    const ch = cellAt(t, col, row, flipX, flipZ);
    const x = x0 + col, z = z0 + row;
    // the height above ROOM_H, shaped into a vault or a dome
    const top = y1 + ceilingRise(t.ceiling ?? 'flat', height - ROOM_H, col, row, RW, RD);
    for (let y = y1 + 1; y <= top; y++) w.writeBlock(w.idx(x, y, z), AIR);
    const s = CELL_STACK[ch];
    if (s) {
      const m = mood === 'reinforced' ? hardened(zoned(s.m, k)) : zoned(s.m, k);
      // '#' reaches the ceiling (whatever its height); 'X' stops two blocks under it
      const n = ch === '#' ? top - y0 + 1 : ch === 'X' ? top - y0 - 1 : s.h;
      for (let h = 0; h < n; h++) w.writeBlock(w.idx(x, y0 + h, z), m);
      // a plug's wall goes on above its dirt
      const plug = CELL_PLUG[ch];
      if (plug) for (let h = s.h; h < top - y0 + 1 - plug.under; h++) w.writeBlock(w.idx(x, y0 + h, z), mood === 'reinforced' ? hardened(plug.m) : plug.m);
    }
    const arch = CELL_ARCH[ch];
    if (arch) for (let h = ARCH_H; h < top - y0 + 1 - arch.under; h++) w.writeBlock(w.idx(x, y0 + h, z), mood === 'reinforced' ? hardened(arch.m) : arch.m);
    const el = CELL_ELEMENT[ch];
    if (el) carveElement(w, x, y0, z, el, frozen);
    for (const layer of t.layers ?? []) {
      const lc = cellAt({ ...t, rows: layer.rows }, col, row, flipX, flipZ), ly = y0 + layer.y;
      const ls = CELL_STACK[lc];
      if (ls) w.writeBlock(w.idx(x, ly, z), mood === 'reinforced' ? hardened(zoned(ls.m, k)) : zoned(ls.m, k));
      else if (lc === 'f') w.elem[w.idx(x, ly, z)] = elemByteOf(EL_FIRE);
      else if (lc === 'w' && frozen) w.writeBlock(w.idx(x, ly, z), MAT.ice);
      else if (lc === 'w') w.elem[w.idx(x, ly, z)] = elemByteOf(EL_WATER);
    }
    if (DECOR_CHARS.has(ch)) {
      // decor slot: rolled in row order from the room's own layout fork
      const key = DECOR_SLOTS[mood][ch as '?' | '~' | '!'].roll(layout, { floor: k });
      if (key) w.writeBlock(w.idx(x, y0, z), zoned(MAT[key], k));
    }
    if ('PTKH'.includes(ch)) markers.push({ ch, x, z });
  }
  return markers;
}

/** Is (x, z) on the room's open floor plan (inside its box and not rock)? */
export function inRoomSpace(rm: RoomInfo, x: number, z: number): boolean {
  const c = Math.floor(x) - rm.x0, r = Math.floor(z) - rm.z0;
  return c >= 0 && r >= 0 && c < rm.w && r < rm.d && rm.open[c + r * rm.w] === 1;
}

const PATCH_SEED = 0x7a0c;

interface RoomLook {
  wall: number; floor: number; trim: number; base: number; ceiling: number; pillar: number;
  post?: { material: number; every: number };
  patch?: { material: number; share: number };
}

function roomLook(lv: LevelDef, a: Ambience | undefined): RoomLook {
  const from = a ?? lv.palette, wall = MAT[from.wall];
  return {
    wall, floor: MAT[from.floor], trim: MAT[from.trim],
    base: a?.base ? MAT[a.base] : wall, ceiling: a?.ceiling ? MAT[a.ceiling] : wall, pillar: a?.pillar ? MAT[a.pillar] : wall,
    ...(a?.post ? { post: { material: MAT[a.post.material], every: a.post.every } } : {}),
    ...(a?.patch ? { patch: { material: MAT[a.patch.material], share: a.patch.share } } : {}),
  };
}

const shellOf = (l: RoomLook) => [l.wall, l.floor, l.base, l.ceiling, l.post?.material, l.patch?.material].filter((m): m is number => m !== undefined);

/** The shell of a room (its two-block walls, floor and ceiling) turned from its palette into obsidian. */
function hardenShell(w: VoxelWorld, rm: RoomInfo, shell: number[]) {
  const x1 = rm.x0 + rm.w - 1, z1 = rm.z0 + rm.d - 1, top = rm.y0 + rm.height - 1;
  for (let z = rm.z0 - 2; z <= z1 + 2; z++) for (let y = rm.y0 - 2; y <= top + 2; y++) for (let x = rm.x0 - 2; x <= x1 + 2; x++) {
    if (x >= rm.x0 && x <= x1 && z >= rm.z0 && z <= z1 && y >= rm.y0 && y <= top) continue;
    if (!w.inside(x, y, z)) continue;
    const i = w.idx(x, y, z);
    if (shell.includes(w.generatedAt(i))) w.writeBlock(i, MAT.obsidian);
  }
}

/** The cells of floor k's band that hold root bark before the floor is carved. */
function rootsInBand(w: VoxelWorld, k: number): number[] {
  const [y0, y1] = bandRows(k), cells: number[] = [];
  for (let y = y0; y <= y1; y++) for (let z = 0; z < w.sz; z++) {
    const from = w.idx(0, y, z);
    for (let i = from, end = from + w.sx; i < end; i++) if (w.generatedAt(i) === MAT.rootbark) cells.push(i);
  }
  return cells;
}

/** Of a room's floor tiles, at most this share may be blocked by roots at body height (issue #579, owner ruling). */
export const ROOT_ROOM_SHARE = 0.5;
/** Rows of clear air over the floor where a root may hang only if it may block the tile (a jump stays free). */
const ROOT_HEADROOM = 3;
/** Tiles in front of each door position, as wide as the door, that roots never block (sotano-levels §4: three). */
const ROOT_DOOR_CLEAR = 3;

function keepsFooting(w: VoxelWorld, rm: FootingRoom): (x: number, y: number, z: number, m: number, wide?: number) => boolean {
  let before: Set<number> | undefined;
  return (x, y, z, m, wide = 1) => {
    if (wide === 1 && y === rm.y0 && plainAround(w, rm, x, z)) return true;
    before ??= cutOff(w, rm);
    const cells = Array.from({ length: wide }, (_, n) => w.idx(x + n, y, z)).map(i => ({ i, was: w.generatedAt(i), elem: w.elem[i] }));
    for (const { i } of cells) w.writeBlock(i, m);
    const ok = opensNone(before, cutOff(w, rm));
    for (const { i, was, elem } of cells) { w.writeBlock(i, was); w.elem[i] = elem; }
    return ok;
  };
}

const CHEST_TRIES = 6;

function pickWhere<T>(rng: Rng, from: readonly T[], ok: (t: T) => boolean): T {
  let left = from;
  for (let n = 0; n < CHEST_TRIES && left.length; n++) {
    const t = rng.pick(left);
    if (ok(t)) return t;
    left = left.filter(q => q !== t);
  }
  return left.length ? left[0] : from[0];
}

/**
 * The tree's roots break into the rooms they cross (issue #579). The carving emptied every room; here the root bark
 * the rock held (`roots`, taken before carving) grows back into the air of the given rooms. The roots are the seed's
 * own, the same whatever the rooms; the rooms stay playable:
 * - a root above head height (`ROOT_HEADROOM` blocks over the floor, or over what stands on it, and up) always comes
 *   back: it hangs from the ceiling;
 * - a tile the root blocks becomes a whole column of root bark from the floor to the ceiling, so it leaves no stub to
 *   climb on and fall from (allies and projections walk round it);
 * - the centres of the home cell and of the whole room, where projections appear, stay open to the ceiling;
 * - below head height, a tile is blocked only off the three tiles in front of each of the home cell's four door
 *   positions, with a door or not (`ROOT_DOOR_CLEAR`; the tree's staircase lands on one without a door), and the
 *   tiles round anything laid on the
 *   floor (`keep`: chests, pedestals, keys, the hole), whose own tile is open to the ceiling;
 * - no more than `ROOT_ROOM_SHARE` of the room's walkable tiles is blocked, and a tile is never blocked if that would
 *   cut off any walkable tile from the doorways. A root refused at body height still hangs down to head height, as if
 *   cut back to clear the way.
 * Tiles are tried in a seed-free order hashed from their position, so the result depends on the roots and the room
 * only. Returns the rooms that changed.
 */
function rootsThroughRooms(w: VoxelWorld, rooms: readonly RoomInfo[], doors: readonly DoorSpec[], keep: readonly [number, number][], roots: readonly number[], ways: ReadonlyMap<number, readonly [number, number, number][]>): RoomInfo[] {
  const touched: RoomInfo[] = [];
  const plane = w.sx * w.sy;
  for (const rm of rooms) {
    const { x0, z0, y0, w: RW, d: RD, height } = rm, top = y0 + height + 1;
    const inRoom = (x: number, z: number) => x >= x0 && z >= z0 && x < x0 + RW && z < z0 + RD && !!rm.open[x - x0 + (z - z0) * RW];
    // the root cells now air inside the room, by tile
    const byTile = new Map<number, number[]>();
    for (const i of roots) {
      const x = i % w.sx, y = Math.floor(i / w.sx) % w.sy, z = Math.floor(i / plane);
      if (y < y0 || y > top || !inRoom(x, z) || w.generatedAt(i) !== AIR || w.elem[i]) continue;
      const t = x - x0 + (z - z0) * RW;
      (byTile.get(t) ?? byTile.set(t, []).get(t)!).push(i);
    }
    if (!byTile.size) continue;
    touched.push(rm);
    const clearAt = (x: number, z: number) => w.genGet(x, y0, z) === AIR && w.genGet(x, y0 + 1, z) === AIR;
    const walk = new Uint8Array(RW * RD), guard = new Uint8Array(RW * RD), blocked = new Uint8Array(RW * RD);
    let walkable = 0;
    for (let r = 0; r < RD; r++) for (let c = 0; c < RW; c++) if (inRoom(x0 + c, z0 + r) && clearAt(x0 + c, z0 + r)) { walk[c + r * RW] = 1; walkable++; }
    const guardBox = (gx0: number, gz0: number, gx1: number, gz1: number) => {
      for (let z = Math.max(z0, gz0); z <= Math.min(z0 + RD - 1, gz1); z++) for (let x = Math.max(x0, gx0); x <= Math.min(x0 + RW - 1, gx1); x++) guard[x - x0 + (z - z0) * RW] = 1;
    };
    const seeds: number[] = [];
    // every door position of the home cell, with a door or not: the tree's staircase lands on one without a door
    const { hx, hz } = rm;
    const gaps: [number, number, number, number][] = [
      [hx + ROOM_W, hz + 2, hx + ROOM_W + 1, hz + 4], [hx - 2, hz + 2, hx - 1, hz + 4],
      [hx + 5, hz + ROOM_D, hx + 7, hz + ROOM_D + 1], [hx + 5, hz - 2, hx + 7, hz - 1],
      ...doors.filter(d => d.rooms.includes(rm.id)).map((d): [number, number, number, number] => [d.x0, d.z0, d.x1, d.z1]),
    ];
    for (const [gx0, gz0, gx1, gz1] of gaps) {
      // a gap two blocks thick in x sits in an east or west wall: its tiles in front run along x, as wide as the gap
      const acrossX = gx1 - gx0 === 1;
      if (acrossX) guardBox(gx0 - ROOT_DOOR_CLEAR, gz0, gx1 + ROOT_DOOR_CLEAR, gz1);
      else guardBox(gx0, gz0 - ROOT_DOOR_CLEAR, gx1, gz1 + ROOT_DOOR_CLEAR);
      for (let z = gz0 - 1; z <= gz1 + 1; z++) for (let x = gx0 - 1; x <= gx1 + 1; x++) if (inRoom(x, z) && walk[x - x0 + (z - z0) * RW]) seeds.push(x - x0 + (z - z0) * RW);
    }
    // the centres of the home cell and of the whole room stay open to the ceiling: projections appear there
    const clear = new Uint8Array(RW * RD);
    for (const [cx, cz] of [[hx + 6, hz + 3], [x0 + (RW >> 1), z0 + (RD >> 1)]])
      for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) if (inRoom(x, z)) clear[x - x0 + (z - z0) * RW] = guard[x - x0 + (z - z0) * RW] = 1;
    // what lies on the floor keeps its tiles round it free, and nothing hangs over it (a practice floats there)
    for (const [x, z] of keep) {
      guardBox(x - 1, z - 1, x + 1, z + 1);
      if (inRoom(x, z)) clear[x - x0 + (z - z0) * RW] = 1;
    }
    for (const [x, z, h] of ways.get(rm.id) ?? []) {
      guard[x - x0 + (z - z0) * RW] = 1;
      if (h > 0) clear[x - x0 + (z - z0) * RW] = 1;
    }
    // walkable tiles the doorways reach, with the tiles blocked so far left out
    const reach = () => {
      const seen = new Uint8Array(RW * RD), queue = seeds.filter(t => !blocked[t]);
      for (const t of queue) seen[t] = 1;
      for (let h = 0; h < queue.length; h++) {
        const t = queue[h], c = t % RW, r = (t - c) / RW;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c + dc, nr = r + dr, n = nc + nr * RW;
          if (nc < 0 || nr < 0 || nc >= RW || nr >= RD || seen[n] || !walk[n] || blocked[n]) continue;
          seen[n] = 1; queue.push(n);
        }
      }
      return queue.length;
    };
    const before = cutOff(w, rm), grown: number[][] = [];
    const grow = (cells: number[]) => { for (const i of cells) w.writeBlock(i, MAT.rootbark); grown.push(cells); };
    let reachable = reach(), budget = Math.floor(walkable * ROOT_ROOM_SHARE);
    const order = (t: number) => hash3(rm.id, t % RW + x0, y0, Math.floor(t / RW) + z0) >>> 0;
    const tiles = [...byTile.keys()].sort((a, b) => order(a) - order(b) || a - b);
    for (const t of tiles) {
      if (clear[t]) continue;
      const cells = byTile.get(t)!, x = x0 + t % RW, z = z0 + Math.floor(t / RW);
      const low = cells.some(i => Math.floor(i / w.sx) % w.sy < y0 + ROOT_HEADROOM);
      // a tile with water, lava or a flame in its column (a pool dug into the floor too) is never filled
      let wet = false;
      for (let y = y0 - MAX_PIT; y < y0 + height && !wet; y++) wet = w.inside(x, y, z) && !!w.elem[w.idx(x, y, z)];
      let full = low && walk[t] && !guard[t] && !wet && budget > 0;
      if (full) {
        blocked[t] = 1;
        const now = reach();
        if (now === reachable - 1 || (!seeds.length && now === 0)) { reachable = now; budget--; }
        else { blocked[t] = 0; full = false; }
      }
      if (full) {
        // a blocked tile is a whole column of root, floor to ceiling: no stub left low enough to stand on and fall from
        const column: number[] = [];
        for (let y = y0; w.inside(x, y, z) && w.genGet(x, y, z) === AIR; y++) column.push(w.idx(x, y, z));
        grow(column);
        continue;
      }
      // what stands on this tile (a crate, a step) keeps its headroom too
      let ground = y0;
      while (ground < y0 + ROOT_HEADROOM && w.genGet(x, ground, z) !== AIR) ground++;
      grow(cells.filter(i => Math.floor(i / w.sx) % w.sy >= ground + ROOT_HEADROOM));
    }
    const settle = (some: number[][]): void => {
      for (const cells of some) for (const i of cells) w.writeBlock(i, MAT.rootbark);
      if (opensNone(before, cutOff(w, rm))) return;
      for (const cells of some) for (const i of cells) w.writeBlock(i, AIR);
      if (some.length < 2) {
        const hung = some[0].filter(i => Math.floor(i / w.sx) % w.sy >= y0 + ROOT_HEADROOM);
        if (hung.length && hung.length < some[0].length) settle([hung]);
        return;
      }
      const half = some.length >> 1;
      settle(some.slice(0, half));
      settle(some.slice(half));
    };
    for (const cells of grown) for (const i of cells) w.writeBlock(i, AIR);
    settle(grown);
  }
  return touched;
}

/** Ground tiles (col, row, after flips) where a chest or a key may lie: plain floor with clear air above,
 *  away from the home cell's door approaches, the centre where projections materialise, and the markers. */
export function freeSpots(t: RoomTemplate, flipX: boolean, flipZ: boolean): [number, number][] {
  const spots: [number, number][] = [];
  const [W, D] = templateDims(t), [oc, or] = homeAt(t, flipX, flipZ);
  const ground = (c: number, r: number) => cellAt(t, c, r, flipX, flipZ);
  for (let row = 0; row < D; row++) for (let col = 0; col < W; col++) {
    if (ground(col, row) !== '.') continue;
    const hc = col - oc, hr = row - or;
    const inHome = hc >= 0 && hr >= 0 && hc < ROOM_W && hr < ROOM_D;
    const approach = inHome && ((hr >= 2 && hr <= 4 && (hc <= 2 || hc >= ROOM_W - 3)) || (hc >= 5 && hc <= 7 && (hr <= 2 || hr >= ROOM_D - 3)));
    if (approach || (Math.abs(hc - 6) <= 1 && Math.abs(hr - 3) <= 1)) continue;
    let ok = true;
    for (let dz = -1; dz <= 1 && ok; dz++) for (let dx = -1; dx <= 1 && ok; dx++) {
      const c = col + dx, r = row + dz;
      if (c >= 0 && r >= 0 && c < W && r < D && 'PTKH'.includes(ground(c, r))) ok = false;
    }
    if (t.nooks?.some(([c, r]) => (flipX ? W - 1 - c : c) === col && (flipZ ? D - 1 - r : r) === row)) ok = false;
    for (const layer of t.layers ?? []) if (ok && cellAt({ ...t, rows: layer.rows }, col, row, flipX, flipZ) !== '.') ok = false;
    if (ok) spots.push([col, row]);
  }
  return spots;
}

/**
 * One free tile of a lesson room, drawn from the rooms in `rooms` that still have one (`rng.pick` on the rooms,
 * then on that room's tiles), and taken out of `free` so no other thing lies on it. Null when none is left.
 */
function takeFree(rng: Rng, free: Map<number, [number, number][]>, rooms: readonly number[]): { room: number; x: number; z: number } | null {
  const open = rooms.filter(id => (free.get(id)?.length ?? 0) > 0);
  if (!open.length) return null;
  const room = rng.pick(open), list = free.get(room)!;
  const [x, z] = rng.pick(list);
  list.splice(list.findIndex(([sx, sz]) => sx === x && sz === z), 1);
  return { room, x, z };
}

/** The grid cells a template takes when its home cell is `pr`'s, with these flips. */
export function spaceCells(t: RoomTemplate, pr: PlanRoom, flipX: boolean, flipZ: boolean): [number, number][] {
  const [sx, sz] = t.size ?? [1, 1], [hx, hz] = t.home ?? [0, 0];
  const ex = flipX ? sx - 1 - hx : hx, ez = flipZ ? sz - 1 - hz : hz;
  const cells: [number, number][] = [];
  for (let dz = 0; dz < sz; dz++) for (let dx = 0; dx < sx; dx++) cells.push([pr.gx - ex + dx, pr.gz - ez + dz]);
  return cells;
}

/** The flips with which a template's space fits around `pr`: every cell but its home allotted to it. */
function flipsThatFit(t: RoomTemplate, pr: PlanRoom, allot: Int16Array, gw: number, gh: number, mirror: boolean): [boolean, boolean][] {
  const all: [boolean, boolean][] = mirror ? [[false, false], [true, false], [false, true], [true, true]] : [[false, false]];
  return all.filter(([fx, fz]) => spaceCells(t, pr, fx, fz).every(([x, z]) =>
    (x === pr.gx && z === pr.gz) || (x >= 0 && z >= 0 && x < gw && z < gh && allot[x + z * gw] === pr.id)));
}

/**
 * Which room may spread into each empty cell of a floor (docs/architecture/LEVELS.md §10.1), from the
 * plan and the floor's `space` fork only: a preset footprint takes its cells; then every empty cell
 * beside a room goes to one of them; then every empty cell beside a cell given away goes to that
 * room too (so a room can grow two cells long, or round a corner). Rooms only take what fits them.
 */
export function allotSpace(plan: FloorPlan, rng: Rng, claim?: number, block = false): Int16Array {
  const { w, h } = plan;
  const own = new Int16Array(plan.grid);
  for (const r of plan.rooms) if (r.size) {
    const [sx, sz] = r.size;
    for (let dz = 0; dz < sz; dz++) for (let dx = 0; dx < sx; dx++) {
      const x = r.gx + dx - (r.home?.[0] ?? 0), z = r.gz + dz - (r.home?.[1] ?? 0);
      if (x < w && z < h && own[x + z * w] === -1) own[x + z * w] = r.id;
    }
  }
  // the boss room (`claim`) takes the empty cells east and west of it before anyone else, so a
  // large boss room always fits (a preset footprint has its cells already)
  const claimed = claim === undefined ? undefined : plan.rooms[claim];
  if (claimed && !claimed.size) for (const dx of [-1, 1]) {
    const x = claimed.gx + dx, z = claimed.gz;
    if (x >= 0 && x < w && own[x + z * w] === -1) own[x + z * w] = claimed.id;
  }
  // a floor whose boss fights in four cells (`bossBlock`, the Shadow's arena) also claims the cells north or south of
  // them that close an empty 2×2 block round the boss room; no draw, so the rest of the allotment keeps its order
  if (claimed && !claimed.size && block) {
    const mine = (x: number, z: number) => x >= 0 && z >= 0 && x < w && z < h && plan.grid[x + z * w] === -1 && (own[x + z * w] === -1 || own[x + z * w] === claimed.id);
    for (const dz of [-1, 1]) for (const dx of [-1, 1]) {
      const cells: [number, number][] = [[claimed.gx + dx, claimed.gz], [claimed.gx, claimed.gz + dz], [claimed.gx + dx, claimed.gz + dz]];
      if (cells.every(([x, z]) => mine(x, z))) for (const [x, z] of cells) own[x + z * w] = claimed.id;
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    const was = new Int16Array(own);
    for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
      if (was[x + z * w] !== -1) continue;
      const by = new Set<number>();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const o = was[nx + nz * w], home = plan.grid[nx + nz * w] >= 0;
        if (o >= 0 && (pass === 0 ? home : !home)) by.add(o);
      }
      if (by.size) own[x + z * w] = [...by][rng.int(0, by.size - 1)];
    }
  }
  return own;
}

export function holeContains(hole: NonNullable<FloorResult['hole']>, x: number, z: number) {
  const dx = Math.floor(x) - hole.x, dz = Math.floor(z) - hole.z;
  if (dx < 0 || dz < 0 || dx >= hole.size || dz >= hole.size) return false;
  const radius = hole.size / 2;
  return hole.shape !== 'circle' || (dx + 0.5 - radius) ** 2 + (dz + 0.5 - radius) ** 2 <= radius ** 2;
}

/** Opens the shaft (2×2, 3×3 in new Roots layouts, or 4×4 for the great pit) down into the start room below. */
export function openHole(w: VoxelWorld, hole: NonNullable<FloorResult['hole']>) {
  for (let dz = 0; dz < hole.size; dz++) for (let dx = 0; dx < hole.size; dx++) {
    if (!holeContains(hole, hole.x + dx, hole.z + dz)) continue;
    // Two shallow stone steps narrow the mouth to the seven-block depth of the receiving room.
    const inset = hole.shape === 'circle' ? Math.max(0, Math.abs(dz - Math.floor(hole.size / 2)) - 3) : 0;
    for (let y = hole.yBottom + inset; y <= hole.yTop; y++) w.set(hole.x + dx, y, hole.z + dz, AIR);
  }
}

/** Drains the arena and seals breaches into the sea before opening the final way down. */
export function openShadowExit(w: VoxelWorld, hole: NonNullable<FloorResult['hole']>, arena: RoomInfo,
  silence: NonNullable<FloorResult['silence']>): [number, number, number][] {
  const rim: [number, number, number][] = [];
  const inShaft = (x: number, z: number) => x >= hole.x && x < hole.x + hole.size && z >= hole.z && z < hole.z + hole.size;
  const drain = (x: number, y: number, z: number) => {
    if (elemKind(w.elemAt(x, y, z)) === EL_LAVA) { w.setElemByte(x, y, z, 0); }
  };
  for (let z = silence.z0 - 1; z <= silence.z1 + 1; z++) {
    for (let x = silence.x0 - 1; x <= silence.x1 + 1; x++) {
      const wall = x < silence.x0 || x > silence.x1 || z < silence.z0 || z > silence.z1;
      for (let y = silence.y0; y <= silence.y1 + 1; y++) {
        if ((wall || (y === silence.y1 + 1 && !inShaft(x, z))) && w.get(x, y, z) === AIR) {
          w.set(x, y, z, MAT.obsidian);
        }
        if (!wall) { drain(x, y, z); }
      }
    }
  }
  for (let dz = 0; dz < arena.d; dz++) {
    for (let dx = 0; dx < arena.w; dx++) {
      const x = arena.x0 + dx, z = arena.z0 + dz;
      for (let y = hole.yTop - 1; y < arena.y0 + arena.height; y++) { drain(x, y, z); }
      if (!arena.open[dx + dz * arena.w]) { continue; }
      if (inShaft(x, z)) {
        for (let y = arena.y0; y < arena.y0 + 2; y++) {
          if (w.get(x, y, z) === MAT.crate) { w.set(x, y, z, AIR); }
        }
        continue;
      }
      for (let y = hole.yTop - 1; y <= hole.yTop; y++) {
        if (w.get(x, y, z) === AIR) { w.set(x, y, z, MAT.obsidian); }
      }
      const beside = inShaft(x + 1, z) || inShaft(x - 1, z) || inShaft(x, z + 1) || inShaft(x, z - 1);
      if (beside && w.get(x, arena.y0, z) === AIR && w.get(x, arena.y0 + 1, z) === AIR) {
        w.set(x, hole.yTop, z, MAT.goldframe);
        rim.push([x + 0.5, arena.y0, z + 0.5]);
      }
    }
  }
  openHole(w, hole);
  return rim;
}

/** Interior size in blocks of a footprint of [cells east, cells south]: the walls between its
 *  cells become floor too (13 + 2 + 13 = 28, 43 for three; 7 + 2 + 7 = 16, 25 for three). */
export function roomDims([sx, sz]: [number, number]): [number, number] {
  return [ROOM_W * sx + 2 * (sx - 1), ROOM_D * sz + 2 * (sz - 1)];
}

function markRoomDirty(w: VoxelWorld, rm: RoomInfo) {
  for (let x = rm.x0 - 2; x <= rm.x0 + rm.w + 2; x += 8)
    for (let z = rm.z0 - 2; z <= rm.z0 + rm.d + 2; z += 8)
      for (let y = rm.y0 - 4; y <= rm.y0 + rm.height + 2; y += 4) if (w.inside(x, y, z)) { w.markDirty(x, y, z); w.markElemDirty(x, y, z); }
}

/** Extra blocks of air above ROOM_H at a tile, for a ceiling of `rise` extra blocks (`ceilingAt`). */
export const ceilingRise = ceilingAt;

const EL_ID = { water: EL_WATER, lava: EL_LAVA, fire: EL_FIRE } as const;
const elemByteOf = (kind: number) => (kind << 6) | SOURCE;

/** A pool (dug `depth` blocks into the floor and filled with a source), a dry dip, or an eternal
 *  flame on the floor. Pools 2 deep get a brick lining under them. */
function carveElement(w: VoxelWorld, x: number, y0: number, z: number, el: { el: 'water' | 'lava' | 'fire' | null; depth: number; ice?: boolean }, frozen = false, lining: number = MAT.brick) {
  for (let d = 1; d <= el.depth; d++) {
    const i = w.idx(x, y0 - d, z);
    // the ninth circle is frozen: its pools are ice (solid, slippery, breakable), never water
    // (only its surface: the water stays liquid under the ice, review levels L4–L6 point 9)
    if ((frozen || el.ice) && el.el === 'water' && d === 1) { w.writeBlock(i, MAT.ice); w.elem[i] = 0; continue; }
    w.writeBlock(i, AIR);
    w.elem[i] = el.el && el.el !== 'fire' ? elemByteOf(EL_ID[el.el]) : 0;
  }
  if (el.ice && !el.depth) w.writeBlock(w.idx(x, y0 - 1, z), MAT.ice);
  if (el.depth >= 2) w.writeBlock(w.idx(x, y0 - el.depth - 1, z), lining);
  if (el.depth >= 3) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const i = w.idx(x + dx, y0 - el.depth, z + dz);
    if (elemKind(w.elem[i]) === EL_LAVA) w.writeBlock(i, lining);
  }
  if (el.el === 'fire') w.elem[w.idx(x, y0, z)] = elemByteOf(EL_FIRE);
}

const LAVA_ROWS = [-5, -4];
const LAVA_SHEET_ROW = -5;
const LAVA_PATCH = 4;
const LAVA_CLEAR = 2;

function carveLavaBelow(w: VoxelWorld, rng: Rng, y0: number, lava: NonNullable<LevelDef['lava']>, hole: NonNullable<FloorResult['hole']>) {
  const nearShaft = (x: number, z: number) =>
    x >= hole.x - LAVA_CLEAR && x < hole.x + hole.size + LAVA_CLEAR && z >= hole.z - LAVA_CLEAR && z < hole.z + hole.size + LAVA_CLEAR;
  const put = (x: number, y: number, z: number) => {
    if (x < 1 || z < 1 || x > w.sx - 2 || z > w.sz - 2 || w.genGet(x, y, z) === AIR || w.genGet(x, y, z) === MAT.bedrock || (w.genGet(x, y + 1, z) === AIR && w.elem[w.idx(x, y + 1, z)] !== elemByteOf(EL_LAVA)) || nearShaft(x, z)) return;
    const i = w.idx(x, y, z);
    w.writeBlock(i, AIR);
    w.elem[i] = elemByteOf(EL_LAVA);
    w.markDirty(x, y, z);
  };
  for (let z0 = 1; z0 < w.sz - 1; z0 += LAVA_PATCH) for (let x0 = 1; x0 < w.sx - 1; x0 += LAVA_PATCH) {
    if (rng.next() >= lava.layer) continue;
    for (let z = z0; z < Math.min(z0 + LAVA_PATCH, w.sz - 1); z++) for (let x = x0; x < Math.min(x0 + LAVA_PATCH, w.sx - 1); x++) put(x, y0 + LAVA_SHEET_ROW, z);
  }
  for (let n = 0; n < lava.pockets; n++) {
    const cx = rng.int(1, w.sx - 2), cz = rng.int(1, w.sz - 2), r = lava.reach;
    for (const dy of LAVA_ROWS) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dz * dz <= r * r) put(cx + dx, y0 + dy, cz + dz);
    }
  }
}

/** How many grid cells a template's space takes (1 for a one-cell room). */
export const templateCells = (t: RoomTemplate) => (t.size ?? [1, 1])[0] * (t.size ?? [1, 1])[1];

/** `own`: only the templates made for this floor (the tutorial uses its own rooms throughout).
 *  `size`: a footprint decided with the plan (the great pit's crown); only templates of that size fit it.
 *  `fits`: does a template's space fit around the room? Templates bigger than a cell weigh `big` times more.
 *  `large`: only templates of two cells or more (a boss room on floor 0 and below); none fitting is an error. */
export function pickTemplate(templates: readonly RoomTemplate[], type: RoomType, floor: number, rng: Rng, size: [number, number] | undefined, fits: (t: RoomTemplate) => boolean, big = 1, large = false, used?: ReadonlyMap<string, number>): RoomTemplate {
  const cells = templateCells;
  const sized = (t: RoomTemplate) => (size ? (t.size ?? [1, 1])[0] === size[0] && (t.size ?? [1, 1])[1] === size[1] : true);
  const ofType = templates.filter(t => t.types.includes(type) && sized(t) && (!large || cells(t) > 1));
  const allowed = ofType.filter(t => onFloor(t, floor));
  // a floor with no template of its own for this type borrows any (never a missing room)
  const pool = allowed.length ? allowed : ofType, fitting = pool.filter(fits);
  const options = fitting.length ? fitting : large ? [] : ofType.filter(t => cells(t) === 1);
  if (!options.length) throw new Error(large ? `no large ${type} room fits on floor ${floor}` : `no room template for type "${type}"`);
  const plain = (t: RoomTemplate) => (t.weight ?? 1) * (cells(t) > 1 ? big : 1) * (isOwnRoom(t.id) ? OWN_LEAN : 1);
  const times = (t: RoomTemplate) => used?.get(familyOf(t)) ?? 0;
  const least = Math.min(...options.map(times));
  const weight = (t: RoomTemplate) => (times(t) === least ? plain(t) : 0);
  const total = options.reduce((s, t) => s + weight(t), 0);
  let r = rng.next() * total;
  for (const t of options) { r -= weight(t); if (r <= 0 && weight(t) > 0) return t; }
  return options.filter(t => weight(t) > 0).at(-1)!;
}

/** A room's ore is the ore of its floor's zone (levels.ts ZONES): iron on the roots and Zone I, lead at the bottom. */
export function zoned(m: number, floor: number): number {
  return m === MAT.ore ? MAT[level(floor).ore] : m;
}

/** "reinforced" rooms: soft obstacles become harder materials (interior only). */
function hardened(m: number): number {
  for (const [from, to] of Object.entries(REINFORCE)) if (m === MAT[from]) return MAT[to];
  return m;
}

/**
 * The whole column, once per run: harder rock the deeper you go, shaped by each floor's theme.
 * Two independent noise layers, each seeded from its own fork (never `seed + n`, which would
 * make nearby seeds share layers).
 */
function fillRock(w: VoxelWorld, layers: [number, number], themes: RockTheme[]) {
  const n = (x: number, y: number, z: number, layer: 0 | 1) => hash3(layers[layer], x, y, z);
  const rows = Array.from({ length: SURFACE_Y + 1 }, (_, y) => {
    const band = bandOf(y);
    if (y === 0 || y === SURFACE_Y || band === SURFACE || y <= 5) return { band, obs: 0, deep: 0, dirt: 0, ore: 0, oreMat: 0, root: 0, moss: 0 };
    const s = level(band).strata, t = themes[band], lv = level(band);
    const obs = s.obsidian + t.hard * 0.1, deep = obs + s.deep + t.hard * 0.4, dirt = deep + s.pockets + t.pockets * (1 - s.deep);
    return { band, obs, deep, dirt, ore: 1 - (s.ore + t.ore) / 2, oreMat: MAT[lv.ore], root: lv.garden.root, moss: 1 - lv.garden.moss };
  });
  // The box is written straight into the array: this is a fresh world, with no play-log or retired entries for a
  // generation write to forget, so `writeBlock` would only store the same value. The density hash is shared by each
  // pair of cells along x (they share x >> 1), which gives the same values as hashing every cell.
  const data = w.data;
  for (let z = 0; z < w.sz; z++) for (let y = 0; y <= SURFACE_Y; y++) {
    const r = rows[y], edgeRow = y < SURFACE_Y && (z === 0 || z === w.sz - 1);
    let i = w.idx(0, y, z);
    let v = 0;
    for (let x = 0; x < w.sx; x++, i++) {
      let m: number;
      if (y === 0) m = MAT.bedrock;
      else if (y === SURFACE_Y) m = MAT.grass;
      else if (r.band === SURFACE) m = MAT.dirt;
      else if (y <= 5) m = n(x >> 1, y >> 1, z >> 1, 0) < 0.12 ? MAT.obsidian : MAT.deepstone;
      else {
        if (!(x & 1)) v = n(x >> 1, y >> 1, z >> 1, 1);
        m = v < r.obs ? MAT.obsidian : v < r.deep ? MAT.deepstone : v < r.dirt ? MAT.dirt : MAT.stone;
        if (v > r.ore) m = r.oreMat;
        else {
          const g = n(x, y >> 1, z, 0);
          if (g < r.root) m = MAT.root;
          else if (g > r.moss) m = MAT.cavemoss;
        }
      }
      if (edgeRow || (y < SURFACE_Y && (x === 0 || x === w.sx - 1))) m = MAT.bedrock;
      data[i] = m;
    }
  }
  // only the surface is meshed now (the grass you see from the sky); floors are marked when they
  // are carved, and digging marks what it opens (review levels.md point 9)
  for (let x = 0; x < w.sx; x += 8) for (let z = 0; z < w.sz; z += 8) for (let y = SURFACE_Y - 2; y <= SURFACE_Y + 1; y++) w.markDirty(x, y, z);
}

/** The frame material of each kind of door (the game also chips its dust from this ramp). */
export const DOOR_FRAME: Record<DoorKind, number> = {
  normal: MAT.frame, treasure: MAT.goldframe, boss: MAT.bossframe, vault: MAT.goldframe,
  // a challenge room: the obsidian of old patterns, like the boss's (its own look is an art follow-up)
  challenge: MAT.bossframe,
};

/** Frame the doorway (one block around it, through the whole wall) and carve the opening. */
function carveDoorway(w: VoxelWorld, d: DoorSpec) {
  const f = DOOR_FRAME[d.kind];
  if (d.axis === 'x') fillBox(w, d.x0, d.y0, d.z0 - 1, d.x1, d.y1 + 1, d.z1 + 1, f);
  else fillBox(w, d.x0 - 1, d.y0, d.z0, d.x1 + 1, d.y1 + 1, d.z1, f);
  fillBox(w, d.x0, d.y0, d.z0, d.x1, d.y1, d.z1, AIR);
}

/** Build a room shell around underground roots while keeping the root blocks it meets. */
function fillShell(w: VoxelWorld, x: number, y0: number, z: number, y1: number, material: number) {
  for (let y = y0; y <= y1; y++) {
    if (!w.inside(x, y, z)) continue;
    const i = w.idx(x, y, z);
    const shell = w.generatedAt(i) === MAT.rootbark ? MAT.rootbark : material;
    w.writeBlock(i, shell);
    w.elem[i] = 0;
  }
}

/** Fills a box with a material; it also clears the element layer (a carved wall holds no water). */
function fillBox(w: VoxelWorld, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: number) {
  for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
    if (w.inside(x, y, z)) { const i = w.idx(x, y, z); w.writeBlock(i, m); w.elem[i] = 0; }
}
