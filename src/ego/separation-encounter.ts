/** The last enemy cannot be killed. Contact is a swept test of the avatar's centre,
 * not a distance test of a projectile, camera or minion. Coordinates are cave-local. */
export interface EgoPoint { x: number; y: number; z: number }
export const EGO_TOUCH: Readonly<EgoPoint> = { x: 0, y: 12, z: 1011 };
export const EGO_RECOIL_SECONDS = 1.15;
export const EGO_DISSOLVE_SECONDS = 2.8;
export type SeparationPhase = 'approach' | 'recoil' | 'dialogue' | 'release' | 'sun';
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
  /** Normalized native health-bar ratio; never passed to ordinary kill/reward code. */
  hp = 1;
  elapsed = 0;
  private impact: EgoPoint = { ...EGO_TOUCH };
  private refillClock = 0;
  private pathTime=0;
  private movement:SeparationMotionPhase='opening';
  private currentContact:EgoPoint;
  private previousContact:EgoPoint;
  get contact():Readonly<EgoPoint>{return this.currentContact;}
  get motionPhase():SeparationMotionPhase{return this.movement;}
  constructor(private readonly anchor: Readonly<EgoPoint> = EGO_TOUCH) {
    this.currentContact={...anchor};this.previousContact={...anchor};
  }

  /** Prior to avatar movement in an approach tick, not in pause or cutscenes. */
  advanceMotion(dt:number):void {
    if(this.phase!=='approach'||!Number.isFinite(dt)||dt<=0)return;
    this.pathTime=(this.pathTime+dt)%EGO_MOTION_PERIOD;
    const frame=separationMotion(this.pathTime);
    this.previousContact=this.currentContact;
    this.currentContact={x:this.anchor.x+frame.offset.x,y:this.anchor.y+frame.offset.y,z:this.anchor.z+frame.offset.z};
    this.movement=frame.phase;
  }

  hit(strength: number, positive = false): boolean {
    if (this.phase !== 'approach' || positive || !Number.isFinite(strength) || strength <= 0) return false;
    const gain = Math.min(0.5, 0.045 * Math.sqrt(strength));
    this.hp = Math.max(0.500001, this.hp - (this.hp - 0.5) * gain);
    return true;
  }
  /** Call after ordinary movement once per tick; crossing the front patch starts the hug. */
  cross(previous: EgoPoint, current: EgoPoint): boolean {
    if (![previous.x,previous.y,previous.z,current.x,current.y,current.z].every(Number.isFinite)) return false;
    if(this.phase!=='approach'||current.z<=previous.z)return false;
    const a=previous.z-this.previousContact.z,b=current.z-this.currentContact.z;
    if(a>=0||b<0)return false;
    const u=-a/(b-a);
    const mix=(v0:number,v1:number)=>v0+(v1-v0)*u;
    const target={ x:mix(this.previousContact.x,this.currentContact.x),y:mix(this.previousContact.y,this.currentContact.y),
      z:mix(this.previousContact.z,this.currentContact.z) };
    const x=mix(previous.x,current.x),y=mix(previous.y,current.y);
    if(!Number.isFinite(x+y)||Math.abs(x-target.x)>2.25||Math.abs(y-target.y)>1.4)return false;
    this.currentContact=target;this.previousContact=target;
    this.impact={x,y,z:target.z};this.phase='recoil';this.elapsed=0;
    return true;
  }
  /** Player centre drifts back to a fixed listening point; host suspends combat and physics. */
  pose(): EgoPoint {
    const t = this.phase === 'recoil' ? clamp(this.elapsed / EGO_RECOIL_SECONDS) : 1;
    const e = 1-Math.pow(1-t,3);
    return { x:this.impact.x*(1-e)+this.contact.x*e,
      y:this.impact.y*(1-e)+(this.contact.y+1)*e+0.45*Math.sin(Math.PI*t),
      z:this.impact.z-8*e };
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
    if(this.phase==='approach') this.hp=Math.min(1,this.hp+dt*(0.012+0.15*(1-this.hp)**2));
    else if(this.phase==='recoil' && this.elapsed>=EGO_RECOIL_SECONDS){this.phase='dialogue';this.elapsed=0;}
    else if(this.phase==='release' && this.elapsed>=EGO_DISSOLVE_SECONDS){this.phase='sun';this.elapsed=0;}
  }
  /** Consume this allowance only on the active final chunk. Host supplies actual live population
   * and available capacity; reinforcements are normal agents with no loot/XP or global counters. */
  reinforcementCount(living: number, availableSlots: number): number {
    if(this.phase!=='approach'||this.refillClock>0||!Number.isInteger(living)||living<0||living>10||!Number.isFinite(availableSlots)) return 0;
    const n=Math.max(0,Math.min(20-living,Math.floor(availableSlots)));
    if(n>0) this.refillClock=2.5;
    return n;
  }
}
