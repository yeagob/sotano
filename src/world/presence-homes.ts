import { AIR, MAT } from '../content/materials';
import type { RoomPresence } from '../content/presences';
import type { LandmarkPoint, OuterLandmarkKey, OuterLandmarkPlan, OuterLandmarks, StationAnchor, Structure } from './outer-landmark';
import { overlapStructures, stationWidth } from './outer-landmark';

export type HomeOwner = RoomPresence;
export type HomePlace = OuterLandmarkKey | 'tree' | 'road';
export type HomePropKind =
  | 'soil' | 'sprout' | 'bush' | 'blossom'
  | 'vessels' | 'wheel' | 'shards'
  | 'tower' | 'tower-tall' | 'tower-fallen'
  | 'bookcase' | 'seat' | 'book'
  | 'chart' | 'wall-chart' | 'sight'
  | 'stool' | 'whorl'
  | 'bell-1' | 'bell-2' | 'bell-3'
  | 'open-door' | 'closed-door' | 'no-door'
  | 'real-door' | 'false-door' | 'false-door-small' | 'false-door-turned'
  | 'fire' | 'bundle' | 'marks';

export interface HomePoint extends LandmarkPoint { readonly name: string; readonly look: LandmarkPoint; readonly behindDoor?: true }
export interface HomeProp extends LandmarkPoint { readonly kind: HomePropKind; readonly fx: number; readonly fz: number }
export interface HomeArea {
  readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number; readonly d0: number; readonly d1: number;
}
export interface PresenceHome {
  readonly id: HomeOwner;
  readonly place: HomePlace;
  readonly at: LandmarkPoint;
  readonly area: HomeArea;
  readonly points: readonly HomePoint[];
  readonly props: readonly HomeProp[];
  readonly cells: ReadonlyMap<string, number>;
  readonly plant?: LandmarkPoint;
  readonly station?: StationAnchor;
  readonly door?: readonly LandmarkPoint[];
}
export interface HomeSite {
  readonly id: HomeOwner;
  readonly place: HomePlace;
  readonly at: { readonly x: number; readonly y: number; readonly z: number };
  readonly points: readonly { readonly name: string; readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly behindDoor?: true }[];
  readonly area: { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number; readonly z0: number; readonly z1: number };
  readonly plant?: { readonly x: number; readonly y: number; readonly z: number };
  readonly door?: readonly { readonly x: number; readonly y: number; readonly z: number }[];
}
export interface HomedLandmarks { readonly plans: OuterLandmarks; readonly homes: readonly PresenceHome[]; readonly camp?: Structure }
export interface HomeTerrain {
  readonly surfaceY: number;
  readonly biomes: { readonly homes: readonly PresenceHome[] };
}

export const homeCell = (x: number, d: number, z: number) => `${x},${d},${z}`;

class Site {
  readonly cells = new Map<string, number>();
  readonly points: HomePoint[] = [];
  readonly props: HomeProp[] = [];

  constructor(private readonly toX: (a: number, b: number) => number, private readonly toZ: (a: number, b: number) => number) {}

  cell(a: number, d: number, b: number): LandmarkPoint { return { x: this.toX(a, b), z: this.toZ(a, b), d }; }
  put(a: number, d: number, b: number, material: number) {
    const c = this.cell(a, d, b);
    this.cells.set(homeCell(c.x, c.d, c.z), material);
  }
  point(name: string, a: number, d: number, b: number, lookA: number, lookB: number, lookD = d) {
    this.points.push({ name, ...this.cell(a, d, b), look: this.cell(lookA, lookD, lookB) });
  }
  prop(kind: HomePropKind, a: number, d: number, b: number, faceA = 0, faceB = 1) {
    const here = this.cell(a, d, b), next = this.cell(a + faceA, d, b + faceB);
    this.props.push({ kind, ...here, fx: next.x - here.x, fz: next.z - here.z });
  }
  home(id: HomeOwner, place: HomePlace, at: LandmarkPoint, a: [number, number], d: [number, number], b: [number, number], plant?: LandmarkPoint): PresenceHome {
    const p = this.cell(a[0], d[0], b[0]), q = this.cell(a[1], d[1], b[1]);
    return {
      id, place, at, points: this.points, props: this.props, cells: this.cells, ...(plant ? { plant } : {}),
      area: { x0: Math.min(p.x, q.x), x1: Math.max(p.x, q.x), z0: Math.min(p.z, q.z), z1: Math.max(p.z, q.z), d0: d[0], d1: d[1] },
    };
  }
}

