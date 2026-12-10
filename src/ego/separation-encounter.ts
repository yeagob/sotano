/** The last enemy cannot be killed. Contact is a swept test of the avatar's centre,
 * not a distance test of a projectile, camera or minion. Coordinates are cave-local. */
export interface EgoPoint { x: number; y: number; z: number }
export const EGO_TOUCH: Readonly<EgoPoint> = { x: 0, y: 12, z: 1011 };
export const EGO_RECOIL_SECONDS = 1.15;
export const EGO_DISSOLVE_SECONDS = 2.8;
export type SeparationPhase = 'approach' | 'recoil' | 'dialogue' | 'release' | 'sun';
const clamp = (n: number) => Math.max(0, Math.min(1, n));

export class SeparationEncounter {
  phase: SeparationPhase = 'approach';
  /** Normalized native health-bar ratio; never passed to ordinary kill/reward code. */
  hp = 1;
  elapsed = 0;
  private impact: EgoPoint = { ...EGO_TOUCH };
  private refillClock = 0;
  constructor(readonly contact: Readonly<EgoPoint> = EGO_TOUCH) {}

  hit(strength: number, positive = false): boolean {
    if (this.phase !== 'approach' || positive || !Number.isFinite(strength) || strength <= 0) return false;
    const gain = Math.min(0.5, 0.045 * Math.sqrt(strength));
    this.hp = Math.max(0.500001, this.hp - (this.hp - 0.5) * gain);
    return true;
  }
  /** Call after ordinary movement once per tick; crossing the front patch starts the hug. */
  cross(previous: EgoPoint, current: EgoPoint): boolean {
    if (![previous.x,previous.y,previous.z,current.x,current.y,current.z].every(Number.isFinite)) return false;
    if (this.phase !== 'approach' || previous.z >= this.contact.z || current.z < this.contact.z) return false;
    const u = (this.contact.z - previous.z) / (current.z - previous.z);
    const x = previous.x + (current.x - previous.x) * u;
    const y = previous.y + (current.y - previous.y) * u;
    if (!Number.isFinite(x+y) || Math.abs(x-this.contact.x) > 2.25 || Math.abs(y-this.contact.y) > 1.4) return false;
    this.impact = { x, y, z: this.contact.z }; this.phase = 'recoil'; this.elapsed = 0;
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
