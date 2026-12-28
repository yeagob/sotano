// The room dressing the player sees (docs/art/DECISIONS.md §15, docs/art/LIGHTING.md, issue #502): wall torches in every
// room that has a wall to hang them on (one to four by size) and cave moss in the corners of damp
// rooms. Visual only: no block is written, nothing collides or hurts. Under the room light (room-light.ts) each
// torch is a light source of its room, burning low until the room is cleared; in the classic light a torch is dark until
// then and its additive pools stand in for its light (warm light is earned).

import * as THREE from 'three';
import { pal, palCss, type PalToken } from '../content/palette';
import { templeSeal } from './temple-seal';
import { LIGHT_BASE, LIGHT_REACH, stepLight } from './light-steps';
import type { Polarity } from '../combat/polarity';
import { TorchMotion, type TorchPasser } from './torch-motion';
import type { LightSource, RoomLight } from './room-light';
import type { Mount } from './panel-layout';
import { clearsWallPanels, lampSupport, planRoomDressing, SOOT_TOP, sideSpan, unit, type BlockCell, type DressingRoom, type DressingWorld, type LampPlace, type TilePlace } from './dressing-plan';

/** How fast a lamp warms up when its room is cleared, per second (0 to lit in about 0.7 s, one smooth ramp, no flash). */
const LIGHT_RATE = 1.5;
/**
 * Under the room light a torch is never out, so a room with projections is not black: it burns low (this share of its
 * strength, a smaller flame) and rises to full when the room is cleared (warm light is still earned). docs/art/LIGHTING.md.
 */
export const TORCH_LOW = 0.5;

/** The dressing's own fixed face shade, in the order +X, -X, +Y (top), -Y (bottom), +Z, -Z. */
export const DRESSING_SHADE: readonly number[] = [0.78, 0.78, 1, 0.42, 0.62, 0.62];
/**
 * The blocks' face shade (src/world/mesher.ts FACES), same order. A dressing mesh baked with it can be attached to the room
 * light as `baked`, which swaps it for the continuous shade of the bent normal exactly as on the blocks (issue #860).
 */
export const BLOCK_SHADE: readonly number[] = [0.8, 0.8, 1, 0.5, 0.65, 0.65];

/** Accumulates cubes and flat boxes into one vertex-coloured geometry. Coordinates are the caller's own. */
/** Boxes in palette colours with a fixed face shade (the dressing's own by default), merged into one geometry. */
export class Batch {
  private readonly pos: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];

  constructor(private readonly shades: readonly number[] = DRESSING_SHADE) {}

  get empty(): boolean { return this.pos.length === 0; }

  /** A box from (x0, y0, z0) to (x1, y1, z1). `lit` boxes are emissive: every face keeps the token's own colour. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tok: PalToken, lit = false) {
    const c = new THREE.Color(pal(tok));
    const P: number[][] = [
      [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
      [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
    ];
    // +X, -X, +Y (top), -Y (bottom), +Z, -Z
    const faces: number[][] = [[1, 2, 6, 5], [0, 4, 7, 3], [3, 2, 6, 7], [0, 1, 5, 4], [4, 5, 6, 7], [0, 3, 2, 1]];
    for (const [f, q] of faces.entries()) {
      const s = lit ? 1 : this.shades[f]!;
      const n = this.pos.length / 3;
      for (const i of q) { this.pos.push(...P[i]!); this.col.push(c.r * s, c.g * s, c.b * s); }
      this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}

export function solidMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
}

/** Moss lies on the floor's tile and climbs the wall foot a little: a flat patch plus a strip along each wall. */
function mossTile(b: Batch, t: TilePlace) {
  b.box(t.x + 0.1, t.y, t.z + 0.1, t.x + 0.9, t.y + 0.05, t.z + 0.9, 'mat.cavemoss.base');
  for (const side of t.sides) {
    const s = sideSpan(side, 0.08);
    b.box(t.x + s.x0, t.y, t.z + s.z0, t.x + s.x1, t.y + 0.22, t.z + s.z1, 'mat.cavemoss.dark');
  }
}