const direct = (x: number, z: number) => new Site(a => x + a, (_a, b) => z + b);
const mirrored = (x: number, z: number) => new Site(a => x - a, (_a, b) => z + b);

const NURSERY_DX = 9, NURSERY_DZ = -19, NURSERY_D = 25;

export function gardenerHome(cx: number, cz: number): PresenceHome {
  const s = direct(cx + NURSERY_DX, cz + NURSERY_DZ), d = NURSERY_D;
  for (let b = -5; b <= 5; b++) for (let a = -7; a <= 7; a++) {
    const oval = (a / 7) ** 2 + (b / 5) ** 2;
    if (oval > 1.05 || Math.hypot(a + NURSERY_DX, b + NURSERY_DZ) > 26) continue;
    s.put(a, d - 1, b, oval > 0.72 ? MAT.moss : MAT.grass);
    for (let k = 0; k < 8; k++) s.put(a, d + k, b, AIR);
  }
  const bed = (a: number, b: number) => { for (const k of [0, 1]) s.put(a + k, d, b, MAT.loam); };
  bed(-5, 2); bed(-5, -1); bed(-1, -3); bed(3, -1);
  s.prop('soil', -5, d, 2); s.prop('soil', -4, d, 2);
  s.prop('sprout', -5, d, -1); s.prop('sprout', -4, d, -1);
  s.put(-1, d + 1, -3, MAT.youngleaf); s.prop('bush', 0, d, -3);
  for (let k = 1; k <= 5; k++) s.put(3, d + k, -1, MAT.skywood);
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
    if ((!a && !b) || Math.abs(a) + Math.abs(b) > 3) continue;
    s.put(3 + a, d + 4, b - 1, MAT.leaves);
    if (Math.abs(a) + Math.abs(b) <= 2) s.put(3 + a, d + 5, b - 1, (a + b) % 2 ? MAT.leaves : MAT.youngleaf);
  }
  for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) s.put(3 + a, d + 6, b - 1, MAT.youngleaf);
  s.prop('blossom', 4, d, -1);
  s.point('bed-1', -4, d, 3, -4, 2);
  s.point('bed-2', -4, d, 0, -4, -1);
  s.point('bed-3', -1, d, -2, -1, -3);
  s.point('bed-4', 3, d, 1, 3, -1);
  return s.home('gardener', 'tree', s.cell(0, d, 1), [-6, 6], [d, d], [-4, 4], s.cell(-4, d + 1, 2));
}

const PORT_FEET = 3;

function menderHome(vx: number, vz: number): PresenceHome {
  const s = mirrored(vx + 10, vz + 12), d = PORT_FEET;
  for (const b of [-3, -2, -1]) s.put(-3, d, b, MAT.crate);
  for (const b of [-3, -2]) s.prop('vessels', -3, d, b, 1, 0);
  s.prop('shards', -3, d, -1, 1, 0);
  s.put(0, d, 3, MAT.palestone);
  s.prop('wheel', 0, d, 3, 0, -1);
  s.point('shelf', -1, d, -2, -3, -2);
  s.point('wheel', 0, d, 1, 0, 3);
  s.point('window', -1, d, 4, 0, 5, d + 1);
  return s.home('mender', 'port', s.cell(0, d, 0), [-2, 3], [d, d], [-4, 4]);
}

function childHome(vx: number, vz: number): PresenceHome {
  const s = mirrored(vx, vz), d = PORT_FEET;
  s.put(4, d, 2, MAT.wetbrick);
  s.prop('tower', 4, d, 2, 0, -1);
  s.put(0, d, 2, MAT.palestone);
  s.put(0, d + 1, 2, MAT.crate);
  s.prop('tower-tall', 0, d + 1, 2, 0, -1);
  s.prop('tower-fallen', -4, d - 1, 2, 0, -1);
  s.point('tower-1', 4, d, 0, 4, 2);
  s.point('tower-2', 0, d, 0, 0, 2);
  s.point('tower-3', -4, d, 0, -4, 2);
  s.point('sea', 6, d, -1, 6, -8);
  return s.home('child', 'port', s.cell(2, d, 0), [-7, 7], [d, d], [-2, 2]);
}

