import * as THREE from 'three';
import { palCss } from '../content/palette';
import { BOARD_COLS, BOARD_ROWS, PHOTO_BOARD, PRINT_SCALE, photoBoardMount, photosBySlot, type Photo, type PhotoCache } from '../game/polaroid';
import { disposeHoloSheet, holoSheet } from './panel-holo';
import { hashString, seededRandom } from './panel-layout';
import { carveSlab } from './tablets';

export function photoBoardPx(): { w: number; h: number } {
  const b = PHOTO_BOARD;
  return { w: Math.round(b.w * b.pxPerBlock), h: Math.round(b.h * b.pxPerBlock) };
}

export interface PrintFrame { x: number; y: number; w: number; h: number; photo: number; border: number; tilt: number }

export function printFrame(slot: number, W: number, H: number): PrintFrame {
  const m = PHOTO_BOARD.margin;
  const cw = (W - 2 * m) / BOARD_COLS, ch = (H - 2 * m) / BOARD_ROWS;
  const col = slot % BOARD_COLS, row = Math.floor(slot / BOARD_COLS);
  const photo = Math.floor(Math.min(cw * 0.74, ch * 0.66) * PRINT_SCALE);
  const border = Math.max(4, Math.round(photo * 0.07));
  const w = photo + 2 * border, h = photo + border + Math.round(photo * 0.22);
  const rnd = seededRandom(hashString(`print-${slot}`));
  const tilt = (rnd() - 0.5) * 0.12;
  return { x: m + col * cw + (cw - w) / 2, y: m + row * ch + (ch - h) / 2 + 6, w, h, photo, border, tilt };
}

/**
 * The board's canvas point (px, from its top left) under a point of the world, from the board's mount. The board is turned
 * to face the player, so its left edge is the world's +x side and its top is the world's +y.
 */
export function boardPx(m: { x: number; y: number; w: number; h: number }, wx: number, wy: number, W: number, H: number): { u: number; v: number } {
  return { u: (m.x - wx + m.w / 2) / m.w * W, v: (m.y + m.h / 2 - wy) / m.h * H };
}

/**
 * The print under a point of the board's canvas, or null. The prints are drawn in slot order, so the one drawn last is on
 * top: an overlapping print takes the point it covers. Each print is tested as it is drawn, tilt included.
 */
export function printAt(cache: PhotoCache, u: number, v: number, W: number, H: number): Photo | null {
  const bySlot = photosBySlot(cache);
  for (let slot = bySlot.length - 1; slot >= 0; slot--) {
    const p = bySlot[slot];
    if (!p) continue;
    const f = printFrame(slot, W, H);
    const dx = u - (f.x + f.w / 2), dy = v - (f.y + f.h / 2);
    const c = Math.cos(f.tilt), s = Math.sin(f.tilt);
    // the print's own frame: turn the point back by its tilt about its centre
    const lx = dx * c + dy * s + f.w / 2, ly = -dx * s + dy * c + f.h / 2;
    if (lx >= 0 && lx <= f.w && ly >= 0 && ly <= f.h) return p;
  }
  return null;
}

/** The print a point of the world on the wall's face shows, or null: the point must lie on the board, not on its frame. */
export function printHit(cache: PhotoCache, mount: { x: number; y: number; w: number; h: number }, wx: number, wy: number, W: number, H: number): Photo | null {
  const { u, v } = boardPx(mount, wx, wy, W, H);
  if (u < 0 || v < 0 || u >= W || v >= H) return null;
  return printAt(cache, u, v, W, H);
}

/**
 * The print a shot at a point of the board's canvas meets (issue #529): the print under the point (the top one where two
 * overlap), else the print whose centre is nearest the point. The point may lie on the slab's margin or in a gap. Null
 * only when the wall holds no photo.
 */