/** The lamp's bracket, plate and soot in the lamp's own frame: X inward from the wall, Y up from the row, Z along the wall. */
export function bracket(b: Pick<Batch, 'box'>) {
  b.box(0, 0.125, -0.1875, 0.0625, 0.6875, 0.1875, 'iron.dark');
  b.box(0.0625, 0.4375, -0.125, 0.25, 0.5, 0.125, 'iron.base');
  b.box(0.1875, 0.3125, -0.0625, 0.3125, 0.4375, 0.0625, 'iron.base');
  b.box(0.25, 0.4375, -0.125, 0.375, 0.5625, 0.125, 'iron.hi');
  // soot on the wall above the lamp, a film and a darker blot
  b.box(0, 0.5, -0.12, 0.01, 0.75, 0.12, 'ink.ash');
  b.box(0, 0.75, -0.25, 0.01, SOOT_TOP, 0.25, 'ink.ash');
  // the blot stands a hair proud of the film and stops under its top: in one plane, the two flickered (owner, 2026-12-06)
  b.box(0, 0.8, -0.1, 0.016, SOOT_TOP - 0.02, 0.1, 'ink.void');
}

/** The flame, built from its base at the pivot (0, 0, 0): an ember body, a hot tip and a pale core. Emissive. */
function flame(b: Batch) {
  b.box(-0.0625, 0, -0.0625, 0.0625, 0.1875, 0.0625, 'light.ember', true);
  b.box(-0.03125, 0.1875, -0.03125, 0.03125, 0.3125, 0.03125, 'light.hot', true);
  b.box(-0.03125, 0, -0.03125, 0.03125, 0.125, 0.03125, 'light.core', true);
}

interface LampView {
  readonly room: number;
  readonly motion: TorchMotion;
  readonly flame: THREE.Mesh;
  readonly wallPool: THREE.Mesh;
  readonly floorPool: THREE.Mesh;
  /** Its light under the room light (none in the classic light, where the pools stand in for it). */
  readonly source?: LightSource;
  /** The torch's model (bracket, flame, pools): removed from the scene with its support (issue #621). */
  readonly group: THREE.Object3D;
  /** The wall block its bracket is fixed to: when it is gone, the torch goes too. */
  readonly support: BlockCell;
  /** The point an intention shoots at, and its brightness level (light-steps.ts; 1 is the base). */
  readonly at: LightPoint;
  level: number;
  lit: number;
}

let poolTexture: THREE.CanvasTexture | undefined;

/** A soft round light: concentric discs of the ember token, each a little faint, so the centre is the brightest. */
function pool(): THREE.CanvasTexture {
  if (poolTexture) return poolTexture;
  const size = 128, rings = 24;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const g = canvas.getContext('2d')!;
  g.fillStyle = palCss('light.ember');
  g.globalAlpha = 0.09;
  for (let i = rings; i >= 1; i--) {
    g.beginPath();
    g.arc(size / 2, size / 2, (i / rings) * (size / 2), 0, Math.PI * 2);
    g.fill();
  }
  poolTexture = new THREE.CanvasTexture(canvas);
  poolTexture.colorSpace = THREE.SRGBColorSpace;
  return poolTexture;
}

/**
 * The lamp on its wall. The frame's origin is the bottom of the lamp's row on the wall's face, its local +X points into
 * the room, and it turns to face the wall's side with one rotation about Y (atan2 of the inward direction).
 */
function buildLamp(p: LampPlace, room: number, parent: THREE.Object3D, light?: RoomLight): LampView {
  const dx = p.side === 'x-' ? 1 : p.side === 'x+' ? -1 : 0;
  const dz = p.side === 'z-' ? 1 : p.side === 'z+' ? -1 : 0;
  const ox = p.side === 'x+' ? p.x + 1 : p.side === 'x-' ? p.x : p.x + 0.5;
  const oz = p.side === 'z+' ? p.z + 1 : p.side === 'z-' ? p.z : p.z + 0.5;
  const group = new THREE.Group();
  group.name = 'torch';
  group.position.set(ox, p.y, oz);
  group.rotation.y = Math.atan2(-dz, dx);
  parent.add(group);

  const metal = new Batch();
  bracket(metal);
  const bodyMat = solidMaterial();
  light?.attach(bodyMat);
  const body = new THREE.Mesh(metal.geometry(), bodyMat);
  group.add(body);

  const fb = new Batch();
  flame(fb);
  const flameMesh = new THREE.Mesh(fb.geometry(), solidMaterial());
  flameMesh.position.set(0.3125, 0.5625, 0);
  flameMesh.visible = false;
  group.add(flameMesh);

  const wallPool = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({
    map: pool(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false,
  }));
  wallPool.position.set(0.012, 0.5, 0);
  wallPool.rotation.y = Math.PI / 2;
  wallPool.visible = false;
  group.add(wallPool);

  const floorPool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({
    map: pool(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false,
  }));
  floorPool.position.set(1, -2.98, 0);
  floorPool.rotation.x = -Math.PI / 2;
  floorPool.visible = false;
  group.add(floorPool);

  const fx = ox + dx * 0.3125, fy = p.y + 0.75, fz = oz + dz * 0.3125;
  // the light sits a little into the room from the flame, so the wall behind takes it as a pool, not a hot spot
  const source = light?.addSource(room, ox + dx * 0.5, fy, oz + dz * 0.5);
  return { room, motion: new TorchMotion(fx, fy, fz, unit(room, p.x, p.z, 9) * 10), flame: flameMesh, wallPool, floorPool, source, group, support: lampSupport(p), lit: 0,
    at: { x: ox + dx * 0.5, y: fy, z: oz + dz * 0.5 }, level: LIGHT_BASE };
}