const deck = (c: number) => 6 - Math.min(15, Math.floor(c * 0.65));
const feet = (floor: number, u: number, w: number) => floor + deck(Math.max(Math.abs(u), Math.abs(w))) + 1;

function elderHome(tx: number, tz: number, floor: number): PresenceHome {
  const s = mirrored(tx, tz), f = (u: number, w: number) => feet(floor, u, w);
  const high = f(-6, 5);
  for (const u of [-6, -5]) {
    for (let k = 0; k < 3; k++) s.put(u, high + k, 5, MAT.log);
    s.prop('bookcase', u, high, 5, 0, 1);
  }
  s.put(-5, high, 6, MAT.crate);
  s.prop('seat', -5, high, 6, -1, 0);
  s.prop('book', -5, high, 6, -1, 0);
  s.point('seat', -6, f(-6, 7), 7, -5, 6);
  s.point('books', -6, f(-6, 6), 6, -6, 5);
  s.point('corner', -10, f(-10, 10), 10, -8, 8);
  return s.home('elder', 'mountain', s.cell(-8, f(-8, 7), 7), [-11, -5], [f(-11, 11), high], [5, 11]);
}

function cartographerHome(tx: number, tz: number, floor: number): PresenceHome {
  const s = mirrored(tx, tz), d = feet(floor, 26, 0);
  for (const u of [26, 27]) s.put(u, d, -3, MAT.crate);
  s.prop('chart', 26, d, -3, 0, 1);
  s.prop('wall-chart', 26, d + 1, -4, 0, 1);
  for (let k = 0; k < 3; k++) s.put(27, d + k, 3, MAT.palestone);
  for (let k = 0; k < 2; k++) s.put(26, d + k, 3, MAT.palestone);
  s.prop('sight', 27, d + 2, 3, 0, -1);
  s.prop('sight', 26, d + 1, 3, 0, -1);
  s.point('table', 26, d, -2, 26, -3);
  s.point('stones', 26, d, 1, 26, 3);
  return s.home('cartographer', 'mountain', s.cell(24, d, 0), [21, 27], [d, feet(floor, 21, 0)], [-3, 3]);
}

interface Chamber { readonly x: number; readonly z: number; readonly wall: readonly [number, number] }
const SIDES = [[0, -1], [-1, 0], [1, 0], [0, 1]] as const;

function claimed(plan: OuterLandmarkPlan): (x: number, z: number) => boolean {
  const taken: LandmarkPoint[] = [...plan.chests, ...(plan.reward ? [plan.reward] : []), plan.entrance];
  for (const s of plan.stations ?? []) for (let k = 0; k < stationWidth(s.kind); k++) taken.push({ x: s.x + k, z: s.z, d: s.d });
  return (x, z) => taken.some(t => Math.abs(t.x - x) <= 3 && Math.abs(t.z - z) <= 3);
}

function iceChamber(plan: OuterLandmarkPlan, x0: number, z0: number, d: number, col: number, row: number, west: boolean): Chamber | null {
  const busy = claimed(plan), solid = (x: number, y: number, z: number) => plan.structure.at(x, y, z, -20) > AIR;
  const found: { c: Chamber; far: number }[] = [];
  for (let j = 1; j < 8; j++) for (let i = west ? 0 : 5; i <= (west ? 3 : 8); i++) {
    const x = x0 + i * 6 + 3, z = z0 + j * 6 + 3;
    if (busy(x, z)) continue;
    const wall = SIDES.find(([dx, dz]) => [-2, 0, 2].every(k => [0, 1, 2].every(h =>
      solid(x + dx * 3 + dz * k, d + h, z + dz * 3 + dx * k))));
    if (wall) found.push({ c: { x, z, wall }, far: Math.hypot(i - col, j - row) });
  }
  found.sort((a, b) => a.far - b.far || a.c.z - b.c.z || a.c.x - b.c.x);
  return found[0]?.c ?? null;
}

function chamberSite({ x, z, wall: [wx, wz] }: Chamber): Site {
  return new Site((a, b) => x + wx * b - wz * a, (a, b) => z + wz * b + wx * a);
}

