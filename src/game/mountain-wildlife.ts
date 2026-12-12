import { MOUNTAIN_WILDLIFE, type MountainSpecies } from '../content/enemies/mountain-wildlife';
import { FREEZE_CADENCE } from '../core/freeze';
import { tickFearRest } from '../core/fear';
import type { Enemy } from '../enemies/types';
import { raycastVoxels } from '../physics/raycast';
import { bodySweepHits, boxHits, horizontalSweepHits, moveBody, type Body } from '../physics/voxel-collide';
import type { Vec3 } from '../sky/types';

export type MountainCue = 'goat-scrape' | 'goat-charge' | 'goat-hoof' | 'goat-impact' | 'eagle-windup' | 'eagle-gust' | 'eagle-dive-tell' | 'eagle-dive';
type Solid = (x: number, y: number, z: number) => boolean;
type Stage = 'patrol' | 'approach' | 'warn' | 'charge' | 'gust' | 'diveTell' | 'dive' | 'recover';
type Resolution = 'ally' | 'released';
export type MountainMemory = [slot: number, outcome: Resolution][];

export const MOUNTAIN_LIFE = {
  reach: 35, releaseRange: 51, minSpawn: 5, maxActive: 4, goatTell: .84, goatSpeed: 10.1, goatCharge: .76,
  goatRunUp: 3.5, goatRest: 3.6, eagleTell: 1.05, eagleRest: 4.4, eagleHold: 2.5, eagleApproach: 5.8, gustSpeed: 23, gustRange: 22, impactGap: 2.45,
  gustLag: .42, gustTurnRate: .58, gustTurnLimit: .78, gustFollowSpeed: 1.65, climbHeight: 8,
  goatPush: 31.25, goatLift: 7.5, eagleAcceleration: 50, eagleLift: .5,
  diveTell: .85, diveSpeed: 24, diveSeconds: .86, diveWidth: .56, diveLag: .19, diveTurnRate: .85, diveGuideTime: .46, diveCommitRange: 4.5, divePush: 7.25, diveLift: 4.5,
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
  // Append, never re-index the established homes: these add the lower ridges and outside shoulders.
  {inward: 170, flank: 12, species: 'mountain-goat'},
  {inward: 151, flank: -16, species: 'golden-eagle'},
  {inward: 94, flank: 64, species: 'mountain-goat'},
  {inward: 96, flank: -67, species: 'golden-eagle'},
  {inward: 63, flank: -68, species: 'mountain-goat'},
  {inward: 52, flank: 58, species: 'golden-eagle'},
  // Twin approach routes: fill gaps opposite the established habitats and near the central climb.
  {inward: 154, flank: -30, species: 'mountain-goat'},
  {inward: 167, flank: 25, species: 'golden-eagle'},
  {inward: 121, flank: -38, species: 'mountain-goat'},
  {inward: 121, flank: 3, species: 'golden-eagle'},
  {inward: 84, flank: -42, species: 'mountain-goat'},
  {inward: 82, flank: 29, species: 'golden-eagle'},
  {inward: 46, flank: -38, species: 'mountain-goat'},
  {inward: 45, flank: 9, species: 'golden-eagle'},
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
  spawn(species: MountainSpecies, at: Vec3, ally: boolean, slotId: number): Enemy;
  remove(e: Enemy): void;
  /** Apply the same allied state as a successful positive conversion. */
  tame(e: Enemy): void;
  pose(e: Enemy, frame: MountainFrame): void;
  cue(cue: MountainCue, at: Vec3): void;
  /** A genuine seeded AI draw, made only when a new wing tell starts. */
  gustPolarity(): 1 | -1;
  wind(at: Vec3, dir: Vec3, reach: number, polarity: 1 | -1): void;
  /** Does not alter health. Same impulse physics as other physical wind. */
  gust(dir: Vec3, edge: boolean, dt: number): void;
  dive(e: Enemy, dir: Vec3, edge: boolean): boolean;
  /** Uses normal protection and HP pipeline, then the specialized ballistic launch. */
  ram(e: Enemy, dir: Vec3, edge: boolean): boolean;
}

