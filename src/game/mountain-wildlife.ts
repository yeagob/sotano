import { MOUNTAIN_WILDLIFE, type MountainSpecies } from '../content/enemies/mountain-wildlife';
import { FREEZE_CADENCE } from '../core/freeze';
import { tickFearRest } from '../core/fear';
import type { Enemy } from '../enemies/types';
import { raycastVoxels } from '../physics/raycast';
import { boxHits, horizontalSweepHits, moveBody, type Body } from '../physics/voxel-collide';
import type { Vec3 } from '../sky/types';

export type MountainCue = 'goat-scrape' | 'goat-charge' | 'goat-hoof' | 'goat-impact' | 'eagle-windup' | 'eagle-gust';
type Solid = (x: number, y: number, z: number) => boolean;
type Stage = 'patrol' | 'warn' | 'charge' | 'recover';
type Resolution = 'ally' | 'released';
export type MountainMemory = [slot: number, outcome: Resolution][];

export const MOUNTAIN_LIFE = {
  reach: 30, releaseRange: 46, maxActive: 3, goatTell: .84, goatSpeed: 10.1, goatCharge: .76,
  goatRest: 3.6, eagleTell: 1.05, eagleRest: 5.2, gustSpeed: 19, gustRange: 14.5, impactGap: 2.45,
  goatPush: 7.25, goatLift: 7.5, eaglePush: 5.35, eagleLift: .65,
} as const;

// Back-to-front on both historical and new geographies. The lateral stripes are away from the aprons.
const SLOTS: readonly { inward: number; flank: number; species: MountainSpecies }[] = [
  {inward: 132, flank: -12, species: 'mountain-goat'},
  {inward: 117, flank: 19, species: 'golden-eagle'},
  {inward: 96, flank: 14, species: 'mountain-goat'},
  {inward: 84, flank: -17, species: 'golden-eagle'},
  {inward: 69, flank: -12, species: 'mountain-goat'},
  {inward: 59, flank: 22, species: 'golden-eagle'},
  {inward: 48, flank: 15, species: 'mountain-goat'},
  {inward: 40, flank: -20, species: 'golden-eagle'},
];
export const MOUNTAIN_SLOT_COUNT = SLOTS.length;

export interface MountainFrame {
  species: MountainSpecies;
  stage: Stage;
  time: number;
  tell: number;
  speed: number;
  bank: number;
}

export interface MountainWildlifeHost {
  solid: Solid;
  /** Natural terrain without persisted edits; used only as starting point for the live support/air check. */
  ground(x: number, z: number): number;
  legal(x: number, z: number): boolean;
  spawn(species: MountainSpecies, at: Vec3, ally: boolean): Enemy;
  remove(e: Enemy): void;
  pose(e: Enemy, frame: MountainFrame): void;
  cue(cue: MountainCue, at: Vec3): void;
  wind(at: Vec3, dir: Vec3, reach: number): void;
  /** Does not alter health. Same impulse physics as other physical wind. */
  gust(dir: Vec3, edge: boolean): void;
  /** Uses normal protection and HP pipeline, then the specialized ballistic launch. */
  ram(e: Enemy, dir: Vec3, edge: boolean): boolean;
}

interface Slot { id: number; species: MountainSpecies; x: number; z: number }
interface Live {
  slot: Slot; home: Vec3; enemy: Enemy; time: number; stage: Stage; left: number;
  aim: Vec3; speed: number; bank: number; dust: number;
}
interface Gust { origin: Vec3; dir: Vec3; actor: Enemy; age: number; travel: number; max: number; hurt: boolean; trail: number }

const flat = (p: Pick<Vec3, 'x' | 'z'>, q: Pick<Vec3, 'x' | 'z'>) => Math.hypot(p.x-q.x, p.z-q.z);
const centre = (p: Body) => ({x:p.x, y:p.y+p.h*.48, z:p.z});
const unit = (a: Vec3,b:Vec3, vertical: boolean): Vec3 => {
  const x=b.x-a.x, y=vertical ? b.y-a.y : 0, z=b.z-a.z, l=Math.hypot(x,y,z) || 1;
  return {x:x/l,y:y/l,z:z/l};
};
const add = (a:Vec3,d:Vec3,k:number):Vec3 => ({x:a.x+d.x*k,y:a.y+d.y*k,z:a.z+d.z*k});

