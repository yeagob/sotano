import type { Rng } from '../core/rng';
import type { WeaponId } from '../game/events';

export interface Point { x: number; y: number; z: number }
export interface Moving extends Point { vx: number; vy: number; vz: number }
export interface Threat extends Moving { key: object; gravity: number }
export interface LiveBomb extends Point { fuse: number; radius: number; kickable: boolean }
export interface Loot extends Point { kind: 'heart' | 'bomb' | 'key' }

export interface Me extends Moving {
  eye: number; h: number; onGround: boolean;
  life: number; safe: boolean;
  hand: number; carry: number; bombs: number;
  airJumps: number; canDash: boolean; canCrouch: boolean;
}

export interface Foe extends Moving { h: number; life: number; safe: boolean; still: boolean }

export interface Arms {
  weapon: WeaponId;
  speed: number; flight: number; gravity: number; reach: number;
  blade: number; charge: number; throwing: number; missile: boolean; bombRadius: number;
}

export interface Senses {
  dt: number;
  me: Me;
  foe: Foe | null;
  arms: Arms;
  threats: readonly Threat[];
  bombs: readonly LiveBomb[];
  loot: readonly Loot[];
  cubes: readonly Point[];
  solid(x: number, y: number, z: number): boolean;
  harm(x: number, y: number, z: number): boolean;
  sees(a: Point, b: Point): boolean;
  path(to: Point): readonly [number, number];
}

export interface Act {
  yaw: number; pitch: number;
  x: number; z: number;
  jump: boolean; rise: boolean; run: boolean; crouch: boolean;
  dash: { x: number; z: number } | null;
  cast: boolean; bomb: boolean; missile: boolean; toss: boolean; cover: boolean;
}

export type Goal = 'fight' | 'chase' | 'flee' | 'heart' | 'bomb' | 'key' | 'cube' | 'punt';

export const BRAIN = {
  reaction: 0.16,
  breath: 1.5,
  turn: 9,
  settle: 13,
  wobble: 0.035,
  calm: 1.8,
  lead: 0.85,
  dodge: 0.62,
  dodgeDelay: [0.05, 0.16],
  think: [0.14, 0.24],
  tossEvery: [0.9, 2],
  bombEvery: [3.5, 6.5],
  missileEvery: [2.8, 5],
  coverEvery: 5,
  rushEvery: [1.6, 4],
} as const;

const CUBE_GRAVITY = 26;
const TOSS_LIFT = 2;
const DIRECTIONS = 16;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const flat = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

export function tossPitch(distance: number, rise: number, speed: number): number {
  let pitch = 0;
  for (let k = 0; k < 8; k++) {
    const t = distance / Math.max(0.5, speed * Math.cos(pitch));
    const up = (rise + CUBE_GRAVITY * t * t / 2) / t - TOSS_LIFT;
    pitch = Math.asin(clamp(up / speed, -0.9, 0.9));
  }
  return pitch;
}

export function tossReach(speed: number): number {
  const up = speed * Math.sin(0.75) + TOSS_LIFT;
  return speed * Math.cos(0.75) * (up + Math.sqrt(up * up + CUBE_GRAVITY)) / CUBE_GRAVITY;
}

export function approach(threat: Threat, at: Point): { t: number; miss: number; y: number } {
  const px = threat.x - at.x, py = threat.y - at.y, pz = threat.z - at.z;
  const vv = threat.vx ** 2 + threat.vy ** 2 + threat.vz ** 2;
  const t = vv > 1e-6 ? -(px * threat.vx + py * threat.vy + pz * threat.vz) / vv : -1;
  const y = py + threat.vy * t;
  return { t, miss: Math.hypot(px + threat.vx * t, y, pz + threat.vz * t), y: at.y + y };
}

export class Brain {
  goal: Goal = 'fight';
  dodges = 0;
  private yaw = 0;
  private pitch = 0;
  private clock = 0;
  private born = false;
  private past: (Foe & { at: number })[] = [];
  private offYaw = 0;
  private offPitch = 0;
  private side = 1;
  private sideT = 0;
  private hopT = 1;
  private thinkT = 0;
  private mark: Point | null = null;
  private judged = new WeakSet<object>();
  private evade: { t: number; x: number; z: number; low: boolean; high: boolean } | null = null;
  private evadeRest = 0;
  private duck = 0;
  private tossT = 2;
  private tossing = 0;
  private bombT = 2;
  private missileT = 2;
  private coverT = 2;
  private rushT = 0;
  private charged = 0;
  private lost = 0;
  private heading = 0;
  private stuck = 0;

