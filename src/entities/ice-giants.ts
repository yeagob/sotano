import { raycastVoxels } from '../physics/raycast';
import { boxHits } from '../physics/voxel-collide';
import { BASE_STATS } from '../core/stats';
// The gate wardens have no HP/actor entry. Each numbered cube is either present or absent.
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
}
export interface GiantWorld {
  ground(x: number, z: number): number;
  solid(x: number, y: number, z: number): boolean;
  step(x: number, y: number, z: number, dx: number, dz: number): void;
  strike(points: number): void;
  shatter(x: number, y: number, z: number): void;
}
const anchors = [[-42, -1604], [42, -1604], [22, -1582]] as const;
const reach = 58;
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
export function wardenLegHardness(rank?: WardenRank): number { return BASE_STATS.mining * ([10, 20, 50] as const)[rank ?? 0]; }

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
  private readonly legDamage = new Map<number, number>();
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
  swing: 'hand' | 'stomp' = 'stomp';
  attacks = 0;
  variant: WardenRank | undefined = undefined;
  morph: Morph = oldMorph;
  private profiles: Partial<Record<WardenRank, Morph>> = {};
  constructor(readonly id: number, readonly homeX: number, readonly homeZ: number, private readonly seed = 0, readonly desired?: WardenRank) { this.x = homeX; this.z = homeZ; }
  setVariant(rank?: WardenRank): void {
    this.variant = rank;
    this.morph = rank === undefined ? oldMorph : (this.profiles[rank] ??= buildMorph(this.seed, this.id, rank));
  }
  get cells() { return this.morph.cells; }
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
    const slam = this.windup > 0 ? Math.sin((0.55 - this.windup) * Math.PI / 0.55) : 0;
    let z = c.z * cube + scale * (stride * .58 + arm * s * .25 + (arm === 1 && this.swing === 'hand' ? slam * (c.x >= 4 ? 1.65 : 1.0) : 0));
    const stomp = leg === -1 && this.swing === 'stomp' ? slam * .85 * legReach : 0;
    let y = (c.y + .5) * cube + floorAdapt * legReach + scale * (Math.max(0, stride) * .43 + stomp + (arm === 1 && this.swing === 'hand' ? slam * .55 : 0));
    const tilt = (Math.PI / 2) * Math.min(1, this.fall / 0.85) ** 2, side = this.id % 2 === 0 ? 1 : -1;
    // Transfer the upper body's weight toward the planted leg while the other foot swings.
    const impact = this.swing === 'hand' ? (this.windup > 0 ? clamp((.36 - this.windup) / .36, 0, 1) : this.settleStrike / .24) : 0;
    let lateral = c.x * cube - scale * s * .22 * Math.min(1, c.y / (HIP + 1));
    if (arm === 1 && impact > 0) {
      const wristY = (this.cells[wrist].y + .5) * cube, dynamic = weaponIds.includes(i) ? 1 : clamp((14.5 - c.y) / 5.5, 0, 1);
      // The giant leans its fist down and drives the maul head forward and down; clearance and shots use the exact same transform.
      if (weaponIds.includes(i)) {
        const dy = y - wristY, dz = z - this.cells[wrist].z * cube, angle = impact * 2.6;
        y = wristY + dy * Math.cos(angle) - dz * Math.sin(angle);
        z = dy * Math.sin(angle) + dz * Math.cos(angle);
      }
      y -= impact * dynamic * 2 * scale;
      z += impact * dynamic * 1.55 * scale;
      lateral -= impact * dynamic * 1.1 * scale;
    }
    const x = lateral * Math.cos(tilt) + side * y * Math.sin(tilt);
    return { x: this.x + x * Math.cos(this.yaw) + z * Math.sin(this.yaw), y: this.y + y * Math.cos(tilt) - side * lateral * Math.sin(tilt), z: this.z + z * Math.cos(this.yaw) - x * Math.sin(this.yaw) };
  }
  get legHardness(): number { return wardenLegHardness(this.variant); }
  damageOn(i: number): number { return this.legDamage.get(i) ?? 0; }
  /** Visible fracture stage, from intact to widened diagonal cracks. */
  crackAt(i: number): number {
    const damage = this.damageOn(i);
    return damage > 0 ? Math.min(4, 1 + Math.floor(4 * damage / this.legHardness)) : 0;
  }
  /** Uses mining, not projection damage; positive intentions never call this. */
  hit(i: number, mining: number): boolean {
    if (this.state !== 'standing' || !Number.isInteger(i) || i < 0 || i >= this.cells.length || this.gone.has(i) || !Number.isFinite(mining) || mining <= 0)
      return false;
    if (isWardenLeg(i)) {
      const total = this.damageOn(i) + mining;
      if (total + 1e-8 < this.legHardness) {
        this.legDamage.set(i, total);
        return true;
      }
    }
    this.legDamage.delete(i);
    this.gone.add(i);
    if (i === wrist || this.cells[i].detail === 'grip')
      for (const weapon of weaponIds)
        this.gone.add(weapon);
    if (isWardenLeg(i) && !hasFootprint(this.gone)) {
      this.state = 'falling';
      this.windup = 0;
    }
    return true;
  }
  save(): GiantSave {
    return { id: this.id, x: this.x, z: this.z, yaw: this.yaw, missing: [...this.gone], state: this.state, fall: this.fall, gait: this.phase,
      ...(this.variant === undefined ? {} : { variant: this.variant }),
      ...(this.legDamage.size ? { legDamage: [...this.legDamage] } : {}) };
  }
  restoreLegDamage(saved?: readonly [number, number][]): void {
    this.legDamage.clear();
    for (const [i, damage] of saved ?? [])
      if (isWardenLeg(i) && !this.gone.has(i) && damage > 0 && damage < this.legHardness)
        this.legDamage.set(i, damage);
  }
}
export class IceGiants {
  readonly guards: IceGiant[];
  active = false;
  constructor(readonly cx: number, readonly cz: number, readonly world: GiantWorld, seed?: number) {
    const offset = seed === undefined ? 0 : signature(seed) % 3;
    this.guards = anchors.map(([x, z], i) => new IceGiant(i, cx + x, cz + z, seed, seed === undefined ? undefined : ((i + offset) % 3) as WardenRank));
  }
  /** Both planted soles need actual solids, a climbable height difference, and a clear core/body column.
   * Modern profiles include the idle weapon and pauldron tips, without treating them as structural anchors. */
  private legalAnchor(g:IceGiant,x:number,z:number):boolean {
    return Number.isFinite(x) && Number.isFinite(z) && Math.hypot(x-g.homeX,z-g.homeZ)<=reach+12 && this.legal(x,z);
  }
  private passable(g: IceGiant, x: number, z: number, yaw: number): boolean {
    if (!this.legalAnchor(g,x,z))
      return false;
    const ax = Math.cos(yaw) * g.footOffset, az = -Math.sin(yaw) * g.footOffset;
    const lx = Math.floor(x - ax), lz = Math.floor(z - az), rx = Math.floor(x + ax), rz = Math.floor(z + az);
    const ly = this.world.ground(lx, lz), ry = this.world.ground(rx, rz), base = Math.max(ly, ry);
    if (!this.legal(lx, lz) || !this.legal(rx, rz) || !Number.isFinite(base) || Math.abs(ry - ly) > 1.5 || Math.abs(base - this.world.ground(g.x, g.z)) > 1.5)
      return false;
    const solid = this.world.solid;
    if (!solid(lx, Math.floor(ly) - 1, lz) || !solid(rx, Math.floor(ry) - 1, rz))
      return false;
    // Climb one-block steps, never walk the chest through a tall wall or under a low overhang.
    if (g.variant !== undefined)
      return !g.morph.slabs.some(s => slabHits(solid, s, x, base, z, yaw));
    return !boxHits(solid, x, base + 1.01, z, WARDEN_CORE_HALF_WIDTH, shoulderTop - 1.0) && !boxHits(solid, x, base + shoulderTop, z, 1.46, WARDEN_HEIGHT - shoulderTop + .08);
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
  private sweptStance(g: IceGiant, x: number, z: number, yaw: number): boolean {
    if (!this.passable(g, x, z, yaw)) return false;
    if (g.variant === undefined) return true;
    const turn = Math.atan2(Math.sin(yaw - g.yaw), Math.cos(yaw - g.yaw));
    const steps = Math.ceil(Math.max(Math.abs(turn) / .20, Math.hypot(x - g.x, z - g.z) / .35));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (!this.passable(g, g.x + (x - g.x) * t, g.z + (z - g.z) * t, g.yaw + turn * t)) return false;
    }
    return true;
  }
  private clearAttack(g: IceGiant, p: Point3): boolean {
    const hand = g.swing === 'hand';
    if (hand && g.gone.has(wrist))
      return false;
    const from = g.cell(hand ? wrist : 0);
    // Use the near sole/hand as an attack origin. Even a low parapet must protect a player on the far side.
    const targetY = p.y + (hand ? 1.15 : .40), dx = p.x - from.x, dy = targetY - from.y, dz = p.z - from.z;
    const originY = g.y + (hand ? 3.5 : .65) * g.unit / CUBE;
    const dx2 = p.x - g.x, dy2 = targetY - originY, dz2 = p.z - g.z;
    return !raycastVoxels(this.world.solid, g.x, originY, g.z, dx2, dy2, dz2, Math.hypot(dx2, dy2, dz2)) &&
      !raycastVoxels(this.world.solid, from.x, from.y, from.z, dx, dy, dz, Math.hypot(dx, dy, dz));
  }
  /** Restrict feet to the outer approach: neither castle nor the old test-bench landing can be frozen over. */
  legal(x: number, z: number): boolean {
    const dx = Math.abs(x - this.cx), dz = z - this.cz;
    return !(dx < 36 && dz < -1610) && !(dx <= 5 && dz >= -1615 && dz <= -1595);
  }
  tick(dt: number, p: Point3): void {
    this.active = Math.abs(p.x - this.cx) < 120 && Math.abs(p.z - this.cz + 1610) < 128 && Math.abs(p.y - this.world.ground(p.x, p.z)) < 42;
    if (!this.active)
      return;
    for (const g of this.guards) {
      if (!g.positioned) {
        g.retryPlacement -= dt;
        if (g.retryPlacement > 0)
          continue;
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
          this.world.shatter(g.x, g.y + 1, g.z);
        }
        continue;
      }
      const dx = p.x - g.x, dz = p.z - g.z, dist = Math.hypot(dx, dz), home = Math.hypot(p.x - g.homeX, p.z - g.homeZ);
      const chase = home < reach && Math.abs(p.y - this.world.ground(g.x, g.z)) < 12;
      const tx = chase ? p.x : g.homeX, tz = chase ? p.z : g.homeZ, len = Math.hypot(tx - g.x, tz - g.z);
      let vx = (tx - g.x) / Math.max(1, len), vz = (tz - g.z) / Math.max(1, len);
      for (const other of this.guards)
        if (other !== g && other.positioned && other.state === 'standing') {
          const sx = g.x - other.x, sz = g.z - other.z, d = Math.hypot(sx, sz);
          const spacing = this.clearBetween(g, other) + 5.4;
          if (d > 0 && d < spacing) {
            vx += sx / d * (spacing - d) / 5;
            vz += sz / d * (spacing - d) / 5;
          }
        }
      g.cooldown -= dt;
      g.settleStrike = Math.max(0, g.settleStrike - dt);
      if (g.windup > 0) {
        g.windup = Math.max(0, g.windup - dt);
        if (!g.windup)
          g.settleStrike = .24;
        if (!g.windup && this.clearAttack(g, p) && dist < (g.swing === 'stomp' ? 4.6 : 5.6) * g.attackReach && Math.abs(p.y - g.y) < (g.swing === 'stomp' ? 2.8 : 5.5) * g.unit / CUBE)
          this.world.strike(g.swing === 'stomp' ? 8 : 6);
      }
      else if (chase && dist < 4.8 * g.attackReach && g.cooldown <= 0) {
        const hand = !g.gone.has(wrist);
        g.swing = g.attacks++ % 2 && hand ? 'hand' : 'stomp';
        g.windup = .55;
        g.cooldown = 2.65;
      }
      else if (len > (chase ? 3.8 * g.unit / CUBE : .3)) {
        const mag = Math.max(1, Math.hypot(vx, vz)), step = Math.min(dt, .06) * 2.4 * g.unit / CUBE * Math.min(1, Math.hypot(vx, vz) / mag), forward = Math.atan2(vx, vz);
        const turnOrder = g.id % 2 ? [0, .65, -.65, 1.25, -1.25] : [0, -.65, .65, -1.25, 1.25];
        const heading = turnOrder.map(offset => forward + offset).find(yaw => this.sweptStance(g, g.x + Math.sin(yaw) * step, g.z + Math.cos(yaw) * step, yaw));
        if (heading !== undefined) {
          const nx = g.x + Math.sin(heading) * step, nz = g.z + Math.cos(heading) * step;
          g.x = nx;
          g.z = nz;
          g.yaw = heading;
          const was = Math.floor(g.phase / Math.PI);
          g.phase += dt * 3.8;
          if (Math.floor(g.phase / Math.PI) !== was) {
            const sign = was % 2 ? 1 : -1, fx = Math.floor(g.x + sign * g.footOffset * Math.cos(g.yaw)), fz = Math.floor(g.z - sign * g.footOffset * Math.sin(g.yaw));
            if (this.legal(fx, fz))
              this.world.step(fx, Math.floor(this.world.ground(fx, fz)) - 1, fz, Math.sin(g.yaw), Math.cos(g.yaw));
          }
        }
      }
      // Pelvis follows the weighted stance contacts; the legs flex on uneven terrain.
      const ax = g.footOffset * Math.cos(g.yaw), az = -g.footOffset * Math.sin(g.yaw);
      const left = this.world.ground(g.x - ax, g.z - az), right = this.world.ground(g.x + ax, g.z + az);
      const planted = clamp(.5 - Math.sin(g.phase) * .5, 0, 1);
      g.y = left * (1 - planted) + right * planted;
      g.leftLift = left - g.y;
      g.rightLift = right - g.y;
    }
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
          if (this.sweptStance(a, a.x + sx * delta, a.z + sz * delta, a.yaw)) {
            a.x += sx * delta;
            a.z += sz * delta;
          }
          if (this.sweptStance(b, b.x - sx * delta, b.z - sz * delta, b.yaw)) {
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
      if (!g.positioned || g.state !== 'standing' || Math.abs(x - g.x) > g.morph.radius || Math.abs(z - g.z) > g.morph.radius || y < g.y + Math.min(g.leftLift, g.rightLift, 0) - .2 || y > g.y + g.height + .6)
        continue;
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
  restore(entries: readonly GiantSave[]): void {
    for (const e of entries) {
      const g = this.guards[e.id];
      if (!g) continue;
      // The pose is not the identity. Even an old out-of-leash pose must never regenerate a saved missing limb.
      const goodPose=this.legalAnchor(g,e.x,e.z);
      g.setVariant(e.variant); // an absent rank is the former canonical body, not the current seed's preferred size
      g.gone.clear();
      for (const n of e.missing)
        if (Number.isInteger(n) && n >= 0 && n < g.cells.length)
          g.gone.add(n);
      g.restoreLegDamage(e.legDamage);
      g.positioned = true;
      g.x = goodPose?e.x:g.homeX;
      g.z = goodPose?e.z:g.homeZ;
      g.y = this.world.ground(g.x, g.z);
      g.yaw = e.yaw;
      g.phase = e.gait;
      g.fall = clamp(e.fall, 0, .85);
      g.state = hasFootprint(g.gone) ? 'standing' : e.state === 'shattered' ? 'shattered' : 'falling';
      if (g.state === 'standing' && !this.passable(g, g.x, g.z, g.yaw)) {
        g.positioned = false;
        g.pendingPose = true;
        g.retryPlacement = 0;
        this.place(g, g.x, g.z); // do not edit the obstructing world, restore hit state even if the whole area is blocked
      }
    }
  }
}
