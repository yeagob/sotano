// Fixed reading room: shared limestone wall-panel art; a separate calendar, never the tutorial book.
import * as THREE from 'three';
import { DAILY_READING_LANGUAGE, dailyLesson, paginateReading, readingDay } from '../content/daily-reading';
import { palCss } from '../content/palette';
import { tInLocale, type MessageKey, type Params } from '../i18n';
import type { DailyReadingRoom } from '../world/daily-reading-room';
import { PANEL_H, PANEL_W, wrapText, type Mount } from './panel-layout';
import { carveSlab } from './tablets';

const WIDTH = 744;
const MAX_LINES = 10;
const BODY_FONT = '30px Georgia, "Times New Roman", serif';
const NEAR = .025;

/** The owner's reading-room language is independent of the surrounding game's UI. */
export function readingPanelLabel(key: Extract<MessageKey, `reading.${string}`>, params?: Params): string {
  return tInLocale(DAILY_READING_LANGUAGE, key, params);
}
export function readingPanelDate(date: Date): string {
  return new Intl.DateTimeFormat(DAILY_READING_LANGUAGE, { dateStyle: 'full' }).format(date);
}

/** First mount is the date/signboard; remaining mounts are numbered in reading order. */
export function dailyReadingMounts(r: DailyReadingRoom): Mount[] {
  const panel = (x: number, y: number, z: number, rotY: number, w = 3.2, h = 1.83): Mount => ({ x, y: r.y0 + y, z, rotY, w, h });
  const a: Mount[] = [panel(r.entranceX + .5, 3.55, r.z0 + NEAR, 0, 4.7, 2.45)];
  // First two pages directly below the signboard, then follow left and right walls.
  a.push(panel(r.x0 + 2.25, 1.25, r.z0 + NEAR, 0, 3.7, 2.05), panel(r.x0 + r.w - 2.25, 1.25, r.z0 + NEAR, 0, 3.7, 2.05));
  // Looking north, the west wall is on the left. Top then bottom, moving towards the doorway;
  // the east wall reverses the path. Leave the south wall free of panels and fixtures.
  for (const [x, rot, centers] of [[r.x0 + NEAR, Math.PI / 2, [1.8, 5.2, 8.6, 12]], [r.x0 + r.w - NEAR, -Math.PI / 2, [12, 8.6, 5.2, 1.8]]] as const) {
    for (const z of centers) for (const y of [3.38, 1.15]) a.push(panel(x, y, r.z0 + z, rot));
  }
  return a;
}
interface Slot {
  mount: Mount;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
}