  constructor(private readonly rng: Rng) {}

  face(yaw: number, pitch: number) { this.yaw = yaw; this.pitch = pitch; this.born = true; }

  think(s: Senses): Act {
    const act: Act = {
      yaw: this.yaw, pitch: this.pitch, x: 0, z: 0, jump: false, rise: false, run: true, crouch: false,
      dash: null, cast: false, bomb: false, missile: false, toss: false, cover: false,
    };
    const { dt, me } = s;
    this.clock += dt;
    for (const k of ['sideT', 'hopT', 'thinkT', 'evadeRest', 'duck', 'tossT', 'tossing', 'bombT', 'missileT', 'coverT', 'rushT'] as const) this[k] -= dt;
    if (!s.foe) { this.past = []; this.goal = 'fight'; return act; }
    const foe = this.perceive(s.foe);
    const eye = { x: me.x, y: me.eye, z: me.z };
    const chest = { x: foe.x, y: foe.y + foe.h * 0.6, z: foe.z };
    const sight = s.sees(eye, chest);
    this.lost = sight ? 0 : this.lost + dt;
    if (!this.born) this.face(Math.atan2(me.x - foe.x, me.z - foe.z), 0);

    if (this.thinkT <= 0) {
      this.thinkT = this.rng.range(...BRAIN.think);
      this.decide(s, foe);
    }
    this.watch(s);
    this.walk(s, foe, act);
    this.react(s, act);
    const d = Math.max(0.3, Math.hypot(foe.x - me.x, chest.y - me.eye, foe.z - me.z));
    const ready = this.clock >= BRAIN.breath;
    const close = this.aim(s, foe, chest, sight, d);
    act.yaw = this.yaw;
    act.pitch = this.pitch;
    if (ready) this.attack(s, foe, act, sight, d, close);
    return act;
  }

  stroll(s: Senses, x: number, z: number): Act {
    const act: Act = {
      yaw: this.yaw, pitch: this.pitch, x: 0, z: 0, jump: false, rise: s.me.vy > 0, run: false, crouch: false,
      dash: null, cast: false, bomb: false, missile: false, toss: false, cover: false,
    };
    this.steer(s, x, z, act);
    return act;
  }

  private perceive(now: Foe): Foe {
    this.past.push({ ...now, at: this.clock });
    while (this.past.length > 1 && this.past[1].at <= this.clock - BRAIN.reaction) this.past.shift();
    return this.past[0];
  }

  private decide(s: Senses, foe: Foe) {
    const { me } = s;
    this.mark = null;
    const fear = s.bombs.find(b => b.fuse < 1.9 && Math.hypot(b.x - me.x, b.y - me.y, b.z - me.z) < b.radius + 1);
    const punt = s.bombs.find(b => {
      const d = flat(b, me);
      if (!b.kickable || b.fuse < 0.7 || d > 3.5 || Math.abs(b.y - me.y) > 1.3) return false;
      const toBomb = Math.atan2(b.x - me.x, b.z - me.z), toFoe = Math.atan2(foe.x - me.x, foe.z - me.z);
      return flat(foe, me) > d + 1 && Math.abs(wrap(toBomb - toFoe)) < 0.7;
    });
    if (punt) { this.goal = 'punt'; this.mark = punt; return; }
    if (fear) { this.goal = 'flee'; this.mark = fear; return; }
    let best: Goal = this.lost > 0.35 ? 'chase' : 'fight', score = 0.4, mark: Point | null = null;
    const weigh = (goal: Goal, at: Point, worth: number) => {
      const v = worth - flat(at, me) / 22 - Math.abs(at.y - me.y) / 12 + (this.goal === goal ? 0.06 : 0);
      if (v > score) { score = v; best = goal; mark = at; }
    };
    for (const l of s.loot) {
      if (l.kind === 'heart') { if (me.life < 0.95) weigh('heart', l, 0.55 + (1 - me.life) * 0.9); }
      else weigh(l.kind, l, l.kind === 'bomb' ? (me.bombs < 3 ? 0.75 : 0.55) : 0.5);
    }
    if (me.hand < me.carry) {
      const worth = me.hand === 0 ? 0.72 : 0.56;
      for (const c of s.cubes) weigh('cube', c, worth);
    }
    this.goal = best;
    this.mark = mark;
  }