function listenerHome(plan: OuterLandmarkPlan, x0: number, z0: number): PresenceHome | null {
  const d = plan.entrance.d, chamber = iceChamber(plan, x0, z0, d, 3, 4, true);
  if (!chamber) return null;
  const s = chamberSite(chamber);
  for (const side of [-1, 1]) {
    s.put(side * 2, d, 2, MAT.palestone);
    s.prop('stool', side * 2, d, 2, -side, 0);
  }
  s.prop('whorl', 0, d + 1, 3, 0, -1);
  s.point('seat-1', -1, d, 2, 2, 2);
  s.point('seat-2', 1, d, 2, -2, 2);
  s.point('wall', 0, d, 2, 0, 3, d + 1);
  return s.home('listener', 'ice', s.cell(0, d, 0), [-2, 2], [d, d], [-2, 2]);
}

function echoHome(plan: OuterLandmarkPlan, x0: number, z0: number): PresenceHome | null {
  const d = plan.entrance.d, chamber = iceChamber(plan, x0, z0, d, 6, 2, false);
  if (!chamber) return null;
  const s = chamberSite(chamber);
  for (const [i, a] of [-2, 0, 2].entries()) {
    s.put(a, d, 2, [MAT.stone, MAT.stone, MAT.ice][i]);
    s.prop((['bell-1', 'bell-2', 'bell-3'] as const)[i], a, d, 2, 0, -1);
    s.point(['first', 'second', 'third'][i], i ? a : -1, d, i ? 0 : 2, a, 2);
  }
  return s.home('echo', 'ice', s.cell(0, d, -1), [-2, 2], [d, d], [-2, 2]);
}

const HALL_FEET = -5;

function boundaryHome(gate: LandmarkPoint, z0: number): PresenceHome {
  const s = direct(gate.x + 5, z0 + 2), d = HALL_FEET;
  for (let b = 0; b <= 6; b++) for (let a = -4; a <= 4; a++) for (let k = -1; k <= 4; k++) {
    const shell = k === -1 || k === 4 || Math.abs(a) === 4 || b === 0 || b === 6;
    const door = b === 0 && Math.abs(a) <= 1 && k >= 0 && k <= 2;
    s.put(a, d + k, b, door ? MAT.fencewood : !shell ? AIR : k === -1 ? (Math.abs(a) <= 1 ? MAT.flagstone : MAT.palestone) : MAT.palestone);
  }
  s.prop('closed-door', 0, d, 0, 0, -1);
  s.prop('open-door', 0, d, 0, 0, -1);
  s.prop('no-door', 0, d + 1, 6, 0, -1);
  s.point('threshold', 2, d, -1, 0, -1);
  s.point('look-out', -3, d, -1, -6, -2);
  const inside: HomePoint = { name: 'inside', ...s.cell(2, d, 3), look: s.cell(0, d, 6), behindDoor: true };
  const home = s.home('boundary', 'desert', s.cell(3, d, -1), [-5, 5], [d, d], [-4, 5]);
  const door = [0, 1, 2].flatMap(k => [-1, 0, 1].map(a => s.cell(a, d + k, 0)));
  return { ...home, points: [...home.points, inside], door };
}

const FALSE_DOORS = ['false-door', 'false-door-small', 'false-door-turned'] as const;

interface DoorSpot { readonly x: number; readonly z: number; readonly fx: number; readonly fz: number }

function doorsSeenTogether(cells: readonly { x: number; z: number }[], openings: readonly DoorSpot[], faces: readonly DoorSpot[], blocked: (x: number, z: number) => boolean) {
  let best = { score: -Infinity, real: openings[0], spread: faces.slice(0, 3) };
  for (const cell of cells) for (const [a, b] of [[1, 1], [0, 0], [3, 0], [0, 3], [3, 3]]) {
    const ex = cell.x + a + 0.5, ez = cell.z + b + 0.5;
    if (blocked(cell.x + a, cell.z + b)) continue;
    const sight = (w: DoorSpot) => {
      const mid = w.fx ? [0.5, 1] : [1, 0.5], x = w.x + mid[0] + w.fx * 0.7, z = w.z + mid[1] + w.fz * 0.7, dx = x - ex, dz = z - ez, far = Math.hypot(dx, dz);
      if (far < 2.5 || far > 14 || -(dx * w.fx + dz * w.fz) / far < 0.2) return null;
      for (let t = 0; t < far; t += 0.25) if (blocked(Math.floor(ex + dx * t / far), Math.floor(ez + dz * t / far))) return null;
      return { w, far, angle: Math.atan2(dz, dx) };
    };
    const false3 = faces.map(sight).filter(v => v !== null);
    for (const opening of openings) {
      const real = sight(opening);
      if (!real) continue;
      const turn = (angle: number) => Math.abs(Math.atan2(Math.sin(angle - real.angle), Math.cos(angle - real.angle)));
      const seen = false3.filter(v => turn(v.angle) < 0.75).sort((p, q) => p.far - q.far).slice(0, 3);
      const score = seen.length * 20 - real.far - seen.reduce((n, v) => n + v.far, 0) / 3;
      if (score > best.score) best = { score, real: opening, spread: [...seen.map(v => v.w), ...faces.filter(w => !seen.some(v => v.w === w))].slice(0, 3) };
    }
  }
  return best;
}

