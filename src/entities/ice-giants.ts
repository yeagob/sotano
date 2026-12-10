import { raycastVoxels } from '../physics/raycast';
import { boxHits, type Body } from '../physics/voxel-collide';
import { BASE_STATS } from '../core/stats';
// The gate wardens have no HP/actor entry. Each numbered cube keeps its own excavation and fracture.
export type Point3 = {
  x: number;
  y: number;
  z: number;
};
type Part = 'left' | 'right' | 'torso' | 'arm' | 'head';
type Cell = Point3 & {
  part: Part;
  size?: number;
  detail?: 'spike' | 'bright' | 'grip' | 'club' | 'rune' | 'eye';
};
export const CUBE = 0.72;
const shape: Cell[] = [];
const put = (x: number, y: number, z: number, part: Part) => shape.push({ x, y, z, part });
// Two independent tibial columns per leg. Removing a whole horizontal slice severs that leg.
for (const sign of [-1, 1])
  for (let y = 0; y < 5; y++)
    for (const z of [-0.5, 0.5])
      put(sign * 1.5, y, z, sign < 0 ? 'left' : 'right');
for (let y = 5; y < 9; y++)
  for (const x of [-1.5, -0.5, 0.5, 1.5])
    for (const z of [-0.5, 0.5])
      put(x, y, z, 'torso');
for (const sign of [-1, 1])
  for (let y = 4; y < 9; y++)
    put(sign * 2.5, y, 0, 'arm');
for (let y = 9; y < 11; y++)
  for (const x of [-0.5, 0.5])
    put(x, y, 0, 'head');
// The gate-crown silhouette and a hammer-shaped fist are deliberately not humanoid skin or armour.
put(-1.5, 9, 0, 'head');
put(1.5, 9, 0, 'head');
put(-.5, 11, 0, 'head');
put(-.5, 12, 0, 'head');
put(.5, 11, 0, 'head');
put(-2.5, 9, 0, 'arm');
put(-2.5, 10, 0, 'arm');
put(2.5, 9, 0, 'arm');
put(2.5, 4, 1, 'arm');
put(2.5, 5, 1, 'arm');
put(2.5, 3, 0, 'arm');
// The new silhouette is append-only: every ornament and every section of the held weapon has its own persisted ID.
const detail = (x: number, y: number, z: number, part: Part, size: number, kind: Cell['detail']) => shape.push({ x, y, z, part, size, detail: kind });
for (const side of [-1, 1]) {
  // A fan of three tapered icicles emerges from each pauldron; one side is deliberately taller.
  detail(side * 3.23, 8.48, 0, 'arm', 1.25, 'club');
  for (const [dx, dy, dz] of [[.72, .87, .04], [.29, 1.08, -.24], [.85, .44, .47]]) {
    for (let n = 0; n < 4; n++) {
      const d = (1 - n * .195), len = (side < 0 ? 1.12 : .9) * n * .68;
      detail(side * (3.28 + dx * len), 8.95 + dy * len, dz * len, 'arm', d, n > 1 ? 'bright' : 'spike');
    }
  }
  // Bent arms hold a dark-gripped weapon clear of the legs. Lower arms flare away from the torso.
  detail(side * 3.25, 4.35, .4, 'arm', 1.04, 'spike');
  detail(side * 3.62, 4.16, .85, 'arm', .92, 'club');
  detail(side * .50, 9.12, .54, 'head', .31, 'eye');
  for (let n = 0; n < 4; n++)
    detail(side * (1.12 + .25 * n), 9.9 + n * .65, -.13, 'head', .93 - .16 * n, n > 1 ? 'bright' : 'spike');
}
for (let n = -2; n <= 5; n++) {
  const x = 4.05 + n * .27, y = 4.75 + n * .64, z = 1.36 + n * .075;
  detail(x, y, z, 'arm', .72, n <= 2 ? 'grip' : 'club');
}
for (let n = 0; n < 3; n++)
  for (const offset of [-.50, .50]) {
    detail(5.33 + n * .20 + offset, 7.56 + n * .58, 1.69, 'arm', n === 2 ? .62 : 1.04, n === 2 ? 'bright' : 'club');
  }
detail(5.92, 9.18, 1.69, 'arm', .42, 'bright');
for (let c = 0; c < 5; c++)
  detail(-1.22 + c * .52, 7.55 - Math.abs(2 - c) * .37, 1.0, 'torso', .43, 'rune');
// Keep all existing part IDs. Lengthen the actual voxel anatomy, not a render-only scale that stretches cubes.
const HIP = 8, EYES = 15;
const wristId = shape.findIndex(c => c.x === 2.5 && c.y === 4 && c.z === 0);
const armory = shape.flatMap((c, i) => c.part === 'arm' && c.x >= 3.5 && c.z > 1.16 ? [i] : []);
for (const [i, c] of shape.entries()) {
  if (c.part === 'head')
    c.y += 6;
  if (c.part === 'torso')
    c.y += c.y >= 7 ? 6 : 4;
  if (c.part === 'arm')
    c.y += c.y >= 7 && !armory.includes(i) ? 6 : 4;
}
for (const side of [-1, 1]) {
  for (let y = 5; y <= HIP; y++)
    for (const z of [-.5, .5])
      put(side * 1.5, y, z, side < 0 ? 'left' : 'right');
  for (const y of [11, 12])
    put(side * 2.5, y, 0, 'arm');
}
for (const x of [-1.5, -.5, .5, 1.5])
  for (const y of [11, 12])
    for (const z of [-.5, .5])
      put(x, y, z, 'torso');
export const WARDEN_EYES = EYES;
export const WARDEN_CELLS: readonly Readonly<Cell>[] = shape;
const eyeIds = shape.flatMap((c, i) => c.detail === 'eye' ? [i] : []);
const weaponIds = armory;
const wrist = wristId;
const legs = shape.map((c, i) => ({ c, i })).filter(({ c }) => c.part === 'left' || c.part === 'right');
export const WARDEN_LEG_COUNT = legs.length;
const legIds = new Set(legs.map(({ i }) => i));
export const isWardenLeg = (i: number): boolean => legIds.has(i);
const edges = new Map(legs.map(({ c, i }) => [i, legs.filter(({ c: d }) => d.part === c.part && Math.abs(c.x - d.x) + Math.abs(c.y - d.y) + Math.abs(c.z - d.z) === 1).map(({ i }) => i)]));
/** A supported foot must be connected by surviving face neighbours to the top of its OWN leg.
 * Torso, arm, terrain and foreign giants are never substitute connectivity edges. */
export function hasFootprint(gone: ReadonlySet<number>): boolean {
  const reached = new Set<number>(), q = legs.filter(({ c, i }) => c.y === HIP && !gone.has(i)).map(({ i }) => i);
  while (q.length) {
    const i = q.pop()!;
    if (reached.has(i))
      continue;
    reached.add(i);
    for (const n of edges.get(i)!)
      if (!gone.has(n) && !reached.has(n))
        q.push(n);
  }
  // Body mass projects between the feet. Check the lateral extent of the surviving sole contact patch.
  const toes = legs.filter(({ i, c }) => c.y === 0 && reached.has(i));
  return toes.some(({ c }) => c.x < 0) && toes.some(({ c }) => c.x > 0);
}
export type GiantState = 'standing' | 'falling' | 'shattered';
export interface GiantSave {
  id: number;
  x: number;
  z: number;
  yaw: number;
  missing: number[];
  state: GiantState;
  fall: number;
  gait: number;
  variant?: WardenRank;
  legDamage?: [cube: number, mining: number][];
  bodyDamage?: [cube: number, mining: number][];
}
export interface GiantWorld {
  ground(x: number, z: number): number;
  solid(x: number, y: number, z: number): boolean;
  step(x: number, y: number, z: number, dx: number, dz: number): void;
  strike(points: number): void;
  shatter(x: number, y: number, z: number, id: number): void;
  /** True only for mutable, generated ice. Footing and architecture are checked before any write. */
  canCrushIce?(x: number, y: number, z: number): boolean;
  crushIce?(x: number, y: number, z: number): boolean;
  protectedGround?(x: number, z: number): boolean;
  freeze?(seconds: number): boolean;

