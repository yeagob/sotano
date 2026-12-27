import * as THREE from 'three';
import { AIR } from '../content/materials';
import { pal, type PalToken } from '../content/palette';
import { homeCell, type HomeProp, type HomePropKind, type PresenceHome } from '../world/presence-homes';
import { flicker } from './dressing-plan';
import type { LightCandidates } from './dynamic-lights';

const T = 1 / 16;
export const HOME_LIGHT_ENERGY = 0.8;
const CAMP_LIGHT = 7, LAMP_LIGHT = 5;
const REACH = 72, RELEASE = 92, CHECK_SECONDS = 0.4;

export interface HomePiece {
  readonly pos: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly tilt: readonly [number, number, number];
  readonly colour: PalToken;
  readonly flame?: true;
  readonly light?: number;
}
type Box = (x: number, y: number, z: number, w: number, h: number, l: number, colour: PalToken, tilt?: readonly [number, number, number], flame?: true, light?: number) => void;

function vase(b: Box, x: number, y: number, body: PalToken, tall: number, seams: number) {
  b(x, y, 0, 3, 1, 3, body);
  b(x, y + 1, 0, 5, tall, 5, body);
  b(x, y + 1 + tall, 0, 3, 2, 3, body);
  b(x, y + 3 + tall, 0, 4, 1, 4, body);
  for (let k = 0; k < seams; k++) {
    b(x + (k - (seams - 1) / 2) * 1.5, y + 1 + tall * 0.1, 0, 0.9, tall * 0.85, 5.5, 'light.gold', [0, 0, k % 2 ? 0.45 : -0.35]);
  }
  b(x, y + 0.8 + tall, 0, 3.4, 0.9, 3.4, 'light.gold');
}

function bell(b: Box, body: PalToken, rim: PalToken, frame: PalToken) {
  for (const x of [-6.5, 6.5]) b(x, 16, 0, 2, 17, 3, frame);
  b(0, 32, 0, 16, 2, 4, frame);
  b(0, 29, 0, 2, 3, 2, rim);
  b(0, 26, 0, 5, 3, 5, body);
  b(0, 21, 0, 7, 5, 7, body);
  b(0, 19, 0, 9, 2, 9, rim);
  b(0, 17, 0, 2, 2, 2, rim);
}

function falseDoor(b: Box, x: number, y: number, w: number, h: number, wood: PalToken, turned = false) {
  const z = 8;
  b(x, y, z + 0.5, w + 4, h + 2, 1, 'mat.rootbark.base');
  b(x, y + (turned ? 2 : 0), z + 1, w, h, 1.2, wood);
  for (const k of [-1, 0, 1]) b(x + k * w / 3.2, y + (turned ? 2 : 0), z + 1.5, 0.7, h, 1, 'mat.rootbark.dark');
  for (const k of [0.2, 0.75]) b(x, y + h * k, z + 1.8, w, 2, 1, 'copper.dark');
  b(x + (turned ? -1 : 1) * w * 0.34, y + h * (turned ? 0.62 : 0.42), z + 2.6, 2.4, 2.4, 1.6, 'brass.hi');
}

const PAGES: readonly PalToken[] = ['copper.base', 'mat.wetbrick.base', 'cloth.base', 'living.dark', 'limestone.base', 'copper.dark'];