interface Slot { id: number; species: MountainSpecies; x: number; z: number }
interface Live {
  slot: Slot; home: Vec3; enemy: Enemy; time: number; stage: Stage; left: number;
  aim: Vec3; sight?: Vec3; gustAnchor?: number; windSign: 1 | -1; climb?: Vec3; speed: number; bank: number; dust: number; turn: number; struck: boolean;
}
interface Gust { origin: Vec3; dir: Vec3; horizontal: Vec3; actor: Live; age: number; max: number; trail: number; flap: number; occlusion: number }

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
export function mountainDrop(solid: Solid, p: Body, dir: Vec3, lookahead = 4.1): boolean {
  let y=Math.floor(p.y-.05);
  for (let d=1.35; d<=lookahead; d+=.8) {
    const x=Math.floor(p.x+dir.x*d), z=Math.floor(p.z+dir.z*d);
    if (solid(x,y+1,z) && solid(x,y+2,z)) return false; // a real wall stops the native impulse first
    let drop=0;
    while (drop<4 && !solid(x,y-drop,z)) drop++;
    if (drop===4) return true;
    y-=drop; // several ordinary stair steps are not a single cliff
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

/** A folded eagle's centre sweeps a segment through the player's expanded voxel body, not the wind cone. */
export function diveContact(a: Vec3, b: Vec3, p: Body): boolean {
  const x=p.hw+.46, h=.4;
  let enter=0, exit=1;
  for (const [from,to,lo,hi] of [
    [a.x,b.x,p.x-x,p.x+x], [a.y,b.y,p.y-h,p.y+p.h+h], [a.z,b.z,p.z-x,p.z+x],
  ]) {
    const d=to-from;
    if (Math.abs(d)<1e-8) {if (from<lo || from>hi) return false;continue;}
    const t0=(lo-from)/d,t1=(hi-from)/d;
    enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));
    if (enter>exit) return false;
  }
  return exit>0;
}

export class MountainWildlife {
  private readonly slots: Slot[];
  private readonly live = new Map<number, Live>();
  private readonly memory = new Map<number, Resolution>();
  private readonly gusts: Gust[] = [];
  private scan = 0;
  private impact = 0;
  private faithActive = false;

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
    this.faithActive = false;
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

  /** A held Faith befriends all still-living mountain wildlife, including later streams. */
  setFaith(active: boolean) {
    if (active && !this.faithActive) {
      for (const slot of this.slots) {
        const live = this.live.get(slot.id);
        if (live) this.remember(slot.id, live.enemy);
        if (this.memory.get(slot.id) !== 'released') this.memory.set(slot.id, 'ally');
      }
      for (const m of this.live.values()) {
        if (m.enemy.alive && m.enemy.faction !== 'self') this.host.tame(m.enemy);
      }
    }
    this.faithActive = active;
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
        for(const h of [3.45,4.7,6]) {
          const y=feet+h;
          if (!boxHits(host.solid,x,y,z,specSize,spec.size[1])) return {x,y,z};
        }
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
    if (this.scan > 0) return;
    this.scan=.55;
    const near=this.slots.filter(s=>!this.live.has(s.id) && this.memory.get(s.id)!=='released' && flat(p,s)<MOUNTAIN_LIFE.reach)
      .sort((a,b)=>flat(a,p)-flat(b,p));
    for (const slot of near) {
      // A trailing idle home must not monopolise the cap as the player approaches a nearer one.
      const far=this.live.size<MOUNTAIN_LIFE.maxActive ? undefined :
        [...this.live.values()].filter(m=>m.stage==='patrol' && flat(m.home,p)>flat(slot,p)+8)
          .sort((a,b)=>flat(b.home,p)-flat(a.home,p))[0];
      if (this.live.size>=MOUNTAIN_LIFE.maxActive && !far) break;
      const home=this.findHome(slot);
      if (!home || flat(home,p)<MOUNTAIN_LIFE.minSpawn || Math.abs(home.y-p.y)>24) continue;
      if (far) this.remove(far);
      const enemy=this.host.spawn(slot.species,home,this.memory.get(slot.id)==='ally',slot.id);
      this.live.set(slot.id,{slot,home,enemy,stage:'patrol',time:slot.id*.67,left:0,windSign:1,aim:{x:1,y:0,z:0},speed:0,bank:0,dust:0,turn:0,struck:false});
      if (this.live.size>=MOUNTAIN_LIFE.maxActive) break;
    }
  }

