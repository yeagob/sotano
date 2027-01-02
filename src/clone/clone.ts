import { Vector3 } from 'three';
import { AIR, mat } from '../content/materials';
import { RETIRED_ITEM_BY_ID } from '../content/items';
import { pal } from '../content/palette';
import { SYNERGIES } from '../content/synergies';
import { shadowTell } from '../content/bosses/shadow-tell';
import { HEARTH, hearthCastingStats } from '../combat/hearth';
import { CRYSTAL_FREEZE, FreezeCrystals, type CrystalPoint } from '../combat/freeze-crystals';
import { intentFromStats, Intents, type IntentHooks } from '../combat/intents';
import { Missiles, MISSILE_RANGE, MISSILE_SPEED, muzzleBlocked } from '../combat/missiles';
import { chargeTime, createWeapon, type Weapon, type WeaponHost } from '../combat/weapons';
import { blockDamage, cubeDamage, type DamageKind } from '../core/damage';
import { BASE_STATS, StatSheet } from '../core/stats';
import type { Actor, Owner } from '../entities/actors';
import { HEART } from '../entities/actors';
import { DASH_DAMAGE, DASH_MINING, dashTouches } from '../entities/dash';
import { nextCastSide, Player } from '../entities/player';
import { castOrigin } from '../entities/stance';
import { BLAST_ACTOR_DAMAGE, BOMB_FUSE } from '../game/bomb';
import { fireCompanion } from '../game/companion';
import { createBus, WEAPONS_KEEPING_SHOT, type GameBus, type IntentSpec, type WeaponId } from '../game/events';
import { Patience, patienceBurst } from '../game/patience';
import { Inventory } from '../items/inventory';
import { CUBE_HIT_SPEED, DEBRIS_SIZE } from '../physics/debris';
import { raycastVoxels } from '../physics/raycast';
import { unpackCharge } from '../physics/rapport-charge';
import { FreezeCrystalView } from '../render/freeze-crystal-view';
import { MissileView } from '../render/missile-view';
import { cloneApi } from './api';
import { Brain, type Act, type Senses } from './brain';
import type { CloneHost, CloneSelf, CloneSnapshot } from './host';
import { CloneInput } from './input';

export const CLONE_SOURCE = 'shadow';
export const CLONE_COLOR = pal('attack.red.base');
const BEAM_IMPACT = 3;
const BEAM_FOLLOW = 1.5;
const ASTRAY_SECONDS = 0.8;
const UP = new Vector3(0, 1, 0);

export class Clone {
  readonly bus: GameBus = createBus();
  readonly stats = new StatSheet();
  readonly player = new Player();
  readonly inventory: Inventory;
  readonly intents: Intents;
  readonly missiles = new Missiles();
  readonly brain: Brain;
  readonly rng;
  readonly acts = { shot: 0, stroke: 0, bomb: 0, missile: 0, dash: 0, jump: 0, throw: 0, kick: 0, pickup: 0, loot: 0, place: 0 };
  picked = { bomb: 0, key: 0 };
  disposed = false;
  private busy = false;
  private beamT = 0;
  private astrayT = 0;
  private readonly input = new CloneInput();
  private readonly weaponHost: WeaponHost;
  private readonly patience = new Patience();
  private readonly crystals = new FreezeCrystals();
  private readonly missileView: MissileView;
  private crystalView: FreezeCrystalView | null = null;
  private weapon: Weapon | null = null;
  private weaponId: WeaponId = 'intent';
  private act: Act | null = null;

  constructor(readonly self: CloneSelf, readonly host: CloneHost, snapshot: CloneSnapshot) {
    this.rng = host.rng;
    this.brain = new Brain(host.rng);
    const api = cloneApi(this);
    this.inventory = new Inventory(snapshot.catalog, SYNERGIES, this.stats, () => this.bus, () => api, (id, copy) => host.itemRng(id, copy), RETIRED_ITEM_BY_ID, id => snapshot.profile(id));
    for (const m of snapshot.mods) this.stats.add({ ...m });
    this.inventory.restore(snapshot.items, true);
    this.inventory.restoreMemory(snapshot.memory);
    const p = this.player;
    p.id = self.id;
    p.faction = 'projection';
    self.body.hw = p.body.hw;
    self.body.h = p.body.h;
    p.body = self.body;
    p.hand = snapshot.hand.filter(c => typeof c === 'number');
    p.bombs = snapshot.bombs;
    this.intents = new Intents(host.scene, this.intentHooks());
    this.missileView = new MissileView(host.scene);
    this.weaponHost = this.makeWeaponHost();
  }

  get points() { return Math.max(1, this.self.maxHp); }
  get life() { return Math.max(0, 1 - Math.abs(this.self.hp / this.points - 1)); }
  get bombPower() { return this.stats.get('bombDamage') / BASE_STATS.bombDamage; }