// Twig wedges and a forked root carry a shallow fired-earth oil cup. Each step is one atlas texel.
function rootsSconce(p: LampPlace, room: number, parent: THREE.Object3D, light: RoomLight, phase: number): Wick {
  const g = new THREE.Group();
  g.name = 'torch';
  const dx = p.side === 'x-' ? 1 : p.side === 'x+' ? -1 : 0;
  const dz = p.side === 'z-' ? 1 : p.side === 'z+' ? -1 : 0;
  g.position.set(p.x + (1 - dx) / 2, p.y, p.z + (1 - dz) / 2);
  g.rotation.y = Math.atan2(-dz, dx);
  const mount = new Batch();
  rootsMount(mount);
  const mat = solidMaterial();
  light.attach(mat);
  g.add(new THREE.Mesh(mount.geometry(), mat));

  const fire = oilFlame();
  fire.position.set(6 / 16, 12 / 16, 0);
  g.add(fire);
  parent.add(g);
  const motion = new TorchMotion(g.position.x + dx * 0.375, p.y + 0.9, g.position.z + dz * 0.375, phase * 2.7);
  const inward = 0.375;
  const sx = p.x + (p.side === 'x-' ? inward : p.side === 'x+' ? 1 - inward : 0.5);
  const sz = p.z + (p.side === 'z-' ? inward : p.side === 'z+' ? 1 - inward : 0.5);
  return { mesh: fire, motion, source: light.addSource(room, sx, p.y + 0.75, sz), group: g, support: lampSupport(p), at: { x: sx, y: p.y + 0.75, z: sz }, level: LIGHT_BASE };
}

/** The Roots' sconce: a root out of the wall holding a fired-earth oil cup, in texels (X out of the wall, Y up). */
export function rootsMount(b: Pick<Batch, 'box'>) {
  const texelBox = (x: number, y: number, z: number, w: number, h: number, d: number, color: PalToken) =>
    b.box(x/16, y/16, z/16, (x+w)/16, (y+h)/16, (z+d)/16, color);
  texelBox(0, -5, -2, 2, 15, 4, 'mat.rootbark.dark');
  texelBox(1, -2, -1, 2, 6, 2, 'mat.rootbark.hi');
  texelBox(2, 2, -2, 2, 4, 4, 'mat.rootbark.base');
  // a tenth of a texel inside the cup's foot and the root below it, so no two colours share a face
  texelBox(3.1, 5, -1.9, 3.8, 3, 3.8, 'mat.rootbark.hi');
  texelBox(3, 7, -3, 6, 2, 6, 'mat.dirt.dark');
  texelBox(2, 9, -4, 8, 2, 8, 'mat.dirt.hi');
  texelBox(3, 11, -3, 6, 1, 6, 'mat.dirt.outline');
}

/** Two uneven wicks around a pale exposed core, shaped at one texel per step. */
function oilFlame() {
  const fire = new Batch();
  const t = 1 / 16;
  fire.box(-2*t, 0, -2*t, 2*t, 2*t, 2*t, 'light.ember', true);
  fire.box(-t, t, -t, 2*t, 5*t, t, 'light.hot', true);
  fire.box(t, 2*t, -t, 3*t, 4*t, 0, 'light.core', true);
  fire.box(-t, 5*t, 0, t, 7*t, t, 'light.ember', true);
  fire.box(-2*t, 6*t, 0, 0, 8*t, t, 'light.ember', true);
  fire.box(-3*t, t, 0, -t, 4*t, t, 'light.ember', true);
  return new THREE.Mesh(fire.geometry(), solidMaterial());
}

