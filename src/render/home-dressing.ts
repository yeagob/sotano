import * as THREE from 'three';
import type { RoomKey } from '../content/book';
import { flicker, planRoomDressing, type DressingRoom, type DressingWorld, type WallSide } from './dressing-plan';
import { RoomKit, type HomeFire, type Keepout } from './home-kit';
import { dressHomeRoom, type HomeLevel } from './home-rooms';
import { ROOTS_FIXTURES } from './room-dressing';
import type { Mount } from './panel-layout';
import type { LightSource, RoomLight } from './room-light';

export interface HomeRoomInfo extends DressingRoom {
  readonly doors: Readonly<Partial<Record<'N' | 'S' | 'E' | 'W', number>>>;
}

export const DAILY_READING_KEEPOUT: Keepout = { side: 'z-', u0: 4, u1: 7, v0: 0, v1: 4 };

export function panelKeepout(m: Mount, room: DressingRoom): Keepout {
  const u = m.x - room.x0, v = m.y - room.y0;
  return { side: Math.abs(m.rotY) < 0.01 ? 'z-' : 'z+', u0: u - m.w / 2, u1: u + m.w / 2, v0: v - m.h / 2, v1: v + m.h / 2 };
}

export function homeKeepouts(key: RoomKey, room: DressingRoom, world: DressingWorld, panels: readonly Mount[]): Keepout[] {
  const fixed = ROOTS_FIXTURES[key];
  const lamps = fixed ? fixed.map((f): Keepout => ({ side: f.side, u0: f.column + 0.2, u1: f.column + 0.8, v0: 1.7, v1: 3 })) : planRoomDressing(room, world, panels).lamps.map((l): Keepout => {
    const side: WallSide = l.side, u = side === 'z-' || side === 'z+' ? l.x - room.x0 + 0.5 : l.z - room.z0 + 0.5, v = l.y - room.y0;
    return { side, u0: u - 0.3, u1: u + 0.3, v0: v, v1: v + 0.9 };
  });
  return [...panels.map(m => panelKeepout(m, room)), ...lamps, ...(key === 'roots-hall' ? [DAILY_READING_KEEPOUT] : [])];
}

interface Burning { readonly fire: HomeFire; source?: LightSource; readonly phase: number; out: boolean }
interface Layer { readonly kit: RoomKit; readonly group: THREE.Group; readonly burning: readonly Burning[] }
interface Dressed { readonly make: (level: HomeLevel) => Layer; layers: Partial<Record<HomeLevel, Layer>>; level: HomeLevel; readonly id: number }

export class HomeDressing {
  private readonly group = new THREE.Group();
  private readonly rooms = new Map<RoomKey, Dressed>();
  private fires = 0;
  private time = 0;
  private wait = 0;

  constructor(parent: THREE.Object3D, private readonly light?: RoomLight) {
    this.group.name = 'home';
    parent.add(this.group);
  }

  addRoom(key: RoomKey, room: HomeRoomInfo, world: DressingWorld, panels: readonly Mount[], chalk: readonly Keepout[] = [], level: HomeLevel = 'full', kitchen = false) {
    const keepouts = homeKeepouts(key, room, world, panels);
    const marks = [...panels.map(m => panelKeepout(m, room)), ...(key === 'roots-hall' ? [DAILY_READING_KEEPOUT] : []), ...chalk];
    const make = (at: HomeLevel): Layer => {
      const kit = new RoomKit(room, world, at === 'first' ? [...keepouts, ...chalk] : keepouts, marks), group = new THREE.Group();
      dressHomeRoom(kit, { key, doors: room.doors, level: at, kitchen });
      kit.build(group, this.light);
      this.group.add(group);
      return { kit, group, burning: kit.fires.map(fire => ({ fire, phase: this.fires++ * 2.7, out: false })) };
    };
    const dressed: Dressed = { make, layers: { [level]: make(level) }, level, id: room.id };
    this.rooms.set(key, dressed);
    this.kindle(dressed, true);
    this.update(0);
  }

  levelOf(key: RoomKey): HomeLevel | undefined { return this.rooms.get(key)?.level; }

  setLevel(key: RoomKey, level: HomeLevel) {
    const room = this.rooms.get(key);
    if (!room || room.level === level) return;
    this.kindle(room, false);
    room.layers[room.level]!.group.visible = false;
    room.level = level;
    (room.layers[level] ??= room.make(level)).group.visible = true;
    this.kindle(room, true);
    this.wait = 0;
    this.update(0);
  }

  rebuild(key: RoomKey) {
    const room = this.rooms.get(key);
    if (!room) return;
    this.kindle(room, false);
    for (const layer of Object.values(room.layers)) this.discard(layer.group);
    room.layers = { [room.level]: room.make(room.level) };
    this.kindle(room, true);
  }

  private discard(group: THREE.Object3D) {
    group.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    group.removeFromParent();
  }

  private kindle(room: Dressed, on: boolean) {
    for (const b of room.layers[room.level]!.burning) {
      if (on) b.source = this.light?.addSource(room.id, b.fire.x, b.fire.y, b.fire.z, b.fire.weight);
      else if (b.source) { this.light?.removeSource(b.source); b.source = undefined; }
    }
  }

  update(dt: number) {
    this.time += dt;
    this.wait -= dt;
    const look = this.wait <= 0;
    if (look) this.wait = 0.2;
    for (const room of this.rooms.values()) {
      const { kit, burning } = room.layers[room.level]!;
      if (look) kit.refresh();
      for (const b of burning) {
        if (look) b.out = !kit.supported(b.fire.need);
        if (b.source) b.source.energy = b.out ? 0 : 1 + 0.08 * flicker(this.time + b.phase);
        if (!b.fire.mesh) continue;
        b.fire.mesh.visible = !b.out;
        b.fire.mesh.scale.set(1, 1 + 0.16 * flicker(this.time * 1.2 + b.phase), 1);
      }
    }
  }

  get stats() {
    return [...this.rooms.values()].map(({ layers, level }) => layers[level]!.kit).map(k => ({ room: k.room.id, placed: k.placed, built: k.built, skipped: k.skipped, missed: k.missed, triangles: k.triangles }));
  }

  dispose() {
    for (const room of this.rooms.values()) this.kindle(room, false);
    this.discard(this.group);
  }
}