  update(dt: number, yieldTo: { x: number; z: number } | null = null) {
    if (this.disposed) return;
    this.busy = true;
    this.step(dt, yieldTo);
    this.busy = false;
    if (this.disposed) this.release();
  }

  private step(dt: number, yieldTo: { x: number; z: number } | null) {
    this.beamT = Math.max(0, this.beamT - dt);
    this.astrayT = this.host.astray() ? this.astrayT + dt : 0;
    if (this.astrayT >= ASTRAY_SECONDS) { this.astrayT = 0; this.host.comeBack(); }
    const p = this.player, h = this.host, b = p.body, stats = this.stats.all;
    this.sync();
    this.patience.tick(dt, this.inventory.has('kaizen'));
    p.airShield = stats.airShield >= 1;
    const senses = this.senses(dt), fight = this.brain.think(senses);
    const act = this.act = yieldTo ? this.brain.stroll(senses, yieldTo.x, yieldTo.z) : fight;
    p.yaw = act.yaw;
    p.pitch = act.pitch;
    this.input.read(act, p.yaw);
    const from = { x: b.x, y: b.y, z: b.z }, dashing = p.dashT > 0;
    p.update(dt, this.input, stats, h.solid, {
      jump: (velocity, air) => {
        const ev = this.bus.emit('jump', { velocity, air });
        if (ev.cancelled) return null;
        this.acts.jump++;
        if (air > 0) h.fx(b.x, b.y + 0.1, b.z, pal('cold.body'), 6, 1.5, 0.07);
        h.sound('jump');
        return ev.velocity;
      },
      land: (fallSpeed, x, y, z) => { this.bus.emit('land', { fallSpeed, cause: 'fall', x, y, z, acted: new Set() }); },
      bump: () => 0,
      dashBreak: (x, y, z) => this.dashBreak(x, y, z),
    }, h.medium(b, p.eyeHeight));
    if (p.dashStarted) {
      this.acts.dash++;
      h.sound('dash');
      h.fx(b.x, b.y + 0.9, b.z, pal('cold.body'), 14, 2.4, 0.06);
    }
    if (dashing || p.dashStarted) this.dashStrike(from);
    this.weapon?.update(dt);
    if (!this.weapon || WEAPONS_KEEPING_SHOT.has(this.weaponId)) this.fire();
    if (act.missile) this.launchMissile();
    if (act.bomb) this.placeBomb();
    if (act.toss) this.toss();
    if (act.cover) this.cover();
    if (!yieldTo) { this.touchCubes(); this.touchLoot(); }
    this.cubeStrikes();
    this.intents.update(dt);
    this.updateMissiles(dt);
    this.updateCrystals(dt);
    this.bus.flush();
    const tell = shadowTell(this.self.id);
    tell.ready = act.cast ? Math.max(0, p.fireCooldown) : 9;
  }

  open(kind: DamageKind, followsBeam = false): boolean {
    if (followsBeam) return this.beamT > 0;
    if (kind === 'suffocate' || kind === 'drown' || kind === 'toll') return true;
    return !(this.player.invulnT > 0) && !this.player.shielded;
  }

  take(amount: number, kind: DamageKind, source: string, owner: Owner): number {
    const ev = this.bus.emit('actorDamage', {
      target: this.self.id, targetKind: 'player', def: 'player', amount, kind, source, owner, knockback: 1, polarity: null, ally: false, befriend: false,
    });
    if (ev.cancelled || ev.amount <= 0) return 0;
    return this.bus.emit('playerDamage', { amount: ev.amount, kind, source, owner }).cancelled ? 0 : ev.amount;
  }

  struck(amount: number, harm: boolean, beam = false) {
    if (this.disposed) return;
    if (beam) this.beamT = BEAM_FOLLOW;
    this.player.invulnT = Math.max(this.player.invulnT, this.stats.get('invuln'));
    if (!harm) return;
    const b = this.self.body;
    this.bus.emit('playerHeartLoss', { amount, x: b.x, y: b.y + b.h / 2, z: b.z, polarity: 'negative' });
  }

  heal(amount: number) {
    if (amount <= 0 || this.self.hp >= this.points) return;
    if (this.bus.emit('heal', { amount, source: 'pickup' }).cancelled) return;
    this.self.hp = Math.min(this.points, this.self.hp + amount);
    const b = this.self.body;
    this.host.fx(b.x, b.y + 1.1, b.z, pal('attack.red.base'), 10, 1.4, 0.06);
    this.host.sound('heal');
  }