function sanctuaryPendant(room: DressingRoom, world: DressingWorld, group: THREE.Group, light: RoomLight): Wick {
  const x = room.x0 + Math.floor(room.w / 2) + 1.5;
  const z = room.z0 + Math.floor(room.d / 2) + 1.5;
  const y = room.y0 + 2.375;
  let ceiling = Math.ceil(y);
  while (ceiling <= room.y0 + room.height && !world.solid(Math.floor(x), ceiling, Math.floor(z))) ceiling++;
  // the pendant hangs from the vault block its roots grow out of (issue #621)
  const hung = world.solid(Math.floor(x), ceiling, Math.floor(z)) ? { x: Math.floor(x), y: ceiling, z: Math.floor(z) } : undefined;
  const g = new THREE.Group();
  g.name = 'torch';
  group.add(g);
  const cup = new Batch();
  // Two roots drop from the vault around the flame and cradle its clay vessel.
  for (const side of [-1, 1]) {
    const edge = side * 3 / 16;
    cup.box(edge, 0, -1/16, edge + 1/16, ceiling - y, 0, 'mat.rootbark.hi');
  }
  cup.box(-3/16, -2/16, -2/16, 3/16, -1/16, 2/16, 'mat.dirt.dark');
  cup.box(-4/16, -1/16, -3/16, 4/16, 1/16, 3/16, 'mat.dirt.hi');
  const mat = solidMaterial();
  light.attach(mat);
  const body = new THREE.Mesh(cup.geometry(), mat);
  body.position.set(x, y, z);
  g.add(body);
  const fire = oilFlame();
  fire.position.set(x, y + 1/16, z);
  g.add(fire);
  // The chest and its keeper use Lambert materials. This short-range light lets the same flame reach both.
  const lamp = new THREE.PointLight(pal('light.hot'), 24, 5);
  lamp.position.set(x, y + 0.25, z);
  g.add(lamp);
  // the pendant hangs free in the middle of the room: brighter than a sconce (2.6 ×), the room's main light
  return { mesh: fire, motion: new TorchMotion(x, y + 0.25, z, 2.7), source: light.addSource(room.id, x, y + 0.25, z, 2.6), light: lamp, group: g, support: hung, at: { x, y: y + 0.25, z }, level: LIGHT_BASE };
}

/** The opening composition of the Roots (the first look and the turn to the Sanctuary): its fixtures are placed by hand. */
type SconceMount = { column: number; side: 'z-' | 'z+' };
export const ROOTS_FIXTURES: Record<string, SconceMount[]> = {
  'roots-hall': [{ column: 4, side: 'z+' }],
  'roots-gift': [{ column: 6, side: 'z-' }, { column: 9, side: 'z+' }],
  'roots-door': [{ column: 8, side: 'z+' }],
};

/** A point of light in the world, where an intention can shoot it (issue #1086). */
export interface LightPoint { readonly x: number; readonly y: number; readonly z: number }

/** A fixture that is always lit (the Roots have no projections): its flame, its motion and its light. */
interface Wick {
  mesh: THREE.Mesh;
  motion: TorchMotion;
  source: LightSource;
  light?: THREE.PointLight;
  /** Its model, removed with its support (issue #621). */
  readonly group: THREE.Object3D;
  /** The block it hangs on; a fixture with none is not taken down. */
  readonly support?: BlockCell;
  /** The point an intention shoots at, and its brightness level (light-steps.ts; 1 is the base). */
  readonly at: LightPoint;
  level: number;
}

const ember = new THREE.Color(pal('light.ember'));
const white = new THREE.Color(1, 1, 1);

/** Apply the world-space wake in the bracket's local frame, bending the flame around its wick. */
function animateFlame(mesh: THREE.Mesh, motion: TorchMotion, time: number, dt: number, body?: TorchPasser) {
  motion.step(time, dt, body);
  const yaw = mesh.parent?.rotation.y ?? 0;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  mesh.rotation.x = 0.48 * (motion.windX * s + motion.windZ * c) + 0.04 * (motion.height - 1);
  mesh.rotation.z = -0.48 * (motion.windX * c - motion.windZ * s) + 0.3 * (motion.height - 1);
  mesh.scale.y = motion.height;
  (mesh.material as THREE.MeshBasicMaterial).color.copy(ember).lerp(white, motion.heat);
}