const SHAPES: Readonly<Record<HomePropKind, (b: Box) => void>> = {
  soil: b => { for (const z of [-5, 0, 5]) b(0, 16, z, 15, 1.4, 2.4, 'mat.dirt.dark'); },
  sprout: b => {
    for (const [x, z, h] of [[-4, -2, 6], [2, 3, 5], [5, -4, 7]]) {
      b(x, 16, z, 1, h, 1, 'living.base');
      b(x - 1.7, 16 + h, z, 3, 1.2, 2, 'living.hi', [0, 0, -0.4]); b(x + 1.7, 16 + h, z, 3, 1.2, 2, 'living.hi', [0, 0, 0.4]);
    }
  },
  bush: b => {
    b(0, 16, 0, 9, 7, 9, 'living.base'); b(-2, 23, 1, 6, 3, 6, 'living.hi');
    for (const [x, z] of [[4, 2], [-3, 4.4], [1, -4.6]]) b(x, 20, z, 2, 2, 2, 'cloth.hi');
  },
  blossom: b => {
    for (const [x, z] of [[-4, 3], [1, -3], [5, 4]]) { b(x, 16, z, 1, 3, 1, 'living.dark'); b(x, 19, z, 3, 2, 3, 'copper.hi'); }
  },
  vessels: b => {
    vase(b, -4, 16, 'copper.base', 7, 3);
    vase(b, 4, 16, 'limestone.base', 5, 2);
    b(0, 34, -5, 16, 1.5, 6, 'mat.rootbark.base');
    vase(b, 0, 35.5, 'cloth.base', 5, 2);
  },
  wheel: b => {
    b(0, 16, 0, 13, 2, 13, 'mat.rootbark.base'); b(0, 18, 0, 10, 1, 10, 'limestone.dark');
    b(0, 19, 0, 5, 1, 5, 'copper.dark'); b(0, 20, 0, 8, 2, 8, 'copper.base'); b(0, 22, 0, 10, 2, 10, 'copper.base');
    b(0, 24, 0, 7.4, 0.3, 7.4, 'copper.dark');
    for (const x of [-3.4, -0.6, 2.4]) b(x, 20, 0, 1.6, 4.1, 10.4, 'light.gold');
    b(0, 21.6, 0, 10.4, 1.2, 9, 'light.gold'); b(0, 21.6, 0, 9, 1.2, 10.4, 'light.gold');
  },
  shards: b => {
    b(-4, 16, 2, 6, 6, 6, 'mat.wetbrick.base', [0, 0.5, 0]); b(4, 16, -2, 6, 6, 6, 'mat.crate.hi', [0, -0.3, 0]);
    b(3, 16, 5, 4, 3, 4, 'limestone.hi', [0, 0.8, 0.3]); b(-3, 22, 1, 5, 3, 5, 'limestone.hi', [0.25, 0.2, 0.2]);
  },
  tower: b => {
    b(0, 16, 0, 10, 8, 10, 'limestone.hi', [0, 0.25, 0]); b(1, 24, 0, 8, 7, 8, 'cloth.base', [0, -0.2, 0]);
    b(-0.6, 31, 0, 6, 6, 6, 'copper.hi', [0, 0.5, 0]);
  },
  'tower-tall': b => {
    b(1, 16, 0, 11, 9, 11, 'mat.wetbrick.base', [0, 0.2, -0.05]); b(3, 25, -1, 10, 9, 10, 'limestone.hi', [0, -0.3, -0.12]);
    b(6, 34, -2, 9, 8, 9, 'cloth.base', [0, 0.35, -0.2]); b(9.4, 42, -3, 8, 7, 8, 'copper.hi', [0, 0.1, -0.3]);
    b(12.6, 49, -4, 6, 6, 6, 'living.base', [0, 0.4, -0.42]);
  },
  'tower-fallen': b => {
    b(-5, 16, 2, 9, 7, 9, 'cloth.base', [0, 0.2, 0]); b(6, 16, -3, 8, 7, 8, 'limestone.hi', [0, 0.7, 0]);
    b(14, 16, -9, 7, 6, 7, 'copper.hi', [0, -0.4, 0]); b(-14, 16, -5, 6, 6, 6, 'mat.wetbrick.base', [0, 0.5, 0]);
  },
  bookcase: b => {
    for (const row of [0, 1, 2]) {
      b(0, row * 16 + 1, 8.2, 16, 14, 0.6, 'mat.rootbark.dark');
      let x = -7;
      for (let k = 0; x < 6.4; k++) {
        const w = 2 + ((k * 5 + row * 3) % 3) * 0.7, h = 9 + ((k * 3 + row) % 4);
        b(x + w / 2, row * 16 + 1.4, 9, w - 0.3, h, 2, PAGES[(k * 2 + row) % PAGES.length]);
        x += w;
      }
    }
    b(-3, 48, 0, 9, 3, 10, 'copper.dark', [0, 0.2, 0]); b(-2.4, 51, 0, 8, 2.4, 9, 'limestone.base', [0, -0.15, 0]);
    b(5, 48, 1, 3, 11, 3, 'paper.base', [0, 0, 0.16]);
  },
  seat: b => {
    b(0, 16, 1, 14, 2, 13, 'cloth.base'); b(0, 16, -7, 16, 17, 2, 'mat.rootbark.base'); b(0, 20, -5.8, 12, 10, 1, 'cloth.cuff');
  },
  book: b => {
    b(-2.8, 18.2, 2, 5.4, 1.2, 8, 'paper.hi', [0, 0, 0.12]); b(2.8, 18.2, 2, 5.4, 1.2, 8, 'paper.hi', [0, 0, -0.12]);
    b(0, 18, 2, 12, 0.5, 9, 'copper.dark');
    for (const x of [-3, 3]) for (const z of [0, 2, 4]) b(x, 19.45, z, 3.6, 0.2, 0.6, 'ink.ash', [0, 0, x < 0 ? 0.12 : -0.12]);
  },
  chart: b => {
    const m = -8;
    b(m, 16, 0, 29, 0.8, 13, 'paper.base');
    b(m - 9, 16.7, -2, 7, 0.5, 5, 'living.base'); b(m - 2, 16.7, 3, 5, 0.5, 4, 'cloth.base'); b(m + 9, 16.7, -3, 6, 0.5, 4, 'copper.base');
    b(m + 6, 16.7, 2.4, 5, 0.6, 5, 'limestone.hi');
    b(m + 13, 16, 5, 3, 5, 3, 'brass.base'); b(m - 13.4, 16.8, 0, 2, 2, 13, 'paper.dark');
  },
  'wall-chart': b => {
    const m = -8, z = 8.4;
    b(m, -4, z, 30, 24, 0.8, 'paper.dark'); b(m, -3, z + 0.5, 28, 22, 0.8, 'paper.base');
    for (const [x, y, w, h, c] of [[-9, 10, 7, 6, 'cloth.base'], [-10, 0, 6, 5, 'copper.base'], [8, 11, 8, 5, 'living.base'], [0, 13, 5, 3, 'copper.hi'], [-1, -1, 7, 4, 'living.dark']] as const) {
      b(m + x, y, z + 1, w, h, 0.8, c);
    }
    b(m + 8, 0, z + 1, 9, 8, 0.6, 'limestone.hi');
    for (const s of [-1, 1]) { b(m + 8 + s * 4.6, 0, z + 1.2, 0.9, 8, 0.8, 'mat.wetbrick.dark'); b(m + 8, s < 0 ? 0 : 7.4, z + 1.2, 10, 0.9, 0.8, 'mat.wetbrick.dark'); }
    b(m, 20, z + 0.8, 32, 1.6, 2, 'mat.rootbark.base');
  },
  sight: b => {
    b(-3.4, 16, 0, 2.4, 6, 4, 'limestone.hi'); b(3.4, 16, 0, 2.4, 6, 4, 'limestone.hi'); b(0, 21, 0, 9.2, 1.4, 4, 'copper.base');
  },
  stool: b => {
    b(0, 16, 0, 14, 2, 14, 'copper.base'); b(0, 16, -7, 16, 15, 2, 'limestone.dark'); b(0, 31, -7, 12, 3, 2, 'limestone.dark');
  },
  whorl: b => {
    const z = 8.2;
    for (const [x, y, w, h] of [[0, -5, 20, 3], [-10, -5, 3, 22], [0, 15, 20, 3], [9, 2, 3, 15], [2, 2, 15, 3], [-4, 2, 3, 9], [0, 9, 9, 3]]) b(x, y, z, w, h, 1.4, 'copper.base');
    b(3, 6, z, 3, 3, 1.8, 'copper.hi');
  },
  'bell-1': b => bell(b, 'copper.hi', 'copper.base', 'mat.rootbark.base'),
  'bell-2': b => bell(b, 'limestone.base', 'limestone.dark', 'mat.stone.dark'),
  'bell-3': b => bell(b, 'el.water.foam', 'el.water.surface', 'el.water.surface'),
  'closed-door': b => {
    const z = 8;
    for (const s of [-1, 1]) {
      b(s * 11.8, 0.4, z + 0.5, 22.8, 47, 1, 'copper.hi');
      b(s * 11.8, 4, z + 1, 17, 17, 1, 'copper.base'); b(s * 11.8, 26, z + 1, 17, 17, 1, 'copper.base');
      b(s * 3.4, 21, z + 1.8, 2, 5, 2, 'limestone.hi');
    }
    b(0, 0, z + 1.2, 1, 47, 1, 'ink.ash');
    arch(b);
  },
  'open-door': b => {
    for (const s of [-1, 1]) {
      b(s * 25.4, 0.4, -19.6, 2, 47, 22.6, 'copper.hi');
      b(s * 24.6, 4, -19.6, 1.4, 17, 17, 'copper.base'); b(s * 24.6, 26, -19.6, 1.4, 17, 17, 'copper.base');
      lamp(b, s * 28, 24, -86);
    }
    arch(b);
  },
  'no-door': b => {
    const z = 8;
    for (const s of [-1, 1]) b(s * 15, -14, z + 0.5, 2, 40, 1, 'limestone.hi');
    b(0, 26, z + 0.5, 32, 2, 1, 'limestone.hi'); b(0, -14, z + 0.5, 1.2, 40, 1, 'limestone.hi');
  },
  'real-door': b => {
    for (const s of [-1, 1]) b(8 + s * 29.4, 0, 0, 5, 50, 8, 'mat.rootbark.base');
    b(8, 50, 0, 64, 5, 8, 'mat.rootbark.base');
    b(-19, 0, 18, 2, 48, 27, 'mat.crate.base', [0, -0.12, 0]); b(-17.4, 21, 27, 2, 3, 3, 'brass.hi');
  },
  'false-door': b => falseDoor(b, 8, 0, 25, 44, 'mat.crate.base'),
  'false-door-small': b => falseDoor(b, 8, 0, 12, 20, 'cloth.base'),
  'false-door-turned': b => falseDoor(b, 8, 12, 24, 40, 'mat.wetbrick.base', true),
  fire: b => {
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; b(Math.cos(a) * 10, 0, Math.sin(a) * 10, 5, 4, 5, k % 2 ? 'mat.stone.base' : 'mat.stone.dark', [0, a, 0]); }
    b(0, 1, 0, 15, 3, 3, 'mat.rootbark.base', [0, 0.7, 0]); b(0, 2.5, 0, 15, 3, 3, 'mat.rootbark.dark', [0, -0.7, 0]);
    b(0, 3, 0, 11, 8, 11, 'light.ember', [0, 0.4, 0], true); b(0.8, 8, 0, 7, 10, 7, 'light.gold', [0, 0.1, 0], true, CAMP_LIGHT); b(-0.4, 14, 0.6, 3.6, 9, 3.6, 'light.hot', [0, 0.6, 0], true);
    b(-4, 9, 3, 3, 6, 3, 'light.gold', [0, 0.3, 0], true);
    for (const x of [-11, 11]) b(x, 0, 0, 2, 34, 2, 'mat.rootbark.base');
    b(0, 33, 0, 26, 2, 2, 'mat.rootbark.dark'); b(0, 28, 0, 1, 5, 1, 'copper.dark');
    b(0, 20, 0, 8, 7, 8, 'copper.dark'); b(0, 27, 0, 9.4, 1.4, 9.4, 'copper.base');
  },
  bundle: b => {
    b(0, 16, 0, 13, 10, 12, 'cloth.base'); b(0, 26, 0, 9, 3, 8, 'cloth.base'); b(0, 29, 0, 4, 3, 4, 'cloth.cuff');
    b(0, 20, 0, 13.6, 1.6, 12.6, 'copper.base'); b(-8, 17, 2, 3, 3, 15, 'limestone.base');
  },
  marks: b => {
    for (let k = 0; k < 10; k++) b(k % 2 ? 0.8 : -0.8, -30 + k * 4.2, 8.2, k === 9 ? 5 : 9, 1.6, 1, k === 9 ? 'copper.hi' : 'limestone.hi');
    b(0, 16, 0, 17, 2, 17, 'mat.rootbark.base');
  },
};

