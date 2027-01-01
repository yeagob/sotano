import * as THREE from 'three';
import { flicker, type DressingRoom, type DressingWorld } from './dressing-plan';
import { RoomKit, type HomeFire } from './home-kit';
import { ALLY_MOOD, dressAllyHome, homely, type AllyRoom } from './ally-home-rooms';
import { solidMaterial, type RoomDressing } from './room-dressing';
import type { LightSource, RoomLight } from './room-light';

export const UNFOLD_SECONDS = 2.6;
export const FOLD_SECONDS = 0.9;
const EDGE = 2.5;
const BUILD_MS = 2;

export interface AllyHomeWish extends AllyRoom {
  readonly room: DressingRoom;
  readonly from: { readonly x: number; readonly y: number; readonly z: number };
}

export interface AllyHomeHooks {
  readonly prepare?: (object: THREE.Object3D) => Promise<unknown>;
  readonly still?: () => boolean;
  readonly opened?: () => void;
  readonly now?: () => number;
}

interface Hearth { readonly fire: HomeFire; readonly phase: number; source?: LightSource; out: boolean }
interface Home {
  readonly id: number;
  readonly kit: RoomKit;
  readonly group: THREE.Group;
  readonly from: { value: THREE.Vector3 };
  readonly front: { value: number };
  steps?: Generator<void, void>;
  finished: boolean;
  ready: boolean;
  reach: number;
  fires: Hearth[];
}

const GROW = `
#include <begin_vertex>
  float homeK = clamp((homeFront - distance(homeAnchor, homeFrom)) / ${EDGE.toFixed(1)}, 0.0, 1.0), homeQ = homeK - 1.0;
  transformed = homeAnchor + (transformed - homeAnchor) * (homeK <= 0.0 ? 0.0 : 1.0 + 2.7 * homeQ * homeQ * homeQ + 1.7 * homeQ * homeQ);
`;

function growing(from: Home['from'], front: Home['front']): THREE.MeshBasicMaterial {
  const m = solidMaterial();
  m.onBeforeCompile = shader => {
    shader.uniforms.homeFrom = from;
    shader.uniforms.homeFront = front;
    shader.vertexShader = 'attribute vec3 homeAnchor;\nuniform vec3 homeFrom;\nuniform float homeFront;\n' + shader.vertexShader.replace('#include <begin_vertex>', GROW);
  };
  m.customProgramCacheKey = () => 'ally-home-1';
  return m;
}

export class AllyHome {
  private home?: Home;
  private time = 0;
  private wait = 0;
  private wanted = false;
  stood = 0;

  constructor(private readonly parent: THREE.Object3D, private readonly world: DressingWorld, private readonly light?: RoomLight, private readonly dressing?: RoomDressing, private readonly hooks: AllyHomeHooks = {}) {}

  get state() {
    const h = this.home;
    return h && { room: h.id, ready: h.ready, share: h.reach ? Math.min(1, h.front.value / h.reach) : 0, triangles: h.kit.triangles, placed: h.kit.placed, fires: h.fires.length, hearth: h.fires[0]?.fire, lamp: h.fires[1]?.fire };
  }

  reached(x: number, y: number, z: number): boolean {
    const h = this.home;
    return !!h && h.front.value > 0 && Math.hypot(x - h.from.value.x, y - h.from.value.y, z - h.from.value.z) <= h.front.value;
  }

  update(dt: number, wish: AllyHomeWish | null) {
    this.time += dt;
    if (wish && this.home?.id !== wish.room.id) { this.clear(); this.home = this.begin(wish); }
    const h = this.home;
    if (!h) return;
    if (wish && !this.wanted && h.front.value <= 0) h.from.value.set(wish.from.x, wish.from.y, wish.from.z);
    if (wish && h.steps) this.build(h); else if (!h.steps && !h.finished) this.finish(h);
    if (!h.ready) { this.wanted = false; return; }
    if (wish && !this.wanted) this.open(h);
    this.wanted = !!wish;
    const still = this.hooks.still?.() ?? false;
    h.front.value = still ? wish ? h.reach : 0 : Math.max(0, Math.min(h.reach, h.front.value + h.reach * dt * (wish ? 1 / UNFOLD_SECONDS : -1 / FOLD_SECONDS)));
    if (wish && h.front.value >= h.reach) this.stood += dt;
    this.present(h, dt);
  }