function tricksterHome(plan: OuterLandmarkPlan): PresenceHome | null {
  const chest = plan.chests.find(c => c.id === 'desert:gallery-1')!, d = chest.d;
  const solid = (x: number, y: number, z: number) => plan.structure.at(x, y, z, -20) > AIR;
  const s = direct(0, 0);
  const start = { x: chest.x - 1, z: chest.z - 1 }, seen = new Set([`${start.x},${start.z}`]), queue = [start];
  const faces: DoorSpot[] = [], openings: DoorSpot[] = [], tight: DoorSpot[] = [];
  for (let n = 0; n < queue.length && n < 9; n++) {
    const c = queue[n];
    for (const [dx, dz] of SIDES) {
      const wx = c.x + (dx > 0 ? 4 : dx < 0 ? -1 : 0), wz = c.z + (dz > 0 ? 4 : dz < 0 ? -1 : 0);
      const along = [0, 1, 2, 3].map(k => [wx + (dx ? 0 : k), wz + (dz ? 0 : k)] as const);
      const [x, z] = along[1], spot = { x, z, fx: -dx, fz: -dz };
      if (along.every(([a, b]) => [0, 1, 2, 3].every(k => solid(a, d + k, b)))) {
        faces.push(spot);
      } else {
        const next = { x: c.x + dx * 5, z: c.z + dz * 5 }, k = `${next.x},${next.z}`;
        const beyondChest = n > 0 && !(next.x === start.x && next.z === start.z);
        const clear = (reach: number) => along.every(([a, b]) => Array.from({ length: reach * 2 + 1 }, (_, n) => n - reach).every(k => solid(a + dx * k, d - 1, b + dz * k) && !solid(a + dx * k, d, b + dz * k)));
        if (beyondChest && clear(4)) openings.push(spot);
        else if (beyondChest && clear(2)) tight.push(spot);
        if (!seen.has(k) && (Math.abs(next.x - start.x) + Math.abs(next.z - start.z)) <= 10) { seen.add(k); queue.push(next); }
      }
    }
  }
  const ways = openings.length ? openings : tight;
  if (faces.length < 3 || !ways.length) return null;
  const { real, spread } = doorsSeenTogether(queue, ways, faces, (x, z) => solid(x, d + 1, z) || (x === chest.x && z === chest.z));
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  spread.forEach((w, i) => {
    s.prop(FALSE_DOORS[i], w.x, d, w.z, w.fx, w.fz);
    const side = w.fx ? [0, 1] : [1, 0];
    const stand = [2, 1].flatMap(out => [0, 1, -1, 2].map(k => ({ x: w.x + w.fx * out + side[0] * k, z: w.z + w.fz * out + side[1] * k })))
      .find(p => !solid(p.x, d, p.z) && !(p.x === chest.x && p.z === chest.z) && !(Math.abs(p.x - chest.x) + Math.abs(p.z - chest.z) < 2))!;
    s.point(`door-${i + 1}`, stand.x, d, stand.z, w.x, w.z);
  });
  s.prop('real-door', real.x, d, real.z, real.fx, real.fz);
  for (const c of queue) { x0 = Math.min(x0, c.x - 1); x1 = Math.max(x1, c.x + 4); z0 = Math.min(z0, c.z - 1); z1 = Math.max(z1, c.z + 4); }
  const p = s.points[0];
  return s.home('trickster', 'desert', { x: p.x, z: p.z, d }, [x0, x1], [d, d], [z0, z1]);
}

const CAMP_FROM = 720, CAMP_TO = 1040, CAMP_HALF = 12, CAMP_BACK = -3, CAMP_FRONT = 7;

interface CampSpot { readonly x: number; readonly z: number; readonly level: number; readonly cost: number }