  private tick(m: Live,p: Body,dt:number,targetable:boolean) {
    const e=m.enemy,b=e.body,flying=m.slot.species==='golden-eagle', f=centre(p), o=centre(b);
    if (e.spawning>0) return; // the actor's standard gathering is visible, but harmless
    m.time+=dt; m.left=Math.max(0,m.left-dt); m.dust=Math.max(0,m.dust-dt);
    e.flash=Math.max(0,e.flash-dt);
    if (e.thaw>0) e.thaw=Math.max(0,e.thaw-dt);
    tickFearRest(e,dt);
    const impaired=e.frozen>0 || e.hold>0 || e.fear>0;
    if (e.frozen>0) { e.frozen=Math.max(0,e.frozen-dt); if (e.frozen===0) e.thaw=FREEZE_CADENCE; }
    if (e.hold>0) e.hold=Math.max(0,e.hold-dt);
    if (e.fear>0) e.fear=Math.max(0,e.fear-dt);
    const attack=targetable && e.faction==='projection' && !impaired && flat(p,m.home)<(flying?24:14.5)
      && Math.abs(f.y-o.y)<(flying?10.5:1.55);
    if ((impaired || e.faction!=='projection' || !targetable) && m.stage!=='patrol' && m.stage!=='recover') this.recover(m);
    if (m.stage==='recover' && m.left===0) m.stage='patrol';
    m.speed=0;
    if (!impaired) {
      if (flying) this.tickEagle(m,p,f,o,attack,dt);
      else this.tickGoat(m,p,f,o,attack,dt);
    }
    const tell=m.stage==='warn' ? 1-m.left/(flying?MOUNTAIN_LIFE.eagleTell:MOUNTAIN_LIFE.goatTell) :
      m.stage==='diveTell' ? 1-m.left/MOUNTAIN_LIFE.diveTell : 0;
    e.pulse=tell>0 ? .25+.48*tell : 0;
    this.host.pose(e,{species:m.slot.species,stage:m.stage,time:m.time,tell,speed:m.speed,bank:m.bank});
  }

  private tickGoat(m: Live,p: Body,f:Vec3,o:Vec3,attack:boolean,dt:number) {
    const e=m.enemy,b=e.body, distance=flat(o,f), {solid}=this.host;
    if (m.stage==='patrol' && attack && distance>=MOUNTAIN_LIFE.goatRunUp && distance<=7.6 && mountainLine(solid,o,f)) {
      m.stage='warn'; m.left=MOUNTAIN_LIFE.goatTell; m.aim=unit(o,f,false); this.host.cue('goat-scrape',o);
    }
    if (m.stage==='warn' && m.left===0) {
      m.stage='charge'; m.left=MOUNTAIN_LIFE.goatCharge; this.host.cue('goat-charge',o);
    }
    if (m.stage==='warn') {
      this.face(m,m.aim,dt);
      if (m.dust===0) { this.host.cue('goat-hoof',b); m.dust=.31; }
    } else if (m.stage==='charge') {
      const before={...b};
      this.face(m,m.aim,dt);
      this.ground(m,m.aim,MOUNTAIN_LIFE.goatSpeed,dt,false);
      const reached=flat(b,p)<p.hw+b.hw+.18 && p.y<b.y+b.h && p.y+p.h>b.y;
      if (attack && reached && this.impact===0 && mountainLine(solid,centre(b),f)) {
        if (this.host.ram(e,m.aim,mountainDrop(solid,p,m.aim,17))) {
          this.host.cue('goat-impact',centre(b));
          this.impact=MOUNTAIN_LIFE.impactGap;
        }
        this.recover(m);
      } else if (m.left===0 || flat(before,b)<.006 || flat(b,m.home)>13) this.recover(m);
      else if (m.dust===0) { this.host.cue('goat-hoof',b); m.dust=.21; }
    } else {
      const phase=m.time*.53;
      const patrol={x:m.home.x+Math.sin(phase)*3.25,y:m.home.y,z:m.home.z+Math.cos(phase)*3.1};
      const close=attack && distance<13 && distance>6.8 && m.stage==='patrol' && mountainLine(solid,o,f);
      // Inside the safe pocket use the existing bounded ground walker to make room.
      // Do not turn into the player or immediately acquire a new charge.
      const backOff=attack && distance<MOUNTAIN_LIFE.goatRunUp && m.stage==='patrol';
      const dir=backOff ? unit(p,b,false) : unit(b,close?p:patrol,false);
      this.face(m,dir,dt);
      this.ground(m,dir,close?2.45:1.33,dt,true);
    }
  }

