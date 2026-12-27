import * as THREE from 'three';
import type { RoomKey } from '../content/book';
import { flicker, planRoomDressing, type DressingRoom, type DressingWorld, type WallSide } from './dressing-plan';
import { RoomKit, type HomeFire, type Keepout } from './home-kit';
import { dressHomeRoom, type HomeStyle } from './home-rooms';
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

interface Burning { readonly fire: HomeFire; readonly source?: LightSource; readonly phase: number; out: boolean }

export class HomeDressing {
  private readonly group = new THREE.Group();
  private readonly kits: RoomKit[] = [];
  private readonly burning: Burning[] = [];
  private time = 0;
  private wait = 0;

  constructor(parent: THREE.Object3D, readonly style: HomeStyle, private readonly light?: RoomLight) {
    this.group.name = 'home';
    parent.add(this.group);
  }

  addRoom(key: RoomKey, room: HomeRoomInfo, world: DressingWorld, panels: readonly Mount[], reserved: readonly Keepout[] = []) {
    const kit = new RoomKit(room, world, [...homeKeepouts(key, room, world, panels), ...reserved]);
    dressHomeRoom(kit, { key, doors: room.doors }, this.style);
    kit.build(this.group, this.light);
    this.kits.push(kit);
    for (const fire of kit.fires) this.burning.push({ fire, source: this.light?.addSource(room.id, fire.x, fire.y, fire.z, fire.weight), phase: this.burning.length * 2.7, out: false });
    this.update(0);
  }

  update(dt: number) {
    this.time += dt;
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = 0.2;
      for (const kit of this.kits) kit.refresh();
      for (const b of this.burning) b.out = !this.kits[0]!.supported(b.fire.need);
    }
    for (const b of this.burning) {
      const k = b.out ? 0 : 1 + 0.08 * flicker(this.time + b.phase);
      if (b.source) b.source.energy = k;
      if (b.fire.mesh) {
        b.fire.mesh.visible = !b.out;
        b.fire.mesh.scale.set(1, 1 + 0.16 * flicker(this.time * 1.2 + b.phase), 1);
      }
    }
  }

  get stats() {
    return this.kits.map(k => ({ room: k.room.id, placed: k.placed, skipped: k.skipped, missed: k.missed, triangles: k.triangles }));
  }

  dispose() {
    for (const b of this.burning) if (b.source) this.light?.removeSource(b.source);
    this.group.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    this.group.removeFromParent();
  }
}