function wandererHome(cx: number, cz: number, entrance: LandmarkPoint, ground: (x: number, z: number) => number, taken: readonly Structure[]): { home: PresenceHome; camp: Structure } {
  const dx = entrance.x - cx, dz = entrance.z - cz, far = Math.hypot(dx, dz), alongX = Math.abs(dx) >= Math.abs(dz);
  const step = alongX ? Math.sign(dx) : Math.sign(dz);
  const spots: CampSpot[] = [];
  for (let r = CAMP_FROM; r <= CAMP_TO; r += 6) for (const off of [0, 8, -8]) {
    const x = Math.round(cx + dx / far * r) + (alongX ? 0 : off), z = Math.round(cz + dz / far * r) + (alongX ? off : 0);
    const heights: number[] = [];
    for (let a = -CAMP_HALF; a <= CAMP_HALF; a += 3) for (let b = CAMP_BACK; b <= CAMP_FRONT; b += 2) {
      heights.push(alongX ? ground(x + a * step, z + b) : ground(x + b, z + a * step));
    }
    const sorted = [...heights].sort((p, q) => p - q), level = Math.max(1, sorted[heights.length >> 1]);
    const cost = heights.reduce((sum, h) => sum + (h - level) ** 2 + (h < 1 ? 60 : 0), 0) + Math.abs(off) * 0.5 + (r - CAMP_FROM) * 0.01;
    spots.push({ x, z, level, cost });
  }
  spots.sort((p, q) => p.cost - q.cost);
  let built = campAt(spots[0], step, alongX, ground);
  for (let i = 1; i < spots.length && taken.some(t => overlapStructures(built.camp, t)); i++) built = campAt(spots[i], step, alongX, ground);
  return built;
}

function campAt({ x, z, level }: CampSpot, step: number, alongX: boolean, ground: (x: number, z: number) => number): { home: PresenceHome; camp: Structure } {
  const d = level + 1;
  const s = new Site((a, b) => alongX ? x + a * step : x + b, (a, b) => alongX ? z + b : z + a * step);
  const rim = (a: number, b: number) => {
    const u = Math.max(0, Math.abs(a) - (CAMP_HALF - 2)), v = Math.max(0, b > 0 ? b - (CAMP_FRONT - 1) : -b + CAMP_BACK + 1);
    return u + v;
  };
  for (let a = -CAMP_HALF; a <= CAMP_HALF; a++) for (let b = CAMP_BACK; b <= CAMP_FRONT; b++) {
    const c = s.cell(a, 0, b), g = ground(c.x, c.z), soft = rim(a, b);
    const top = g > level ? Math.min(g, level + soft) : Math.max(g, level - soft);
    const road = Math.abs(b) <= 1;
    const worn = (Math.abs(a * 7 + b * 13) % 5) === 0;
    for (let k = Math.min(g, top) + 1; k < top; k++) s.put(a, k, b, MAT.dirt);
    s.put(a, top, b, road ? (worn ? MAT.dirt : MAT.rubble) : soft ? MAT.grass : Math.hypot(a, b - 4) <= 2.6 ? MAT.dirt : MAT.grass);
    for (let k = top + 1; k <= Math.max(g, top + 5); k++) s.put(a, k, b, AIR);
  }
  s.put(0, level, 4, MAT.rubble);
  s.put(0, d, 4, MAT.kitchen);
  s.prop('fire', 0, d, 4, 0, -1);
  s.put(-1, d, 6, MAT.log); s.put(0, d, 6, MAT.log);
  s.put(-3, d, 4, MAT.log);
  s.prop('bundle', -3, d, 4, 1, 0);
  for (let k = 0; k < 3; k++) s.put(4, d + k, 2, MAT.log);
  s.prop('marks', 4, d + 2, 2, 0, -1);
  s.point('fire', 1, d, 3, 0, 4);
  s.point('bundle', -3, d, 5, -3, 4);
  s.point('post', 3, d, 1, 4, 2, d + 1);
  s.point('road-1', -8, d, 0, -12, 0);
  s.point('road-2', 0, d, 0, 8, 0);
  s.point('road-3', 8, d, 0, 12, 0);
  const home = s.home('wanderer', 'road', s.cell(1, d, 2), [-CAMP_HALF + 2, CAMP_HALF - 2], [d, d], [-1, 6]);
  return { home: { ...home, station: { id: 'wanderer:kitchen', kind: 'kitchen', ...s.cell(0, d, 4) } }, camp: homeStructure('wanderer-camp', s.cells) };
}