function lamp(b: Box, x: number, y: number, z: number) {
  b(x, y - 3, z, 2, 6, 3, 'mat.rootbark.base');
  b(x, y, z + 3, 5, 3, 5, 'copper.base'); b(x, y + 3, z + 3, 6, 1, 6, 'copper.hi');
  b(x, y + 4, z + 3, 3, 4, 3, 'light.ember', [0, 0, 0], true, LAMP_LIGHT); b(x, y + 8, z + 3, 1.6, 3, 1.6, 'light.hot', [0, 0, 0], true);
}

function arch(b: Box) {
  for (const s of [-1, 1]) lamp(b, s * 35, 28, 9);
  const z = 8;
  for (const s of [-1, 1]) b(s * 27, 0, z + 0.8, 5, 53, 2, 'limestone.hi');
  b(0, 48.4, z + 0.8, 59, 6, 2, 'limestone.hi');
  b(0, 55, z + 0.8, 15, 8, 2, 'limestone.hi'); b(0, 56.6, z + 1.6, 10, 4.6, 2, 'ink.ash'); b(0, 57.2, z + 2.4, 3.6, 3.4, 2, 'light.core', [0, 0, 0], true);
}

export function homePieces(prop: HomeProp): HomePiece[] {
  const out: HomePiece[] = [], yaw = Math.atan2(prop.fx, prop.fz), cos = Math.cos(yaw), sin = Math.sin(yaw);
  const sided = prop.kind.includes('false-door') || prop.kind === 'real-door' ? (prop.fz < 0 || prop.fx > 0 ? -1 : 1) : 1;
  SHAPES[prop.kind]((x0, y, z, w, h, l, colour, tilt = [0, 0, 0], flame, light) => {
    const x = x0 * sided;
    out.push({
      pos: [prop.x + 0.5 + (x * cos + z * sin) * T, prop.d + (y + h / 2) * T, prop.z + 0.5 + (-x * sin + z * cos) * T],
      size: [w * T, h * T, l * T], tilt: [tilt[0], tilt[1] + yaw, tilt[2] * sided], colour, ...(flame ? { flame } : {}), ...(light ? { light } : {}),
    });
  });
  return out;
}