  hit(target: Actor, amount: number, kind: DamageKind, source: string, kx: number, kz: number): boolean {
    const ev = this.bus.emit('actorDamage', {
      target: target.id, targetKind: 'projection', def: target.def, amount, kind, source, owner: this.self.id, knockback: 3,
      polarity: kind === 'intent' || kind === 'beam' || kind === 'cut' ? 'negative' : null, ally: false, befriend: false,
    });
    return !ev.cancelled && ev.amount > 0 && this.host.hurt(target, ev.amount, kind, CLONE_SOURCE, kx, kz);
  }

  damageBlock(x: number, y: number, z: number, amount: number, kind: DamageKind, debris = true): boolean {
    const material = this.host.material(x, y, z), base = blockDamage(amount, mat(material));
    if (material === AIR || base <= 0) return false;
    const ev = this.bus.emit('blockDamage', { x, y, z, material, amount: base, kind, source: CLONE_SOURCE });
    if (ev.cancelled || ev.amount <= 0 || !this.host.damageBlock(x, y, z, amount * ev.amount / base, debris)) return false;
    this.bus.emit('blockBreak', { x, y, z, material, kind, source: CLONE_SOURCE, spawnDebris: debris });
    return true;
  }

  blasted(x: number, y: number, z: number, radius: number) {
    if (!this.disposed) this.bus.emit('bombBlast', { x, y, z, radius, polarity: 'negative', source: 'bomb', acted: new Set() });
  }

  freeze(seconds: number) { return this.player.freeze(seconds); }