function homeStructure(key: string, cells: ReadonlyMap<string, number>): Structure {
  const box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, d0: Infinity, d1: -Infinity };
  for (const k of cells.keys()) {
    const [x, d, z] = k.split(',').map(Number);
    box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x);
    box.z0 = Math.min(box.z0, z); box.z1 = Math.max(box.z1, z);
    box.d0 = Math.min(box.d0, d); box.d1 = Math.max(box.d1, d);
  }
  const sz = box.z1 - box.z0 + 1, nd = box.d1 - box.d0 + 1, packed = new Map<number, number>();
  const at = (x: number, d: number, z: number) => ((x - box.x0) * sz + z - box.z0) * nd + d - box.d0;
  for (const [k, m] of cells) { const [x, d, z] = k.split(',').map(Number); packed.set(at(x, d, z), m); }
  return {
    key, ...box,
    at: (x, d, z) => x < box.x0 || x > box.x1 || z < box.z0 || z > box.z1 || d < box.d0 || d > box.d1 ? -1 : packed.get(at(x, d, z)) ?? -1,
  };
}

function dressed(plan: OuterLandmarkPlan, homes: readonly PresenceHome[]): OuterLandmarkPlan {
  const layers = homes.filter(h => h.cells.size).map(h => homeStructure(h.id, h.cells)), base = plan.structure;
  return {
    ...plan, structure: {
      ...base, at: (x, d, z, ground) => {
        for (const layer of layers) { const m = layer.at(x, d, z, ground); if (m >= 0) return m; }
        return base.at(x, d, z, ground);
      },
    },
  };
}

export interface HomesInput {
  readonly cx: number; readonly cz: number;
  readonly village: { readonly x: number; readonly z: number };
  readonly temple: { readonly x: number; readonly z: number; readonly floor: number };
  readonly way: OuterLandmarkKey;
  ground(x: number, z: number): number;
}

export function furnishHomes(plans: Readonly<Record<OuterLandmarkKey, OuterLandmarkPlan>>, input: HomesInput): HomedLandmarks {
  const { cx, cz, village: v, temple: t } = input;
  const iceX = plans.ice.entrance.x - 27, iceZ = plans.ice.entrance.z - 54, desertZ = plans.desert.gate!.z + 12;
  const { home: wanderer, camp } = wandererHome(cx, cz, plans[input.way].entrance, input.ground, Object.values(plans).map(p => p.structure));
  const homes = [
    gardenerHome(cx, cz), menderHome(v.x, v.z), childHome(v.x, v.z),
    elderHome(t.x, t.z, t.floor), cartographerHome(t.x, t.z, t.floor),
    listenerHome(plans.ice, iceX, iceZ), echoHome(plans.ice, iceX, iceZ),
    boundaryHome(plans.desert.gate!, desertZ), tricksterHome(plans.desert), wanderer,
  ].filter(h => h !== null);
  const of = (place: OuterLandmarkKey) => dressed(plans[place], homes.filter(h => h.place === place));
  return { plans: { port: of('port'), desert: of('desert'), mountain: of('mountain'), ice: of('ice') }, homes, camp };
}

export function presenceHomes(terrain: HomeTerrain | null | undefined): readonly PresenceHome[] {
  return terrain?.biomes.homes ?? [];
}

export function homeSites(terrain: HomeTerrain | null | undefined): readonly HomeSite[] {
  if (!terrain) return [];
  const y = terrain.surfaceY;
  return presenceHomes(terrain).map(h => ({
    id: h.id, place: h.place, at: { x: h.at.x, y: y + h.at.d, z: h.at.z },
    points: h.points.map(p => ({ name: p.name, x: p.x, y: y + p.d, z: p.z, yaw: Math.atan2(p.look.x - p.x, p.look.z - p.z), ...(p.behindDoor ? { behindDoor: true as const } : {}) })),
    area: { x0: h.area.x0, x1: h.area.x1, y0: y + h.area.d0, y1: y + h.area.d1, z0: h.area.z0, z1: h.area.z1 },
    ...(h.plant ? { plant: { x: h.plant.x, y: y + h.plant.d, z: h.plant.z } } : {}),
    ...(h.door ? { door: h.door.map(c => ({ x: c.x, y: y + c.d, z: c.z })) } : {}),
  }));
}
