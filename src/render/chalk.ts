import * as THREE from 'three';
import type { RoomKey } from '../content/book';
import { ROOM_D, ROOM_W } from '../content/rooms';
import { EL_NONE, elemKind } from '../content/elements';
import { activeDevice } from '../input/input';
import type { BlockCell, DressingRoom, DressingWorld, WallSide } from './dressing-plan';
import { chalkLesson, type ChalkMark, type ChalkState, type Facing, type Way } from './chalk-lessons';
import { CHALK_SCALE, paintSketch, Sketch } from './chalk-sketch';
import type { Keepout } from './home-kit';

type Axis = readonly [number, number, number];
const AHEAD: Readonly<Record<Facing, Axis>> = { N: [0, 0, -1], S: [0, 0, 1], E: [1, 0, 0], W: [-1, 0, 0] };
const LEFT_OF: Readonly<Record<Facing, Facing>> = { N: 'W', S: 'E', E: 'N', W: 'S' };
const RIGHT_OF: Readonly<Record<Facing, Facing>> = { N: 'E', S: 'W', E: 'S', W: 'N' };
const BACK: Readonly<Record<Facing, WallSide>> = { N: 'z+', S: 'z-', E: 'x-', W: 'x+' };
const UP: Axis = [0, 1, 0];
const LIFT = { floor: 0.045, wall: 0.02 };
const SHEET = 1024;

export interface ChalkFrame { readonly corners: readonly Axis[]; readonly need: readonly BlockCell[]; readonly clear: readonly BlockCell[]; readonly broken: readonly BlockCell[] }

export function chalkFrame(m: ChalkMark, room: DressingRoom): ChalkFrame {
  const normal = m.on === 'floor' ? UP : AHEAD[m.facing];
  const up = m.on === 'floor' ? AHEAD[m.facing] : UP;
  const right = AHEAD[m.on === 'floor' ? RIGHT_OF[m.facing] : LEFT_OF[m.facing]];
  const rise = m.on === 'floor' ? -m.h / 2 : 0, lift = LIFT[m.on];
  const at = (u: number, v: number): Axis => [0, 1, 2].map(i => [m.x, m.y, m.z][i]! + right[i]! * u + up[i]! * (v + rise)) as unknown as Axis;
  const corners = [at(-m.w / 2, 0), at(m.w / 2, 0), at(m.w / 2, m.h), at(-m.w / 2, m.h)];
  const seen = new Set<string>(), need: BlockCell[] = [], clear: BlockCell[] = [];
  const nu = Math.ceil(m.w * 4), nv = Math.ceil(m.h * 4), e = 0.03;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const p = at(-m.w / 2 + e + (m.w - 2 * e) * i / nu, e + (m.h - 2 * e) * j / nv);
    const cell = (d: number): BlockCell => ({ x: room.x0 + Math.floor(p[0] + normal[0] * d), y: room.y0 + Math.floor(p[1] + normal[1] * d), z: room.z0 + Math.floor(p[2] + normal[2] * d) });
    const c = cell(0.5), id = `${c.x},${c.y},${c.z}`;
    if (seen.has(id)) continue;
    seen.add(id);
    clear.push(c);
    need.push(cell(-0.5));
  }
  const local = (cells: readonly BlockCell[] = []) => cells.map(c => ({ x: room.x0 + c.x, y: room.y0 + c.y, z: room.z0 + c.z }));
  return {
    corners: corners.map(c => [room.x0 + c[0] + normal[0] * lift, room.y0 + c[1] + normal[1] * lift, room.z0 + c[2] + normal[2] * lift]),
    need: [...need, ...local(m.solid)],
    clear: [...clear, ...local(m.clear)],
    broken: local(m.broken),
  };
}

export function chalkKeepouts(key: RoomKey): Keepout[] {
  return chalkLesson(key).filter(m => m.on === 'wall').map((m): Keepout => {
    const alongX = m.facing === 'N' || m.facing === 'S', u = alongX ? m.x : m.z, p = alongX ? m.z : m.x;
    return { side: BACK[m.facing], ...(p > 0 && p < (alongX ? ROOM_D : ROOM_W) ? { plane: p } : {}), u0: u - m.w / 2, u1: u + m.w / 2, v0: m.y, v1: m.y + m.h };
  });
}

interface Slot { readonly mark: ChalkMark; readonly frame: ChalkFrame; readonly sprite: string; shown: boolean }
interface Sheet { readonly key: RoomKey; way: Way; on: boolean; readonly room: DressingRoom; readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; readonly slots: Slot[]; readonly places: Map<string, Place>; readonly height: number }
interface Place { readonly mark: ChalkMark; readonly x: number; readonly y: number }

function arrange(slots: readonly Slot[]) {
  const places = new Map<string, Place>();
  let x = 0, y = 0, row = 0;
  for (const s of slots) {
    if (places.has(s.sprite)) continue;
    const w = Math.ceil(s.mark.w * CHALK_SCALE) + 4, h = Math.ceil(s.mark.h * CHALK_SCALE) + 4;
    if (x + w > SHEET) { x = 0; y += row; row = 0; }
    places.set(s.sprite, { mark: s.mark, x: x + 2, y: y + 2 });
    x += w;
    row = Math.max(row, h);
  }
  return { places, height: Math.max(4, y + row) };
}