  private tickEagle(m: Live,p: Body,f:Vec3,o:Vec3,attack:boolean,dt:number) {
    const {host}=this,b=m.enemy.body,distance=flat(o,f);
    const shoulder={x:p.x,y:p.y+p.h*.68,z:p.z};
    const clear=()=>mountainLine(host.solid,o,f);
    if (m.stage==='recover') {
      // A real high exit leg, not the low home orbit. Pick a stable escape waypoint once.
      if (!m.climb) {
        const d=unit(p,b,false), side=(m.slot.id>>1)%2 ? 1 : -1;
        const q=add(p,d,11);
        q.x-=d.z*side*3; q.z+=d.x*side*3;
        if (!this.open(q.x,q.z) || flat(q,m.home)>22) {q.x=m.home.x;q.z=m.home.z;}
        q.y=Math.max(p.y, host.ground(Math.floor(q.x),Math.floor(q.z)))+MOUNTAIN_LIFE.climbHeight;
        m.climb=q;
      }
      this.flyToward(m,m.climb,dt,6.8);
      return;
    }
    if (m.stage==='gust') {
      if (m.left===0) this.recover(m);
      else this.followGust(m,p,f,o,attack && clear(),dt);
      return;
    }
    if (m.stage==='dive') {
      // Track a delayed sighting only on the approach. Once committed, never reacquire.
      if (m.sight && attack && !m.struck && distance>MOUNTAIN_LIFE.diveCommitRange &&
          MOUNTAIN_LIFE.diveSeconds-m.left<MOUNTAIN_LIFE.diveGuideTime && clear()) {
        const sight=m.sight, response=-Math.expm1(-dt/MOUNTAIN_LIFE.diveLag);
        for (const axis of ['x','y','z'] as const) sight[axis]+=(shoulder[axis]-sight[axis])*response;
        const want=unit(o,sight,true), a=m.aim, dot=a.x*want.x+a.y*want.y+a.z*want.z;
        if (dot>0 && dot<.999999) {
          const angle=Math.acos(dot), turn=Math.min(angle,MOUNTAIN_LIFE.diveTurnRate*dt);
          const k=Math.sin(turn)/Math.sin(angle), j=Math.sin(angle-turn)/Math.sin(angle);
          m.aim={x:a.x*j+want.x*k,y:a.y*j+want.y*k,z:a.z*j+want.z*k};
        }
      } else m.sight=undefined;
      const aim=m.aim; this.face(m,aim,dt);
      const live=this.glide(m,add(b,aim,MOUNTAIN_LIFE.diveSpeed*dt),MOUNTAIN_LIFE.diveWidth);
      const at=centre(b);
      if (!m.struck && live && attack && diveContact(o,at,p) && mountainLine(host.solid,at,f)) {
        const d=unit({x:0,y:0,z:0},aim,false);
        m.struck=true;
        this.host.dive(m.enemy,d,mountainDrop(host.solid,p,d,7));
      }
      if (!live || m.left===0) this.recover(m);
      else m.speed=MOUNTAIN_LIFE.diveSpeed;
      return;
    }
    if (m.stage==='diveTell') {
      if (!attack || !clear()) {this.recover(m); return;}
      // The folded-wing tell establishes the initial heading.
      m.aim=unit(o,shoulder,true); this.face(m,m.aim,dt);
      if (m.left===0) {
        m.stage='dive'; m.sight={...shoulder}; m.left=MOUNTAIN_LIFE.diveSeconds; m.struck=false; m.turn++; host.cue('eagle-dive',o);
      }
      return;
    }
    if (m.stage==='warn') {
      this.followGust(m,p,f,o,attack && clear(),dt);
      if (m.dust===0) {
        const d=unit({x:0,y:0,z:0},m.aim,false);
        for (const k of [1.4,2.9,4.4]) host.wind(add(o,d,k),d,k,m.windSign);
        m.dust=.19;
      }
      if (m.left===0) {m.stage='gust';m.left=MOUNTAIN_LIFE.eagleHold;m.turn++;this.emitGust(m,centre(b));}
      return;
    }
    if ((m.stage==='approach' || m.stage==='patrol') && attack) {
      if (m.turn%2===1 && distance>=7.4 && distance<=17 && o.y-f.y>1.7 && clear()) {
        m.stage='diveTell'; m.left=MOUNTAIN_LIFE.diveTell; m.aim=unit(o,shoulder,true);
        host.cue('eagle-dive-tell',o);
        return;
      }
      if (m.turn%2===0 && distance<=18 && clear()) {
        m.stage='approach';
        if (distance>MOUNTAIN_LIFE.eagleApproach || o.y-f.y>4.8) {
          const d=unit(f,o,false);
          const x=f.x+d.x*4.85,z=f.z+d.z*4.85;
          const dest={x,z,y:Math.max(p.y+2.55,host.ground(Math.floor(x),Math.floor(z))+2.35)};
          this.flyToward(m,dest,dt,6.1);
        } else {
          m.stage='warn';m.left=MOUNTAIN_LIFE.eagleTell;m.aim=unit(o,f,true);
          m.windSign=host.gustPolarity();m.dust=0;m.sight={...f};m.gustAnchor=Math.atan2(m.aim.x,m.aim.z);
          host.cue('eagle-windup',o);
        }
        return;
      }
    }
    if (m.stage==='approach') m.stage='patrol';
    this.flyPatrol(m,p,dt);
  }
  /** Follow slowly: sight lags, angular speed and total sweep are bounded, cover breaks guidance. */
  private followGust(m:Live,p:Body,f:Vec3,o:Vec3,visible:boolean,dt:number) {
    if (visible && m.sight && m.gustAnchor!==undefined) {
      const sight=m.sight, response=-Math.expm1(-dt/MOUNTAIN_LIFE.gustLag), base=m.gustAnchor;
      sight.x+=(f.x-sight.x)*response; sight.z+=(f.z-sight.z)*response;
      const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
      const clamp=(v:number,k:number)=>Math.max(-k,Math.min(k,v));
      const now=Math.atan2(m.aim.x,m.aim.z);
      const want=base+clamp(wrap(Math.atan2(sight.x-o.x,sight.z-o.z)-base),MOUNTAIN_LIFE.gustTurnLimit);
      const next=now+clamp(wrap(want-now),MOUNTAIN_LIFE.gustTurnRate*dt);
      m.aim={x:Math.sin(next),y:0,z:Math.cos(next)};
      if (m.stage==='gust' && flat(o,p)>6) {
        const b=m.enemy.body, remaining=flat(o,p)-6, step=Math.min(remaining,MOUNTAIN_LIFE.gustFollowSpeed*dt);
        if(this.glide(m,add(b,m.aim,step))) m.speed=step/dt;
      }
    }
    this.face(m,m.aim,dt);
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

  private flyPatrol(m:Live,p:Body,dt:number) {
    const b=m.enemy.body, origin=m.home, phase=m.time*.66, r=4.75;
    const dest={x:origin.x+Math.cos(phase)*r,y:origin.y+.6*Math.sin(phase*.82),z:origin.z+Math.sin(phase)*r};
    // After a dive it remounts toward the original contour, with enough air for another pass.
    dest.y=Math.max(dest.y,this.host.ground(Math.floor(dest.x),Math.floor(dest.z))+2.75);
    if (m.turn%2===1 && m.stage==='patrol' && flat(b,p)<8.6) {
      const d=unit(p,b,false), q=add(b,d,4);
      if (this.open(q.x,q.z) && flat(q,origin)<12) {dest.x=q.x; dest.z=q.z;}
    }
    this.flyToward(m,dest,dt,4.6);
  }

  private glide(m:Live,q:Vec3,radius=1.47): boolean {
    const b=m.enemy.body;
    // Test the diagonal path at its actual height and wing span; a locked dive cannot slide along rock.
    if (!this.open(q.x,q.z) || flat(q,m.home)>26 ||
        bodySweepHits(this.host.solid,{...b,hw:radius},q.x,q.y,q.z)) return false;
    b.x=q.x; b.y=q.y; b.z=q.z;
    return true;
  }

  private flyToward(m:Live,dest:Vec3,dt:number,topSpeed:number) {
    const b=m.enemy.body,dir=unit(b,dest,true);
    const speed=Math.min(topSpeed,Math.hypot(dest.x-b.x,dest.y-b.y,dest.z-b.z)/dt), step=speed*dt;
    if (this.glide(m,add(b,dir,step))) m.speed=speed;
    else if (b.y<m.home.y+5) this.glide(m,{x:b.x,y:b.y+dt*1.6,z:b.z});
    this.face(m,dir,dt);
  }
  private recover(m: Live) {
    m.stage='recover'; m.sight=undefined; m.climb=undefined; m.gustAnchor=undefined;
    m.left=m.slot.species==='mountain-goat'?MOUNTAIN_LIFE.goatRest:MOUNTAIN_LIFE.eagleRest;
  }

  private emitGust(m:Live, o: Vec3) {
    const h=unit({x:0,y:0,z:0},m.aim,false);
    if (Math.hypot(h.x,h.z)<.25 || this.gusts.length>=MOUNTAIN_LIFE.maxActive) return;
    // Wind rolls nearly horizontally below the talons, instead of stopping at a single floor point.
    const origin={x:o.x,y:o.y-.32,z:o.z};
    const dir=unit({x:0,y:0,z:0},{...h,y:-.069},true);
    this.gusts.push({origin,dir,horizontal:h,actor:m,age:0,max:0,trail:0,flap:0,occlusion:0});
  }

  private updateGusts(dt:number,p:Body,targetable:boolean) {
    const cp=centre(p), {host}=this;
    let applied=false;
    for (let i=this.gusts.length-1;i>=0;i--) {
      const w=this.gusts[i], e=w.actor.enemy;
      if (!e.alive || e.faction!=='projection' || w.actor.stage!=='gust') { this.gusts.splice(i,1); continue; }
      const o=centre(e.body), aim=w.actor.aim, norm=Math.hypot(aim.x,aim.z) || 1;
      w.origin={x:o.x,y:o.y-.32,z:o.z};
      w.horizontal={x:aim.x/norm,y:0,z:aim.z/norm};
      w.dir=unit({x:0,y:0,z:0},{...w.horizontal,y:-.069},true);
      w.age+=dt; w.trail-=dt; w.flap-=dt; w.occlusion-=dt;
      if (w.occlusion<=0) {
        const o=w.origin,d=w.dir,max=MOUNTAIN_LIFE.gustRange;
        const barrier=raycastVoxels(host.solid,o.x,o.y,o.z,d.x,d.y,d.z,max);
        w.max=barrier?Math.min(max,barrier.t):max;
        w.occlusion=.12;
      }
      if (w.flap<=0) {host.cue('eagle-gust',w.origin);w.flap=.58;}
      const front=Math.min(w.max,w.age*MOUNTAIN_LIFE.gustSpeed);
      if (w.trail<=0 && front>.1) {
        for (const part of [.23,.56,.89]) host.wind(add(w.origin,w.dir,front*part),w.dir,front*part,w.actor.windSign);
        w.trail=.089;
      }
      const along=(cp.x-w.origin.x)*w.dir.x+(cp.z-w.origin.z)*w.dir.z;
      const bandY=w.origin.y+along*w.dir.y, sampled={...cp,y:bandY};
      if (!applied && targetable && this.impact===0 && cp.y>bandY-3.5 && cp.y<bandY+1.15 &&
          gustSweep(sampled,w.origin,w.dir,0,front,.46+p.hw) && mountainLine(host.solid,w.origin,cp)) {
        // The beam acquires targets in front in both modes. Acceleration points radially in or
        // out, not past the bird on the far side; ledge protection checks the actual force.
        const sign=w.actor.windSign, radial=unit(w.origin,cp,false);
        const dir={x:sign*radial.x,y:0,z:sign*radial.z};
        if (sign===1 || flat(w.origin,cp)>1.65) host.gust(dir,mountainDrop(host.solid,p,dir,6),dt);
        applied=true; // at most one stream can push the player per frame
      }
    }
  }
}
