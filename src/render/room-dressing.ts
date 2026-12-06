// The room dressing the player sees (docs/art/DECISIONS.md §15, issue #502): a wall-mounted voxel fire lamp in each dry
// room that has a wall to hang it on, dirt along the wall-floor joins and cave moss in the corners of damp rooms. Visual
// only: no block is written, nothing collides or hurts, and no real-time light is added. Every cube is baked: its faces
// take the shade of the block model (top 1.0, sides 0.78 and 0.62, bottom 0.42) into vertex colours. The lamp's flame
// and its light pool are emissive (no shade), and the pool lights only once the room is cleared (warm light is earned).

import * as THREE from 'three';
import { pal, palCss, type PalToken } from '../content/palette';
import { flicker, planRoomDressing, SOOT_TOP, sideSpan, unit, type DressingRoom, type DressingWorld, type LampPlace, type TilePlace } from './dressing-plan';

/** How fast a lamp warms up when its room is cleared, per second (0 to lit in about 0.7 s, one smooth ramp, no flash). */
const LIGHT_RATE = 1.5;

/** Accumulates cubes and flat boxes into one vertex-coloured geometry. Coordinates are the caller's own. */
class Batch {
  private readonly pos: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];

  get empty(): boolean { return this.pos.length === 0; }

  /** A box from (x0, y0, z0) to (x1, y1, z1). `lit` boxes are emissive: every face keeps the token's own colour. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tok: PalToken, lit = false) {
    const c = new THREE.Color(pal(tok));
    const P: number[][] = [
      [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
      [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
    ];
    // +X, -X, +Y (top), -Y (bottom), +Z, -Z
    const faces: [number[], number][] = [[[1, 2, 6, 5], 0.78], [[0, 4, 7, 3], 0.78], [[3, 2, 6, 7], 1], [[0, 1, 5, 4], 0.42], [[4, 5, 6, 7], 0.62], [[0, 3, 2, 1], 0.62]];
    for (const [q, shade] of faces) {
      const s = lit ? 1 : shade;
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

function solidMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
}

/** Moss and dirt lie on the floor's tile and climb the wall foot a little: a flat patch plus a strip along each wall. */
function dirtTile(b: Batch, t: TilePlace) {
  for (const side of t.sides) {
    const s = sideSpan(side, 0.14), j = sideSpan(side, 0.03);
    b.box(t.x + s.x0, t.y, t.z + s.z0, t.x + s.x1, t.y + 0.05, t.z + s.z1, 'mat.dirt.base');
    b.box(t.x + j.x0, t.y, t.z + j.z0, t.x + j.x1, t.y + 0.07, t.z + j.z1, 'mat.dirt.dark');
  }
}

function mossTile(b: Batch, t: TilePlace) {
  b.box(t.x + 0.1, t.y, t.z + 0.1, t.x + 0.9, t.y + 0.05, t.z + 0.9, 'mat.cavemoss.base');
  for (const side of t.sides) {
    const s = sideSpan(side, 0.08);
    b.box(t.x + s.x0, t.y, t.z + s.z0, t.x + s.x1, t.y + 0.22, t.z + s.z1, 'mat.cavemoss.dark');
  }
}

/** The lamp's bracket, plate and soot in the lamp's own frame: X inward from the wall, Y up from the row, Z along the wall. */
function bracket(b: Batch) {
  b.box(0, 0.125, -0.1875, 0.0625, 0.6875, 0.1875, 'iron.dark');
  b.box(0.0625, 0.4375, -0.125, 0.25, 0.5, 0.125, 'iron.base');
  b.box(0.1875, 0.3125, -0.0625, 0.3125, 0.4375, 0.0625, 'iron.base');
  b.box(0.25, 0.4375, -0.125, 0.375, 0.5625, 0.125, 'iron.hi');
  // soot on the wall above the lamp, a film and a darker blot
  b.box(0, 0.5, -0.12, 0.01, 0.75, 0.12, 'ink.ash');
  b.box(0, 0.75, -0.25, 0.01, SOOT_TOP, 0.25, 'ink.ash');
  b.box(0, 0.8, -0.1, 0.01, SOOT_TOP, 0.1, 'ink.void');
}

