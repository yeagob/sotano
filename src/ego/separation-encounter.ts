import { EGO_SUMMON_CAP, EGO_SUMMON_CADENCE, EGO_SUMMON_REFILL } from './summon-band';

/** The last enemy cannot be killed. A charging face meets the avatar, not a shot.
 * Positions and collision dimensions are in cave-local blocks. */
export interface EgoPoint { x: number; y: number; z: number }
export const EGO_TOUCH: Readonly<EgoPoint> = { x: 0, y: 5, z: 1011 };
export const EGO_RECOIL_SECONDS = 1.65;
export const EGO_DISSOLVE_SECONDS = 2.8;
export type SeparationPhase = 'approach' | 'recoil' | 'dialogue' | 'release' | 'sun';
export const EGO_BOSS_START_Z = 992;
export const EGO_CHARGE_DAMAGE = 100;
export const EGO_LIFE = 10_000;
export const EGO_HEAL = 20;
const EGO_LAST_LIFE = 1;
export const egoHealing = (life: number): number =>
  EGO_HEAL * 2 ** Math.max(0, Math.floor(Math.log2(EGO_LIFE / Math.max(EGO_LAST_LIFE, life))));
function healed(life: number, seconds: number): number {
  let left = seconds;
  while (left > 0 && life < EGO_LIFE) {
    const top = EGO_LIFE * EGO_HEAL / egoHealing(life);
    const next = top > life ? top : top * 2;
    const rate = EGO_LIFE * EGO_HEAL / next;
    const spent = (next - life) / rate;
    if (spent >= left) return Math.min(EGO_LIFE, life + rate * left);
    life = next; left -= spent;
  }
  return life;
}
export const EGO_CHARGE_PUSH = 55;
export const EGO_CHARGE_LIFT = 8.2;
export const EGO_VOICE_HOLD_SECONDS = 1.05;
/** Start the launch in air immediately so the initial impulse does not lose
 * an arbitrary ground-drag tick at low refresh rates. Native voxel collision,
 * steering, gravity and the complete landing still own the resulting movement. */
export function launchEgoCharge(player:{body:{onGround:boolean;vy:number}; push(vx:number,vy:number,vz:number):void},direction:{x:number;z:number}):void {
  const priorLift=player.body.vy;
  player.push(direction.x*EGO_CHARGE_PUSH,EGO_CHARGE_LIFT,direction.z*EGO_CHARGE_PUSH);
  if(player.body.vy>priorLift)player.body.onGround=false;
}
export const EGO_TAUNT_SECONDS = 5.2;
const EGO_TAUNTS = ['ego.taunt.fear', 'ego.taunt.damage', 'ego.taunt.ending', 'ego.taunt.sleep'] as const;
type EgoTaunt = typeof EGO_TAUNTS[number];
export type SeparationAttack = 'idle' | 'taunt' | 'voice-windup' | 'voice' | 'charge-windup' | 'charge' | 'recover';
export type SeparationCue = 'voice' | 'windup' | 'charge' | 'impact' | 'brake';
type AttackResult = { cue?:SeparationCue; taunt?:EgoTaunt; hold?:number; impact?:{x:number;z:number} };
const lerp=(a:EgoPoint,b:EgoPoint,k:number):EgoPoint=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k});
const smooth=(t:number)=>t*t*(3-2*t);
const bounded=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const clamp = (n: number) => Math.max(0, Math.min(1, n));

export type SeparationMotionPhase = 'opening'|'rise'|'sweep'|'weave';
export const EGO_MOTION_PERIOD = 16.8;
export function separationMotion(seconds:number): { phase:SeparationMotionPhase; offset:EgoPoint } {
  const t=((Number.isFinite(seconds)?seconds:0)%EGO_MOTION_PERIOD+EGO_MOTION_PERIOD)%EGO_MOTION_PERIOD;
  // Each leg starts and ends at rest on the same axis. Quiet between legs is
  // a repeatable opening long enough for an unmodified launch, not a random tell.
  const ease=(n:number)=>Math.sin(Math.PI*n)**2;
  const offset={x:0,y:0,z:0};
  if(t>=2.1&&t<5.4){
    const u=(t-2.1)/3.3,k=ease(u);
    return {phase:'rise',offset:{x:0,y:3.75*k,z:.68*k}};
  }
  if(t>=7.4&&t<10.5){
    const u=(t-7.4)/3.1,k=ease(u);
    return {phase:'sweep',offset:{x:7.45*Math.sin(2*Math.PI*u)*k,y:1.55*k,z:.49*k}};
  }
  if(t>=12.5&&t<15.95){
    const u=(t-12.5)/3.45,k=ease(u);
    return {phase:'weave',offset:{x:6.25*Math.sin(2*Math.PI*u)*k,y:2.4*k+1.85*Math.sin(4*Math.PI*u)*k,z:1.17*k}};
  }
  return {phase:'opening',offset};
}