  cue?(kind: WardenCue, at: Point3): void;
  isBeamIce?(x: number, y: number, z: number): boolean;
  placeBeamIce?(x: number, y: number, z: number): boolean;
}
type WardenCue = 'stomp-windup' | 'maul-windup' | 'stomp' | 'hand' | 'beam-charge' | 'beam-lock' | 'beam-fire' | 'beam-track' | 'beam-hit';
type BeamPlayer = Point3 & Partial<Pick<Body, 'h' | 'hw' | 'vx' | 'vz'>>;
export type WardenBeamPoint = Point3 & { at: number };
export interface WardenBeam {
  guard: number;
  phase: 'charge' | 'locked' | 'sweep';
  path: readonly WardenBeamPoint[];
  eye: Point3;
  tip: Point3;
}
interface BeamPlan {
  guard: IceGiant;
  stage: 'charge' | 'locked' | 'sweep';
  left: number;
  front: number;
  path: WardenBeamPoint[];
  tested: boolean;
  recharge: number;
}
export const WARDEN_LOCK_SECONDS = .32;
export const WARDEN_BEAM_ICE_LIMIT = 8;
const BEAM_SPEED = 49, BEAM_RANGE = 24, BEAM_FREEZE = .85;
const BEAM_STEP = .5;
// The first three preserve saves from the original watch. Additional posts fan across the two
// flanks, the south court and the far corners, never the two central entrance paths.
const anchors = [
  [-42, -1604], [42, -1604], [22, -1582],
  [0, -1601], [0, -1681], [-46, -1640], [46, -1640], [-70, -1635], [70, -1635],
  [-48, -1670], [48, -1670], [-67, -1670], [67, -1670], [-74, -1605], [74, -1605],
  [-32, -1569], [42, -1559], [-21, -1575], [63, -1570], [-75, -1573], [78, -1567],
] as const;
export const WARDEN_MAX_SQUAD = anchors.length;
/** The save reader accepts every previously shipped roster, not just sizes rolled for a new run. */
export function isWardenSquadSize(n: number): boolean {
  return Number.isInteger(n) && (n === 3 || (n >= 5 && n <= WARDEN_MAX_SQUAD));
}
export function wardenSquadSize(seed: number): number { return 5 + signature(seed ^ 7188113) % 6; }
export function wardenBeamTiming(seed: number, turn: number): { charge: number; recharge: number } {
  const roll = signature(seed + Math.imul(turn + 1, 49337047));
  return { charge: 3 + roll % 5, recharge: 5 + (roll >>> 6) % 6 };
}
export const WARDEN_TERRITORY = 86;
const WARDEN_TICK_REACH = 104;
export const WARDEN_STANCE_LIMIT = WARDEN_TERRITORY + 12;
const WARDEN_PIT_DROP = 4;
const WARDEN_CRUSH_PER_TICK = 6;
export const WARDEN_PACE = 3.15 * 0.7;
/** Diminishing ground tremor is local to each real walking step. */
export function wardenFootstepShake(distance: number, reducedMotion: boolean): number {
  if (reducedMotion || distance >= 22) return 0;
  return 0.28 * Math.max(0, 1 - distance / 22);
}
const STOMP_TIME = .85, MAUL_TIME = 1.0, IMPACT_TIME = .24;
export type WardenStrike = {
  kind: 'stomp' | 'hand';
  target: Point3;
  origin: Point3;
  radius: number;
  height: number;
  foot: 'left' | 'right';
  sole: Point3;
};
const ease = (n: number) => { const t = clamp(n, 0, 1); return t * t * (3 - 2 * t); };
// Derive the clearance envelope from the actual authored head, torso and crown.
export const WARDEN_HEIGHT = Math.max(...shape.map(c => (c.y + .5 + (c.size ?? 1) / 2) * CUBE));
const shoulderTop = Math.max(...shape.filter(c => c.part === 'torso').map(c => (c.y + 1) * CUBE));
export const WARDEN_CORE_HALF_WIDTH = Math.max(...shape.filter(c => c.part === 'torso').map(c => (Math.abs(c.x) + .5) * CUBE));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
type Slab = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
const EXTRAS = [3, 7, 12] as const;
const CUBE_FACTORS = [1, 1.12, 1.22] as const;
type WardenRank = 0 | 1 | 2;
const DIRECTIONS = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [-1, -1], [1, -1]] as const;
export function isWardenRank(n: number): n is WardenRank { return n === 0 || n === 1 || n === 2; }
/** The old legs took one basic hit, so base mining gives the intended 10 / 20 / 50-hit breakpoints. */
export function wardenVoxelHardness(rank?: WardenRank): number { return BASE_STATS.mining * ([5, 10, 25] as const)[rank ?? 0]; }
/** Older files store absolute excavation and accepted up to twice the current threshold. */
export function wardenLegSnapshotCap(rank?: WardenRank): number { return 2 * wardenVoxelHardness(rank); }