export class ChalkTutorial {
  private readonly group = new THREE.Group();
  private readonly sheets: Sheet[] = [];
  private wait = 0;

  constructor(parent: THREE.Object3D, private readonly world: DressingWorld) {
    this.group.name = 'chalk';
    parent.add(this.group);
  }

  has(key: RoomKey): boolean { return this.sheets.some(s => s.key === key); }

  addRoom(key: RoomKey, room: DressingRoom, state: ChalkState, on = true) {
    const slots = chalkLesson(key).map((mark, i): Slot => ({ mark, frame: chalkFrame(mark, room), sprite: mark.sprite ?? String(i), shown: false }));
    if (!slots.length) return;
    const { places, height } = arrange(slots), geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(slots.flatMap(s => s.frame.corners.flat()), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(slots.flatMap(s => {
      const p = places.get(s.sprite)!, u0 = p.x / SHEET, u1 = (p.x + s.mark.w * CHALK_SCALE) / SHEET, v0 = 1 - (p.y + s.mark.h * CHALK_SCALE) / height, v1 = 1 - p.y / height;
      return [u0, v0, u1, v0, u1, v1, u0, v1];
    }), 2));
    geometry.setIndex([]);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    this.group.add(mesh);
    const sheet: Sheet = { key, way: 'on', on, room, mesh, slots, places, height };
    this.sheets.push(sheet);
    this.paint(sheet);
    this.refresh(sheet, state);
  }

  private paint(sheet: Sheet) {
    if (typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    canvas.width = SHEET;
    canvas.height = sheet.height;
    const g = canvas.getContext('2d');
    if (!g) return;
    const device = activeDevice();
    let seed = sheet.room.id;
    for (const p of sheet.places.values()) {
      const sketch = new Sketch(p.mark.w, p.mark.h);
      p.mark.draw(sketch, device);
      paintSketch(g, sketch, p.x, p.y, seed++, p.mark.tone);
    }
    const texture = new THREE.CanvasTexture(canvas), material = sheet.mesh.material;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    material.map?.dispose();
    material.map = texture;
    material.needsUpdate = true;
  }

  private refresh(sheet: Sheet, state: ChalkState) {
    const w = this.world;
    let changed = false;
    for (const s of sheet.slots) {
      const shown = (sheet.on || s.mark.lasting === true) && (!s.mark.way || s.mark.way === sheet.way) && (s.mark.when?.(state) ?? true) && (!s.frame.broken.length || s.frame.broken.some(c => !w.solid(c.x, c.y, c.z))) && s.frame.need.every(c => w.solid(c.x, c.y, c.z))
        && s.frame.clear.every(c => !w.solid(c.x, c.y, c.z) && elemKind(w.elemAt(c.x, c.y, c.z)) === EL_NONE)
        && s.frame.need.every(c => elemKind(w.elemAt(c.x, c.y, c.z)) === EL_NONE);
      if (shown !== s.shown) { s.shown = shown; changed = true; }
    }
    if (changed) sheet.mesh.geometry.setIndex(sheet.slots.flatMap((s, i) => s.shown ? [0, 1, 2, 0, 2, 3].map(n => n + i * 4) : []));
  }

  enter(key: RoomKey, ring: readonly string[]) {
    const at = ring.indexOf(key), n = ring.length;
    if (at < 0) return;
    for (const s of this.sheets) {
      if (s.key === ring[(at + 1) % n]) s.way = 'on';
      else if (s.key === ring[(at + n - 1) % n]) s.way = 'back';
    }
  }

  setRoom(key: RoomKey, on: boolean, state: ChalkState) {
    const sheet = this.sheets.find(s => s.key === key);
    if (!sheet || sheet.on === on) return;
    sheet.on = on;
    this.refresh(sheet, state);
  }

  openSquares(key: RoomKey): number {
    const sheet = this.sheets.find(s => s.key === key);
    return sheet ? sheet.slots.filter(s => s.shown && s.mark.sprite === 'spot').length : 0;
  }

  wayOf(key: RoomKey): Way { return this.sheets.find(s => s.key === key)?.way ?? 'on'; }

  update(dt: number, state: ChalkState) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 0.1;
    for (const s of this.sheets) this.refresh(s, state);
  }

  redraw() { for (const s of this.sheets) this.paint(s); }

  get stats() { return this.sheets.map(s => ({ key: s.key, room: s.room.id, marks: s.slots.length, shown: s.slots.filter(x => x.shown).length, hidden: s.slots.flatMap((x, i) => x.shown ? [] : [i]) })); }

  dispose() {
    for (const s of this.sheets) {
      s.mesh.geometry.dispose();
      s.mesh.material.map?.dispose();
      s.mesh.material.dispose();
    }
    this.group.removeFromParent();
  }
}