export class SeparationEncounter {
  phase: SeparationPhase = 'approach';
  life = EGO_LIFE;
  get hp(): number { return this.life / EGO_LIFE; }
  elapsed = 0;
  private impact: EgoPoint = { ...EGO_TOUCH };
  private refillClock = 0;
  private summonedPulses=0;
  private queuedSummons=EGO_SUMMON_CAP;
  private reservedSummons=0;
  get reinforcementPulse():number {return this.summonedPulses;}
  private pathTime=0;
  private movement:SeparationMotionPhase='opening';
  private currentContact:EgoPoint;
  private previousContact:EgoPoint;
  get contact():Readonly<EgoPoint>{return this.currentContact;}
  get motionPhase():SeparationMotionPhase{return this.movement;}
  constructor(private readonly anchor: Readonly<EgoPoint> = EGO_TOUCH) {
    this.currentContact={...anchor};this.previousContact={...anchor};
  }

  attack:SeparationAttack='idle';
  facing=0;
  private attackT=0;
  private cycles=0;
  private nextTauntCycle=0;
  private tauntsStarted=0;
  get taunt(): EgoTaunt | undefined {
    return this.phase==='approach' && this.attack==='taunt' ? EGO_TAUNTS[(this.tauntsStarted-1)%EGO_TAUNTS.length] : undefined;
  }
  private from:EgoPoint={...EGO_TOUCH};
  private aim:EgoPoint={...EGO_TOUCH};
  private dashEnd:EgoPoint={...EGO_TOUCH};
  private listening:EgoPoint|null=null;
  private stopped:EgoPoint|null=null;
  private dialogueAnchor:EgoPoint|null=null;
  private dashVector={x:0,z:-1};
  get voiceAmount():number {
    if(this.attack==='voice-windup')return .35*clamp(this.attackT/.72);
    if(this.attack==='voice')return 1-clamp(this.attackT/1.12)*.76;
    return 0;
  }
  private setAttack(attack:SeparationAttack):void {
    this.attack=attack;this.attackT=0;this.from={...this.currentContact};
  }
  private faceToward(p:EgoPoint):void {
    const dx=p.x-this.currentContact.x,dz=p.z-this.currentContact.z;
    if(Math.hypot(dx,dz)>.1)this.facing=Math.atan2(-dx,-dz);
  }