  private wanted(s: Senses, foe: Foe): number {
    const { arms, me } = s;
    const behind = me.life < foe.life - 0.2;
    if (me.bombs > 0 && this.bombT <= 0 && !arms.missile && !behind) return arms.bombRadius * 0.6;
    if (me.hand > 0 && this.tossT <= 0 && !behind) return Math.min(7, tossReach(arms.throwing) * 0.75);
    if (arms.weapon === 'blade') return behind ? 5 : arms.blade * 0.6;
    if (arms.weapon === 'greatcut') return 4.5;
    if (arms.weapon === 'beam') return behind ? 9 : 7;
    return clamp(arms.reach * 0.5, 3.5, 8) + (behind ? 2 : 0) - (foe.life < 0.3 ? 1 : 0);
  }

  private walk(s: Senses, foe: Foe, act: Act) {
    const { me } = s;
    if (this.sideT <= 0) {
      this.sideT = this.rng.range(0.45, 1.7);
      if (this.rng.chance(0.65)) this.side = -this.side;
    }
    let x = 0, z = 0;
    const d = Math.max(0.01, flat(foe, me)), ux = (foe.x - me.x) / d, uz = (foe.z - me.z) / d;
    if (this.goal === 'flee' && this.mark) {
      const l = flat(this.mark, me) || 1;
      x = (me.x - this.mark.x) / l + ux * -0.2; z = (me.z - this.mark.z) / l + uz * -0.2;
    } else if (this.mark) {
      const near = flat(this.mark, me) < 1.6 || this.goal === 'punt';
      const l = flat(this.mark, me) || 1;
      [x, z] = near ? [(this.mark.x - me.x) / l, (this.mark.z - me.z) / l] : s.path(this.mark);
      if (!near) { x += -uz * this.side * 0.25; z += ux * this.side * 0.25; }
    } else if (this.goal === 'chase') [x, z] = s.path(foe);
    else {
      const want = this.wanted(s, foe);
      const radial = clamp((d - want) / 1.8, -1, 1);
      x = ux * radial - uz * this.side * 0.9;
      z = uz * radial + ux * this.side * 0.9;
    }
    if (this.evade && this.evade.t <= 0) { x = this.evade.x * 1.6 + x * 0.3; z = this.evade.z * 1.6 + z * 0.3; }
    this.steer(s, x, z, act);
    const higher = foe.y > me.y + 1.1;
    if (me.onGround && this.hopT <= 0) {
      this.hopT = this.rng.range(0.8, 2.6);
      if (this.goal === 'fight' || this.goal === 'chase') act.jump = true;
    }
    if (!me.onGround && me.airJumps > 0 && me.vy < 1 && (higher || this.goal === 'flee' || this.evade !== null || (this.hopT > 1.4 && d > 3))) act.jump = true;
    act.rise = me.vy > 0;
  }