export function mountainWildlifeSlots(tx: number, tz: number, treeX: number): Slot[] {
  const inward = tx < treeX ? 1 : -1;
  return SLOTS.map((s, id) => ({ id, species:s.species, x:tx + inward*s.inward + .5, z:tz+s.flank+.5 }));
}

/** Compare against live edit-aware support, not a decorative or cover object. */
export function mountainDrop(solid: Solid, p: Body, dir: Vec3): boolean {
  for (const step of [1.35, 2.1, 2.85, 3.65]) {
    const x=Math.floor(p.x+dir.x*step), z=Math.floor(p.z+dir.z*step), y=Math.floor(p.y-.05);
    if (![0,1,2,3].some(drop => solid(x,y-drop,z))) return true;
  }
  return false;
}

export function mountainLine(solid: Solid, a: Vec3, b: Vec3): boolean {
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  return !raycastVoxels(solid,a.x,a.y,a.z,dx,dy,dz,Math.hypot(dx,dy,dz));
}

export function gustSweep(p: Vec3, origin: Vec3, dir: Vec3, start: number, end: number, radius: number) {
  const x=p.x-origin.x,y=p.y-origin.y,z=p.z-origin.z, along=x*dir.x+y*dir.y+z*dir.z;
  if (along < Math.max(.45,start-radius) || along > end+radius) return false;
  const cross=Math.hypot(x-along*dir.x,y-along*dir.y,z-along*dir.z);
  return cross < .42 + Math.min(along, MOUNTAIN_LIFE.gustRange)*.125 + radius;
}

export class MountainWildlife {
  private readonly slots: Slot[];
  private readonly live = new Map<number, Live>();
  private readonly memory = new Map<number, Resolution>();
  private readonly gusts: Gust[] = [];
  private scan = 0;
  private impact = 0;

  constructor(tx: number, tz: number, treeX: number, private readonly host: MountainWildlifeHost) {
    this.slots=mountainWildlifeSlots(tx,tz,treeX);
  }

  private outcome(e: Enemy): Resolution | null {
    // Generic room/realm cleanup can park a live ally; only an actual exhausted bar is a release.
    if (e.faction === 'self') return 'ally';
    return !e.alive && e.hp <= 0 ? 'released' : null;
  }

  private remember(slot: number, e: Enemy) {
    const outcome=this.outcome(e);
    if (outcome) this.memory.set(slot,outcome);
    else this.memory.delete(slot);
  }

  snapshot(): MountainMemory {
    const states = new Map(this.memory);
    for (const [id,m] of this.live) {
      const o=this.outcome(m.enemy);
      if (o) states.set(id,o); else states.delete(id);
    }
    return [...states].sort((a,b)=>a[0]-b[0]);
  }

  restore(data: readonly (readonly [number,Resolution])[] = []) {
    this.clear();
    this.memory.clear();
    for (const [id,o] of data) if (Number.isInteger(id) && id>=0 && id<MOUNTAIN_SLOT_COUNT && (o==='ally'||o==='released')) this.memory.set(id,o);
  }

  clear() {
    for (const m of this.live.values()) this.remove(m);
    this.gusts.length=0; this.impact=0; this.scan=0;
  }

  private remove(m: Live) {
    this.remember(m.slot.id,m.enemy);
    this.host.remove(m.enemy);
    this.live.delete(m.slot.id);
  }

  private open(x: number,z:number) { return this.host.legal(x,z); }

