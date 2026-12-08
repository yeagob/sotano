import * as THREE from 'three';
import { CHAKRA_LOOK, CHAKRAS, type ChakraId } from '../content/chakras';
import { palCss } from '../content/palette';
import { CHAKRA_WALL, chakraWallMount } from './panel-layout';
export { CHAKRA_WALL, chakraWallMount } from './panel-layout';
import { carveSlab } from './tablets';
import { disposeHoloSheet, holoSheet } from './panel-holo';

const SERIF = 'Georgia, "Times New Roman", serif';

export function chakraWallPx(): { w: number; h: number } {
  const s = CHAKRA_WALL;
  return { w: Math.round((s.x1 - s.x0) * s.pxPerBlock), h: Math.round((s.y1 - s.y0) * s.pxPerBlock) };
}

export function chakraWallBlocks(hx: number, y0: number, hz: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let x = 7; x <= 12; x++) for (let y = 1; y <= 4; y++) out.push([hx + x, y0 + y, hz - 1]);
  return out;
}

export interface ChakraMark { chakra: ChakraId; x: number; y: number; side: -1 | 1 }

export const CHAKRA_FIGURE = { drop: 0.11, head: 0.17, headR: 0.085 } as const;

export const CHAKRA_HEIGHT: Readonly<Record<ChakraId, number>> = {
  crown: 0.15, brow: 0.28, throat: 0.4, heart: 0.5, solar: 0.6, sacral: 0.69, root: 0.78,
};

export function chakraMarks(w: number, h: number): ChakraMark[] {
  const cx = w / 2;
  return [...CHAKRAS].reverse().map((chakra, i) => ({
    chakra, x: cx, y: h * CHAKRA_HEIGHT[chakra], side: i % 2 === 0 ? -1 : 1,
  }));
}

function figure(g: CanvasRenderingContext2D, w: number, h: number) {
  const cx = w / 2, f = CHAKRA_FIGURE, y = (k: number) => h * (k + f.drop), inner = 24;
  g.save();
  g.beginPath(); g.rect(inner, inner, w - inner * 2, h - inner * 2); g.clip();
  g.fillStyle = palCss('limestone.dark');
  g.beginPath(); g.arc(cx, y(f.head), h * f.headR, 0, Math.PI * 2); g.fill();
  g.beginPath();
  g.moveTo(cx - h * 0.05, y(0.27));
  g.quadraticCurveTo(cx - h * 0.17, y(0.31), cx - h * 0.15, y(0.62));
  g.lineTo(cx - h * 0.36, y(0.84));
  g.quadraticCurveTo(cx, y(0.95), cx + h * 0.36, y(0.84));
  g.lineTo(cx + h * 0.15, y(0.62));
  g.quadraticCurveTo(cx + h * 0.17, y(0.31), cx + h * 0.05, y(0.27));
  g.closePath(); g.fill();
  g.restore();
  g.strokeStyle = palCss('ink.line'); g.lineWidth = 4;
  g.beginPath(); g.moveTo(cx, h * CHAKRA_HEIGHT.crown); g.lineTo(cx, h * CHAKRA_HEIGHT.root); g.stroke();
}

export interface ChakraDrawing { chakra: ChakraId; k: number }

export function drawingParts(k: number): { dot: number; line: number; label: number } {
  const part = (a: number, b: number) => Math.min(1, Math.max(0, (k - a) / (b - a)));
  return { dot: part(0, 0.25), line: part(0.2, 0.75), label: part(0.7, 1) };
}

