// Two territorial skates outside the port; at most one actor alive. The cheap distance gate runs before
// any terrain queries. This is wild coastal life, not a room encounter or a new dungeon projection.
import { RAY_REEFS } from './marine-habitats';
import { pal } from '../content/palette';
import { TX, type Enemy, type EnemyDef } from '../enemies/types';
import { FREEZE_CADENCE } from '../core/freeze';
import { raycastVoxels } from '../physics/raycast';
import { boxHits } from '../physics/voxel-collide';
import { BIOME } from '../world/biomes';
import { SEA } from '../world/void';

export const HARBOUR_RAY: EnemyDef = {
  id: 'harbour-ray', kind: 'creature', name: 'Harbour ray', pattern: 'A shallow reef is its home',
  hp: 12, size: [0.85, 0.42], speed: 2, contactDamage: 4, minFloor: 0, cost: 0,
  behaviour: { name: 'reef', update() {} }, // the water territory owns motion, never a room flow field
  model: [
    { name: 'body', size: [10*TX, 4*TX, 14*TX], pos: [0, 3*TX, 0], color: pal('living.base') },
    { name: 'ray-crown', size: [8*TX, 2*TX, 8*TX], pos: [0, 5*TX, 2*TX], color: pal('living.hi') },
    ...([-1, 1] as const).flatMap(sign => [
      { size: [7*TX, 2*TX, 9*TX] as [number,number,number], pos: [sign*7*TX, 3*TX, -TX] as [number,number,number], color: pal('living.base') },
      { size: [4*TX, TX, 5*TX] as [number,number,number], pos: [sign*12*TX, 3*TX, -2*TX] as [number,number,number], color: pal('living.dark') },
      // The soles touch the crown; no visible eye face shares its render plane.
      { name: 'tell', size: [2*TX, TX, 2*TX] as [number,number,number], pos: [sign*2.5*TX, 6.5*TX, 4.5*TX] as [number,number,number], color: pal('living.glow'), glow: true },
    ]),
    // Nested joints keep the old taper without extending through the reef during a warning turn.
    { name: 'ray-tail', size: [3*TX, 2*TX, 4*TX], pos: [0, 2.5*TX, -8.5*TX], color: pal('living.dark') },
    { name: 'ray-tail-tip', size: [TX, TX, 3*TX], pos: [0, 2.5*TX, -10.5*TX], color: pal('living.hi') },
  ],
};
interface Point { x: number; y: number; z: number }
export interface ReefHost {
  wet(x: number, y: number, z: number): boolean;
  spawn(at: Point, slot: number): Enemy;
  remove(e: Enemy): void;
  touch(e: Enemy): void;
  warn(e: Enemy): void;
}
export interface ReefWater {
  surfaceY: number;
  biomeAt(x: number, z: number): number;
  height(x: number, z: number): number;
}
/** Natural seawater only: never a bucket, a dungeon pool or a terrain edit below the ocean floor. */
export function saltwater(t: ReefWater, water: (x: number,y: number,z: number)=>boolean, x: number,y: number,z: number) {
  x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
  const d = y - t.surfaceY;
  return d <= SEA && d > -12 && t.biomeAt(x,z) === BIOME.sea && d > t.height(x,z) && water(x,y,z);
}
export class HarbourReef {
  private fish: Enemy | null = null;
  private spent = new Set<number>();
  private slot = -1;
  private mode: 'patrol'|'warn'|'rush'|'rest' = 'patrol';
  private left = 0;
  private phase = 0;
  private seek = 0;
  private aim: Point = { x: 0, y: 0, z: 0 };
  // Two independent reefs within a swim from the dock. The walks, homes and boat stay safe.
  private homes: Point[];
  constructor(vx:number, vz:number, surface:number, private readonly host: ReefHost, private readonly coastAxis: 1 | -1 = 1, offsets: readonly number[] = [-15, 15], offshore = 45, private readonly firstSlot = 0) {
    this.homes = offsets.map(z => ({ x: vx+0.5+this.coastAxis*offshore, y: surface-2.7, z: vz+z+0.5 }));
  }
  clear() {
    // A portal / realm change may clear this actor between the retreat and the next reef update.
    if (this.fish) {
      if (!this.fish.alive || this.fish.hidden) { this.spent.add(this.slot); }
      this.host.remove(this.fish);
    }
    this.fish=null; this.slot=-1; this.mode='patrol'; this.seek=0;
  }
  /** Stable reef homes only; do not serialize combat actors, animation or world coordinates. */
  snapshot(): number[] {
    const spent = new Set(this.spent);
    if (this.fish && (!this.fish.alive || this.fish.hidden)) { spent.add(this.slot); }
    return [...spent].sort((a,b) => a-b);
  }
  restore(spent: unknown): void {
    this.clear();
    this.spent = new Set(Array.isArray(spent) ? spent.filter((n): n is number => n === 0 || n === 1) : []);
  }
  private fits(p: Point, hw: number, h:number) { return !boxHits((x,y,z)=>!this.host.wet(x,y,z),p.x,p.y,p.z,hw,h); }
  update(dt: number, p: Point, targetHeight: number) {
    const {host, homes} = this;
    const dist = (q:Point) => Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
    const e = this.fish;
    if (!e) {
      this.seek -= dt;
      if (this.seek > 0) { return; }
      this.seek = 0.6;
      for (let k=0;k<homes.length;k++) {
        const h=homes[k];
        if (this.spent.has(k) || dist(h)>23 || !this.fits(h,HARBOUR_RAY.size[0],HARBOUR_RAY.size[1])) { continue; }
        this.fish=host.spawn(h, this.firstSlot + k); this.slot=k; this.phase=k*Math.PI; this.mode='patrol'; break;
      }
      return;
    }
    const home = homes[this.slot], b = e.body;
    if (!e.alive || e.hidden) { this.clear(); return; }
    if (dist(home)>35 || !this.fits(b,b.hw,b.h)) { this.clear(); return; }
    // The global enemy pass draws room -1 actors then skips its room-only timer logic.
    // Tick this ray here exactly once, including while its movement is frozen.
    e.flash = Math.max(0, e.flash - dt);
    if (e.frozen > 0) {
      e.frozen = Math.max(0, e.frozen-dt);
      if (e.frozen===0) { e.thaw=FREEZE_CADENCE; }
      this.mode='patrol'; this.left=0; e.pulse=0;
      b.vx=b.vy=b.vz=0;
      return;
    }
    e.thaw = Math.max(0,e.thaw-dt);
    const target = { x:p.x, y:p.y + Math.min(targetHeight*0.55,0.8), z:p.z };
    const close = Math.hypot(target.x-b.x,target.y-b.y,target.z-b.z);
    const canHunt = close < 9 && dist(home)<18 && e.faction !== 'self' && e.scale<=1 &&
      host.wet(target.x,target.y,target.z) && host.wet(p.x,p.y+targetHeight*0.85,p.z) &&
      !raycastVoxels((x,y,z)=>!host.wet(x,y,z), b.x,b.y+b.h*0.5,b.z,
        target.x-b.x,target.y-b.y-b.h*0.5,target.z-b.z,Math.hypot(target.x-b.x,target.y-b.y-b.h*0.5,target.z-b.z));
    this.phase+=dt*0.37;
    const patrol = { x:home.x+this.coastAxis*3*Math.sin(this.phase),y:home.y+0.4*Math.cos(this.phase),z:home.z+2*Math.cos(this.phase) };
    this.left-=dt;
    if (!canHunt && this.mode !== 'rest') { this.mode='patrol'; }
    if (this.mode==='rest' && this.left<=0) { this.mode='patrol'; }
    if (this.mode==='patrol' && canHunt && close<=5) { this.mode='warn'; this.left=0.65; this.aim=target; host.warn(e); }
    if (this.mode==='warn') {
      e.face=Math.atan2(this.aim.x-b.x,this.aim.z-b.z); e.pulse=0.3;
      if (this.left<=0) { this.mode='rush'; this.left=0.85; }
      return;
    }
    e.pulse=0;
    const rush=this.mode==='rush';
    const dest = rush ? this.aim : this.mode==='patrol' && canHunt ? target : patrol;
    const dx=dest.x-b.x,dy=dest.y-b.y,dz=dest.z-b.z,l=Math.hypot(dx,dy,dz);
    const step=Math.min(l,Math.min(dt,0.1)*(rush?7:2));
    if (step>0.001) {
      const q = { x:b.x+dx/l*step, y:b.y+dy/l*step, z:b.z+dz/l*step };
      if (this.fits(q,b.hw,b.h)) { b.x=q.x; b.y=q.y; b.z=q.z; e.face=Math.atan2(dx,dz); }
    }
    if (rush && canHunt && close<1.1) { host.touch(e); this.left=0; }
    if (rush && (this.left<=0 || l<0.15)) { this.mode='rest'; this.left=2.2; }
  }
}

/** One resident per reef; append new pairs without changing prior saved home numbers. */
export class HarbourReefs {
  private readonly reefs: HarbourReef[];
  constructor(vx: number, vz: number, surface: number, host: ReefHost, coastAxis: 1 | -1 = 1, expanded = false) {
    this.reefs = RAY_REEFS.slice(0, expanded ? RAY_REEFS.length : 2).map((reef,i) =>
      new HarbourReef(vx,vz,surface,host,coastAxis,reef.along,reef.offshore,i*2));
  }
  clear() { for (const reef of this.reefs) reef.clear(); }
  snapshot(): number[] { return this.reefs.flatMap((reef, i) => reef.snapshot().map(n => n + i * 2)); }
  restore(value: unknown): void {
    const slots = Array.isArray(value) ? value.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < this.reefs.length * 2) : [];
    this.reefs.forEach((reef, i) => reef.restore(slots.filter(n => n >= i * 2 && n < i * 2 + 2).map(n => n - i * 2)));
  }
  update(dt: number, p: Point, height: number) { for (const reef of this.reefs) reef.update(dt, p, height); }
}