  *carried(): Generator<{ material: number; x: number; y: number; z: number; yaw: number }> {
    const p = this.player, b = p.body, sin = Math.sin(p.yaw), cos = Math.cos(p.yaw), hands = p.hand.slice(-2);
    for (const [k, material] of hands.entries()) {
      const side = k === hands.length - 1 ? 0.3 : -0.3;
      if (typeof material === 'number') yield { material, x: b.x - sin * 0.42 + cos * side, y: b.y + b.h * 0.58, z: b.z - cos * 0.42 - sin * side, yaw: p.yaw };
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (!this.busy) this.release();
  }

  private release() {
    this.intents.dispose();
    this.weapon?.dispose();
    this.weapon = null;
    this.missiles.clear();
    this.missileView.dispose();
    this.crystalView?.clear();
  }

  private senses(dt: number): Senses {
    const p = this.player, b = p.body, h = this.host, stats = this.stats.all, d = h.debris();
    let foe: Actor | null = null, near = Infinity;
    for (const a of h.foes()) {
      const gap = Math.hypot(a.body.x - b.x, a.body.y - b.y, a.body.z - b.z) * (a.kind === 'player' ? 0.6 : 1);
      if (gap < near) { near = gap; foe = a; }
    }
    const cubes: { x: number; y: number; z: number }[] = [], bombs: Senses['bombs'][number][] = [];
    for (let i = 0; i < d.max; i++) {
      if (!d.isAlive(i)) continue;
      const k = i * 3, at = { x: d.pos[k], y: d.pos[k + 1], z: d.pos[k + 2] };
      if (d.isBomb(i)) bombs.push({ ...at, fuse: d.fuse[i], radius: h.bombRadius(i), kickable: d.cooldown[i] <= 0.25 });
      else if (d.isResting(i) && Math.abs(at.y - b.y) < 3 && Math.hypot(at.x - b.x, at.z - b.z) < 14) cubes.push(at);
    }
    const shot = this.castingStats(), me = foe as (Actor & { maxHp?: number; invulnT?: number }) | null;
    const full = me?.kind === 'player' ? this.foeFull(me) : me?.maxHp ?? 1;
    return {
      dt, threats: h.threats(), bombs, cubes, loot: h.loot(),
      me: {
        x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, eye: b.y + p.eyeHeight, h: b.h, onGround: b.onGround,
        life: this.life, safe: p.invulnT > 0, hand: p.hand.length, carry: Math.floor(stats.carry), bombs: p.bombs,
        airJumps: Math.max(0, Math.floor(stats.airJumps) - p.airStep), canDash: stats.dash >= 1 && p.dashCool <= 0 && p.dashT <= 0 && !(p.dashAirUsed && !b.onGround), canCrouch: stats.crouch >= 1,
      },
      foe: me && {
        x: me.body.x, y: me.body.y, z: me.body.z, vx: me.body.vx, vy: me.body.vy, vz: me.body.vz, h: me.body.h,
        life: Math.min(1, me.hp / Math.max(1, full)), safe: (me.invulnT ?? 0) > 0.25, still: Math.hypot(me.body.vx, me.body.vz) < 0.2,
      },
      arms: {
        weapon: this.weaponId, speed: 16 * shot.shotSpeed, flight: 0.5 * shot.range, gravity: 22 * shot.gravity,
        reach: this.weaponId === 'greatcut' ? Math.min(18, 9 * shot.size) : 16 * shot.shotSpeed * (0.5 * shot.range + 0.3),
        blade: Math.min(6, 2.5 * shot.size), charge: chargeTime(shot) * 1.25, throwing: 9 * stats.throw, missile: stats.missile >= 1, bombRadius: stats.bombRadius,
      },
      solid: h.solid, harm: h.harm,
      path: to => h.path(to),
      sees: (from, to) => {
        const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, l = Math.hypot(dx, dy, dz);
        return l < 0.1 || !raycastVoxels(h.solid, from.x, from.y, from.z, dx / l, dy / l, dz / l, l);
      },
    };
  }

  private most = 1;
  private foeFull(a: Actor) { return this.most = Math.max(this.most, a.hp); }

  private castingStats() {
    const stats = this.stats.all;
    if (!this.inventory.synergiesActive.some(s => s.id === HEARTH)) return stats;
    const b = this.self.body;
    return hearthCastingStats(stats, true, [0.1, b.h / 2, b.h].some(y => this.host.element(b.x, b.y + y, b.z) === 'fire'));
  }

  private sync() {
    if (this.inventory.weapon === this.weaponId) return;
    this.weapon?.dispose();
    this.weaponId = this.inventory.weapon;
    this.weapon = createWeapon(this.weaponId, this.host.scene, this.weaponHost);
  }

  private shot(): IntentSpec | null {
    const ev = this.bus.emit('fire', { intent: intentFromStats(this.castingStats(), 'negative') });
    if (ev.cancelled) return null;
    ev.intent.color = CLONE_COLOR;
    return ev.intent;
  }

  private fire() {
    const p = this.player;
    if (!this.act?.cast || p.fireCooldown > 0 || p.muteT > 0) return;
    const spec = this.shot();
    if (!spec) return;
    const cast = this.castingStats();
    p.fireCooldown = 1 / cast.fireRate;
    const dir = p.forward, right = new Vector3().crossVectors(dir, UP).normalize();
    const side = cast.twinCast >= 1 ? p.castSide : 1;
    const from = castOrigin(p.eye, right, side, dir), inherit = new Vector3(p.body.vx, 0, p.body.vz);
    if (this.patience.consume(this.inventory.has('kaizen'))) {
      const burst = patienceBurst(spec, cast.fireRate);
      for (let k = 0; k < burst.total; k++) {
        const aim = k === 0 ? dir : dir.clone().applyAxisAngle(UP, this.rng.range(-0.09, 0.09)).applyAxisAngle(right, this.rng.range(-0.035, 0.035));
        this.intents.fire({ ...burst.spec, tags: new Set(burst.spec.tags) }, from, aim, inherit);
      }
    } else this.intents.fire(spec, from, dir, inherit);
    if (this.inventory.synergiesActive.some(s => s.id === 'doublehelix')) this.intents.fireLifeHelix(spec, castOrigin(p.eye, right, 0, dir), dir, inherit, p.fireCooldown, p.eye);
    fireCompanion(this.inventory.companion, this.intents, spec, p.eye, dir, right);
    if (cast.twinCast >= 1) p.castSide = nextCastSide(side);
    this.acts.shot++;
    shadowTell(this.self.id).shots++;
    this.host.sound('shoot');
    this.host.notice({ x: from.x, y: from.y, z: from.z, vx: dir.x * spec.speed, vy: dir.y * spec.speed, vz: dir.z * spec.speed, gravity: 0, r: spec.radius, damage: spec.damage });
  }

  private foeAt(x: number, y: number, z: number, r: number): Actor | undefined {
    return this.host.foes().find(a => {
      const b = a.body;
      return Math.abs(x - b.x) < b.hw + r && Math.abs(z - b.z) < b.hw + r && y > b.y - r && y < b.y + b.h + r;
    });
  }

  private intentHooks(): IntentHooks {
    const h = this.host;
    const foe = (id: number) => h.foes().find(a => a.id === id);
    return {
      spectralPass: (x, y, z) => h.spectralPass(x, y, z),
      spectralBoundary: (x, y, z) => h.spectralBoundary(x, y, z),
      solid: (x, y, z) => h.solid(x, y, z),
      tier: (x, y, z) => mat(h.material(x, y, z)).tier,
      hitBlock: (hit, t) => this.damageBlock(hit.x, hit.y, hit.z, t.mining, 'intent'),
      debrisAt: (x, y, z, r) => this.cubeAt(x, y, z, r),
      hitDebris: (i, v, t) => {
        const k = t.knock * 6 / Math.max(1, v.length());
        h.hitCube(i, v.x * k, v.y * k + 1, v.z * k, () => this.charges(i));
      },
      enemyAt: (x, y, z, r) => this.foeAt(x, y, z, r)?.id ?? -1,
      hitEnemy: (id, v, t, at) => {
        const a = foe(id);
        if (!a || (at && h.reflects(a, at.x, at.y, at.z))) return;
        const l = Math.hypot(v.x, v.z) || 1;
        this.hit(a, t.damage, 'intent', 'intent', v.x / l, v.z / l);
      },
      enemyCenter: (id, out) => {
        const b = foe(id)?.body;
        return b && out.set(b.x, b.y + b.h / 2, b.z);
      },
      splash: (p, color, big) => h.fx(p.x, p.y, p.z, color, big ? 12 : 6, big ? 3 : 2, 0.06),
      elementAt: (x, y, z) => h.element(x, y, z),
      entered: (intent, x, y, z, element) => { this.bus.emit('intentElement', { intent, x, y, z, element }); },
      hit: (kind, target, p, n, v, intent, block) => {
        this.bus.emit('intentHit', { kind, target, x: p.x, y: p.y, z: p.z, nx: n.x, ny: n.y, nz: n.z, vx: v.x, vy: v.y, vz: v.z, intent, block });
      },
      nearestBlock: (p, r) => this.nearestBlock(p, r),
      nearestEnemy: (p, r) => {
        let best: Vector3 | null = null, near = r;
        for (const a of h.foes()) {
          const at = new Vector3(a.body.x, a.body.y + a.body.h / 2, a.body.z), d = at.distanceTo(p);
          if (d < near) { near = d; best = at; }
        }
        return best;
      },
      bounced: b => { this.bus.emit('intentBounce', b); },
    };
  }

  private nearestBlock(p: Vector3, r: number): Vector3 | null {
    let best: Vector3 | null = null, near = Infinity;
    for (let x = Math.floor(p.x - r); x <= p.x + r; x++) for (let y = Math.floor(p.y - r); y <= p.y + r; y++) for (let z = Math.floor(p.z - r); z <= p.z + r; z++) {
      if (!this.host.solid(x, y, z)) continue;
      const at = new Vector3(x + 0.5, y + 0.5, z + 0.5), d = at.distanceToSquared(p);
      if (d < near) { near = d; best = at; }
    }
    return best;
  }

  private charges(cube: number): boolean {
    return this.bus.emit('looseCubeHit', { cube, material: this.host.debris().material[cube], chargeInstead: false }).chargeInstead;
  }

  private makeWeaponHost(): WeaponHost {
    const p = this.player, h = this.host;
    let polarity: 'negative' = 'negative', intent: IntentSpec | null = null, pieces = 0;
    const touched = new Set<number>();
    return {
      hostile: true,
      spectralPass: (x, y, z) => h.spectralPass(x, y, z),
      spectralBoundary: (x, y, z) => h.spectralBoundary(x, y, z),
      stats: () => this.stats.all,
      beamStats: () => this.castingStats(),
      eye: () => p.eye,
      forward: () => p.forward,
      casting: () => !!this.act?.cast && p.muteT <= 0 && p.heldT <= 0,
      shot: () => {
        const spec = this.shot();
        if (spec?.resonance) spec.damage *= 1 + spec.resonance * this.intents.count;
        return spec;
      },
      patienceBeam: () => this.patience.consume(this.inventory.has('kaizen')),
      strike: (weapon, damage, mining, reach, shot) => {
        const ev = this.bus.emit('strike', { weapon, damage, mining, reach, color: CLONE_COLOR, tags: new Set(), polarity });
        if (ev.cancelled) return null;
        const base = shot ?? { ...intentFromStats(this.stats.all, polarity), color: CLONE_COLOR };
        intent = { ...base, damage: ev.damage, mining: ev.mining, tags: new Set([...base.tags, ...ev.tags]) };
        touched.clear();
        pieces = 12;
        this.acts.stroke++;
        const tell = shadowTell(this.self.id);
        tell.strokes++;
        tell.lead = 0;
        return { damage: ev.damage, mining: ev.mining, reach: ev.reach, tags: ev.tags, polarity };
      },
      nearestBlock: (x, y, z, r) => this.nearestBlock(new Vector3(x, y, z), r),
      solid: (x, y, z) => h.solid(x, y, z),
      tier: (x, y, z) => mat(h.material(x, y, z)).tier,
      breakable: (x, y, z) => { const id = h.material(x, y, z); return id !== AIR && Number.isFinite(mat(id).hp); },
      cut: (x, y, z) => { this.damageBlock(x, y, z, 1e6, 'cut', pieces-- > 0); },
      burn: (x, y, z, amount) => this.damageBlock(x, y, z, amount, 'beam'),
      answer: () => {},
      targets: () => h.foes().map(a => ({ id: a.id, x: a.body.x, y: a.body.y, z: a.body.z, hw: a.body.hw, h: a.body.h })),
      hit: (id, damage, kx, kz, source, beam) => {
        const a = h.foes().find(f => f.id === id);
        if (!a) return;
        const first = !touched.has(id);
        touched.add(id);
        this.hit(a, source === 'beam' && first ? damage * BEAM_IMPACT : damage, source === 'beam' ? 'beam' : 'cut', source, kx, kz);
        const spec = beam ?? intent;
        if (first && source !== 'blade' && spec) this.bus.emit('intentHit', {
          kind: 'actor', target: id, x: a.body.x, y: a.body.y + a.body.h / 2, z: a.body.z, nx: 0, ny: 0, nz: 0, vx: kx, vy: 0, vz: kz, intent: spec,
        });
      },
      bounced: e => { this.bus.emit('intentBounce', e); },
      beamBlockHit: (hit, at, dir, spec) => {
        this.bus.emit('intentHit', { kind: 'block', target: -1, x: at.x, y: at.y, z: at.z, nx: hit.nx, ny: hit.ny, nz: hit.nz, vx: dir.x * spec.speed, vy: dir.y * spec.speed, vz: dir.z * spec.speed, intent: spec, block: { x: hit.x, y: hit.y, z: hit.z } });
      },
      clearProjectiles: inside => h.clearShots(inside),
      clearCubes: inside => this.cutCubes(inside),
      sliceCubes: inside => this.cutCubes(inside),
      touchCubes: () => {},
      particles: (x, y, z, color, n, speed, size) => h.fx(x, y, z, color, n, speed, size),
      shake: () => {},
      swingHands: () => {},
      chargeHands: k => { if (k > 0) shadowTell(this.self.id).ready = 1 - k; },
      sound: name => h.sound(name),
    };
  }

  private cutCubes(inside: (x: number, y: number, z: number) => boolean) {
    const d = this.host.debris();
    for (let i = 0; i < d.max; i++) {
      const k = i * 3;
      if (!d.isAlive(i) || !inside(d.pos[k], d.pos[k + 1], d.pos[k + 2])) continue;
      if (d.isBomb(i)) { d.fuse[i] = Math.min(d.fuse[i], 0.05); continue; }
      this.host.fx(d.pos[k], d.pos[k + 1], d.pos[k + 2], mat(d.material[i]).colors[0], 8, 3, 0.08);
      d.remove(i);
    }
  }

  private cubeAt(x: number, y: number, z: number, r: number): number {
    const d = this.host.debris(), reach = DEBRIS_SIZE / 2 + r;
    for (let i = 0; i < d.max; i++) {
      const k = i * 3;
      if (d.isAlive(i) && Math.abs(d.pos[k] - x) < reach && Math.abs(d.pos[k + 1] - y) < reach && Math.abs(d.pos[k + 2] - z) < reach) return i;
    }
    return -1;
  }

  private dashStrike(from: { x: number; y: number; z: number }) {
    const p = this.player, b = p.body;
    for (const a of this.host.foes()) {
      if (p.dashHits.has(a.id) || !dashTouches(from, b, a.body)) continue;
      p.dashHits.add(a.id);
      const dx = a.body.x - b.x, dz = a.body.z - b.z, l = Math.hypot(dx, dz) || 1;
      this.hit(a, DASH_DAMAGE, 'melee', 'irimi', dx / l, dz / l);
    }
  }

  private dashBreak(x: number, y: number, z: number): boolean {
    const m = mat(this.host.material(x, y, z));
    return blockDamage(DASH_MINING, m) >= m.hp && this.damageBlock(x, y, z, DASH_MINING, 'melee');
  }

  private placeBomb() {
    const p = this.player, b = p.body;
    if (p.bombs <= 0) return;
    const ev = this.bus.emit('bombPlace', { fuse: BOMB_FUSE });
    if (ev.cancelled) return;
    p.bombs--;
    this.acts.bomb++;
    shadowTell(this.self.id).bombs++;
    const f = p.forward, l = Math.hypot(f.x, f.z) || 1;
    this.host.lightBomb(b.x + f.x / l * 0.6, b.y + 0.5, b.z + f.z / l * 0.6, b.vx * 0.5, b.vz * 0.5, ev.fuse,
      { radius: this.stats.get('bombRadius'), blocks: this.stats.get('bombDamage'), damage: BLAST_ACTOR_DAMAGE });
    this.host.sound('fuse');
  }

  private launchMissile() {
    const p = this.player, eye = p.eye, dir = p.forward;
    if (p.bombs <= 0 || muzzleBlocked(this.host.solid, eye.x, eye.y, eye.z, dir.x, dir.y, dir.z)) return;
    const ev = this.bus.emit('missileLaunch', { speed: MISSILE_SPEED, range: MISSILE_RANGE, polarity: 'negative' });
    if (ev.cancelled) return;
    p.bombs--;
    this.acts.missile++;
    shadowTell(this.self.id).missiles++;
    const from = eye.addScaledVector(dir, 0.4);
    this.missiles.launch(from.x, from.y - 0.15, from.z, dir.x, dir.y, dir.z, 'negative', ev.speed, ev.range);
    this.host.sound('launch');
  }

  private updateMissiles(dt: number) {
    const h = this.host;
    if (this.missiles.list.length) {
      const d = h.debris();
      const ends = this.missiles.update(dt, {
        solid: h.solid,
        meets: (x, y, z) => { const i = this.cubeAt(x, y, z, 0.2); return !!this.foeAt(x, y, z, 0.2) || (i >= 0 && d.isBomb(i)); },
      });
      for (const m of this.missiles.list) h.fx(m.x - m.dx * 0.3, m.y - m.dy * 0.3, m.z - m.dz * 0.3, CLONE_COLOR, 2, 0.6, 0.06);
      for (const e of ends) h.explode(e.x, e.y, e.z, this.stats.get('bombRadius'), this.stats.get('bombDamage'), BLAST_ACTOR_DAMAGE);
    }
    this.missileView.update(this.missiles.list);
  }

  private updateCrystals(dt: number) {
    const on = this.stats.get('freezeSphere') >= 1;
    if (!on && !this.crystalView) return;
    this.crystalView ??= new FreezeCrystalView(this.host.scene);
    const b = this.self.body, from = { x: b.x, y: b.y + b.h * 0.83, z: b.z };
    const blocked = (p: CrystalPoint, q: CrystalPoint) => {
      const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, l = Math.hypot(dx, dy, dz);
      return l > 0 && !!raycastVoxels(this.host.solid, p.x, p.y, p.z, dx / l, dy / l, dz / l, l);
    };
    const targets = this.host.foes().map(a => ({ id: a.id, x: a.body.x, y: a.body.y + a.body.h / 2, z: a.body.z, hw: a.body.hw, h: a.body.h }));
    this.crystals.update(dt, on, this, from, targets, blocked, id => this.host.freeze(id, CRYSTAL_FREEZE));
    this.crystalView.update(this.crystals.poses(from), this.host.time());
  }

  private toss() {
    const p = this.player, d = this.host.debris(), dir = p.forward, e = p.eye.addScaledVector(dir, 0.7);
    const material = p.top;
    if (!material || this.host.solid(Math.floor(e.x), Math.floor(e.y), Math.floor(e.z))) return;
    const cube = d.spawn(material, e.x, e.y, e.z);
    const ev = this.bus.emit('throw', { cube, material, speed: 9 * this.stats.get('throw'), lift: 2, tags: new Set(), polarity: 'negative' });
    if (ev.cancelled) { d.remove(cube); return; }
    d.launch(cube, dir.x * ev.speed + p.body.vx, dir.y * ev.speed + ev.lift, dir.z * ev.speed + p.body.vz);
    d.thrown[cube] = 1;
    d.handThrown[cube] = 1;
    d.owner.set(cube, this.self.id);
    const charge = p.chargeAt(p.activeIndex);
    if (charge) {
      d.setRapportCharge(cube, unpackCharge(charge).level, 'negative');
      d.armRapport(cube);
    }
    d.tags[cube] = ev.tags.size ? ev.tags : null;
    d.cooldown[cube] = 0.6;
    p.takeActive();
    this.bus.emit('drop', { material, how: 'throw' });
    this.acts.throw++;
    this.host.sound('kick');
  }

  private cover() {
    const p = this.player, b = p.body, f = p.forward, l = Math.hypot(f.x, f.z) || 1, material = p.top;
    const x = Math.floor(b.x + f.x / l * 1.5), y = Math.floor(b.y + 0.01), z = Math.floor(b.z + f.z / l * 1.5);
    if (!material || !this.host.solid(x, y - 1, z) || this.host.solid(x, y, z)) return;
    const ev = this.bus.emit('blockPlace', { x, y, z, material });
    if (ev.cancelled || !this.host.placeBlock(x, y, z, ev.material)) return;
    p.takeActive();
    this.acts.place++;
    this.bus.emit('drop', { material, how: 'place' });
    this.host.sound('place');
  }

  private touchCubes() {
    const p = this.player, b = p.body, d = this.host.debris(), id = this.self.id, carry = Math.floor(this.stats.get('carry'));
    for (let i = 0; i < d.max; i++) {
      if (!d.isAlive(i) || d.cooldown[i] > 0) continue;
      const k = i * 3, dx = d.pos[k] - b.x, dz = d.pos[k + 2] - b.z, cy = d.pos[k + 1], flat = Math.hypot(dx, dz);
      if (flat > b.hw + DEBRIS_SIZE / 2 + 0.35 || cy < b.y - 0.6 || cy > b.y + b.h) continue;
      if (d.owner.get(i) !== id && !d.isResting(i) && Math.hypot(d.vel[k], d.vel[k + 1], d.vel[k + 2]) >= CUBE_HIT_SPEED) continue;
      const bomb = d.isBomb(i), material = d.material[i];
      if (bomb && this.brain.goal !== 'punt') continue;
      const ev = this.bus.emit('touchCube', { cube: i, material, held: p.hand.length, carry, bomb, action: !bomb && p.hand.length < carry ? 'pickup' : 'kick' });
      if (ev.cancelled || ev.action === 'ignore') continue;
      if (ev.action === 'pickup' && !bomb) {
        p.gain(material, d.carriedCharge(i));
        d.remove(i);
        this.acts.pickup++;
        this.host.sound('pickup');
        continue;
      }
      const speed = Math.hypot(b.vx, b.vz), f = p.forward, fl = Math.hypot(f.x, f.z) || 1;
      const kick = this.bus.emit('kick', { cube: i, material, speed: (4.5 + speed * 1.3) * this.stats.get('kick'), lift: 3.2, tags: new Set(d.tags[i] ?? []), polarity: 'negative' });
      if (kick.cancelled) continue;
      const nx = (flat > 0.01 ? dx / flat : 0) * 0.35 + f.x / fl * 0.65, nz = (flat > 0.01 ? dz / flat : 0) * 0.35 + f.z / fl * 0.65, nl = Math.hypot(nx, nz) || 1;
      d.launch(i, nx / nl * kick.speed, kick.lift, nz / nl * kick.speed);
      d.thrown[i] = 0;
      d.handThrown[i] = 0;
      d.kicked[i] = 1;
      d.owner.set(i, id);
      d.armRapport(i);
      d.tags[i] = kick.tags.size ? kick.tags : null;
      d.cooldown[i] = 0.45;
      this.acts.kick++;
      this.host.sound('kick');
    }
  }

  private touchLoot() {
    const b = this.self.body;
    for (const l of this.host.loot()) {
      if (Math.hypot(l.x - b.x, l.z - b.z) > 0.8 || Math.abs(b.y - l.y) > 1.2) continue;
      if (l.kind === 'heart' && this.self.hp >= this.points) continue;
      if (this.bus.emit('pickupCollect', { kind: l.kind, amount: 1 }).cancelled) continue;
      l.take();
      this.acts.loot++;
      if (l.kind === 'heart') { this.heal(HEART); continue; }
      this.picked[l.kind]++;
      if (l.kind === 'bomb') this.player.bombs++; else this.player.keys++;
      this.host.sound('pickup');
    }
  }

  private cubeStrikes() {
    const d = this.host.debris(), id = this.self.id;
    for (const [i, owner] of [...d.owner]) {
      if (owner !== id || d.isBomb(i)) continue;
      if (d.isResting(i)) { d.owner.delete(i); continue; }
      const k = i * 3, vx = d.vel[k], vy = d.vel[k + 1], vz = d.vel[k + 2], speed = Math.hypot(vx, vy, vz);
      if (speed < CUBE_HIT_SPEED) continue;
      const a = this.foeAt(d.pos[k], d.pos[k + 1], d.pos[k + 2], DEBRIS_SIZE / 2);
      if (!a) continue;
      const nx = a.body.x - d.pos[k], ny = a.body.y + a.body.h / 2 - d.pos[k + 1], nz = a.body.z - d.pos[k + 2];
      const impact = (vx * nx + vy * ny + vz * nz) / (Math.hypot(nx, ny, nz) || 1);
      if (impact < CUBE_HIT_SPEED) continue;
      const l = Math.hypot(vx, vz) || 1, hit = this.hit(a, cubeDamage(d.material[i], speed), 'kick', 'cube', vx / l, vz / l);
      if (hit && d.thrown[i]) this.host.shove(a.id, vx, vz, 5);
      const at = [d.pos[k], d.pos[k + 1], d.pos[k + 2]] as const, material = d.material[i];
      if (d.rapportCanDetonate(i, speed, impact)) {
        d.remove(i);
        this.host.explode(...at, this.stats.get('bombRadius'), this.stats.get('bombDamage'), BLAST_ACTOR_DAMAGE);
        continue;
      }
      d.launch(i, -vx * 0.25, Math.abs(vy) * 0.3 + 1.5, -vz * 0.25);
      d.owner.delete(i);
      this.host.fx(...at, mat(material).colors[0], 8, 2.5, 0.07);
      this.host.sound('kick');
    }
  }
}