function boxGeometry(): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(1, 1, 1), normal = geometry.attributes.normal, colours: number[] = [];
  for (let i = 0; i < normal.count; i++) {
    const k = normal.getY(i) > 0 ? 1 : normal.getY(i) < 0 ? 0.55 : normal.getX(i) !== 0 ? 0.72 : 0.86;
    colours.push(k, k, k);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return geometry;
}

interface Kit { readonly geometry: THREE.BoxGeometry; readonly body: THREE.MeshBasicMaterial; readonly flame: THREE.MeshBasicMaterial }
type Boxes = THREE.InstancedMesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>;

class DressedHome {
  private body: Boxes | null = null;
  private flame: Boxes | null = null;
  private lights: readonly HomePiece[] = [];
  private shown = '';
  private readonly parts: readonly { prop: HomeProp; pieces: HomePiece[] }[];

  constructor(private readonly kit: Kit, private readonly root: THREE.Object3D, readonly home: PresenceHome, private readonly surfaceY: number,
    private readonly block: (x: number, y: number, z: number) => number) {
    this.parts = home.props.map(prop => ({ prop, pieces: homePieces(prop) }));
  }

  distance(x: number, y: number, z: number) {
    const { at } = this.home;
    return Math.hypot(at.x - x, this.surfaceY + at.d - y, at.z - z);
  }