  /** Updates only on live combat frames, after polarity input and native avatar movement. */
  combat(dt:number,previous:EgoPoint,current:EgoPoint,positive:boolean):AttackResult {
    if(this.phase!=='approach'||!Number.isFinite(dt)||dt<=0||![previous.x,previous.y,previous.z,current.x,current.y,current.z].every(Number.isFinite))return {};
    this.previousContact=this.currentContact;
    this.attackT+=dt;
    if(current.z<EGO_BOSS_START_Z && this.attack!=='idle' && this.attack!=='recover'){
      this.setAttack('recover');return {};
    }
    const t=this.attackT;
    switch(this.attack){
      case 'idle': {
        this.pathTime=(this.pathTime+dt*(this.cycles%2===0?1:1.55))%EGO_MOTION_PERIOD;
        const frame=separationMotion(this.pathTime);
        this.currentContact={x:this.anchor.x+frame.offset.x,y:this.anchor.y+frame.offset.y,z:this.anchor.z+frame.offset.z};
        this.movement=frame.phase;this.faceToward(current);
        if(current.z>=EGO_BOSS_START_Z && this.cycles>=this.nextTauntCycle && t>=.4){
          this.nextTauntCycle=this.cycles+3;
          this.tauntsStarted++;
          this.setAttack('taunt');
          return {taunt:this.taunt};
        }
        if(current.z>=EGO_BOSS_START_Z && t>=(this.cycles ? 2.8 : 1.65)){
          this.setAttack(this.cycles%3===2?'charge-windup':'voice-windup');
          return {cue:'windup'};
        }
        break;
      }
      case 'taunt': {
        this.faceToward(current);
        const lift=smooth(clamp(t/.75))*(1-smooth(clamp((t-(EGO_TAUNT_SECONDS-.75))/.75)));
        this.currentContact={...this.from,y:this.from.y+3.0*lift};
        if(t>=EGO_TAUNT_SECONDS){
          this.setAttack('idle');
          // The speech is already a lull; don't add another full patrol before the tell.
          this.attackT=this.cycles?2.15:1;
        }
        break;
      }
      case 'voice-windup':
        this.faceToward(current);
        this.currentContact={...this.from,y:this.from.y+1.4*smooth(clamp(t/.72))};
        if(t>=.72){
          this.setAttack('voice');
          return {cue:'voice',hold:Math.hypot(current.x-this.currentContact.x,current.z-this.currentContact.z)<=24?EGO_VOICE_HOLD_SECONDS:0};
        }
        break;
      case 'voice':
        this.faceToward(current);
        if(t>=1.12){this.setAttack('charge-windup');return {cue:'windup'};}
        break;
      case 'charge-windup':
        this.faceToward(current);
        this.currentContact={...this.from,y:this.from.y+(2.6-this.from.y)*smooth(clamp(t/.85))};
        if(t>=.85){
          // Target is locked here. A late sidestep really misses; no hidden aim correction.
          this.aim={x:bounded(current.x,-14,14),y:bounded(current.y,1.8,4.3),z:bounded(current.z,985,1019)};
          const dx=this.aim.x-this.currentContact.x,dz=this.aim.z-this.currentContact.z,l=Math.hypot(dx,dz);
          this.dashVector=l>.2?{x:dx/l,z:dz/l}:{x:0,z:-1};
          this.dashEnd={x:bounded(this.aim.x+2.6*this.dashVector.x,-16,16),y:this.aim.y,z:bounded(this.aim.z+2.6*this.dashVector.z,983,1021)};
          this.facing=Math.atan2(-this.dashVector.x,-this.dashVector.z);
          this.setAttack('charge');return {cue:'charge'};
        }
        break;
      case 'charge': {
        const duration=bounded(Math.hypot(this.dashEnd.x-this.from.x,this.dashEnd.z-this.from.z)/25,.2,1.1);
        const u=clamp(t/duration);
        this.currentContact=lerp(this.from,this.dashEnd,u);
        const contact=sweptCharge(previous,current,this.previousContact,this.currentContact,positive?3.2:1.68);
        if(contact!==null){
          if(positive){
            this.currentContact=lerp(this.previousContact,this.currentContact,contact);
            this.stopped={...this.currentContact};
            this.dialogueAnchor={x:bounded(this.stopped.x-this.dashVector.x*4.8,-15,15),
              y:Math.max(3.55,this.stopped.y+.8),z:bounded(this.stopped.z-this.dashVector.z*4.8,986,1020)};
            this.impact=lerp(previous,current,contact);
            this.listening={x:this.impact.x,y:this.impact.y+.34,z:this.impact.z};
            this.phase='recoil';this.elapsed=0;this.queuedSummons=this.reservedSummons=0;return {cue:'brake'};
          }
          this.setAttack('recover');
          return {cue:'impact',impact:this.dashVector};
        }
        if(u>=1)this.setAttack('recover');
        break;
      }
      case 'recover':
        this.currentContact=lerp(this.from,this.anchor,smooth(clamp(t/1.54)));
        this.faceToward(current);
        if(t>=1.54){this.cycles++;this.setAttack('idle');}
        break;
    }
    return {};
  }

  restoreListening(avatar:EgoPoint):void {
    this.listening={...avatar};this.impact={...avatar};this.faceToward(avatar);
  }
  get listeningPose():Readonly<EgoPoint>|null {return this.listening;}
  aimFrozenAt(p:EgoPoint):void {this.faceToward(p);}

