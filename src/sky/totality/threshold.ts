import type { Place, SkyHost, ThresholdApi, TotalityPlan, Vec3 } from '../types';
import { footprint } from './chain';
import { JUMP_V } from '../../physics/jump';

/** The Sun's hum comes back every HUM_EVERY seconds while the player is within HUM_RANGE blocks of its surface. */
const HUM_EVERY = 2.4;
const HUM_RANGE = 10;
/** How far (blocks) the feet may be from the checkpoint's top and still count as standing on it. */
const STAND = 0.5;

/** A one-off readiness floor for the final forward leap, not a practice or a navigation assist. */
export function egoLaunchVelocity(
  b: {x:number;z:number;vx:number;vz:number;onGround:boolean}, aim: {x:number;z:number},
  sun: {x:number;z:number}, intended:number,
):number {
  if(!b.onGround)return intended;
  const dx=sun.x-b.x,dz=sun.z-b.z,length=Math.hypot(dx,dz),look=Math.hypot(aim.x,aim.z);
  if(length===0||look===0)return intended;
  const toward=(b.vx*dx+b.vz*dz)/length, facing=(aim.x*dx+aim.z*dz)/(length*look);
  return toward>.65&&facing>.72?Math.max(intended,JUMP_V*Math.sqrt(1.8)):intended;
}

export function platformArrival(last: Place, b: Vec3 & { onGround: boolean; hw: number }, from?: Vec3): Vec3 | null {
  const f = footprint(last), eps = .0001;
  const overlaps = (x: number, z: number) => x + b.hw > f.x0 + eps && x - b.hw < f.x1 - eps &&
    z + b.hw > f.z0 + eps && z - b.hw < f.z1 - eps;
  if (b.onGround && Math.abs(b.y - last.y) <= .08 && overlaps(b.x, b.z)) return { x: b.x, y: last.y, z: b.z };
  if (!from || from.y < last.y || b.y >= from.y || b.y > last.y) return null;
  const t = (from.y - last.y) / (from.y - b.y);
  const x = from.x + (b.x - from.x) * t, z = from.z + (b.z - from.z) * t;
  return overlaps(x, z) ? { x, y: last.y, z } : null;
}

export class Threshold implements ThresholdApi {
  private done = false;
  /** On the ground of the last checkpoint at the last frame. */
  private standing = false;
  /** Jumped off the last checkpoint and still in the air: only then may the Sun be entered. */
  private armed = false;
  private hum = 0;
  private platformContact = false;
  private egoLeap = false;
  private readonly last: Place;
  private readonly sun: TotalityPlan['sun'];

  constructor(private readonly host: SkyHost, plan: TotalityPlan) {
    this.last = plan.platforms[plan.platforms.length - 1];
    this.sun = plan.sun;
  }

  get entered(): boolean {
    return this.done;
  }

  useEgoLeap() { this.egoLeap = true; this.standing = this.armed = false; }

  update(dt: number, from?: Vec3) {
    this.hum = Math.max(0, this.hum - dt);
    const b = this.host.player().body;
    const s = this.sun;
    const dx = b.x - s.x, dy = b.y + b.h / 2 - s.y, dz = b.z - s.z;
    const d = Math.hypot(dx, dy, dz);
    if (d - s.r <= HUM_RANGE && this.hum <= 0) {
      this.host.cue('totality.hum', s.x, s.y, s.z);
      this.hum = HUM_EVERY;
    }
    if (!this.egoLeap) {
      const at = platformArrival(this.last, b, from);
      if (at && !this.platformContact) {
        this.done = true;
        this.host.enterUnity(at);
      }
      this.platformContact = !!at;
      return;
    }
    // a jump begun on the last checkpoint arms the entrance; walking off it, or standing on any other ground, does not
    if (b.onGround) {
      this.armed = false;
      const f = footprint(this.last);
      this.standing = Math.abs(b.y - this.last.y) <= STAND && b.x >= f.x0 && b.x < f.x1 && b.z >= f.z0 && b.z < f.z1;
    } else {
      if (this.standing && b.vy > 0) this.armed = true;
      this.standing = false;
    }
    // every jump into the Sun is an attempt: the host decides whether it is accepted, and a refused player (no guardians
    // with them) may jump again later. One jump calls it once: the entrance is disarmed until the next jump off the checkpoint
    if (this.armed && d <= s.r) {
      this.armed = false;
      this.done = true;
      this.host.enterUnity();
    }
  }
}