  private stands({ kind, x, d, z }: HomeProp): boolean {
    const now = this.block(x, this.surfaceY + d, z);
    if (kind === 'open-door') return now === AIR && this.block(x + 2, this.surfaceY + d, z) !== AIR;
    if (kind === 'real-door') return this.block(x, this.surfaceY + d - 1, z) !== AIR;
    const meant = this.home.cells.get(homeCell(x, d, z));
    return meant === undefined ? now !== AIR : now === meant;
  }

  refresh() {
    const live = this.parts.filter(p => this.stands(p.prop)), key = live.map(p => this.parts.indexOf(p)).join();
    if (key === this.shown) return;
    this.dispose();
    this.shown = key;
    const pieces = live.flatMap(p => p.pieces);
    this.lights = pieces.filter(p => p.light);
    this.body = this.build(pieces.filter(p => !p.flame), this.kit.body);
    this.flame = this.build(pieces.filter(p => p.flame), this.kit.flame);
  }

  private build(pieces: readonly HomePiece[], material: THREE.MeshBasicMaterial): Boxes | null {
    if (!pieces.length) return null;
    const mesh: Boxes = new THREE.InstancedMesh(this.kit.geometry, material, pieces.length);
    const { at } = this.home, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    mesh.name = `home-${this.home.id}`;
    mesh.position.set(at.x, this.surfaceY + at.d, at.z);
    pieces.forEach((piece, i) => {
      p.set(piece.pos[0] - at.x, piece.pos[1] - at.d, piece.pos[2] - at.z);
      m.compose(p, q.setFromEuler(e.set(piece.tilt[0], piece.tilt[1], piece.tilt[2], 'YXZ')), s.fromArray(piece.size));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new THREE.Color(pal(piece.colour)));
    });
    mesh.computeBoundingSphere();
    this.root.add(mesh);
    return mesh;
  }

  breathe(time: number, still: boolean) {
    if (this.flame && this.home.place === 'road') this.flame.scale.y = still ? 1 : 1 + 0.05 * flicker(time);
  }

  lightsInto(into: LightCandidates, strength: number) {
    for (const { pos: [x, d, z], light } of this.lights) into.add(x, this.surfaceY + d, z, light!, pal('light.ember'), HOME_LIGHT_ENERGY * strength);
  }

  dispose() {
    this.lights = [];
    for (const mesh of [this.body, this.flame]) {
      if (!mesh) continue;
      this.root.remove(mesh);
      mesh.dispose();
    }
    this.body = this.flame = null;
    this.shown = '';
  }
}