// The base catalogue is stable. New torso and arm courses are appended, not interpolated into the old IDs.
const CELLS_PER_COURSE = 8;
export function wardenCellCount(rank?: WardenRank): number {
  return shape.length + (rank === undefined ? 0 : EXTRAS[rank] * CELLS_PER_COURSE);
}
export const WARDEN_MAX_CELLS = wardenCellCount(2);
type Morph = {
  cells: readonly Readonly<Cell>[];
  unit: number;
  height: number;
  reach: number;
  coreHalf: number;
  radius: number;
  slabs: readonly Slab[];
};
const oldMorph: Morph = { cells: shape, unit: CUBE, height: WARDEN_HEIGHT, reach: 1, coreHalf: WARDEN_CORE_HALF_WIDTH, radius: 7, slabs: [] };
const signature = (seed: number) => {
  // Fixed integer salt for morphology, not a palette colour. Keep its value for older variants.
  let n = seed ^ 6072225;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
};
function buildMorph(seed: number, id: number, rank: WardenRank): Morph {
  const extra = EXTRAS[rank], unit = CUBE * CUBE_FACTORS[rank];
  const mark = signature(seed + id * 0x9e3779b9);
  const handed = (mark & 1) ? 1 : -1;
  const bend = (mark & 2) ? 1 : -1;
  const rib = .22 + (mark >>> 2 & 7) * .065;
  const slope = (y: number) => clamp((y - 10) / (extra + 4), 0, 1);
  const drift = (y: number) => -.55 * slope(y) - .9 * Math.sin(slope(y) * Math.PI / 2);
  const cells: Cell[] = shape.map((c, i) => {
    const isArm = c.part === 'arm', isWeapon = weaponIds.includes(i);
    const y = c.y >= 11 && !isWeapon ? c.y + extra : c.y;
    if (y <= 8 && (c.part === 'left' || c.part === 'right')) return { ...c };
    const f = slope(y);
    let x = c.x + handed * .48 * f;
    let z = c.z + drift(y);
    if (isArm && c.x < 0 && !isWeapon) {
      // Swept-forward, off-axis arm, to read as an ice creature rather than a tall person.
      x -= .30 + .35 * f;
      z += .8 * (1 - f) + bend * .45 * f;
    }
    if (c.part === 'head') {
      x += handed * .56;
      z += .70;
    }
    return { ...c, x, y, z };
  });
  for (let n = 0; n < extra; n++) {
    const y = 11 + n, f = slope(y), x = handed * .48 * f, z = drift(y);
    // The thin inner spine is continuous; open outer ribs alternate up the curved torso.
    for (const [dx, dz] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5], [-1.4, bend * rib], [1.4, -bend * rib]]) {
      cells.push({ x: x + dx, y, z: z + dz, part: 'torso', ...(Math.abs(dx) > 1 ? { size: .82 + (n % 3) * .055, detail: n % 3 === (mark >>> 5 & 1) ? 'rune' : 'spike' } as const : {}) });
    }
    cells.push({ x: x - 2.8 - .35 * f, y, z: z + .8 * (1 - f) + bend * .45 * f, part: 'arm' });
    cells.push({ x: x + 2.5, y, z, part: 'arm' });
  }
  // Ordinal dimensions stay stable for a save; all collider bounds derive from the same real cubes.
  const height = Math.max(...cells.map(c => (c.y + .5 + (c.size ?? 1) / 2) * unit));
  const slabs = new Map<string, Slab>();
  let radius = 0;
  for (const c of cells) {
    const size = (c.size ?? 1) / 2, leg = c.part === 'left' || c.part === 'right';
    // Reserve room for swaying, terrain flex and the foot's planted swing. The actual striking path also raycasts.
    const dx = .22 / CUBE, dz = leg ? .60 / CUBE : c.part === 'arm' ? .26 / CUBE : 0;
    radius = Math.max(radius, Math.hypot((Math.abs(c.x) + size + dx) * unit, (Math.abs(c.z) + size + dz) * unit));
    const key = Math.floor(c.y / 3) + ':' + (c.part === 'arm' ? Math.sign(c.x) : 0);
    const s = slabs.get(key) ?? { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
    s.x0 = Math.min(s.x0, (c.x - size - dx) * unit);
    s.x1 = Math.max(s.x1, (c.x + size + dx) * unit);
    s.y0 = Math.min(s.y0, (c.y + .5 - size) * unit);
    s.y1 = Math.max(s.y1, (c.y + .5 + size + (leg ? .45 / CUBE : 0)) * unit);
    s.z0 = Math.min(s.z0, (c.z - size - dz) * unit);
    s.z1 = Math.max(s.z1, (c.z + size + dz) * unit);
    slabs.set(key, s);
  }
  return { cells, unit, height, reach: 1 + extra * .025, coreHalf: 2 * unit, radius: radius + 3.8 * CUBE_FACTORS[rank], slabs: [...slabs.values()] };
}
function slabHits(solid: GiantWorld['solid'], s: Slab, x: number, base: number, z: number, yaw: number): boolean {
  const co = Math.cos(yaw), si = Math.sin(yaw), hw = (s.x1 - s.x0) / 2, hd = (s.z1 - s.z0) / 2;
  const a = (s.x1 + s.x0) / 2, b = (s.z1 + s.z0) / 2;
  const bx = x + a * co + b * si, bz = z + b * co - a * si;
  const ex = hw * Math.abs(co) + hd * Math.abs(si), ez = hw * Math.abs(si) + hd * Math.abs(co);
  for (let y = Math.floor(base + Math.max(1.01, s.y0)); y <= Math.floor(base + s.y1 - .0001); y++)
    for (let iz = Math.floor(bz - ez + .0001); iz <= Math.floor(bz + ez - .0001); iz++)
      for (let ix = Math.floor(bx - ex + .0001); ix <= Math.floor(bx + ex - .0001); ix++)
        if (solid(ix, y, iz)) return true;
  return false;
}
export class IceGiant {
  readonly gone = new Set<number>();
  private readonly voxelDamage = new Map<number, number>();
  state: GiantState = 'standing';
  x: number;
  y = 0;
  z: number;
  yaw = 0;
  phase = 0;
  fall = 0;
  cooldown = 1.5;
  positioned = false;
  pendingPose = false;
  retryPlacement = 0;
  settleStrike = 0;
  leftLift = 0;
  rightLift = 0;
  windup = 0;
  attack: WardenStrike | undefined;
  attacks = 0;
  assessment = 0; // a blocked actor retries alternate headings at a bounded interval
  visionDue = 0;
  sightMemory = 0;
  detourLeft = 0;
  detourHeading = 0;
  probeDue = 0;
  previousRange = Infinity;
  escapePass = 0;
  seesPlayer = false;
  engagedFor = 0;
  beamAfterMelee = 0;
  get gateSentry(): boolean { return this.id === 3 || this.id === 4; }
  variant: WardenRank | undefined = undefined;
  morph: Morph = oldMorph;
  private profiles: Partial<Record<WardenRank, Morph>> = {};
  constructor(readonly id: number, readonly homeX: number, readonly homeZ: number, private readonly seed = 0, readonly desired?: WardenRank) { this.x = homeX; this.z = homeZ; }
  setVariant(rank?: WardenRank): void {
    this.variant = rank;
    this.morph = rank === undefined ? oldMorph : (this.profiles[rank] ??= buildMorph(this.seed, this.id, rank));
  }
  get cells() { return this.morph.cells; }
  eye(): Point3 | undefined {
    const eyes = eyeIds.filter(i => !this.gone.has(i)).map(i => this.cell(i));
    if (!eyes.length) return undefined;
    if (eyes.length === 1) return eyes[0];
    const [a, b] = eyes;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
  }
  get unit() { return this.morph.unit; }
  get height() { return this.morph.height; }
  get footOffset() { return 1.5 * this.unit; }
  get attackReach() { return this.morph.reach; }
  get coreHalf() { return this.morph.coreHalf; }
  /** All moving interaction bounds and the rendered pose share this transform. */
  cell(i: number): Point3 {
    const c = this.cells[i], s = Math.sin(this.phase), cube = this.unit, scale = cube / CUBE;
    const leg = c.part === 'left' ? -1 : c.part === 'right' ? 1 : 0;
    const legReach = 1 - Math.min(1, c.y / (HIP + 1)), stride = leg * s * legReach;
    const floorAdapt = leg < 0 ? this.leftLift : leg > 0 ? this.rightLift : 0;
    const arm = c.part === 'arm' ? Math.sign(c.x) : 0;
    const strike = this.attack;
    let z = c.z * cube + scale * (stride * .58 + arm * s * .25);
    let y = (c.y + .5) * cube + floorAdapt * legReach + scale * Math.max(0, stride) * .43;
    const tilt = (Math.PI / 2) * Math.min(1, this.fall / 0.85) ** 2, side = this.id % 2 === 0 ? 1 : -1;
    let lateral = c.x * cube - scale * s * .22 * Math.min(1, c.y / (HIP + 1));
    if (strike?.kind === 'stomp' && c.part === strike.foot) {
      const t = 1 - this.windup / STOMP_TIME;
      const aim = this.windup > 0 ? ease(t / .72) : ease(this.settleStrike / IMPACT_TIME);
      const loft = this.windup > 0 ? ease(t / .36) * (1 - ease((t - .62) / .38)) : 0;
      const dx = strike.target.x - strike.sole.x, dz = strike.target.z - strike.sole.z;
      lateral += (dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw)) * aim * legReach;
      z += (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) * aim * legReach;
      y += (loft * 1.95 * scale + (strike.target.y - strike.sole.y) * aim) * legReach;
    }
    if (arm === 1 && strike?.kind === 'hand') {
      const t = 1 - this.windup / MAUL_TIME;
      const pull = this.windup > 0 ? ease(t / .65) * (1 - ease((t - .65) / .32)) : 0;
      const drive = this.windup > 0 ? ease((t - .66) / .34) : ease(this.settleStrike / IMPACT_TIME);
      const pivotY = (this.cells[wrist].y + .5) * cube, dynamic = weaponIds.includes(i) ? 1 : clamp((this.cells[wrist].y + 7 - c.y) / 7, 0, 1);
      if (weaponIds.includes(i)) {
        const dy = y - pivotY, dz = z - this.cells[wrist].z * cube, angle = drive * 2.25 - pull * 1.12;
        y = pivotY + dy * Math.cos(angle) - dz * Math.sin(angle);
        z = dy * Math.sin(angle) + dz * Math.cos(angle);
      }
      const dx = strike.target.x - this.x, dz = strike.target.z - this.z;
      lateral += dynamic * (drive * (dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw) - 1.7 * scale) + pull * .48 * scale);
      z += dynamic * (drive * (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) - pull * 2.1 * scale);
      y += dynamic * (pull * 4.1 * scale - drive * 2.10 * scale);
    }
    const x = lateral * Math.cos(tilt) + side * y * Math.sin(tilt);
    return { x: this.x + x * Math.cos(this.yaw) + z * Math.sin(this.yaw), y: this.y + y * Math.cos(tilt) - side * lateral * Math.sin(tilt), z: this.z + z * Math.cos(this.yaw) - x * Math.sin(this.yaw) };
  }
  get voxelHardness(): number { return wardenVoxelHardness(this.variant); }
  damageOn(i: number): number { return this.voxelDamage.get(i) ?? 0; }
  /** Visible fracture stage, from intact to widened diagonal cracks. */
  crackAt(i: number): number {
    const damage = this.damageOn(i);
    return damage > 0 ? Math.min(4, 1 + Math.floor(4 * damage / this.voxelHardness)) : 0;
  }
  /** Uses mining, not projection damage; positive intentions never call this. */
  hit(i: number, mining: number): boolean {
    if (this.state !== 'standing' || !Number.isInteger(i) || i < 0 || i >= this.cells.length || this.gone.has(i) || !Number.isFinite(mining) || mining <= 0)
      return false;
    const total = this.damageOn(i) + mining;
    if (total + 1e-8 < this.voxelHardness) {
      this.voxelDamage.set(i, total);
      return true;
    }
    this.voxelDamage.delete(i);
    this.gone.add(i);
    if (i === wrist || this.cells[i].detail === 'grip') {
      for (const weapon of weaponIds) {
        this.gone.add(weapon); // The maul still detaches as an assembly when its grip breaks.
        this.voxelDamage.delete(weapon);
      }
    }
    if (isWardenLeg(i) && !hasFootprint(this.gone)) {
      this.state = 'falling';
      this.windup = 0;
      this.attack = undefined;
    }
    return true;
  }
  save(): GiantSave {
    // Keep the established leg field readable by earlier builds; only the new body field is optional.
    const legDamage: NonNullable<GiantSave['legDamage']> = [], bodyDamage: NonNullable<GiantSave['bodyDamage']> = [];
    for (const entry of this.voxelDamage)
      (isWardenLeg(entry[0]) ? legDamage : bodyDamage).push(entry);
    return { id: this.id, x: this.x, z: this.z, yaw: this.yaw, missing: [...this.gone], state: this.state, fall: this.fall, gait: this.phase,
      ...(this.variant === undefined ? {} : { variant: this.variant }),
      ...(legDamage.length ? { legDamage } : {}), ...(bodyDamage.length ? { bodyDamage } : {}) };
  }
  restoreDamage(legs?: readonly [number, number][], body?: readonly [number, number][]): void {
    this.voxelDamage.clear();
    // Old legs might already have more damage than today's threshold after their earlier rebalance.
    for (const [i, damage] of legs ?? [])
      if (isWardenLeg(i) && !this.gone.has(i) && damage > 0 && damage < wardenLegSnapshotCap(this.variant))
        this.voxelDamage.set(i, Math.min(damage, this.voxelHardness - .0001));
    for (const [i, damage] of body ?? [])
      if (Number.isInteger(i) && i >= 0 && i < this.cells.length && !isWardenLeg(i) && !this.gone.has(i) && damage > 0 && damage < this.voxelHardness)
        this.voxelDamage.set(i, damage);
  }
}
export class IceGiants {
  readonly guards: IceGiant[] = [];
  active = false;
  beam: WardenBeam | undefined;
  private plan: BeamPlan | undefined;
  private beamGap = 2.2;
  private beamTurn = 0;
  private meleeCueDue = 0;
  private meleeImpactDue = 0;
  private beamIce: [number, number, number][] = [];
  constructor(readonly cx: number, readonly cz: number, readonly world: GiantWorld, private readonly seed?: number, size = seed === undefined ? 3 : wardenSquadSize(seed)) {
    this.resize(size);
  }
  private resize(size: number): void {
    if (!isWardenSquadSize(size)) return;
    if (this.guards.length > size) this.guards.length = size;
    const seed = this.seed, offset = seed === undefined ? 0 : signature(seed) % 3;
    for (let i = this.guards.length; i < size; i++) {
      const [x, z] = anchors[i], h = signature((seed ?? 0) + i * 930137);
      const jx = i < 5 ? 0 : (h & 3) - 1, jz = i < 5 ? 0 : (h >>> 2 & 3) - 1;
      this.guards.push(new IceGiant(i, this.cx + x + jx, this.cz + z + jz, seed, seed === undefined ? undefined : ((i + offset) % 3) as WardenRank));
    }
  }
  /** Both planted soles need actual solids, a climbable height difference, and a clear core/body column.
   * Modern profiles include the idle weapon and pauldron tips, without treating them as structural anchors. */
  private legalAnchor(g:IceGiant,x:number,z:number):boolean {
    return Number.isFinite(x) && Number.isFinite(z) && Math.hypot(x-g.homeX,z-g.homeZ)<=WARDEN_STANCE_LIMIT && this.patrolGround(x,z);
  }
  /** Physical floor is undefined over a true hole; a forbidden patrol coordinate is not itself a hole. */
  private sole(g: IceGiant, x: number, z: number, yaw: number, sign: -1 | 1, respectPatrol = false): number {
    const bx = Math.floor(x + sign * Math.cos(yaw) * g.footOffset);
    const bz = Math.floor(z - sign * Math.sin(yaw) * g.footOffset);
    if (respectPatrol && !this.patrolGround(bx, bz)) return -Infinity;
    const ground = this.world.ground(bx, bz);
    return Number.isFinite(ground) && this.world.solid(bx, Math.floor(ground) - 1, bz) ? ground : -Infinity;
  }
  private clearHull(g: IceGiant, x: number, z: number, yaw: number, base: number, solid: GiantWorld['solid']): boolean {
    // Let the game step over one horizontal world course; everything higher must be actually clear.
    if (g.variant !== undefined)
      return !g.morph.slabs.some(s => slabHits(solid, s, x, base, z, yaw));
    return !boxHits(solid, x, base + 1.01, z, WARDEN_CORE_HALF_WIDTH, shoulderTop - 1.0) && !boxHits(solid, x, base + shoulderTop, z, 1.46, WARDEN_HEIGHT - shoulderTop + .08);
  }
  private passable(g: IceGiant, x: number, z: number, yaw: number, solid = this.world.solid): boolean {
    if (!this.legalAnchor(g,x,z)) return false;
    const left = this.sole(g, x, z, yaw, -1, true), right = this.sole(g, x, z, yaw, 1, true), base = Math.max(left, right);
    const origin = g.positioned ? g.y : this.world.ground(g.x, g.z);
    if (!Number.isFinite(left + right + origin) || Math.abs(left - right) > 1.5 || Math.abs(base - origin) > 1.5) return false;
    return this.clearHull(g, x, z, yaw, base, solid);
  }
  private unsupported(g: IceGiant, x: number, z: number, yaw: number): boolean {
    if (!this.legalAnchor(g, x, z) || !this.legal(x, z)) return false;
    return [-1, 1].some(sign => {
      const foot = sign < 0 ? -1 : 1;
      const drop = this.sole(g, x, z, yaw, foot) <= g.y - WARDEN_PIT_DROP;
      return drop && this.sole(g, x + Math.sin(yaw) * .72, z + Math.cos(yaw) * .72, yaw, foot) <= g.y - WARDEN_PIT_DROP;
    });
  }
  private topple(g: IceGiant): void {
    g.state = 'falling';
    g.windup = g.settleStrike = 0;
    g.attack = undefined;
  }
  private place(g: IceGiant, anchorX = g.homeX, anchorZ = g.homeZ): boolean {
    // Once a specimen exists its shape and cube IDs are fixed, including during relocation after Continue.
    const selecting = !g.pendingPose && g.desired !== undefined, savedYaw = g.yaw;
    const ranks = selecting ? [...([2, 1, 0] as const).filter(n => n <= g.desired!), undefined] : [g.variant];
    for (const rank of ranks) {
      g.setVariant(rank);
      for (const radius of [0, 3, 6, 9, 12]) {
        for (const [dx, dz] of (radius ? DIRECTIONS : [DIRECTIONS[0]])) {
          const px = anchorX + dx * radius, pz = anchorZ + dz * radius;
          g.x = px;
          g.z = pz;
          if (this.guards.some(other => other !== g && other.positioned && other.state === 'standing' && Math.hypot(px - other.x, pz - other.z) < this.clearBetween(g, other)))
            continue;
          let yaw = savedYaw;
          if (selecting) {
            // A tall sentry needs walkable daylight just outside its first stance, not merely a vertical pinhole.
            const dir = DIRECTIONS.find(([wx, wz]) => {
              const angle = Math.atan2(wx, wz);
              return [0, 1, 2, 3].every(distance => this.passable(g, px + wx * distance, pz + wz * distance, angle));
            });
            if (!dir) continue;
            yaw = Math.atan2(dir[0], dir[1]);
          } else if (!this.passable(g, px, pz, yaw)) {
            continue;
          }
          g.y = this.world.ground(px, pz);
          g.yaw = yaw;
          g.positioned = true;
          g.pendingPose = false;
          return true;
        }
      }
    }
    g.x = anchorX;
    g.z = anchorZ;
    return false;
  }
  private clearBetween(a: IceGiant, b: IceGiant): number { return (a.coreHalf + b.coreHalf) * 1.25; }
  private sweptStance(g: IceGiant, x: number, z: number, yaw: number, solid = this.world.solid): boolean {
    for (const other of this.guards) {
      if (other === g || !other.positioned || other.state !== 'standing' || g.y >= other.y + other.height || other.y >= g.y + g.height) continue;
      const after = Math.hypot(x - other.x, z - other.z);
      if (after + 1e-4 < this.clearBetween(g, other) && after + 1e-4 < Math.hypot(g.x - other.x, g.z - other.z)) return false;
    }
    if (!this.passable(g, x, z, yaw, solid)) return false;
    if (g.variant === undefined) return true;
    const turn = Math.atan2(Math.sin(yaw - g.yaw), Math.cos(yaw - g.yaw));
    const steps = Math.ceil(Math.max(Math.abs(turn) / .20, Math.hypot(x - g.x, z - g.z) / .35));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (!this.passable(g, g.x + (x - g.x) * t, g.z + (z - g.z) * t, g.yaw + turn * t, solid)) return false;
    }
    return true;
  }
  private clearAttack(g: IceGiant, point: Point3, attack: WardenStrike): boolean {
    if (attack.kind === 'hand' && g.gone.has(wrist)) return false;
    const from = attack.origin, targetY = point.y + .55;
    const dx = point.x - from.x, dy = targetY - from.y, dz = point.z - from.z;
    return !raycastVoxels(this.world.solid, from.x, from.y, from.z, dx, dy, dz, Math.hypot(dx, dy, dz));
  }
  private declareStrike(g: IceGiant, p: Point3): WardenStrike {
    const hand = (g.attacks % 2 !== 0) && !g.gone.has(wrist);
    const dx = p.x - g.x, dz = p.z - g.z, distance = Math.hypot(dx, dz) || 1;
    const forward = Math.min(distance, (hand ? 4.05 : 2.75) * g.attackReach);
    const origin = { x: g.x, y: g.y + 1.3, z: g.z };
    const x = g.x + dx / distance * forward, z = g.z + dz / distance * forward;
    const y = this.world.ground(x, z);
    const target = { x, y: Number.isFinite(y) && Math.abs(y - g.y) < 3 ? y : g.y, z };
    // Two central ankle voxels form the animated sole. Pick the side already closest to the strike.
    const left = dx * Math.cos(g.yaw) - dz * Math.sin(g.yaw) < 0;
    const i = left ? 0 : legs.find(({ c }) => c.part === 'right')!.i;
    const a = g.cell(i), b = g.cell(i + 1);
    const sole = { x: (a.x + b.x) / 2, y: (a.y + b.y - g.unit) / 2, z: (a.z + b.z) / 2 };
    // Do not pose the striking toe through a wall that protects the player. It can strike on its own side instead.
    if (raycastVoxels(this.world.solid, sole.x, Math.max(sole.y, target.y) + .55, sole.z,
      target.x - sole.x, 0, target.z - sole.z, Math.hypot(target.x - sole.x, target.z - sole.z))) {
      target.x = sole.x; target.y = sole.y; target.z = sole.z;
    }
    return { kind: hand ? 'hand' : 'stomp', target, origin, foot: left ? 'left' : 'right', sole,
      radius: (hand ? 2.25 : 2.55) * g.attackReach, height: (hand ? 4.9 : 2.35) * g.unit / CUBE };
  }
  /** Test a chase stance against a virtual removal of only natural ice; walls/masonry still reject it.
   * If the next slab needs more than this frame's allowance, it chips a few and retries later. */
  private crushAhead(g: IceGiant, x: number, z: number, yaw: number, budget: number): number {
    if (!budget || !this.world.canCrushIce || !this.world.crushIce) return 0;
    const cuts = new Map<string, [number, number, number]>();
    const pass = this.sweptStance(g, x, z, yaw, (bx, by, bz) => {
      if (!this.world.solid(bx, by, bz)) return false;
      if (!this.legal(bx, bz) || !this.world.canCrushIce!(bx, by, bz)) return true;
      if (cuts.size < budget) cuts.set(bx + ',' + by + ',' + bz, [bx, by, bz]);
      return false;
    });
    if (!pass || !cuts.size) return 0;
    let changed = 0;
    for (const [bx, by, bz] of cuts.values()) if (this.world.crushIce(bx, by, bz)) changed++;
    return changed;
  }
  /** A footprint must not make an occupied stance illegal. In particular, carving one sole
   * down and raising the other can strand a giant forever before its next swept step. */
  canStampGround(x: number, z: number, next: number): boolean {
    for (const g of this.guards) {
      if (!g.positioned || g.state !== 'standing' || Math.abs(g.x-x) > g.footOffset+2 || Math.abs(g.z-z) > g.footOffset+2) continue;
      const dx = Math.cos(g.yaw) * g.footOffset, dz = Math.sin(g.yaw) * g.footOffset;
      const lx = Math.floor(g.x - dx), lz = Math.floor(g.z + dz);
      const rx = Math.floor(g.x + dx), rz = Math.floor(g.z - dz);
      const left = lx === x && lz === z, right = rx === x && rz === z;
      if (!left && !right) continue;
      const a = left ? next : this.world.ground(lx, lz), b = right ? next : this.world.ground(rx, rz);
      if (!Number.isFinite(a + b) || Math.abs(a - b) > 1.5) return false;
    }
    return true;
  }
  /** Head sight may cross a corner of the protected keep; feet must go around it. */
  private chaseDirection(g: IceGiant, p: Point3): [number, number] {
    const gx = g.x - this.cx, gz = g.z - this.cz, px = p.x - this.cx, pz = p.z - this.cz;
    let dx = p.x - g.x, dz = p.z - g.z;
    const margin = 3 + g.footOffset, width = 36 + margin;
    if (Math.abs(gx) >= 35 && Math.abs(px) < width &&
        ((gz < -1610 && pz >= -1610) || (gz > -1677 && pz <= -1677))) {
      const south = pz >= -1610, edge = south ? -1610 : -1677;
      if (Math.abs(gx + dx * (edge - gz) / dz) < width) {
        dx = Math.sign(gx) * width - gx;
        dz = edge + (south ? margin : -margin) - gz;
      }
    }
    const distance = Math.max(1, Math.hypot(dx, dz));
    return [dx / distance, dz / distance];
  }
  private sideStep(g: IceGiant, heading: number, distance: number): boolean {
    return this.sweptStance(g, g.x + Math.sin(heading) * distance, g.z + Math.cos(heading) * distance, g.yaw);
  }
  private patrolGround(x: number, z: number): boolean {
    const dx = Math.abs(x - this.cx), dz = z - this.cz;
    return !(dx < 36 && dz < -1610 && dz > -1677);
  }
  /** Bodies hold the approaches, but no footprint writes can change the castle or either central entry lane. */
  legal(x: number, z: number): boolean {
    const dx = Math.abs(x - this.cx), dz = z - this.cz;
    const southLane = dz >= -1615 && dz <= -1588, northLane = dz <= -1668 && dz >= -1695;
    return !this.world.protectedGround?.(x, z) && this.patrolGround(x, z) && !(dx <= 5 && (southLane || northLane));
  }
  /** The ordinary controller cannot walk or dash through a standing guard's load-bearing stance.
   * If a save, step or a guarding stride puts the player inside it, any outward move stays possible. */
  stopPlayer(body: Body, from: Point3, solid?: GiantWorld['solid']): boolean {
    if (!this.active) return false;
    const sx = body.x - from.x, sz = body.z - from.z, sq = sx * sx + sz * sz;
    if (sq < 1e-10) return false;
    for (const g of this.guards) {
      if (!g.positioned || g.state !== 'standing' || body.y + body.h <= g.y || body.y >= g.y + g.height) continue;
      const radius = g.coreHalf + body.hw;
      const fx = from.x - g.x, fz = from.z - g.z, start = fx * fx + fz * fz;
      const t = clamp(-(fx * sx + fz * sz) / sq, 0, 1);
      const near = (fx + t * sx) ** 2 + (fz + t * sz) ** 2;
      if (near + .0001 >= radius * radius || (start < radius * radius && (fx + sx) ** 2 + (fz + sz) ** 2 >= start)) continue;
      // Axis-by-axis player movement can rise over the edge of a low roof after translating. Reusing the
      // previous X/Z at the new Y could embed the player in that roof, so only keep Y if the old column fits.
      if (solid && boxHits(solid, from.x, body.y, from.z, body.hw, body.h)) {
        // If a concurrent world edit invalidated even the origin, the player's already-solved endpoint wins.
        if (boxHits(solid, from.x, from.y, from.z, body.hw, body.h)) return false;
        body.y = from.y;
        body.vy = 0;
      }
      body.x = from.x;
      body.z = from.z;
      if (solid) body.onGround = boxHits(solid, body.x, body.y - .025, body.z, body.hw, .025);
      body.vx = 0;
      body.vz = 0;
      return true;
    }
    return false;
  }
  private beamIceSafe(x: number, z: number): boolean {
    const dx = Math.abs(x - this.cx), dz = z - this.cz;
    return this.legal(x, z) && !(dx <= 9 && ((dz >= -1615 && dz <= -1586) || (dz <= -1668 && dz >= -1697)));
  }
  occupiedIceCell(x: number, y: number, z: number): boolean {
    return this.guards.some(g => g.positioned && g.state === 'standing' && y + 1 > g.y && y < g.y + g.height &&
      Math.hypot(x + .5 - g.x, z + .5 - g.z) < g.coreHalf + .72);
  }
  saveBeamIce(): [number, number, number][] {
    return this.beamIce.filter(([x, y, z]) => this.world.isBeamIce?.(x, y, z));
  }
  restoreBeamIce(rows?: readonly [number, number, number][]): void {
    this.beamIce = (rows ?? []).filter(([x, y, z]) => this.beamIceSafe(x, z) && this.world.isBeamIce?.(x, y, z)).slice(0, WARDEN_BEAM_ICE_LIMIT);
  }
  private leaveBeamIce(plan: BeamPlan): void {
    if (!this.world.placeBeamIce) return;
    this.beamIce = this.saveBeamIce();
    if (this.beamIce.length >= WARDEN_BEAM_ICE_LIMIT) return;
    for (let i = plan.path.length - 1; i > 0; i--) {
      const q = plan.path[i];
      if (q.at > plan.front || q.at < 2) continue;
      const x = Math.floor(q.x), y = Math.floor(q.y), z = Math.floor(q.z);
      if (this.beamIceSafe(x, z) && !this.occupiedIceCell(x, y, z) && this.world.placeBeamIce(x, y, z)) {
        this.beamIce.push([x, y, z]);
        return; // one actual successful write, never one per path sample
      }
    }
  }
  private refreshSight(g: IceGiant, p: Point3, dt: number): boolean {
    g.visionDue -= dt;
    if (g.visionDue <= 0) {
      // A giant sees from its head, not a human-height point hidden by every low ice ridge.
      // A destroyed eye must not blind its whole territorial AI; ray attacks still require an eye.
      const eye = g.eye() ?? { x: g.x, y: g.y + g.height * .8, z: g.z };
      const dx = p.x - eye.x, dy = p.y + .9 - eye.y, dz = p.z - eye.z;
      g.visionDue = .22 + (g.id % 6) * .035;
      g.seesPlayer = !raycastVoxels((x, y, z) => this.world.solid(x, y, z) &&
        !(this.legal(x, z) && this.world.canCrushIce?.(x, y, z)), eye.x, eye.y, eye.z, dx, dy, dz, Math.hypot(dx, dy, dz));
      if (g.seesPlayer) g.sightMemory = 1.6;
    }
    g.sightMemory = Math.max(0, g.sightMemory - dt);
    return g.sightMemory > 0;
  }
  /** The live threat, not merely being near a loaded castle or a downed giant. */
  engagedAt(p: Point3): boolean {
    if (!this.active) return false;
    return this.guards.some(g => {
      if (!g.positioned || g.state !== 'standing' || Math.hypot(p.x - g.x, p.z - g.z) > WARDEN_TICK_REACH) return false;
      if (g.windup > 0 || g.settleStrike > 0 || this.beam?.guard === g.id) return true;
      return g.engagedFor > 0 && Math.hypot(p.x - g.homeX, p.z - g.homeZ) < WARDEN_TERRITORY
        && Math.abs(p.y - g.y) < 20;
    });
  }

  suspend(): void {
    if (this.active) for (const g of this.guards) {
      g.windup = g.settleStrike = g.engagedFor = g.sightMemory = 0;
      g.visionDue = 0;
      g.seesPlayer = false;
      g.attack = undefined;
    }
    this.active = false;
    this.clearBeam();
  }
  private clearBeam(): void {
    if (this.plan) {
      this.beamGap = this.plan.recharge;
      this.plan.guard.beamAfterMelee = this.plan.guard.attacks + 1;
    }
    this.plan = undefined;
    this.beam = undefined;
  }
  /** X/Z is a straight line. Follow unobstructed ground and stop at solid cover or a discontinuity. */
  private beamPath(g: IceGiant, p: BeamPlayer): WardenBeamPoint[] {
    const dx = p.x - g.x, dz = p.z - g.z, length = Math.hypot(dx, dz);
    if (length < 1e-4) return [];
    const ground = this.world.ground(g.x, g.z);
    if (!Number.isFinite(ground)) return [];
    const start = { x: g.x, y: ground + .11, z: g.z, at: 0 };
    const path = [start];
    const range = Math.min(BEAM_RANGE, length + 4);
    for (let t = BEAM_STEP; t <= range; t += BEAM_STEP) {
      const x = g.x + (dx / length) * t, z = g.z + (dz / length) * t;
      const base = this.world.ground(x, z), next = { x, y: base + .11, z, at: t };
      const last = path[path.length - 1];
      if (!Number.isFinite(base) || !this.world.solid(Math.floor(x), Math.floor(base) - 1, Math.floor(z)) ||
        Math.abs(next.y - last.y) > 1.05 || this.beamSegmentBlocked(last, next)) break;
      path.push(next);
    }
    return path;
  }
  private beamSegmentBlocked(a: Point3, b: Point3): boolean {
    const dx = b.x - a.x, dz = b.z - a.z, y = Math.max(a.y, b.y), dist = Math.hypot(dx, dz);
    // A ground-following ray climbs a single course like a height-field trace, not a diagonal into the riser.
    // Always check both original altitudes too: ice added after declaration still interrupts the sweep.
    const occupied = (p: Point3) => this.world.solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
    return occupied(a) || occupied(b) || !!raycastVoxels(this.world.solid, a.x, y, a.z, dx, 0, dz, dist);
  }
  private beamTip(path: readonly WardenBeamPoint[], position: number): Point3 {
    const end = path[path.length - 1];
    if (position >= end.at) return end;
    const i = Math.floor(position / BEAM_STEP), a = path[i], b = path[i + 1], f = (position - a.at) / (b.at - a.at);
    const x = a.x + f * (b.x - a.x), z = a.z + f * (b.z - a.z);
    const inNextCell = Math.floor(x) === Math.floor(b.x) && Math.floor(z) === Math.floor(b.z);
    return { x, y: inNextCell ? b.y : a.y, z };
  }
  private beamTouches(p: BeamPlayer, plan: BeamPlan, a: number, b: number): boolean {
    const first = plan.path[0], last = plan.path[plan.path.length - 1], length = last.at;
    if (length <= 0) return false;
    const ux = (last.x - first.x) / length, uz = (last.z - first.z) / length;
    const dx = p.x - first.x, dz = p.z - first.z, along = dx * ux + dz * uz;
    const radius = (p.hw ?? .32) + .18;
    const nearest = clamp(along, a, b), lateral = dx * uz - dz * ux;
    if ((along - nearest) ** 2 + lateral ** 2 > radius ** 2) return false;
    const at = this.beamTip(plan.path, nearest);
    // Give standing feet a small epsilon on raised ice courses, but keep a real jump/dodge and see actual cover.
    if (p.y + (p.h ?? 1.55) < at.y - .04 || p.y > at.y + .93) return false;
    const tx = p.x - at.x, ty = p.y + .45 - (at.y + .08), tz = p.z - at.z;
    return !raycastVoxels(this.world.solid, at.x, at.y + .08, at.z, tx, ty, tz, Math.hypot(tx, ty, tz));
  }
  private updateBeam(dt: number, p: BeamPlayer): void {
    if (!this.world.freeze) return;
    if (this.plan === undefined) {
      this.beamGap = Math.max(0, this.beamGap - dt);
      if (this.beamGap > 0) return;
      let chosen: { guard: IceGiant; path: WardenBeamPoint[]; dist: number } | undefined;
      for (const g of this.guards) {
        const dist = Math.hypot(p.x - g.x, p.z - g.z);
        if (!g.positioned || g.state !== 'standing' || !g.seesPlayer || g.engagedFor <= 0 || Math.abs(g.y - p.y) >= 10 || (g.engagedFor < 1.8 && !g.attacks) || g.attacks < g.beamAfterMelee || g.windup > 0 || !g.eye() ||
            dist < 6.3 || dist > 21 || (chosen && dist >= chosen.dist)) continue;
        const path = this.beamPath(g, p);
        if ((path.at(-1)?.at ?? 0) < dist) continue;
        chosen = { guard: g, path, dist };
      }
      if (!chosen) { this.beamGap = .11; return; }
      const timing = wardenBeamTiming(this.seed ?? 0, this.beamTurn++);
      this.plan = { guard: chosen.guard, stage: 'charge', left: timing.charge, recharge: timing.recharge, front: 0, path: chosen.path, tested: false };
      this.world.cue?.('beam-charge', chosen.path[0]);
    }
    const plan = this.plan, eye = plan.guard.eye();
    if (!eye || plan.guard.state !== 'standing' || !plan.guard.positioned) { this.clearBeam(); return; }
    plan.left -= dt;
    if (plan.stage === 'charge') {
      // The floor line is the declaration itself. Never recompute the target, even during the first charging second.
      if (plan.left <= 0) {
        plan.stage = 'locked';
        plan.left = WARDEN_LOCK_SECONDS;
        this.world.cue?.('beam-lock', plan.path[Math.floor(plan.path.length * .75)]);
      }
    } else if (plan.stage === 'locked' && plan.left <= 0) {
      plan.stage = 'sweep';
      this.world.cue?.('beam-fire', plan.path[0]);
    } else if (plan.stage === 'sweep') {
      const from = plan.front, maximum = plan.path[plan.path.length - 1].at;
      let to = Math.min(maximum, from + dt * BEAM_SPEED);
      // A wall placed during the warning still protects the player. Never widen or turn the locked trace.
      let cursor = from;
      for (let next = Math.min(to, from + BEAM_STEP); cursor < to - 1e-6; next = Math.min(to, cursor + BEAM_STEP)) {
        if (this.beamSegmentBlocked(this.beamTip(plan.path, cursor), this.beamTip(plan.path, next))) {
          to = cursor;
          plan.path = plan.path.filter(q => q.at <= cursor);
          if (!plan.path.length) { this.clearBeam(); return; }
          to = Math.min(cursor, plan.path[plan.path.length - 1].at);
          break;
        }
        cursor = next;
      }
      if (Math.floor(to / 4) > Math.floor(from / 4))
        this.world.cue?.('beam-track', this.beamTip(plan.path, to));
      if (to > from && !plan.tested && this.beamTouches(p, plan, from, to)) {
        plan.tested = true;
        if (this.world.freeze(BEAM_FREEZE)) this.world.cue?.('beam-hit', { x:p.x, y:p.y+.5, z:p.z });
      }
      plan.front = Math.min(to, plan.path[plan.path.length - 1].at);
      if (plan.front >= plan.path[plan.path.length - 1].at - 1e-5) {
        if (!plan.tested) this.leaveBeamIce(plan);
        this.clearBeam();
        return;
      }
    }
    this.beam = { guard: plan.guard.id, phase: plan.stage, eye, path: plan.path, tip: this.beamTip(plan.path, plan.front) };
  }
  tick(dt: number, p: BeamPlayer): void {
    if (Math.abs(p.x - this.cx) >= 175 || Math.abs(p.z - this.cz + 1610) >= 165) { this.suspend(); return; }
    const here = this.world.ground(p.x, p.z);
    const altitude = Number.isFinite(here) ? here : this.world.ground(this.cx, this.cz - 1601);
    if (Math.abs(p.y - altitude) >= 52) {
      this.suspend(); return;
    }
    this.active = true;
    this.meleeCueDue = Math.max(0, this.meleeCueDue - dt);
    this.meleeImpactDue = Math.max(0, this.meleeImpactDue - dt);
    let crushLeft = WARDEN_CRUSH_PER_TICK;
    let placements = this.guards.length <= 3 ? 3 : 2;
    for (const g of this.guards) {
      if (!g.positioned) {
        g.retryPlacement -= dt;
        if (g.retryPlacement > 0 || !placements)
          continue;
        placements--;
        if (!this.place(g, g.pendingPose ? g.x : g.homeX, g.pendingPose ? g.z : g.homeZ)) {
          g.retryPlacement = 3;
          continue;
        }
      }
      if (g.state === 'shattered')
        continue;
      if (g.state === 'falling') {
        g.fall += dt;
        if (g.fall >= .85) {
          g.state = 'shattered';
          this.world.shatter(g.x, g.y + 1, g.z, g.id);
        }
        continue;
      }
      const dx = p.x - g.x, dz = p.z - g.z, dist = Math.hypot(dx, dz), home = Math.hypot(p.x - g.homeX, p.z - g.homeZ);
      if (dist > WARDEN_TICK_REACH && !g.windup && this.plan?.guard !== g) continue;
      if (this.unsupported(g, g.x, g.z, g.yaw)) { this.topple(g); continue; }
      const guarded = home < WARDEN_TERRITORY && Math.abs(p.y - g.y) < 20;
      const chase = guarded && this.refreshSight(g, p, dt);
      if (!chase) { g.previousRange = Infinity; g.detourLeft = 0; g.probeDue = 0; }
      if (!guarded) { g.sightMemory = g.visionDue = 0; g.seesPlayer = false; }
      g.engagedFor = chase ? Math.min(7, g.engagedFor + dt) : 0;
      g.cooldown -= dt;
      g.settleStrike = Math.max(0, g.settleStrike - dt);
      g.assessment = Math.max(0, g.assessment - dt);
      if (!g.windup && g.settleStrike === 0) g.attack = undefined;
      if (this.plan?.guard === g) continue; // the marked origin stays pinned from charge to release
      if (g.windup > 0 && g.attack) {
        const attack = g.attack;
        g.windup = Math.max(0, g.windup - dt);
        if (!g.windup) {
          if (attack.kind === 'hand' && g.gone.has(wrist)) { g.attack = undefined; continue; }
          g.settleStrike = IMPACT_TIME;
          if (dist < 20 && this.meleeImpactDue === 0) {
            this.meleeImpactDue = .30;
            this.world.cue?.(attack.kind, attack.target);
          }
          if (Math.hypot(p.x - attack.target.x, p.z - attack.target.z) <= attack.radius + (p.hw ?? .32) &&
            p.y >= attack.target.y - 1 && p.y <= attack.target.y + attack.height && this.clearAttack(g, p, attack))
            this.world.strike(attack.kind === 'stomp' ? 8 : 6);
        }
      } else if (chase && dist < 4.9 * g.attackReach && g.cooldown <= 0 && this.meleeCueDue === 0) {
        const strike = this.declareStrike(g, p);
        if (this.clearAttack(g, p, strike)) {
          g.attacks++;
          g.attack = strike;
          g.windup = strike.kind === 'stomp' ? STOMP_TIME : MAUL_TIME;
          g.cooldown = 2.65;
          this.meleeCueDue = .30;
          this.world.cue?.(strike.kind === 'stomp' ? 'stomp-windup' : 'maul-windup', strike.origin);
        }
      } else if (chase && g.assessment === 0 && dist > 2.9 * g.unit / CUBE && g.settleStrike === 0) {
        let [vx, vz] = this.chaseDirection(g, p);
        for (const other of this.guards)
          if (other !== g && other.positioned && other.state === 'standing') {
            const sx = g.x - other.x, sz = g.z - other.z, d = Math.hypot(sx, sz);
            const spacing = this.clearBetween(g, other) + 4.4;
            if (d > 0 && d < spacing) {
              vx += sx / d * (spacing - d) / 5;
              vz += sz / d * (spacing - d) / 5;
            }
          }
        const mag = Math.hypot(vx, vz), step = Math.min(dt, .06) * WARDEN_PACE * g.unit / CUBE * Math.min(1, mag), forward = Math.atan2(vx, vz);
        const turn = Math.atan2(Math.sin(forward - g.yaw), Math.cos(forward - g.yaw));
        const first = g.yaw + clamp(turn, -dt * 3.6, dt * 3.6);
        const turnOrder = g.id % 2 ? [0, .52, -.52, .94, -.94] : [0, -.52, .52, -.94, .94];
        let heading: number | undefined, bodyYaw: number | undefined;
        g.probeDue -= dt;
        if (g.probeDue <= 0) {
          if (dist > 10 && dist >= g.previousRange - .8) {
            // A legal shuffle can make no progress too. Compare range over seconds,
            // not frames, then commit to the best reachable flank before replanning.
            const side = (g.id + g.escapePass++) % 2 ? 1 : -1;
            for (const a of [forward+side*1.1,forward-side*1.1,forward+side*1.58,forward-side*1.58,forward+Math.PI]) {
              if (this.sideStep(g, a, 1.8)) {
                g.detourHeading = a; g.detourLeft = 1.35; break;
              }
            }
          }
          g.previousRange = dist;
          g.probeDue = 2 + (g.id % 4) * .1;
        }
        // A giant can side-step with both soles still facing forward. Do not retry
        // the identical five forward poses forever after a corner or another body bars them.
        g.detourLeft = Math.max(0, g.detourLeft - dt);
        if (g.detourLeft > 0) {
          const a = g.detourHeading;
          if (this.sideStep(g, a, step)) { heading = a; bodyYaw = g.yaw; }
          else g.detourLeft = 0;
        }
        for (const offset of turnOrder) {
          if (heading !== undefined) break;
          const yaw = first + offset, nx = g.x + Math.sin(yaw) * step, nz = g.z + Math.cos(yaw) * step;
          if (this.sweptStance(g, nx, nz, yaw)) { heading = yaw; break; }
          if (offset !== 0) continue;
          if (this.unsupported(g, nx, nz, yaw) && this.clearHull(g, nx, nz, yaw, g.y, this.world.solid)) {
            g.x = nx; g.z = nz; g.yaw = yaw;
            this.topple(g);
            break;
          }
          if (crushLeft > 0) {
            const cuts = this.crushAhead(g, nx, nz, yaw, crushLeft);
            crushLeft -= cuts;
            if (cuts > 0) {
              if (this.sweptStance(g, nx, nz, yaw)) heading = yaw;
              break;
            }
          }
        }
        if (g.state !== 'standing') continue;
        if (heading === undefined) {
          const side = g.id%2 ? 1 : -1;
          for (const angle of [0,side*.8,-side*.8,side*1.57,-side*1.57,side*2.35,-side*2.35,Math.PI]) {
            const a = forward+angle;
            // Look two strides ahead; a one-frame shuffle just trades one deadlock for another.
            const reach = .65;
            if (this.sideStep(g, a, reach) && this.sideStep(g, a, step)) {
              heading = g.detourHeading = a; bodyYaw = g.yaw; g.detourLeft = .55; break;
            }
          }
        }
        if (heading === undefined) g.assessment = .17 + (g.id % 5) * .028;
        else {
          g.x += Math.sin(heading) * step;
          g.z += Math.cos(heading) * step;
          g.yaw = bodyYaw ?? heading;
          const was = Math.floor(g.phase / Math.PI);
          g.phase += dt * 4.1 * 0.7;
          if (Math.floor(g.phase / Math.PI) !== was) {
            const sign = was % 2 ? 1 : -1;
            const fx = Math.floor(g.x + sign * g.footOffset * Math.cos(g.yaw)), fz = Math.floor(g.z - sign * g.footOffset * Math.sin(g.yaw));
            const floor = this.world.ground(fx, fz);
            if (Number.isFinite(floor) && this.legal(fx, fz))
              this.world.step(fx, Math.floor(floor) - 1, fz, Math.sin(g.yaw), Math.cos(g.yaw));
          }
        }
      }
      // A disengaged warden does not walk home. Its contacts still respond to real world edits.
      const left = this.sole(g, g.x, g.z, g.yaw, -1), right = this.sole(g, g.x, g.z, g.yaw, 1);
      if (Number.isFinite(left + right) && Math.abs(left - right) <= 1.5) {
        const planted = clamp(.5 - Math.sin(g.phase) * .5, 0, 1);
        g.y = left * (1 - planted) + right * planted;
        g.leftLift = left - g.y;
        g.rightLift = right - g.y;
      }
    }
    this.updateBeam(dt, p);
    // Navigation separation is advisory; resolve actual overlap even when both are attacking.
    for (let i = 0; i < this.guards.length; i++)
      for (let j = i + 1; j < this.guards.length; j++) {
        const a = this.guards[i], b = this.guards[j];
        if (!a.positioned || !b.positioned || a.state !== 'standing' || b.state !== 'standing' || a.y >= b.y + b.height || b.y >= a.y + a.height)
          continue;
        const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz);
        const minimum = this.clearBetween(a, b);
        if (d < minimum) {
          const delta = (minimum - d) / 2, sx = d ? dx / d : 1, sz = d ? dz / d : 0;
          if (a.engagedFor > 0 && this.plan?.guard !== a && !a.attack && this.sweptStance(a, a.x + sx * delta, a.z + sz * delta, a.yaw)) {
            a.x += sx * delta;
            a.z += sz * delta;
          }
          if (b.engagedFor > 0 && this.plan?.guard !== b && !b.attack && this.sweptStance(b, b.x - sx * delta, b.z - sz * delta, b.yaw)) {
            b.x -= sx * delta;
            b.z -= sz * delta;
          }
        }
      }
  }
  /** Intent particles are sampled along their path by the game's projectile walker. Positive intent is not excavation. */
  touch(x: number, y: number, z: number, mining: number): boolean {
    if (!this.active)
      return false;
    for (const g of this.guards) {
      const attackMargin = g.attack ? (g.attack.kind === 'hand' ? 4.5 : 2) * g.unit / CUBE : 0;
      if (!g.positioned || g.state !== 'standing' || Math.abs(x - g.x) > g.morph.radius + attackMargin ||
        Math.abs(z - g.z) > g.morph.radius + attackMargin || y < g.y + Math.min(g.leftLift, g.rightLift, 0) - .2 ||
        y > g.y + g.height + .6 + attackMargin) continue;
      const co = Math.cos(g.yaw), si = Math.sin(g.yaw);
      for (let i = 0; i < g.cells.length; i++) {
        if (g.gone.has(i))
          continue;
        const c = g.cell(i), dx = x - c.x, dz = z - c.z;
        if (Math.max(Math.abs(dx * co - dz * si), Math.abs(y - c.y), Math.abs(dx * si + dz * co)) <= g.unit * (g.cells[i].size ?? 1) / 2 + .035) {
          if (mining > 0)
            g.hit(i, mining);
          return true;
        }
      }
    }
    return false;
  }
  save(): GiantSave[] { return this.guards.filter(g => g.positioned || g.pendingPose).map(g => g.save()); }
  restore(entries: readonly GiantSave[], count?: number): void {
    this.clearBeam();
    this.beamGap = 2.2;
    this.beamTurn = 0;
    this.meleeCueDue = this.meleeImpactDue = 0;
    if (count !== undefined) this.resize(count);
    for (const e of entries) {
      const g = this.guards[e.id];
      if (!g) continue;
      // The pose is not the identity. Even an old out-of-leash pose must never regenerate a saved missing limb.
      const goodPose=this.legalAnchor(g,e.x,e.z);
      g.setVariant(e.variant); // an absent rank is the former canonical body, not the current seed's preferred size
      g.windup = g.settleStrike = g.engagedFor = g.visionDue = g.sightMemory = g.beamAfterMelee = g.attacks = 0;
      g.attack = undefined;
      g.previousRange = Infinity; g.detourLeft = g.probeDue = g.escapePass = 0;
      g.seesPlayer = false;
      g.cooldown = 1.5;
      g.gone.clear();
      for (const n of e.missing)
        if (Number.isInteger(n) && n >= 0 && n < g.cells.length)
          g.gone.add(n);
      g.restoreDamage(e.legDamage, e.bodyDamage);
      g.positioned = true;
      g.x = goodPose?e.x:g.homeX;
      g.z = goodPose?e.z:g.homeZ;
      const restored = this.world.ground(g.x, g.z);
      const homeGround = this.world.ground(g.homeX, g.homeZ);
      g.y = Number.isFinite(restored) ? restored : Number.isFinite(homeGround) ? homeGround : 0;
      g.yaw = e.yaw;
      g.phase = e.gait;
      // Recover the same two-foot height used while walking, even if the centre is a rut.
      const left = this.sole(g, g.x, g.z, g.yaw, -1), right = this.sole(g, g.x, g.z, g.yaw, 1);
      if (e.state === 'standing' && Number.isFinite(left + right) && Math.abs(left - right) <= 1.5) {
        const planted = clamp(.5 - Math.sin(g.phase) * .5, 0, 1);
        g.y = left * (1 - planted) + right * planted;
      }
      g.fall = clamp(e.fall, 0, .85);
      g.state = e.state !== 'standing' ? e.state : hasFootprint(g.gone) ? 'standing' : 'falling';
      if (g.state === 'standing' && !this.passable(g, g.x, g.z, g.yaw)) {
        g.positioned = false;
        g.pendingPose = true;
        g.retryPlacement = 0;
        this.place(g, g.x, g.z); // do not edit the obstructing world, restore hit state even if the whole area is blocked
      }
    }
  }
}