interface CeilingRoot {
  readonly mesh: THREE.Mesh;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Small roots held by one ceiling block, so they disappear with their support. Seen from below, only their bottom faces
 * show. They take the blocks' face shade and the room light's baked swap, like the ceiling they hang from, and a ramp a
 * step lighter: with the dressing's darker bottom shade on the ramp's darkest steps, under the room's ambient they read
 * as black specks under the ceiling (issue #860).
 */
export function ceilingRoot(room: DressingRoom, world: DressingWorld, column: number, row: number, light?: RoomLight): CeilingRoot | undefined {
  const x = room.x0 + column, z = room.z0 + row;
  let y = room.y0 + room.height - 1;
  while (y <= room.y0 + room.height && !world.solid(x, y, z)) y++;
  if (y > room.y0 + room.height || world.solid(x, y - 1, z)) return;
  const b = new Batch(BLOCK_SHADE);
  b.box(x + 0.125, y - 0.125, z + 0.375, x + 0.875, y, z + 0.625, 'mat.rootbark.hi');
  b.box(x + 0.625, y - 0.3125, z + 0.375, x + 0.8125, y - 0.125, z + 0.5625, 'mat.rootbark.base');
  b.box(x + 0.25, y - 0.1875, z + 0.5, x + 0.375, y - 0.125, z + 0.75, 'mat.rootbark.hi');
  const material = solidMaterial();
  light?.attach(material, true);
  return { mesh: new THREE.Mesh(b.geometry(), material), x, y, z };
}

/** A small exposed root and a scattering of earth at the foot of a solid side wall. */
function rootsAtWall(room: DressingRoom, world: DressingWorld, column: number, light?: RoomLight): CeilingRoot[] {
  const x = room.x0 + column, z = room.z0, y = room.y0;
  if (!world.solid(x, y, z - 1) || world.solid(x, y, z) || !world.solid(x, y - 1, z)) return [];
  const roots: CeilingRoot[] = [];
  const wall = new Batch();
  wall.box(x + 0.25, y + 0.0625, z, x + 0.4375, y + 0.6875, z + 0.125, 'mat.rootbark.hi');
  wall.box(x + 0.4375, y + 0.375, z, x + 0.6875, y + 0.5, z + 0.125, 'mat.rootbark.base');
  const material = solidMaterial();
  light?.attach(material);
  roots.push({ mesh: new THREE.Mesh(wall.geometry(), material), x, y, z: z - 1 });
  const sediment = new Batch();
  sediment.box(x + 0.125, y, z + 0.0625, x + 0.5, y + 0.0625, z + 0.4375, 'mat.dirt.dark');
  sediment.box(x + 0.25, y, z + 0.4375, x + 0.375, y + 0.0625, z + 0.625, 'mat.dirt.base');
  const floorMaterial = solidMaterial();
  light?.attach(floorMaterial);
  roots.push({ mesh: new THREE.Mesh(sediment.geometry(), floorMaterial), x, y: y - 1, z });
  return roots;
}

interface FloorDressing { readonly group: THREE.Group; readonly seal?: ReturnType<typeof templeSeal>; readonly lamps: LampView[]; readonly wicks: Wick[]; readonly roots: CeilingRoot[]; readonly world: DressingWorld }

/** Every floor's dressing, under the dungeon's root. A floor is dressed once when it is carved; a new run disposes all. */
export class RoomDressing {
  private readonly group = new THREE.Group();
  private readonly floors = new Map<number, FloorDressing>();
  private t = 0;
  private rootCheck = 0;

  constructor(scene: THREE.Object3D, private readonly light?: RoomLight) { scene.add(this.group); }

  /** Dresses the rooms of `floor` from the world as carved. Calling it again for a floor replaces its dressing. */
  addFloor(floor: number, rooms: readonly (DressingRoom & { template?: string })[], world: DressingWorld, wallPanels: ReadonlyMap<number, readonly Mount[]> = new Map()) {
    this.removeFloor(floor);
    const group = new THREE.Group();
    const tiles = new Batch();
    let seal: ReturnType<typeof templeSeal> | undefined;
    const lamps: LampView[] = [];
    const wicks: Wick[] = [];
    const roots: CeilingRoot[] = [];
    this.light?.setFloor(floor, rooms.map(r => ({
      id: r.id, floor, centralTemple: r.template === 'central-temple', x0: r.x0, z0: r.z0, x1: r.x0 + r.w, z1: r.z0 + r.d, y0: r.y0, y1: r.y0 + r.height,
    })));
    for (const room of rooms) {
      if (room.template === 'central-temple') {
        seal = templeSeal(room, world, this.light);
        group.add(seal.mesh);
        if (this.light) for (const side of [-1, 1]) for (const dz of [-7, 7]) {
          const lamp: LampPlace = {x: room.x0 + 21 + side * 8, y: room.y0 + 2,
            z: room.z0 + 12 + dz, side: side < 0 ? 'x-' : 'x+'};
          wicks.push(rootsSconce(lamp, room.id, group, this.light, dz + side));
        }
        if (this.light) for (const side of [-1, 1]) for (const dz of [-8, 0, 8]) {
          const lamp: LampPlace = {x: room.x0 + 21 + side * 16, y: room.y0 + 3,
            z: room.z0 + 12 + dz, side: side < 0 ? 'x-' : 'x+'};
          wicks.push(rootsSconce(lamp, room.id, group, this.light, dz + side));
        }
      }
      if (floor === 0 && (room.template === 'roots-hall' || room.template === 'roots-gift')) {
        for (const [column, row] of [[2, 1], [room.w - 3, room.d - 2]]) {
          const root = ceilingRoot(room, world, column!, row!, this.light);
          if (root) { roots.push(root); group.add(root.mesh); }
        }
        for (const root of rootsAtWall(room, world, room.template === 'roots-gift' ? 9 : 5, this.light)) {
          roots.push(root);
          group.add(root.mesh);
        }
      }
      const panels = wallPanels.get(room.id) ?? [];
      const plan = planRoomDressing(room, world, panels);
      for (const t of plan.moss) mossTile(tiles, t);
      const fixtures = this.light && floor === 0 && room.template ? ROOTS_FIXTURES[room.template] : undefined;
      if (this.light && fixtures) {
        if (room.template === 'roots-gift') wicks.push(sanctuaryPendant(room, world, group, this.light));
        for (const [i, mount] of fixtures.entries()) {
          const south = mount.side === 'z+';
          const lamp: LampPlace = {
            x: room.x0 + mount.column, y: room.y0 + 2, z: room.z0 + (south ? room.d - 1 : 0), side: mount.side,
          };
          const behind = lamp.z + (south ? 1 : -1);
          if (!clearsWallPanels(lamp, panels) || !world.solid(lamp.x, lamp.y, behind) || world.solid(lamp.x, lamp.y, lamp.z)) continue;
          wicks.push(rootsSconce(lamp, room.id, group, this.light, room.id + i));
        }
      } else for (const lamp of plan.lamps) lamps.push(buildLamp(lamp, room.id, group, this.light));
    }
    if (!tiles.empty) {
      // the moss takes the room's light like the floor it lies on: unshaded, it glowed in the dark corners
      const moss = solidMaterial();
      this.light?.attach(moss);
      group.add(new THREE.Mesh(tiles.geometry(), moss));
    }
    this.group.add(group);
    this.floors.set(floor, { group, seal, lamps, wicks, roots, world });
  }

  /** Derive the first still frame from the current room and support states without advancing the flame clock. */
  prepareStill(cleared: (room: number) => boolean) {
    for (const { lamps } of this.floors.values()) for (const lamp of lamps) {
      lamp.lit = cleared(lamp.room) ? 1 : 0;
    }
    this.update(0, cleared);
  }

  /**
   * One frame: a lamp is lit while its room is cleared (`cleared(room)`), and its flame wobbles on slow sines (under 3 Hz).
   * The light warms up over a short ramp, never a flash.
   */
  update(dt: number, cleared: (room: number) => boolean, body?: TorchPasser) {
    this.t += dt;
    this.rootCheck -= dt;
    if (this.rootCheck <= 0) {
      this.rootCheck = 0.2;
      for (const floor of this.floors.values()) floor.seal?.refresh();
      for (const { roots, world } of this.floors.values()) for (const root of roots) {
        root.mesh.visible = world.solid(root.x, root.y, root.z);
      }
    }
    for (const f of this.floors.values()) this.unhang(f);
    const shaded = !!this.light?.enabled;
    for (const { wicks } of this.floors.values()) for (const wick of wicks) {
      animateFlame(wick.mesh, wick.motion, this.t, dt, body);
      wick.source.energy = wick.motion.energy * wick.level;
      if (wick.light) wick.light.intensity = 24 * wick.motion.energy * wick.level;
    }
    for (const { lamps } of this.floors.values()) for (const l of lamps) {
      const target = cleared(l.room) ? 1 : 0;
      const step = Math.min(Math.abs(target - l.lit), dt * LIGHT_RATE);
      l.lit += Math.sign(target - l.lit) * step;
      if (shaded) {
        // the room light: the torch burns low in a held room and rises to full when it is cleared; the pools stand down
        const strength = TORCH_LOW + (1 - TORCH_LOW) * l.lit;
        animateFlame(l.flame, l.motion, this.t, dt, body);
        l.flame.visible = true;
        const k = 0.7 + 0.3 * strength;
        l.flame.scale.set(k, l.motion.height * k, k);
        l.wallPool.visible = l.floorPool.visible = false;
        if (l.source) l.source.energy = strength * l.motion.energy * l.level;
        continue;
      }
      if (l.source) l.source.energy = 0;
      if (l.lit <= 0.001) { l.lit = 0; l.flame.visible = l.wallPool.visible = l.floorPool.visible = false; continue; }
      animateFlame(l.flame, l.motion, this.t, dt, body);
      l.flame.visible = l.wallPool.visible = l.floorPool.visible = true;
      (l.wallPool.material as THREE.MeshBasicMaterial).opacity = l.lit * 0.34 * l.motion.energy * l.level;
      (l.floorPool.material as THREE.MeshBasicMaterial).opacity = l.lit * 0.22 * l.motion.energy * l.level;
    }
  }

  /**
   * A torch hangs on its support block. When that block is gone, by any means (broken, burnt, moved), the torch goes with
   * it: its model leaves the scene and its light leaves the room light (issue #621). Checked every frame: a few lookups.
   */
  private unhang(f: FloorDressing) {
    for (let i = f.lamps.length - 1; i >= 0; i--) {
      const l = f.lamps[i]!;
      if (f.world.solid(l.support.x, l.support.y, l.support.z)) continue;
      this.drop(l.group, l.source);
      f.lamps.splice(i, 1);
    }
    for (let i = f.wicks.length - 1; i >= 0; i--) {
      const w = f.wicks[i]!;
      if (!w.support || f.world.solid(w.support.x, w.support.y, w.support.z)) continue;
      this.drop(w.group, w.source);
      f.wicks.splice(i, 1);
    }
  }

  /** Takes one torch out: its light from the room light, its model from the scene, and its geometry and materials freed. */
  private drop(group: THREE.Object3D, source: LightSource | undefined) {
    if (source) this.light?.removeSource(source);
    group.removeFromParent();
    group.traverse(o => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
  }

  /**
   * An intention reaches a point of light (issue #1086): the nearest torch or wall lamp within its radius `r` (plus
   * LIGHT_REACH) takes one step of its brightness, up for a positive intention and down for a negative one. Returns
   * true when a light was hit, so the intention ends there. A light at its limit still takes the hit and does not change.
   */
  shootLight(x: number, y: number, z: number, r: number, polarity: Polarity): boolean {
    const reach = r + LIGHT_REACH;
    let best: LampView | Wick | undefined;
    let bestD = reach * reach;
    for (const { lamps, wicks } of this.floors.values()) for (const item of [...lamps, ...wicks]) {
      const d = (item.at.x - x) ** 2 + (item.at.y - y) ** 2 + (item.at.z - z) ** 2;
      if (d <= bestD) { bestD = d; best = item; }
    }
    if (!best) return false;
    best.level = stepLight(best.level, polarity);
    return true;
  }

  dispose() {
    for (const floor of [...this.floors.keys()]) this.removeFloor(floor);
    this.group.removeFromParent();
  }

  private removeFloor(floor: number) {
    this.light?.removeFloor(floor);
    const f = this.floors.get(floor);
    if (!f) return;
    f.group.traverse(o => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    this.group.remove(f.group);
    this.floors.delete(floor);
  }
}