export class HomeFittings {
  private readonly kit: Kit = {
    geometry: boxGeometry(), body: new THREE.MeshBasicMaterial({ vertexColors: true }), flame: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  private readonly homes: readonly DressedHome[];
  private readonly near = new Set<DressedHome>();
  private wait = 0;
  private time = 0;

  constructor(root: THREE.Object3D, homes: readonly PresenceHome[], surfaceY: number, block: (x: number, y: number, z: number) => number,
    light?: (material: THREE.Material) => void) {
    light?.(this.kit.body);
    this.homes = homes.map(h => new DressedHome(this.kit, root, h, surfaceY, block));
  }

  update(dt: number, x: number, y: number, z: number, still = false) {
    this.wait -= dt;
    this.time += dt;
    if (this.wait <= 0) {
      this.wait = CHECK_SECONDS;
      for (const home of this.homes) {
        const far = home.distance(x, y, z);
        if (this.near.has(home) ? far > RELEASE : far > REACH) {
          if (this.near.delete(home)) home.dispose();
          continue;
        }
        this.near.add(home);
        home.refresh();
      }
    }
    for (const home of this.near) home.breathe(this.time, still);
  }

  lightsInto(into: LightCandidates, still = false) {
    const strength = still ? 1 : 1 + 0.05 * flicker(this.time);
    for (const home of this.near) home.lightsInto(into, strength);
  }

  dispose() {
    for (const home of this.near) home.dispose();
    this.near.clear();
    this.kit.geometry.dispose(); this.kit.body.dispose(); this.kit.flame.dispose();
    this.wait = 0;
  }
}
