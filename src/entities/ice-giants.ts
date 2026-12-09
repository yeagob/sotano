import { raycastVoxels } from '../physics/raycast';
import { boxHits } from '../physics/voxel-collide';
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
export class IceGiant {
  readonly gone = new Set<number>();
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
  constructor(readonly id: number, readonly homeX: number, readonly homeZ: number) { this.x = homeX; this.z = homeZ; }
  /** All moving interaction bounds and the rendered pose share this transform. */
  cell(i: number): Point3 {
    const c = shape[i], s = Math.sin(this.phase);
    const leg = c.part === 'left' ? -1 : c.part === 'right' ? 1 : 0;
    const legReach = 1 - Math.min(1, c.y / (HIP + 1)), stride = leg * s * legReach;
    const floorAdapt = leg < 0 ? this.leftLift : leg > 0 ? this.rightLift : 0;
    const arm = c.part === 'arm' ? Math.sign(c.x) : 0;
    const slam = this.windup > 0 ? Math.sin((0.55 - this.windup) * Math.PI / 0.55) : 0;
    let z = c.z * CUBE + stride * 0.58 + arm * s * 0.25 + (arm === 1 && this.swing === 'hand' ? slam * (c.x >= 4 ? 1.65 : 1.0) : 0);
    const stomp = leg === -1 && this.swing === 'stomp' ? slam * .85 * legReach : 0;
    let y = (c.y + .5) * CUBE + floorAdapt * legReach + Math.max(0, stride) * 0.43 + stomp + (arm === 1 && this.swing === 'hand' ? slam * 0.55 : 0);
    const tilt = (Math.PI / 2) * Math.min(1, this.fall / 0.85) ** 2, side = this.id % 2 === 0 ? 1 : -1;
    // Transfer the upper body's weight toward the planted leg while the other foot swings.
    const impact = this.swing === 'hand' ? (this.windup > 0 ? clamp((.36 - this.windup) / .36, 0, 1) : this.settleStrike / .24) : 0;
    let lateral = c.x * CUBE - s * .22 * Math.min(1, c.y / (HIP + 1));
    if (arm === 1 && impact > 0) {
      const wristY = (shape[wrist].y + .5) * CUBE, dynamic = weaponIds.includes(i) ? 1 : clamp((14.5 - c.y) / 5.5, 0, 1);
      // The giant leans its fist down and drives the maul head forward and down; clearance and shots use the exact same transform.
      if (weaponIds.includes(i)) {
        const dy = y - wristY, dz = z - shape[wrist].z * CUBE, angle = impact * 2.6;
        y = wristY + dy * Math.cos(angle) - dz * Math.sin(angle);
        z = dy * Math.sin(angle) + dz * Math.cos(angle);
      }
      y -= impact * dynamic * 2;
      z += impact * dynamic * 1.55;
      lateral -= impact * dynamic * 1.1;
    }
    const x = lateral * Math.cos(tilt) + side * y * Math.sin(tilt);
    return { x: this.x + x * Math.cos(this.yaw) + z * Math.sin(this.yaw), y: this.y + y * Math.cos(tilt) - side * c.x * CUBE * Math.sin(tilt), z: this.z + z * Math.cos(this.yaw) - x * Math.sin(this.yaw) };
  }
  remove(i: number): boolean {
    if (this.state !== 'standing' || !Number.isInteger(i) || i < 0 || i >= shape.length || this.gone.has(i))
      return false;
    this.gone.add(i);
    if (i === wrist || shape[i].detail === 'grip')
      for (const weapon of weaponIds)
        this.gone.add(weapon);
    if ((shape[i].part === 'left' || shape[i].part === 'right') && !hasFootprint(this.gone)) {
      this.state = 'falling';
      this.windup = 0;
    }
    return true;
  }
  save(): GiantSave { return { id: this.id, x: this.x, z: this.z, yaw: this.yaw, missing: [...this.gone], state: this.state, fall: this.fall, gait: this.phase }; }
}
export class IceGiants {
  readonly guards: IceGiant[];
  active = false;
  constructor(readonly cx: number, readonly cz: number, readonly world: GiantWorld) {
    this.guards = anchors.map(([x, z], i) => new IceGiant(i, cx + x, cz + z));
  }
  /** Both planted soles need actual solids, a climbable height difference, and a clear core/body column.
   * Keep the visual weapon and pauldron tips out of the navigation hull; they are not structural anchors. */
  private legalAnchor(g:IceGiant,x:number,z:number):boolean {
    return Number.isFinite(x) && Number.isFinite(z) && Math.hypot(x-g.homeX,z-g.homeZ)<=reach+12 && this.legal(x,z);
  }
  private passable(g: IceGiant, x: number, z: number, yaw: number): boolean {
    if (!this.legalAnchor(g,x,z))
      return false;
    const ax = Math.cos(yaw) * 1.5 * CUBE, az = -Math.sin(yaw) * 1.5 * CUBE;
    const lx = Math.floor(x - ax), lz = Math.floor(z - az), rx = Math.floor(x + ax), rz = Math.floor(z + az);
    const ly = this.world.ground(lx, lz), ry = this.world.ground(rx, rz), base = Math.max(ly, ry);
    if (!this.legal(lx, lz) || !this.legal(rx, rz) || !Number.isFinite(base) || Math.abs(ry - ly) > 1.5 || Math.abs(base - this.world.ground(g.x, g.z)) > 1.5)
      return false;
    const solid = this.world.solid;
    if (!solid(lx, Math.floor(ly) - 1, lz) || !solid(rx, Math.floor(ry) - 1, rz))
      return false;
    // Climb one-block steps, never walk the chest through a tall wall or under a low overhang.
    return !boxHits(solid, x, base + 1.01, z, WARDEN_CORE_HALF_WIDTH, shoulderTop - 1.0) && !boxHits(solid, x, base + shoulderTop, z, 1.46, WARDEN_HEIGHT - shoulderTop + .08);
  }
  private place(g: IceGiant, anchorX = g.homeX, anchorZ = g.homeZ): boolean {
    // Ice spires and earlier play edits can occupy authored patrol anchors. Search a small ring of legal, clear stances once.
    for (const radius of [0, 3, 6, 9, 12])
      for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [-1, -1], [1, -1]]) {
        const px = anchorX + dx * radius, pz = anchorZ + dz * radius;
        g.x = px;
        g.z = pz;
        if (this.passable(g, px, pz, g.yaw)) {
          g.y = this.world.ground(px, pz);
          g.positioned = true;
          g.pendingPose = false;
          return true;
        }
      }
    g.x = anchorX;
    g.z = anchorZ;
    return false;
  }
  private clearAttack(g: IceGiant, p: Point3): boolean {
    const hand = g.swing === 'hand';
    if (hand && g.gone.has(wrist))
      return false;
    const from = g.cell(hand ? wrist : 0);
    // Use the near sole/hand as an attack origin. Even a low parapet must protect a player on the far side.
    const targetY = p.y + (hand ? 1.15 : .40), dx = p.x - from.x, dy = targetY - from.y, dz = p.z - from.z;
    const dx2 = p.x - g.x, dy2 = targetY - (g.y + (hand ? 3.5 : .65)), dz2 = p.z - g.z;
    return !raycastVoxels(this.world.solid, g.x, g.y + (hand ? 3.5 : .65), g.z, dx2, dy2, dz2, Math.hypot(dx2, dy2, dz2)) &&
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
          g.retryPlacement = 1;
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
          if (d > 0 && d < 9) {
            vx += sx / d * (9 - d) / 5;
            vz += sz / d * (9 - d) / 5;
          }
        }
      g.cooldown -= dt;
      g.settleStrike = Math.max(0, g.settleStrike - dt);
      if (g.windup > 0) {
        g.windup = Math.max(0, g.windup - dt);
        if (!g.windup)
          g.settleStrike = .24;
        if (!g.windup && this.clearAttack(g, p) && dist < (g.swing === 'stomp' ? 4.6 : 5.6) && Math.abs(p.y - g.y) < (g.swing === 'stomp' ? 2.8 : 5.5))
          this.world.strike(g.swing === 'stomp' ? 8 : 6);
      }
      else if (chase && dist < 4.8 && g.cooldown <= 0) {
        const hand = !g.gone.has(wrist);
        g.swing = g.attacks++ % 2 && hand ? 'hand' : 'stomp';
        g.windup = .55;
        g.cooldown = 2.65;
      }
      else if (len > (chase ? 3.8 : .3)) {
        const mag = Math.max(1, Math.hypot(vx, vz)), step = Math.min(dt, .06) * 2.4 * Math.min(1, Math.hypot(vx, vz) / mag), forward = Math.atan2(vx, vz);
        const turnOrder = g.id % 2 ? [0, .65, -.65, 1.25, -1.25] : [0, -.65, .65, -1.25, 1.25];
        const heading = turnOrder.map(offset => forward + offset).find(yaw => this.passable(g, g.x + Math.sin(yaw) * step, g.z + Math.cos(yaw) * step, yaw));
        if (heading !== undefined) {
          const nx = g.x + Math.sin(heading) * step, nz = g.z + Math.cos(heading) * step;
          g.x = nx;
          g.z = nz;
          g.yaw = heading;
          const was = Math.floor(g.phase / Math.PI);
          g.phase += dt * 3.8;
          if (Math.floor(g.phase / Math.PI) !== was) {
            const sign = was % 2 ? 1 : -1, fx = Math.floor(g.x + sign * 1.2 * Math.cos(g.yaw)), fz = Math.floor(g.z - sign * 1.2 * Math.sin(g.yaw));
            if (this.legal(fx, fz))
              this.world.step(fx, Math.floor(this.world.ground(fx, fz)) - 1, fz, Math.sin(g.yaw), Math.cos(g.yaw));
          }
        }
      }
      // Pelvis follows the weighted stance contacts; the legs flex on uneven terrain.
      const ax = 1.5 * CUBE * Math.cos(g.yaw), az = -1.5 * CUBE * Math.sin(g.yaw);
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
        if (!a.positioned || !b.positioned || a.state !== 'standing' || b.state !== 'standing' || Math.abs(a.y - b.y) > 6)
          continue;
        const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz);
        if (d < 3.6) {
          const delta = (3.6 - d) / 2, sx = d ? dx / d : 1, sz = d ? dz / d : 0;
          if (this.passable(a, a.x + sx * delta, a.z + sz * delta, a.yaw)) {
            a.x += sx * delta;
            a.z += sz * delta;
          }
          if (this.passable(b, b.x - sx * delta, b.z - sz * delta, b.yaw)) {
            b.x -= sx * delta;
            b.z -= sz * delta;
          }
        }
      }
  }
  /** Intent particles are sampled along their path by the game's projectile walker. Positive intent is not excavation. */
  touch(x: number, y: number, z: number, excavate: boolean): boolean {
    if (!this.active)
      return false;
    for (const g of this.guards) {
      if (!g.positioned || g.state !== 'standing' || Math.abs(x - g.x) > 7 || Math.abs(z - g.z) > 7 || y < g.y + Math.min(g.leftLift, g.rightLift, 0) - .2 || y > g.y + WARDEN_HEIGHT + .6)
        continue;
      for (let i = 0; i < shape.length; i++) {
        if (g.gone.has(i))
          continue;
        const c = g.cell(i), dx = x - c.x, dz = z - c.z, co = Math.cos(g.yaw), si = Math.sin(g.yaw);
        if (Math.max(Math.abs(dx * co - dz * si), Math.abs(y - c.y), Math.abs(dx * si + dz * co)) <= CUBE * (shape[i].size ?? 1) / 2 + .035) {
          if (excavate)
            g.remove(i);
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
      g.gone.clear();
      for (const n of e.missing)
        if (Number.isInteger(n) && n >= 0 && n < shape.length)
          g.gone.add(n);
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
