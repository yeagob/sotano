import { BASE_STATS } from '../../../src/core/stats';
import { Player } from '../../../src/entities/player';
import type { Input } from '../../../src/input/input';
import type { RoomBox } from './box';

const DT = 1 / 60;
const HOOKS = { jump: (v: number) => v, land: () => {}, bump: (v: number) => v };
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const FAR = Array.from({ length: 49 }, (_, i) => [i % 7 - 3, Math.floor(i / 7) - 3]).filter(([x, z]) => Math.hypot(x, z) >= 2 && Math.hypot(x, z) < 3.2)
  .sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));

export interface Spot { x: number; y: number; z: number; swim: boolean }
export const spotKey = (s: { x: number; y: number; z: number }) => `${s.x},${s.y},${s.z}`;

type Jump = 'edge' | 'now' | 'never';

export class Explorer {
  readonly spots = new Map<string, Spot>();
  private readonly columns = new Map<string, Spot[]>();
  private readonly tried = new Map<string, boolean>();
  private readonly player = new Player();
  private readonly pressed = new Set<string>();
  private readonly move = { x: 0, y: 0 };
  private readonly input: Input;

  constructor(readonly box: RoomBox) {
    this.input = { hit: (a: string) => this.pressed.has(a), held: (a: string) => this.pressed.has(a), move: this.move, lookDX: 0, lookDY: 0, sensitivity: 0 } as unknown as Input;
    for (let z = 0; z < box.d; z++) for (let x = 0; x < box.w; x++) {
      if (!box.inRoom(x, z)) continue;
      const column: Spot[] = [];
      for (let y = -5; y < box.height; y++) {
        const free = !box.solid(x, y, z) && !box.solid(x, y + 1, z) && !box.burns(x, y, z);
        if (!free) continue;
        const wet = box.water(x, y, z), surface = wet && !box.water(x, y + 1, z), ground = box.solid(x, y - 1, z);
        if (surface || (ground && !wet)) column.push({ x, y, z, swim: surface && !ground });
      }
      this.columns.set(`${x},${z}`, column);
      for (const s of column) this.spots.set(spotKey(s), s);
    }
  }

  column(x: number, z: number): readonly Spot[] { return this.columns.get(`${x},${z}`) ?? []; }

  reach(from: readonly Spot[], goal?: (s: Spot) => boolean): Set<string> {
    const seen = new Set(from.map(spotKey)), near = [...from], far: Spot[] = [];
    if (goal && from.some(goal)) return seen;
    while (near.length || far.length) {
      const jumping = near.length === 0, at = jumping ? far.shift()! : near.shift()!;
      if (!jumping) far.push(at);
      for (const [dx, dz] of jumping ? FAR : NEAR) for (const to of this.column(at.x + dx, at.z + dz)) {
        const key = spotKey(to);
        if (seen.has(key) || !this.can(at, to)) continue;
        seen.add(key);
        near.push(to);
        if (goal?.(to)) return seen;
      }
    }
    return seen;
  }

  can(from: Spot, to: Spot): boolean {
    if (to.y > from.y + 1 && !this.risesFrom(from, to)) return false;
    const key = `${spotKey(from)}>${spotKey(to)}`;
    let ok = this.tried.get(key);
    if (ok === undefined) this.tried.set(key, ok = this.plain(from, to) || (['edge', 'now', 'never'] as const).some(jump => this.hop(from, to, jump)));
    return ok;
  }

  private risesFrom(from: Spot, to: Spot): boolean {
    if (!to.swim || Math.abs(to.x - from.x) + Math.abs(to.z - from.z) !== 1) return false;
    for (let y = from.y; y <= to.y; y++) if (!this.box.water(to.x, y, to.z)) return false;
    return true;
  }

  private plain(from: Spot, to: Spot): boolean {
    const dx = to.x - from.x, dz = to.z - from.z;
    if (Math.abs(dx) + Math.abs(dz) !== 1 || from.y !== to.y) return false;
    return from.swim === to.swim;
  }

  private hop(from: Spot, to: Spot, jump: Jump): boolean {
    const { box, player: p, pressed, move } = this, b = p.body;
    p.spawnAt(from.x + 0.5, from.y + (from.swim ? 0.1 : 0.001), from.z + 0.5);
    b.onGround = !from.swim;
    const tx = to.x + 0.5, tz = to.z + 0.5, limit = 1.4 + Math.max(0, from.y - to.y) * 0.25 + (from.swim || to.swim ? 1.5 : 0);
    const L = Math.hypot(tx - b.x, tz - b.z) || 1, ux = (tx - b.x) / L, uz = (tz - b.z) / L;
    for (let t = 0; t < limit; t += DT) {
      const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz);
      if (d < 0.4 && (to.swim ? b.y > to.y - 1 && b.y < to.y + 0.9 && box.water(to.x, Math.floor(b.y + 0.1), to.z) : b.onGround && Math.abs(b.y - to.y) < 0.2)) return true;
      if (this.scorched()) return false;
      if (!from.swim && !to.swim && b.y < to.y - 1.3 && !box.water(Math.floor(b.x), Math.floor(b.y), Math.floor(b.z))) return false;
      const medium = {
        feet: box.medium(b.x, b.y + 0.1, b.z), head: box.medium(b.x, b.y + p.eyeHeight, b.z),
        slippery: b.onGround && box.slippery(b.x, b.y - 0.5, b.z),
      };
      pressed.clear();
      p.yaw = Math.atan2(-dx, -dz);
      move.y = d < 0.05 ? 0 : Math.min(1, d * 2);
      const wet = !!medium.feet?.swim || !!medium.head?.swim;
      if (wet) { if (to.swim ? b.y < to.y - 0.2 : from.y <= to.y && b.y < to.y + 0.15) pressed.add('jump'); }
      else if (b.onGround && jump !== 'never') {
        const ahead = box.solid(Math.floor(b.x + ux * 0.32), Math.floor(b.y - 0.5), Math.floor(b.z + uz * 0.32));
        const step = box.solid(Math.floor(b.x + ux * 0.5), Math.floor(b.y + 0.5), Math.floor(b.z + uz * 0.5));
        if (jump === 'now' || step || (d > 0.6 && !ahead)) pressed.add('jump');
      }
      p.update(DT, this.input, BASE_STATS, box.solid, HOOKS, medium);
    }
    return false;
  }

  private scorched(): boolean {
    const b = this.player.body, y = Math.floor(b.y + 0.05);
    for (const x of [b.x - 0.25, b.x + 0.25]) for (const z of [b.z - 0.25, b.z + 0.25])
      if (this.box.burns(Math.floor(x), y, Math.floor(z))) return true;
    return false;
  }
}
