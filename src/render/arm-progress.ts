import * as THREE from 'three';
import { CHAKRA_LOOK, CHAKRA_THRESHOLD, CHAKRAS, type ChakraId } from '../content/chakras';
import { BEADS_PER_CORD, type Bead, type ProgressLook, type WornForm } from '../content/keepsakes';
import { pal, type PalToken } from '../content/palette';
import { glowTexture } from './icons';
import { easeIn, primer, VoxelShape, type Voxel } from './voxel-shape';

const TX = 1 / 16;
const SKIN = 1.5 * TX;
const CUFF_Z = 0.16 - 5 * TX;
const CUFF_TOP = 2.1 * TX;
const MARK_Z = -0.29;
const WRIST_Z = -0.195;

export const PATH_MARKS: Readonly<Record<ChakraId, readonly string[]>> = {
  root: ['44444', '4...4', '3...3', '2...2', '21112'],
  sacral: ['.444.', '3...3', '2...2', '2...2', '.111.'],
  solar: ['..4..', '.3.3.', '.3.3.', '2...2', '21112'],
  heart: ['..4..', '.3.3.', '2...2', '.2.2.', '..1..'],
  throat: ['.444.', '4...4', '3...3', '2...2', '.111.'],
  brow: ['.444.', '3...4', '2.1.3', '2...3', '.222.'],
  crown: ['..4..', '.4.4.', '4...4', '3...3', '.212.'],
};

export function sleeveRoll(practices: number): number {
  return practices === 0 ? 0 : 3 * TX;
}

function markOf(look: ProgressLook): Voxel[] {
  if (!look.path) return [];
  const all = look.path === 'all', rows = PATH_MARKS[all ? 'crown' : look.path as ChakraId];
  const color: PalToken = all ? 'light.core' : CHAKRA_LOOK[look.path as ChakraId][look.depth >= CHAKRA_THRESHOLD ? 'glow' : 'base'];
  const cells: Voxel[] = [];
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '.' || Number(ch) > look.depth) return;
    cells.push({ x: (c - 2) * 0.03, y: SKIN + 0.002, z: MARK_Z + (r - 2) * 0.03, w: 0.026, h: 0.006, d: 0.026, color });
  }));
  return cells;
}

function beadAt(i: number, side: 1 | -1): { x: number; y: number } {
  if (i < 6) return { x: (i % 2 ? 1 : -1) * (0.0155 + Math.floor(i / 2) * 0.031), y: SKIN + 0.012 };
  const inner = i < 9, row = (i - 6) % 3;
  return { x: (inner ? -side : side) * (SKIN + 0.012), y: 0.062 - row * 0.031 };
}

function cordsOf(beads: readonly Bead[], side: 1 | -1, edge: number): Voxel[] {
  const out: Voxel[] = [];
  beads.forEach((bead, i) => {
    const cord = Math.floor(i / BEADS_PER_CORD), z = edge - 0.042 - cord * 0.033, at = beadAt(i % BEADS_PER_CORD, side);
    if (i % BEADS_PER_CORD === 0) out.push({ x: 0, y: 0, z, w: 0.195, h: 0.195, d: 0.009, color: 'cloth.cuff' });
    const color: PalToken = bead.dull ? 'ink.ash' : bead.chakra ? CHAKRA_LOOK[bead.chakra].base : 'bone.dim';
    out.push({ ...at, z, w: 0.024, h: 0.024, d: 0.024, color });
  });
  return out;
}

function stitchesOf(look: ProgressLook, edge: number): Voxel[] {
  return CHAKRAS.flatMap((c, i) => look.grown[c] < CHAKRA_THRESHOLD ? []
    : [-1, 0, 1].map(k => ({ x: (i - 3) * 0.034 + k * 0.007, y: CUFF_TOP + 0.003, z: edge + 0.03 + k * 0.011, w: 0.01, h: 0.006, d: 0.011, color: CHAKRA_LOOK[c].base })));
}

interface Piece { matter: Voxel[]; light: Voxel[] }