/** The flame, built from its base at the pivot (0, 0, 0): an ember body, a hot tip and a pale core. Emissive. */
function flame(b: Batch) {
  b.box(-0.0625, 0, -0.0625, 0.0625, 0.1875, 0.0625, 'light.ember', true);
  b.box(-0.03125, 0.1875, -0.03125, 0.03125, 0.3125, 0.03125, 'light.hot', true);
  b.box(-0.03125, 0, -0.03125, 0.03125, 0.125, 0.03125, 'light.core', true);
}

interface LampView {
  readonly room: number;
  readonly phase: number;
  readonly flame: THREE.Mesh;
  readonly wallPool: THREE.Mesh;
  readonly floorPool: THREE.Mesh;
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
function buildLamp(p: LampPlace, room: number, parent: THREE.Object3D): LampView {
  const dx = p.side === 'x-' ? 1 : p.side === 'x+' ? -1 : 0;
  const dz = p.side === 'z-' ? 1 : p.side === 'z+' ? -1 : 0;
  const ox = p.side === 'x+' ? p.x + 1 : p.side === 'x-' ? p.x : p.x + 0.5;
  const oz = p.side === 'z+' ? p.z + 1 : p.side === 'z-' ? p.z : p.z + 0.5;
  const group = new THREE.Group();
  group.position.set(ox, p.y, oz);
  group.rotation.y = Math.atan2(-dz, dx);
  parent.add(group);

  const metal = new Batch();
  bracket(metal);
  const body = new THREE.Mesh(metal.geometry(), solidMaterial());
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

  return { room, phase: unit(room, 9) * 10, flame: flameMesh, wallPool, floorPool, lit: 0 };
}

interface FloorDressing { readonly group: THREE.Group; readonly lamps: LampView[] }

/** Every floor's dressing, under the dungeon's root. A floor is dressed once when it is carved; a new run disposes all. */
export class RoomDressing {
  private readonly group = new THREE.Group();
  private readonly floors = new Map<number, FloorDressing>();
  private t = 0;

  constructor(scene: THREE.Object3D) { scene.add(this.group); }

  /** Dresses the rooms of `floor` from the world as carved. Calling it again for a floor replaces its dressing. */
  addFloor(floor: number, rooms: readonly DressingRoom[], world: DressingWorld) {
    this.removeFloor(floor);
    const group = new THREE.Group();
    const tiles = new Batch();
    const lamps: LampView[] = [];
    for (const room of rooms) {
      const plan = planRoomDressing(room, world);
      for (const t of plan.dirt) dirtTile(tiles, t);
      for (const t of plan.moss) mossTile(tiles, t);
      if (plan.lamp) lamps.push(buildLamp(plan.lamp, room.id, group));
    }
    if (!tiles.empty) group.add(new THREE.Mesh(tiles.geometry(), solidMaterial()));
    this.group.add(group);
    this.floors.set(floor, { group, lamps });
  }

  /**
   * One frame: a lamp is lit while its room is cleared (`cleared(room)`), and its flame wobbles on slow sines (under 3 Hz).
   * The light warms up over a short ramp, never a flash.
   */
  update(dt: number, cleared: (room: number) => boolean) {
    this.t += dt;
    for (const { lamps } of this.floors.values()) for (const l of lamps) {
      const target = cleared(l.room) ? 1 : 0;
      const step = Math.min(Math.abs(target - l.lit), dt * LIGHT_RATE);
      l.lit += Math.sign(target - l.lit) * step;
      if (l.lit <= 0.001) { l.lit = 0; l.flame.visible = l.wallPool.visible = l.floorPool.visible = false; continue; }
      const f = flicker(this.t + l.phase);
      l.flame.visible = l.wallPool.visible = l.floorPool.visible = true;
      l.flame.scale.set(1 + 0.05 * f, 1 + 0.08 * f, 1 + 0.05 * f);
      (l.wallPool.material as THREE.MeshBasicMaterial).opacity = l.lit * 0.34 * (1 + 0.05 * f);
      (l.floorPool.material as THREE.MeshBasicMaterial).opacity = l.lit * 0.22 * (1 + 0.06 * f);
    }
  }

  dispose() {
    for (const floor of [...this.floors.keys()]) this.removeFloor(floor);
    this.group.removeFromParent();
  }

  private removeFloor(floor: number) {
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