export function nearestPrint(cache: PhotoCache, u: number, v: number, W: number, H: number): Photo | null {
  const under = printAt(cache, u, v, W, H);
  if (under) return under;
  const bySlot = photosBySlot(cache);
  let best: Photo | null = null, bestD = Infinity;
  for (let slot = 0; slot < bySlot.length; slot++) {
    const p = bySlot[slot];
    if (!p) continue;
    const f = printFrame(slot, W, H);
    const d = Math.hypot(u - (f.x + f.w / 2), v - (f.y + f.h / 2));
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
}

function pin(g: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  g.fillStyle = palCss('light.gold');
  g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath(); g.fill();
  g.save(); g.globalAlpha = 0.35; g.fillStyle = palCss('light.dusk');
  g.beginPath(); g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.closePath(); g.fill();
  g.restore();
}

export function carvePhotoBoard(g: CanvasRenderingContext2D, cache: PhotoCache, images: ReadonlyMap<string, CanvasImageSource>) {
  const { w: W, h: H } = photoBoardPx();
  carveSlab(g, 'photo-board', W, H, 16, 8);
  photosBySlot(cache).forEach((p, slot) => {
    if (!p) return;
    const f = printFrame(slot, W, H);
    g.save();
    g.translate(f.x + f.w / 2, f.y + f.h / 2);
    g.rotate(f.tilt);
    g.translate(-f.w / 2, -f.h / 2);
    g.fillStyle = palCss('ink.bevel');
    g.globalAlpha = 0.45;
    g.fillRect(4, 5, f.w, f.h);
    g.globalAlpha = 1;
    g.fillStyle = palCss('bone.paper');
    g.fillRect(0, 0, f.w, f.h);
    const img = images.get(p.id);
    if (img) g.drawImage(img, f.border, f.border, f.photo, f.photo);
    else { g.fillStyle = palCss('ink.panel'); g.fillRect(f.border, f.border, f.photo, f.photo); }
    g.restore();
    pin(g, f.x + f.w / 2, f.y + 2, 7);
  });
}

/** The photo wall's flicker phase: its own, so it never dips in step with the map or the tutorial panels (panel-holo). */
const PHOTO_PHASE = 0.7;

/** The photo wall, projected like the tutorial panels (issue #601): a hologram sheet, `holoSheet`, as the map has. */
export class PhotoBoard {
  private readonly canvas = document.createElement('canvas');
  private readonly texture: THREE.CanvasTexture;
  private readonly mesh: THREE.Mesh;
  private readonly images = new Map<string, HTMLImageElement>();
  private cache: PhotoCache | null = null;
  private mounted = false;
  private gone = false;

  constructor(private scene: THREE.Object3D) {
    const px = photoBoardPx();
    this.canvas.width = px.w;
    this.canvas.height = px.h;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.mesh = holoSheet(this.texture, px.w, px.h, PHOTO_BOARD.w, PHOTO_BOARD.h, PHOTO_PHASE);
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  mount(x0: number, y0: number, z0: number) {
    const m = photoBoardMount(x0, y0, z0);
    this.mesh.position.set(m.x, m.y, m.z);
    this.mesh.rotation.y = m.rotY;
    this.mounted = true;
    this.gone = false;
    this.refresh();
  }

  show(cache: PhotoCache) {
    this.cache = cache;
    for (const p of cache.photos) {
      if (this.images.has(p.id)) continue;
      const img = new Image();
      img.onload = () => { if (this.cache?.photos.some(q => q.id === p.id)) this.refresh(); };
      img.src = p.src;
      this.images.set(p.id, img);
    }
    for (const id of [...this.images.keys()]) if (!cache.photos.some(p => p.id === id)) this.images.delete(id);
    this.refresh();
  }

  hide() {
    this.gone = true;
    this.mesh.visible = false;
  }

  private refresh() {
    const cache = this.cache;
    if (!this.mounted || this.gone || !cache || !cache.photos.length) { this.mesh.visible = false; return; }
    const ready = new Map<string, CanvasImageSource>();
    for (const [id, img] of this.images) if (img.complete && img.naturalWidth > 0) ready.set(id, img);
    carvePhotoBoard(this.canvas.getContext('2d')!, cache, ready);
    this.texture.needsUpdate = true;
    this.mesh.visible = true;
  }

  dispose() {
    this.texture.dispose();
    disposeHoloSheet(this.mesh);
    this.scene.remove(this.mesh);
  }
}