export function carveChakraWall(g: CanvasRenderingContext2D, names: Readonly<Record<ChakraId, string>>, open: ReadonlySet<ChakraId>, drawing?: ChakraDrawing) {
  const { w, h } = chakraWallPx();
  carveSlab(g, 'chakra-wall', w, h, 16, 8);
  figure(g, w, h);
  const label = Math.round(h * 0.062), r = h * 0.032, reach = w * 0.17;
  g.textBaseline = 'middle';
  for (const m of chakraMarks(w, h)) {
    const d = drawing?.chakra === m.chakra ? drawingParts(drawing.k) : null;
    if (!open.has(m.chakra) && !d) {
      g.save(); g.globalAlpha = 0.35; g.strokeStyle = palCss('ink.line'); g.lineWidth = 2;
      g.beginPath(); g.arc(m.x, m.y, r * 0.6, 0, Math.PI * 2); g.stroke(); g.restore();
      continue;
    }
    const look = CHAKRA_LOOK[m.chakra];
    const parts = d ?? { dot: 1, line: 1, label: 1 };
    const end = m.x + m.side * reach;
    if (parts.line > 0) {
      g.strokeStyle = palCss('ink.line'); g.lineWidth = 2;
      g.beginPath(); g.moveTo(m.x + m.side * r, m.y); g.lineTo(m.x + m.side * r + (end - m.x - m.side * r) * parts.line, m.y); g.stroke();
    }
    if (parts.dot > 0) {
      g.fillStyle = palCss(look.dark);
      g.beginPath(); g.arc(m.x, m.y, (r + 4) * parts.dot, 0, Math.PI * 2); g.fill();
      g.fillStyle = palCss(look.base);
      g.beginPath(); g.arc(m.x, m.y, r * parts.dot, 0, Math.PI * 2); g.fill();
    }
    if (parts.label <= 0) continue;
    g.font = `bold ${label}px ${SERIF}`;
    g.textAlign = m.side < 0 ? 'right' : 'left';
    const text = `${look.glyph} ${names[m.chakra]}`;
    const tx = end + m.side * 12;
    g.save(); g.globalAlpha = 0.55 * parts.label; g.fillStyle = palCss('limestone.hi'); g.fillText(text, tx + 2, m.y + 3); g.restore();
    g.save(); g.globalAlpha = parts.label; g.fillStyle = palCss('ink.line'); g.fillText(text, tx, m.y); g.restore();
  }
}

/** The map's flicker phase: its own, so it never dips in step with the tutorial panels or the photo wall (panel-holo). */
const MAP_PHASE = 0.3;

/**
 * The map on the back wall, projected like the tutorial panels (issue #601): a hologram sheet from a seed of light, the
 * same material, halo and emitter as a panel (`holoSheet`). The canvas is the carved map; its size is fixed.
 */
export class ChakraWall {
  private readonly canvas = document.createElement('canvas');
  private readonly texture: THREE.CanvasTexture;
  private readonly mesh: THREE.Mesh;
  private placed = false;

  constructor(private scene: THREE.Object3D) {
    const px = chakraWallPx(), size = chakraWallMount(0, 0, 0);
    this.canvas.width = px.w;
    this.canvas.height = px.h;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.mesh = holoSheet(this.texture, px.w, px.h, size.w, size.h, MAP_PHASE);
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  place(hx: number, y0: number, hz: number) {
    const m = chakraWallMount(hx, y0, hz);
    this.mesh.position.set(m.x, m.y, m.z);
    this.mesh.rotation.y = m.rotY;
    this.placed = true;
  }

  show(names: Readonly<Record<ChakraId, string>>, open: ReadonlySet<ChakraId>, drawing?: ChakraDrawing) {
    if (!this.placed || (open.size === 0 && !drawing)) { this.mesh.visible = false; return; }
    carveChakraWall(this.canvas.getContext('2d')!, names, open, drawing);
    this.texture.needsUpdate = true;
    this.mesh.visible = true;
  }

  hide() { this.placed = false; this.mesh.visible = false; }

  get shown(): boolean { return this.mesh.visible; }

  get standing(): boolean { return this.placed; }

  dispose() {
    this.texture.dispose();
    disposeHoloSheet(this.mesh);
    this.scene.remove(this.mesh);
  }
}