  private begin(wish: AllyHomeWish): Home {
    const from = { value: new THREE.Vector3(wish.from.x, wish.from.y, wish.from.z) }, front = { value: 0 };
    const kit = new RoomKit(wish.room, this.world, [], [], { covers: homely, worn: new Map(this.world.damaged), material: () => growing(from, front) });
    return { id: wish.room.id, kit, group: new THREE.Group(), from, front, steps: dressAllyHome(kit, wish), finished: false, ready: false, reach: 0, fires: [] };
  }

  private build(h: Home) {
    if (!h.steps) return;
    const now = this.hooks.now ?? (() => performance.now()), end = now() + BUILD_MS;
    while (now() < end) if (h.steps.next().done) { h.steps = undefined; return; }
  }

  private finish(h: Home) {
    h.finished = true;
    h.kit.build(h.group, this.light);
    for (const o of h.group.children) o.renderOrder = -1;
    h.fires = h.kit.fires.map((fire, i) => ({ fire, phase: i * 2.7, out: false }));
    const ready = () => { if (this.home === h) { this.parent.add(h.group); h.ready = true; } };
    const done = this.hooks.prepare?.(h.group);
    if (done) void done.then(ready, ready); else ready();
  }

  private open(h: Home) {
    const { x0, y0, z0, w, d, height } = h.kit.room, f = h.from.value;
    h.reach = EDGE + Math.hypot(Math.max(f.x - x0, x0 + w - f.x), Math.max(f.y - y0, y0 + height - f.y), Math.max(f.z - z0, z0 + d - f.z));
    this.wait = 0;
    if (h.front.value > 0) return;
    this.stood = 0;
    this.hooks.opened?.();
  }

  private present(h: Home, dt: number) {
    const front = h.front.value, shown = front > 0, share = h.reach ? front / h.reach : 0;
    h.group.visible = shown;
    this.dressing?.yieldLight(h.id, h.fires.length ? Math.min(1, share * 1.5) : 0);
    if (this.light) this.light.homeRoom = this.wanted ? { room: h.id, mood: ALLY_MOOD } : undefined;
    if (!shown) { this.douse(h); return; }
    this.wait -= dt;
    const look = this.wait <= 0;
    if (look) { this.wait = 0.2; h.kit.refresh(); }
    const f = h.from.value;
    for (const b of h.fires) {
      const { x, y, z, mesh, need } = b.fire;
      if (look) b.out = !h.kit.supported(need);
      const k = Math.max(0, Math.min(1, (front - Math.hypot(x - f.x, y - f.y, z - f.z)) / EDGE));
      b.source ??= this.light?.addSource(h.id, x, y, z, b.fire.weight);
      if (b.source) b.source.energy = b.out ? 0 : k * (1 + 0.08 * flicker(this.time + b.phase));
      if (!mesh) continue;
      mesh.visible = !b.out && k > 0;
      mesh.scale.set(k, k * (1 + 0.16 * flicker(this.time * 1.2 + b.phase)), k);
    }
  }

  private douse(h: Home) {
    for (const b of h.fires) if (b.source) { this.light?.removeSource(b.source); b.source = undefined; }
  }

  private clear() {
    const h = this.home;
    if (!h) return;
    this.douse(h);
    h.group.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    h.group.removeFromParent();
    this.dressing?.yieldLight(-1, 0);
    if (this.light) this.light.homeRoom = undefined;
    this.home = undefined;
    this.wanted = false;
    this.stood = 0;
  }

  dispose() { this.clear(); }
}