/** One room, one timer and no remote source. Only visible pages allocate active meshes. */
export class DailyReadingWalls {
  private group = new THREE.Group();
  private slots: Slot[];
  private key = '';
  private nextCheck = 0;
  constructor(private parent: THREE.Object3D, r: DailyReadingRoom, private readonly preview: boolean) {
    this.group.name = 'daily-reading-room';
    this.slots = dailyReadingMounts(r).map((mount, index) => {
      const canvas = document.createElement('canvas');
      canvas.width = PANEL_W; canvas.height = PANEL_H;
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(mount.w, mount.h), new THREE.MeshBasicMaterial({ map: texture }));
      mesh.name = 'daily-reading-panel-' + index;
      mesh.position.set(mount.x, mount.y, mount.z);
      mesh.rotation.y = mount.rotY;
      mesh.visible = false;
      this.group.add(mesh);
      return { mount, canvas, texture, mesh };
    });
    parent.add(this.group);
    this.update(true);
  }

  update(force = false) {
    const now = Date.now();
    // Refresh on civil midnight, not with every simulation frame or global UI language change.
    if (!force && now < this.nextCheck) return;
    this.nextCheck = now + 1000;
    const date = new Date(now), day = readingDay(date);
    const key = day.date;
    if (key === this.key) return;
    this.key = key;
    const lesson = dailyLesson(day);
    const text = lesson?.text ?? (this.preview && import.meta.env.DEV ? [readingPanelLabel('reading.fixture'), readingPanelLabel('reading.fixture2'), readingPanelLabel('reading.fixture3')].join('\n\n').repeat(5) : '');
    const probe = this.slots[0]!.canvas.getContext('2d')!;
    const linesFor = (s: string) => {
      probe.font = BODY_FONT;
      return wrapText(s, WIDTH, v => probe.measureText(v).width);
    };
    const fits = (s: string) => {
      const lines = linesFor(s);
      return lines.length <= MAX_LINES && lines.every(l => probe.measureText(l).width <= WIDTH);
    };
    const { pages, remaining } = paginateReading(text, this.slots.length - 1, fits);
    // Previous pages must not remain visible when the date changes to missing content.
    for (const slot of this.slots) slot.mesh.visible = false;
    this.paint(0, g => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = palCss('ink.line');
      g.font = 'bold 42px Georgia, serif';
      g.fillText(readingPanelLabel('reading.title'), 448, 100, 800);
      g.font = '34px Georgia, serif';
      g.fillText(readingPanelLabel('reading.dayLesson', { day: day.day, lesson: day.lesson }), 448, 200);
      g.font = '30px Georgia, serif';
      g.fillText(readingPanelDate(date), 448, 258, 800);
      g.font = '25px system-ui, sans-serif';
      if (!lesson) g.fillText(this.preview ? readingPanelLabel('reading.preview') : readingPanelLabel('reading.unavailable'), 448, 342, 800);
      if (pages.length) g.fillText(readingPanelLabel('reading.pageOrder', { n: pages.length }), 448, 399, 800);
      if (remaining) g.fillText(readingPanelLabel('reading.excerpt'), 448, 447, 800);
    });
    for (const [i, page] of pages.entries()) {
      // The exact source substring remains untouched; line wrapping is display-only.
      const lines = linesFor(page);
      this.paint(i + 1, g => {
        g.textAlign = 'left'; g.textBaseline = 'top';
        g.fillStyle = palCss('ink.line'); g.font = BODY_FONT;
        for (const [row, line] of lines.entries()) g.fillText(line, 76, 52 + row * 37);
        g.font = 'bold 26px Georgia, serif'; g.textAlign = 'center';
        g.fillText((i + 1) + ' / ' + pages.length, 448, 438);
        if (i + 1 === pages.length && remaining) {
          g.font = '22px system-ui, sans-serif'; g.textAlign = 'right';
          g.fillText(readingPanelLabel('reading.excerpt'), 840, 438, 245);
        }
      });
    }
  }

  /** Positive intention uses the existing full-screen panel reader, including side walls. */
  hit(x: number, y: number, z: number, nx: number, nz: number): HTMLCanvasElement | null {
    for (const slot of this.slots) {
      if (!slot.mesh.visible) continue;
      const m = slot.mount, sin = Math.sin(m.rotY), cos = Math.cos(m.rotY);
      const dx = x - m.x, dz = z - m.z;
      if (nx * sin + nz * cos < .9 || Math.abs(dx * sin + dz * cos) > .09 ||
          Math.abs(dx * cos - dz * sin) > m.w / 2 || Math.abs(y - m.y) > m.h / 2) continue;
      return slot.canvas;
    }
    return null;
  }

  private paint(index: number, render: (g: CanvasRenderingContext2D) => void) {
    const slot = this.slots[index]!;
    const g = slot.canvas.getContext('2d')!;
    g.save();
    carveSlab(g, 'daily-reading-' + index);
    render(g);
    g.restore();
    slot.texture.needsUpdate = true;
    slot.mesh.visible = true;
  }
  dispose() {
    for (const slot of this.slots) {
      slot.texture.dispose(); slot.mesh.material.dispose(); slot.mesh.geometry.dispose();
    }
    this.parent.remove(this.group);
  }
}