function wornPiece(form: WornForm, chakra: ChakraId | null, side: 1 | -1, edge: number): Piece {
  const tone = CHAKRA_LOOK[chakra ?? 'root'];
  const matter: Voxel[] = [], light: Voxel[] = [];
  const around = (z: number, d: number, color: PalToken, size = 0.2) => matter.push({ x: 0, y: 0, z, w: size, h: size, d, color });
  const dot = (list: Voxel[], x: number, y: number, z: number, color: PalToken, s = 0.02) => list.push({ x, y, z, w: s, h: s, d: s, color });
  switch (form) {
    case 'band':
      around(WRIST_Z, 0.036, tone.dark);
      around(WRIST_Z, 0.012, tone.base, 0.204);
      break;
    case 'wrap':
      around(WRIST_Z + 0.01, 0.018, 'bone.dim');
      around(WRIST_Z - 0.01, 0.014, 'bone.faded', 0.204);
      matter.push({ x: side * 0.07, y: SKIN + 0.01, z: WRIST_Z + 0.03, w: 0.018, h: 0.008, d: 0.06, color: 'bone.dim' });
      break;
    case 'braid':
      for (let i = 0; i < 7; i++) dot(matter, (i - 3) * 0.028, SKIN + 0.004, WRIST_Z + (i % 2 ? 0.008 : -0.008), i % 2 ? tone.base : 'bone.paper', 0.024);
      for (let i = 0; i < 4; i++) dot(matter, -side * (SKIN + 0.004), 0.07 - i * 0.028, WRIST_Z + (i % 2 ? 0.008 : -0.008), i % 2 ? 'bone.paper' : tone.base, 0.024);
      break;
    case 'ring':
      matter.push({ x: -side * 0.06, y: 0.002, z: -0.358, w: 0.07, h: 0.196, d: 0.016, color: 'brass.hi' });
      dot(light, -side * 0.06, SKIN + 0.014, -0.358, tone.glow, 0.022);
      break;
    case 'thread':
      light.push({ x: side * 0.055, y: 0.002, z: -0.358, w: 0.072, h: 0.194, d: 0.007, color: 'light.gold' });
      dot(light, side * 0.04, SKIN + 0.01, -0.35, 'light.gold', 0.012);
      dot(light, side * 0.07, SKIN + 0.01, -0.35, 'light.gold', 0.012);
      light.push({ x: side * 0.055, y: SKIN + 0.004, z: -0.32, w: 0.006, h: 0.006, d: 0.06, color: 'light.gold' });
      break;
    case 'vine':
      for (let i = 0; i < 11; i++) {
        const z = -0.08 - i * 0.026, x = side * (0.085 + (i % 3 - 1) * 0.008);
        dot(matter, x, SKIN + 0.004, z, 'mat.leaf.base', 0.016);
        if (i % 3 === 1) dot(matter, x - side * 0.016, SKIN + 0.01, z, 'mat.leaf.hi', 0.022);
      }
      dot(matter, side * 0.085, SKIN + 0.014, -0.35, tone.glow, 0.026);
      break;
    case 'seam':
      for (let i = 0; i < 12; i++) dot(light, -side * (0.083 - (i % 4 < 2 ? 0.01 : 0)), SKIN + 0.001, -0.17 - i * 0.0165, 'light.gold', 0.0165);
      break;
    case 'ember':
      (['light.ember', 'light.hot', 'light.gold', 'light.dusk'] as const).forEach((c, i) => dot(light, (i - 1.5) * 0.045, SKIN - 0.006, -0.374, c, 0.018));
      break;
    case 'plate':
      matter.push({ x: 0, y: CUFF_TOP + 0.008, z: edge + 0.115, w: 0.15, h: 0.016, d: 0.09, color: 'iron.base' });
      matter.push({ x: 0, y: CUFF_TOP + 0.014, z: edge + 0.115, w: 0.11, h: 0.016, d: 0.06, color: 'iron.hi' });
      dot(light, 0, CUFF_TOP + 0.02, edge + 0.115, tone.glow, 0.026);
      break;
    case 'serpent':
      for (let i = 0; i < 13; i++) dot(matter, Math.sin(i * 0.75) * 0.085, CUFF_TOP + 0.008, edge + 0.17 - i * 0.012, i % 3 ? 'bone.paper' : 'bone.faded', 0.022);
      dot(light, Math.sin(9.1) * 0.085, CUFF_TOP + 0.02, edge + 0.012, 'light.hot', 0.01);
      break;
  }
  return { matter, light };
}

export class ArmProgress {
  private readonly lit = new THREE.MeshLambertMaterial({ vertexColors: true });
  private readonly glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly halo: THREE.Sprite;
  private readonly handZ: readonly number[];
  private shape: VoxelShape | null = null;
  private roll = 0;
  private rollTo = 0;
  private haloTo = 0;
  private age = 0;

  constructor(readonly group: THREE.Group, private readonly side: 1 | -1, private readonly cuff: THREE.Mesh, private readonly hand: readonly THREE.Mesh[]) {
    this.handZ = hand.map(m => m.position.z);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    this.halo.position.set(0, 0.12, MARK_Z);
    this.halo.scale.set(0.42, 0.42, 1);
    this.halo.visible = false;
    group.add(this.halo, primer(this.lit));
  }

  show(look: ProgressLook) {
    this.shape?.release();
    this.rollTo = sleeveRoll(look.beads.length);
    const edge = CUFF_Z - 1.5 * TX + this.rollTo;
    const matter = stitchesOf(look, edge), light = markOf(look);
    if (this.side > 0) {
      matter.push(...cordsOf(look.beads, this.side, edge));
      for (const { keepsake, chakra } of look.keepsakes) {
        if (keepsake.place !== 'worn') continue;
        const piece = wornPiece(keepsake.form, chakra, this.side, edge);
        matter.push(...piece.matter);
        light.push(...piece.light);
      }
    }
    this.shape = new VoxelShape(matter, light, this.lit, this.glow);
    this.group.add(this.shape.group);
    this.age = 0;
    this.haloTo = look.path ? 0.08 + look.depth * 0.05 : 0;
    if (look.path) (this.halo.material as THREE.SpriteMaterial).color.setHex(pal(look.path === 'all' ? 'light.core' : CHAKRA_LOOK[look.path].glow));
  }

  update(dt: number, still: boolean) {
    const k = still ? 1 : Math.min(1, dt * 5);
    this.age += dt;
    this.roll += (this.rollTo - this.roll) * k;
    this.cuff.position.z = CUFF_Z + this.roll;
    const reach = Math.min(1, this.roll / TX) * TX;
    this.hand.forEach((m, i) => { m.position.z = this.handZ[i]! - reach; });
    if (this.shape) this.shape.group.visible = Math.abs(this.rollTo - this.roll) < 0.01;
    const halo = this.halo.material as THREE.SpriteMaterial;
    halo.opacity += (this.haloTo * easeIn(this.age) - halo.opacity) * k;
    this.halo.visible = halo.opacity > 0.01;
  }
}