  private findHome(s: Slot): Vec3 | null {
    const {host}=this, spec=MOUNTAIN_WILDLIFE[s.species];
    const specSize=s.species==='golden-eagle' ? 1.47 : spec.size[0];
    const offsets=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[2,1],[-2,1],[2,-1],[-2,-1],[3,0],[-3,0],[0,3],[0,-3]];
    for (const [dx,dz] of offsets) {
      const x=s.x+dx,z=s.z+dz;
      if (!this.open(x,z)) continue;
      const feet=host.ground(Math.floor(x),Math.floor(z));
      if (s.species==='golden-eagle') {
        const y=feet+3.45;
        if (!boxHits(host.solid,x,y,z,specSize,spec.size[1])) return {x,y,z};
      } else {
        for (const d of [0,1,-1,2,-2]) {
          const y=feet+d;
          if (host.solid(Math.floor(x),y-1,Math.floor(z)) && !boxHits(host.solid,x,y,z,specSize,spec.size[1])) return {x,y,z};
        }
      }
    }
    return null;
  }

  update(dt: number,p: Body, enabled: boolean, target: boolean): void {
    // All blocks outside the territory are read only when a nearby habitat actually spawns or moves.
    if (!enabled) { if (this.live.size || this.gusts.length) this.clear(); return; }
    dt=Math.max(0,Math.min(.075,dt));
    if (!(dt>0)) return;
    this.impact=Math.max(0,this.impact-dt);
    for (const m of this.live.values()) {
      if (!m.enemy.alive || m.enemy.body.y < m.home.y-20 || flat(m.home,p)>MOUNTAIN_LIFE.releaseRange || Math.abs(m.home.y-p.y)>30) this.remove(m);
      else this.tick(m,p,dt,target);
    }
    this.updateGusts(dt,p,target);
    this.scan-=dt;
    if (this.scan > 0 || this.live.size >= MOUNTAIN_LIFE.maxActive) return;
    this.scan=.55;
    const near=this.slots.filter(s=>!this.live.has(s.id) && this.memory.get(s.id)!=='released' && flat(p,s)<MOUNTAIN_LIFE.reach)
      .sort((a,b)=>flat(a,p)-flat(b,p));
    for (const slot of near) {
      const home=this.findHome(slot);
      if (!home || Math.abs(home.y-p.y)>24) continue;
      const enemy=this.host.spawn(slot.species,home,this.memory.get(slot.id)==='ally');
      this.live.set(slot.id,{slot,home,enemy,stage:'patrol',time:slot.id*.67,left:0,aim:{x:1,y:0,z:0},speed:0,bank:0,dust:0});
      if (this.live.size>=MOUNTAIN_LIFE.maxActive) break;
    }
  }

  private tick(m: Live,p: Body,dt:number,targetable:boolean) {
    const e=m.enemy,b=e.body,flying=m.slot.species==='golden-eagle', f=centre(p), o=centre(b);
    m.time+=dt; m.left=Math.max(0,m.left-dt); m.dust=Math.max(0,m.dust-dt);
    e.flash=Math.max(0,e.flash-dt);
    if (e.thaw>0) e.thaw=Math.max(0,e.thaw-dt);
    tickFearRest(e,dt);
    const impaired=e.frozen>0 || e.hold>0 || e.fear>0;
    if (e.frozen>0) { e.frozen=Math.max(0,e.frozen-dt); if (e.frozen===0) e.thaw=FREEZE_CADENCE; }
    if (e.hold>0) e.hold=Math.max(0,e.hold-dt);
    if (e.fear>0) e.fear=Math.max(0,e.fear-dt);
    const attack=targetable && e.faction==='projection' && !impaired && flat(p,m.home)<(flying?19:14.5)
      && Math.abs(f.y-o.y)<(flying?7.5:1.55);
    if ((impaired || e.faction!=='projection' || !targetable) && (m.stage==='warn' || m.stage==='charge')) this.recover(m);
    if (m.stage==='recover' && m.left===0) m.stage='patrol';
    const distance=flat(o,f);
    if (m.stage==='patrol' && attack && distance>(flying?1.8:1.25) && distance<=(flying?11.2:7.6) && mountainLine(this.host.solid,o,f)) {
      m.stage='warn'; m.left=flying?MOUNTAIN_LIFE.eagleTell:MOUNTAIN_LIFE.goatTell;
      m.aim=unit(o,f,flying);
      this.host.cue(flying?'eagle-windup':'goat-scrape',o);
    }
    if (m.stage==='warn' && m.left===0) {
      // The direction was committed on the tell. The player can dodge it, not drag it round a corner.
      if (flying) { this.emitGust(m,o); this.recover(m); }
      else { m.stage='charge'; m.left=MOUNTAIN_LIFE.goatCharge; this.host.cue('goat-charge',o); }
    }

    m.speed=0;
    if (!impaired) {
      if (m.stage==='warn') {
        this.face(m,m.aim,dt);
        if (!flying && m.dust===0) { this.host.cue('goat-hoof',b); m.dust=.31; }
      } else if (m.stage==='charge') {
        const before={...b};
        this.face(m,m.aim,dt);
        this.ground(m,m.aim,MOUNTAIN_LIFE.goatSpeed,dt,false);
        const reached=flat(b,p)<p.hw+b.hw+.18 && p.y<b.y+b.h && p.y+p.h>b.y;
        if (attack && reached && this.impact===0 && mountainLine(this.host.solid,centre(b),f)) {
          if (this.host.ram(e,m.aim,mountainDrop(this.host.solid,p,m.aim))) {
            this.host.cue('goat-impact',centre(b));
            this.impact=MOUNTAIN_LIFE.impactGap;
          }
          this.recover(m);
        } else if (m.left===0 || flat(before,b)<.006 || flat(b,m.home)>13) this.recover(m);
        else if (m.dust===0) { this.host.cue('goat-hoof',b); m.dust=.21; }
      } else if (flying) {
        this.fly(m,dt,m.stage==='recover' ? .74 : 1);
      } else {
        const phase=m.time*.53;
        const patrol={x:m.home.x+Math.sin(phase)*3.25,y:m.home.y,z:m.home.z+Math.cos(phase)*3.1};
        const close=attack && distance<13 && distance>6.8 && m.stage==='patrol' && mountainLine(this.host.solid,o,f);
        const dir=unit(b,close?p:patrol,false);
        this.face(m,dir,dt);
        this.ground(m,dir,close?2.45:1.33,dt,true);
      }
    }
    const tell=m.stage==='warn' ? 1-m.left/(flying?MOUNTAIN_LIFE.eagleTell:MOUNTAIN_LIFE.goatTell) : 0;
    e.pulse=m.stage==='warn' ? .25+.48*tell : 0;
    this.host.pose(e,{species:m.slot.species,stage:m.stage,time:m.time,tell,speed:m.speed,bank:m.bank});
  }

  private face(m:Live,dir:Vec3,dt:number) {
    if (Math.hypot(dir.x,dir.z)<.01) return;
    const a=Math.atan2(dir.x,dir.z), v=m.enemy.face ?? a;
    const diff=Math.atan2(Math.sin(a-v),Math.cos(a-v));
    m.enemy.face=v+diff*Math.min(1,dt*12);
    m.bank+=(Math.max(-.33,Math.min(.33,-diff*.33))-m.bank)*Math.min(1,dt*5);
  }

  private ground(m:Live,dir:Vec3,speed:number,dt:number,stepUp:boolean) {
    const b=m.enemy.body, {solid}=this.host;
    const x=b.x+dir.x*speed*dt, z=b.z+dir.z*speed*dt;
    if (!this.open(x,z) || flat({x,z},m.home)>13.5) return;
    // The full body is swept on every step; it cannot cut a diagonally touching voxel.
    for (const dy of stepUp ? [0,1,-1] : [0,-1]) {
      const y=b.y+dy, yy=Math.max(b.y,y);
      if (!solid(Math.floor(x),Math.floor(y-.02),Math.floor(z)) ||
          boxHits(solid,x,y,z,b.hw,b.h) || boxHits(solid,b.x,yy,b.z,b.hw,b.h) ||
          horizontalSweepHits(solid,b,x,yy,z)) continue;
      m.speed=speed; b.x=x; b.y=y; b.z=z; b.onGround=true;
      return;
    }
    // A player can excavate under an animal. It should fall normally, not hang mid-air.
    if (!solid(Math.floor(b.x),Math.floor(b.y-.02),Math.floor(b.z))) {
      b.vx=b.vz=0; b.vy=Math.max(-20,b.vy-26*dt);
      moveBody(solid,b,dt);
    }
  }

  private fly(m:Live,dt:number,mul:number) {
    const b=m.enemy.body, {host}=this, phase=m.time*.66, r=4.75;
    const org=m.home;
    const dest={x:org.x+Math.cos(phase)*r,y:org.y+.6*Math.sin(phase*.82),z:org.z+Math.sin(phase)*r};
    // Keep near its home contour but well clear of the actual voxel surface and wings.
    dest.y=Math.max(dest.y,host.ground(Math.floor(dest.x),Math.floor(dest.z))+2.7);
    const dir=unit(b,dest,true), speed=Math.min(4.6*mul,Math.hypot(dest.x-b.x,dest.y-b.y,dest.z-b.z)/dt);
    const q=add(b,dir,speed*dt), radius=1.47;
    const wings={...b,hw:radius};
    if (!this.open(q.x,q.z) || boxHits(host.solid,q.x,q.y,q.z,radius,b.h) ||
        boxHits(host.solid,b.x,q.y,b.z,radius,b.h) || horizontalSweepHits(host.solid,wings,q.x,q.y,q.z)) {
      if (!boxHits(host.solid,b.x,b.y+dt*1.6,b.z,radius,b.h) && b.y<org.y+5) b.y+=dt*1.6;
      this.face(m,dir,dt);
      return;
    }
    b.x=q.x; b.y=q.y; b.z=q.z; m.speed=speed; this.face(m,dir,dt);
  }

  private recover(m: Live) {
    m.stage='recover';
    m.left=m.slot.species==='mountain-goat'?MOUNTAIN_LIFE.goatRest:MOUNTAIN_LIFE.eagleRest;
  }

  private emitGust(m:Live, o: Vec3) {
    const d=m.aim, max=MOUNTAIN_LIFE.gustRange;
    if (Math.hypot(d.x,d.z)<.25 || this.gusts.length>=MOUNTAIN_LIFE.maxActive) return;
    const barrier=raycastVoxels(this.host.solid,o.x,o.y,o.z,d.x,d.y,d.z,max);
    const reach=barrier?Math.min(max,barrier.t):max;
    this.host.cue('eagle-gust',o);
    this.gusts.push({origin:o,dir:d,actor:m.enemy,age:0,travel:0,max:reach,hurt:false,trail:0});
  }

  private updateGusts(dt:number,p:Body,targetable:boolean) {
    const cp=centre(p);
    for (let i=this.gusts.length-1;i>=0;i--) {
      const w=this.gusts[i];
      if (!w.actor.alive || w.actor.faction!=='projection') { this.gusts.splice(i,1); continue; }
      const before=w.travel, now=Math.min(w.max,(w.age+=dt)*MOUNTAIN_LIFE.gustSpeed);
      w.travel=now; w.trail-=dt;
      if (w.trail<=0) {
        const front=add(w.origin,w.dir,Math.max(0,now-.12));
        this.host.wind(front,w.dir,now);
        w.trail=.046;
      }
      if (!w.hurt && targetable && this.impact===0 && gustSweep(cp,w.origin,w.dir,before,now,.55+p.hw)
          && mountainLine(this.host.solid,w.origin,cp)) {
        const horizontal=unit({x:0,y:0,z:0},w.dir,false);
        this.host.gust(horizontal,mountainDrop(this.host.solid,p,horizontal));
        this.impact=MOUNTAIN_LIFE.impactGap;
        w.hurt=true;
      }
      if (now>=w.max) this.gusts.splice(i,1);
    }
  }
}