  private steer(s: Senses, x: number, z: number, act: Act) {
    const { me } = s, l = Math.hypot(x, z);
    if (l < 0.05) return;
    const want = Math.atan2(z / l, x / l), foot = Math.floor(me.y + 0.01);
    let best = -Infinity, angle = want, step = false;
    for (let k = 0; k < DIRECTIONS; k++) {
      const a = want + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (2 * Math.PI / DIRECTIONS);
      const dx = Math.cos(a), dz = Math.sin(a);
      let v = Math.cos(a - want) + 0.12 * Math.cos(a - this.heading), hop = false;
      for (const reach of [0.65, 1.3]) {
        const cx = Math.floor(me.x + dx * reach), cz = Math.floor(me.z + dz * reach), far = reach > 1 ? 0.5 : 1;
        const low = s.solid(cx, foot, cz), mid = s.solid(cx, foot + 1, cz), high = s.solid(cx, foot + 2, cz);
        if (mid || (low && high)) v -= 2.2 * far;
        else if (low) { v -= 0.25 * far; if (reach < 1) hop = true; }
        else if (s.harm(cx, foot, cz) || s.harm(cx, foot - 1, cz)) v -= 1.8 * far;
        else if (!s.solid(cx, foot - 1, cz) && !s.solid(cx, foot - 2, cz) && !s.solid(cx, foot - 3, cz) && me.onGround) v -= 1.6 * far;
      }
      for (const b of s.bombs) {
        if (this.goal === 'punt' || b.fuse > 2) continue;
        const nx = me.x + dx * 1.5, nz = me.z + dz * 1.5, near = Math.hypot(nx - b.x, nz - b.z);
        if (near < b.radius + 0.8 && near < flat(b, me)) v -= 1.2;
      }
      if (v > best) { best = v; angle = a; step = hop; }
    }
    this.heading = angle;
    act.x = Math.cos(angle) * Math.min(1, l);
    act.z = Math.sin(angle) * Math.min(1, l);
    if (step && me.onGround) act.jump = true;
    this.stuck = Math.hypot(me.vx, me.vz) < 0.4 && me.onGround ? this.stuck + s.dt : 0;
    if (this.stuck > 0.4) { this.stuck = 0; this.side = -this.side; this.sideT = 0.9; act.jump = true; }
  }

  private watch(s: Senses) {
    const { me } = s;
    if (this.evade && (this.evade.t -= s.dt) < -0.3) this.evade = null;
    if (me.safe || this.evadeRest > 0) return;
    const at = { x: me.x, y: me.y + me.h / 2, z: me.z };
    for (const t of s.threats) {
      if (this.judged.has(t.key)) continue;
      const c = approach(t, at);
      if (c.t <= 0 || c.t > 0.75 || c.miss > 1.15) continue;
      this.judged.add(t.key);
      if (!this.rng.chance(BRAIN.dodge)) continue;
      const l = Math.hypot(t.vx, t.vz) || 1, nx = -t.vz / l, nz = t.vx / l;
      const cross = (me.x - t.x) * nx + (me.z - t.z) * nz;
      const side = Math.abs(cross) > 0.1 ? Math.sign(cross) : this.side;
      this.evade = { t: this.rng.range(...BRAIN.dodgeDelay), x: nx * side, z: nz * side, low: c.y < me.y + me.h * 0.55, high: c.y > me.y + me.h * 0.6 };
      this.evadeRest = this.rng.range(0.3, 0.7);
      this.dodges++;
      return;
    }
  }

  private react(s: Senses, act: Act) {
    const { me } = s, e = this.evade;
    const blast = s.bombs.find(b => b.fuse < 0.7 && Math.hypot(b.x - me.x, b.y - me.y, b.z - me.z) < b.radius + 0.4);
    if (blast && me.canDash && !me.safe) {
      const l = flat(blast, me) || 1;
      act.dash = { x: (me.x - blast.x) / l, z: (me.z - blast.z) / l };
    }
    if (e && e.t <= 0 && e.t > -s.dt - 1e-6) {
      if (me.canDash && this.rng.chance(0.6)) act.dash = { x: e.x, z: e.z };
      else if (e.low && me.onGround) act.jump = true;
      else if (e.high && me.canCrouch) this.duck = 0.35;
    }
    if (this.duck > 0) act.crouch = true;
    this.rush(s, act);
  }

  private rush(s: Senses, act: Act) {
    const { me, arms, foe } = s;
    if (act.dash || !foe || !me.canDash || this.rushT > 0 || this.clock < BRAIN.breath) return;
    const d = flat(foe, me), eager = this.goal === 'heart' || this.goal === 'chase' || this.goal === 'flee';
    if (!eager && !(this.goal === 'fight' && arms.weapon === 'blade' && d > arms.blade + 2.5) && !(this.goal === 'fight' && (d < 2 || d > this.wanted(s, foe) + 3.5))) return;
    const l = Math.hypot(act.x, act.z);
    if (l < 0.5) return;
    act.dash = { x: act.x / l, z: act.z / l };
    this.rushT = this.rng.range(...BRAIN.rushEvery);
  }

