import * as THREE from 'three';
import { CHAKRA_LOOK, CHAKRAS, type ChakraId } from '../content/chakras';
import { palCss } from '../content/palette';
import type { Mount } from './panel-layout';
import { carveSlab } from './tablets';

const SERIF = 'Georgia, "Times New Roman", serif';

export const CHAKRA_WALL = {
  z0: 0.15, z1: 6.85, y0: 3.05, y1: 4.95, inset: 0.02, pxPerBlock: 256,
} as const;

export function chakraWallPx(): { w: number; h: number } {
  const s = CHAKRA_WALL;
  return { w: Math.round((s.z1 - s.z0) * s.pxPerBlock), h: Math.round((s.y1 - s.y0) * s.pxPerBlock) };
}

export function chakraWallMount(hx: number, y0: number, hz: number): Mount {
  const s = CHAKRA_WALL;
  return { x: hx + s.inset, y: y0 + (s.y0 + s.y1) / 2, z: hz + (s.z0 + s.z1) / 2, rotY: Math.PI / 2, w: s.z1 - s.z0, h: s.y1 - s.y0 };
}

export function chakraWallBlocks(hx: number, y0: number, hz: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let z = 0; z <= 6; z++) for (const y of [3, 4]) out.push([hx - 1, y0 + y, hz + z]);
  return out;
}

export interface ChakraMark { chakra: ChakraId; x: number; y: number; side: -1 | 1 }

export function chakraMarks(w: number, h: number): ChakraMark[] {
  const cx = w / 2, top = h * 0.12, bottom = h * 0.8;
  return [...CHAKRAS].reverse().map((chakra, i) => ({
    chakra, x: cx, y: top + (bottom - top) * (i / (CHAKRAS.length - 1)), side: i % 2 === 0 ? -1 : 1,
  }));
}

function figure(g: CanvasRenderingContext2D, w: number, h: number) {
  const cx = w / 2;
  g.fillStyle = palCss('limestone.dark');
  g.beginPath(); g.arc(cx, h * 0.17, h * 0.085, 0, Math.PI * 2); g.fill();
  g.beginPath();
  g.moveTo(cx - h * 0.05, h * 0.27);
  g.quadraticCurveTo(cx - h * 0.17, h * 0.31, cx - h * 0.15, h * 0.62);
  g.lineTo(cx - h * 0.36, h * 0.84);
  g.quadraticCurveTo(cx, h * 0.95, cx + h * 0.36, h * 0.84);
  g.lineTo(cx + h * 0.15, h * 0.62);
  g.quadraticCurveTo(cx + h * 0.17, h * 0.31, cx + h * 0.05, h * 0.27);
  g.closePath(); g.fill();
  g.strokeStyle = palCss('ink.line'); g.lineWidth = 4;
  g.beginPath(); g.moveTo(cx, h * 0.12); g.lineTo(cx, h * 0.8); g.stroke();
}

export function carveChakraWall(g: CanvasRenderingContext2D, names: Readonly<Record<ChakraId, string>>) {
  const { w, h } = chakraWallPx();
  carveSlab(g, 'chakra-wall', w, h, 16, 8);
  figure(g, w, h);
  const label = Math.round(h * 0.085), r = h * 0.04, reach = h * 0.55;
  g.textBaseline = 'middle';
  for (const m of chakraMarks(w, h)) {
    const look = CHAKRA_LOOK[m.chakra];
    const end = m.x + m.side * reach;
    g.strokeStyle = palCss('ink.line'); g.lineWidth = 2;
    g.beginPath(); g.moveTo(m.x + m.side * r, m.y); g.lineTo(end, m.y); g.stroke();
    g.fillStyle = palCss(look.dark);
    g.beginPath(); g.arc(m.x, m.y, r + 4, 0, Math.PI * 2); g.fill();
    g.fillStyle = palCss(look.base);
    g.beginPath(); g.arc(m.x, m.y, r, 0, Math.PI * 2); g.fill();
    g.font = `bold ${label}px ${SERIF}`;
    g.textAlign = m.side < 0 ? 'right' : 'left';
    const text = `${look.glyph} ${names[m.chakra]}`;
    const tx = end + m.side * 12;
    g.save(); g.globalAlpha = 0.55; g.fillStyle = palCss('limestone.hi'); g.fillText(text, tx + 2, m.y + 3); g.restore();
    g.fillStyle = palCss('ink.line'); g.fillText(text, tx, m.y);
  }
}

export class ChakraWall {
  private readonly canvas = document.createElement('canvas');
  private readonly texture: THREE.CanvasTexture;
  private readonly mesh: THREE.Mesh;

  constructor(private scene: THREE.Object3D) {
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.texture }));
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  mount(hx: number, y0: number, hz: number, names: Readonly<Record<ChakraId, string>>) {
    const m = chakraWallMount(hx, y0, hz);
    this.mesh.position.set(m.x, m.y, m.z);
    this.mesh.rotation.y = m.rotY;
    this.mesh.scale.set(m.w, m.h, 1);
    this.carve(names);
    this.mesh.visible = true;
  }

  redraw(names: Readonly<Record<ChakraId, string>>) {
    if (this.mesh.visible) this.carve(names);
  }

  private carve(names: Readonly<Record<ChakraId, string>>) {
    const px = chakraWallPx();
    this.canvas.width = px.w;
    this.canvas.height = px.h;
    carveChakraWall(this.canvas.getContext('2d')!, names);
    this.texture.needsUpdate = true;
  }

  hide() { this.mesh.visible = false; }

  get shown(): boolean { return this.mesh.visible; }

  dispose() {
    this.texture.dispose();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.scene.remove(this.mesh);
  }
}