  hit(strength: number, positive = false): boolean {
    if (this.phase !== 'approach' || positive || !Number.isFinite(strength) || strength <= 0) return false;
    this.life = Math.max(EGO_LAST_LIFE, this.life - strength);
    return true;
  }
  /** During the stop the avatar rises gently in place, while input can still look. */
  pose(): EgoPoint {
    const t = this.phase === 'recoil' ? clamp(this.elapsed / EGO_RECOIL_SECONDS) : 1;
    if(this.listening)return lerp(this.impact,this.listening,smooth(t));
    // Compatibility for dialogue checkpoints made on the earlier jump route.
    return {x:this.contact.x,y:this.contact.y+1,z:this.contact.z-8};
  }
  /** Only the dialogue's completion event can arm the one-way transfer. Never sets sky wins. */
  finishDialogue(): boolean {
    if (this.phase !== 'dialogue') return false;
    this.phase='release'; this.elapsed=0; return true;
  }
  get dissolve(): number { return this.phase === 'sun' ? 1 : this.phase === 'release' ? clamp(this.elapsed/EGO_DISSOLVE_SECONDS) : 0; }
  step(dt: number): void {
    if (!Number.isFinite(dt) || dt<=0) return;
    this.elapsed+=dt; this.refillClock=Math.max(0,this.refillClock-dt);
    if(this.phase==='approach') this.life=healed(this.life,dt);
    else if(this.phase==='recoil'){
      // Hold the clean stop, then the face gives the avatar (and its camera) room to listen.
      if(this.stopped&&this.dialogueAnchor){
        const pct=smooth(clamp((this.elapsed-.32)/(EGO_RECOIL_SECONDS-.32)));
        this.currentContact=lerp(this.stopped,this.dialogueAnchor,pct);
        this.faceToward(this.impact);
      }
      if(this.elapsed>=EGO_RECOIL_SECONDS){this.phase='dialogue';this.elapsed=0;}
    }
    else if(this.phase==='release' && this.elapsed>=EGO_DISSOLVE_SECONDS){this.phase='sun';this.elapsed=0;}
  }
  /** First wave is twenty; only open a new wave once half or fewer remain.
   * Each pulse places at most two at a time to keep their visible spawn animation. */
  reinforcementCount(living: number, availableSlots: number): number {
    if(this.phase!=='approach'||this.refillClock>0||this.reservedSummons>0||!Number.isInteger(living)||living<0||!Number.isFinite(availableSlots)) return 0;
    if(this.queuedSummons===0&&living<=EGO_SUMMON_REFILL) this.queuedSummons=EGO_SUMMON_REFILL;
    const n=Math.max(0,Math.min(2,this.queuedSummons,EGO_SUMMON_CAP-living,Math.floor(availableSlots)));
    if(n>0){this.refillClock=EGO_SUMMON_CADENCE;this.summonedPulses++;this.reservedSummons=n;}
    return n;
  }

  /** Only charge the wave for actual spawns; a blocked band can retry from another angle. */
  recordReinforcements(spawned: number): void {
    if(Number.isInteger(spawned)&&spawned>=0) this.queuedSummons-=Math.min(this.reservedSummons,spawned);
    this.reservedSummons=0;
  }

}


/** First time a fast dash enters an ellipsoid around the avatar, including
 * both objects' movement. The wider positive envelope is the visible brake. */
export function sweptCharge(a0:EgoPoint,a1:EgoPoint,b0:EgoPoint,b1:EgoPoint,radius:number):number|null {
  const x=(a0.x-b0.x)/radius,y=(a0.y-b0.y)/1.7,z=(a0.z-b0.z)/radius;
  const dx=(a1.x-b1.x)/radius-x,dy=(a1.y-b1.y)/1.7-y,dz=(a1.z-b1.z)/radius-z;
  const c=x*x+y*y+z*z-1;
  if(c<=0)return 0;
  const aa=dx*dx+dy*dy+dz*dz,bb=x*dx+y*dy+z*dz,d=bb*bb-aa*c;
  if(aa===0||bb>=0||d<0)return null;
  const t=(-bb-Math.sqrt(d))/aa;
  return t>=0&&t<=1?t:null;
}