  private aim(s: Senses, foe: Foe, chest: Point, sight: boolean, d: number): boolean {
    const { me, arms, dt } = s;
    let yaw: number, pitch: number;
    const g = Math.sqrt(3) * (this.rng.next() * 2 - 1);
    const h = Math.sqrt(3) * (this.rng.next() * 2 - 1);
    const spread = BRAIN.wobble * Math.sqrt(2 * BRAIN.calm * dt);
    this.offYaw += -this.offYaw * BRAIN.calm * dt + g * spread;
    this.offPitch += -this.offPitch * BRAIN.calm * dt + h * spread * 0.6;
    if (!sight) {
      const ahead = this.mark ?? foe;
      const [px, pz] = s.path(ahead);
      yaw = Math.atan2(-px, -pz); pitch = 0;
    } else {
      const toss = this.tossing > 0;
      const speed = toss ? arms.throwing : arms.speed;
      const t = arms.weapon === 'beam' && !toss ? 0 : d / Math.max(1, speed);
      const lead = (t + BRAIN.reaction) * BRAIN.lead;
      const own = toss ? t : 0;
      const x = chest.x + foe.vx * lead - me.vx * own, z = chest.z + foe.vz * lead - me.vz * own;
      const y = Math.max(foe.y + 0.2, chest.y + clamp(foe.vy * lead * 0.5, -1.2, 1.2));
      const across = Math.max(0.05, Math.hypot(x - me.x, z - me.z)), rise = y - me.eye;
      yaw = Math.atan2(me.x - x, me.z - z);
      if (toss) pitch = tossPitch(across, rise, speed);
      else {
        const late = Math.max(0, t - arms.flight);
        pitch = Math.atan2(rise + arms.gravity * late * late / 2, across);
      }
    }
    yaw += this.offYaw; pitch += this.offPitch;
    const ease = 1 - Math.exp(-BRAIN.settle * dt), cap = BRAIN.turn * dt;
    const turn = wrap(yaw - this.yaw);
    this.yaw = wrap(this.yaw + clamp(turn * ease, -cap, cap));
    this.pitch = clamp(this.pitch + clamp((pitch - this.pitch) * ease, -cap, cap), -1.5, 1.5);
    const slack = Math.atan2(0.55, d) + 0.04;
    return sight && Math.abs(wrap(yaw - this.yaw)) < slack && Math.abs(pitch - this.pitch) < slack;
  }

  private attack(s: Senses, foe: Foe, act: Act, sight: boolean, d: number, close: boolean) {
    const { me, arms } = s;
    const held = arms.weapon === 'beam' || arms.weapon === 'greatcut';
    if (held) {
      const reach = arms.weapon === 'beam' ? 24 : arms.reach;
      const fire = this.charged >= arms.charge && sight && close && d < reach && !foe.safe;
      this.charged = fire ? 0 : this.charged + s.dt;
      act.cast = !fire;
    } else act.cast = sight && close && d < arms.reach * 1.1 && this.tossing <= 0;
    if (this.tossing > 0) {
      if (me.hand > 0 && sight && close) { act.toss = true; this.tossing = 0; this.tossT = this.rng.range(...BRAIN.tossEvery); }
    } else if (me.hand > 0 && this.tossT <= 0 && sight && !foe.safe && d > 1.5 && d < tossReach(arms.throwing) + 0.5) this.tossing = 0.8;
    const level = Math.abs(foe.y - me.y) < 2;
    if (me.bombs > 0 && arms.missile && this.missileT <= 0 && sight && close && !foe.safe && d > arms.bombRadius + 1.5 && d < 26) {
      act.missile = true;
      this.missileT = this.rng.range(...BRAIN.missileEvery);
    } else if (me.bombs > 0 && this.bombT <= 0 && level && flat(foe, me) < arms.bombRadius + 1.2 && me.life > 0.12) {
      act.bomb = true;
      this.bombT = this.rng.range(...BRAIN.bombEvery);
    }
    if (me.hand > 0 && this.coverT <= 0 && me.life < 0.45 && me.onGround && this.evade && flat(foe, me) > 4) {
      act.cover = true;
      this.coverT = BRAIN.coverEvery;
    }
  }
}
