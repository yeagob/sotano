import { beforeAll, describe, expect, it, vi } from 'vitest';
import { BlastQueue } from '../src/combat/blasts';
import { AIR, MAT } from '../src/content/materials';
import rapport from '../src/content/items/rapport';
import { cubeDamage } from '../src/core/damage';
import { Player } from '../src/entities/player';
import { createBus } from '../src/game/events';
import { DEBRIS_SIZE, DebrisSystem } from '../src/physics/debris';
import { RAPPORT_PULSE_PERIOD, rapportFlight, rapportScale } from '../src/physics/rapport-charge';
import { parseRunSnapshot } from '../src/save/run-snapshot-parse';
import { sampleSnapshot } from './helpers/run-snapshot';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, setWorldTimeScale: () => {}, spatial: silent, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try { ({ Game } = await import('../src/game/game')); } finally { vi.unstubAllGlobals(); }
}, 60_000);

function rig(held = true) {
  const bus = createBus();
  if (held) {
    // Bind the real item hook to the real game bus; the hook does not read the injected API.
    const charge = rapport.hooks!.find(h => h.event === 'looseCubeHit')!;
    bus.on('looseCubeHit', { source: 'rapport', priority: charge.priority ?? 0, fn: e => charge.fn(e, {} as never) });
  }
  const player = new Player();
  const debris = new DebrisSystem(12, (_x, y) => y < 0, () => {});
  const g: Record<string, any> = Object.assign(Object.create(Game.prototype), {
    player, debris, bus, inventory: { has: (id: string) => held && id === 'rapport' }, blasts: new BlastQueue(),
    stats: { get: (name: string) => name === 'bombRadius' ? 3.25 : name === 'bombDamage' ? 75 : 1 },
    particles: { burst: vi.fn() }, world: { get: () => AIR },
    actors: { all: () => [] }, bombCause: new Map(), hud: { shake: vi.fn() },
    wormBlast: vi.fn(), damageBlock: vi.fn(), blastDoors: vi.fn(), damageActor: vi.fn(),
    router: { blast: vi.fn() },
  });
  debris.onRapportBlast = i => g.detonateRapportCube(i);
  return g;
}

const neg = (g: Record<string, any>, i: number) => g.hitCube(i, 2, 1, 0, 'negative');
const pos = (g: Record<string, any>, i: number) => g.hitCube(i, 2, 1, 0, 'positive');
const crash = (g: Record<string, any>, i: number, speed = 12, launched = true) => {
  const d = g.debris;
  d.pos[i * 3 + 1] = 0.5;
  d.launch(i, 0, -speed, 0);
  if (launched) d.armRapport(i);
  d.update(1 / 60);
};
const actor = (x: number, faction = 'projection') => ({
  kind: 'projection', faction, alive: true, spawning: 0, tags: new Set<string>(),
  body: { x, y: 1, z: 0, h: 2 },
});

describe('Rapport loose-cube electrical charge', () => {
  it('uses the original shatter, push and placement routes for baseline, bombs, specials and positive hits', () => {
    const no = rig(false), normal = no.debris.spawn(MAT.stone, 0, 2, 0);
    neg(no, normal);
    expect(no.debris.isAlive(normal)).toBe(false);

    const g = rig(), bomb = g.debris.spawn(MAT.bomb, 0, 2, 0);
    g.debris.fuse[bomb] = 8;
    neg(g, bomb);
    expect(g.debris.isAlive(bomb)).toBe(true);
    expect(g.debris.rapportLevel(bomb)).toBe(0);
    expect(g.debris.vel[bomb * 3]).toBe(2);

    const special = g.debris.spawn(MAT.frame, 0, 2, 0);
    neg(g, special);
    expect(g.debris.isAlive(special)).toBe(false);

    const ordinary = no.debris.spawn(MAT.stone, 2, 2, 2);
    no.mendCube = vi.fn();
    no.hitCube(ordinary, 0, 0, 0, 'positive');
    expect(no.mendCube).toHaveBeenCalledExactlyOnceWith(ordinary, 0, 0, 0);
    const tagged = g.debris.spawn(MAT.stone, 2, 2, 2);
    g.debris.tags[tagged] = new Set(['volatile']);
    g.mendCube = vi.fn();
    pos(g, tagged);
    expect(g.mendCube).toHaveBeenCalledOnce();
    expect(g.debris.rapportLevel(tagged)).toBe(0);
  });

  it('charges on the first four hits even with mixed polarity; the fifth uses its own polarity', () => {
    const g = rig(), i = g.debris.spawn(MAT.stone, 0, 2, 0);
    g.loveBlast = vi.fn();
    neg(g, i); neg(g, i);
    const dark = g.particles.burst.mock.calls[0][3];
    pos(g, i);
    expect(g.debris.carriedCharge(i)).toBe(-3);
    expect(g.particles.burst.mock.calls.at(-1)[3]).not.toBe(dark);
    neg(g, i);
    expect(g.debris.carriedCharge(i)).toBe(4);
    expect(g.debris.isAlive(i)).toBe(true);
    g.solid = () => false;
    pos(g, i);
    expect(g.debris.carriedCharge(i)).toBe(0);
    expect(g.debris.isAlive(i)).toBe(true);
    expect(g.loveBlast).not.toHaveBeenCalled();
    const j = g.debris.spawn(MAT.stone, 0, 3, 0);
    for (let n = 0; n < 4; n++) pos(g, j);
    expect(g.debris.carriedCharge(j)).toBe(-4);
    neg(g, j);
    expect(g.debris.isAlive(j)).toBe(false);
    expect(g.blasts.pending).toBe(0);
    expect(g.loveBlast).not.toHaveBeenCalled();
  });

  it('pulses at identical strength towards hostiles and hurt allies, never towards healthy/hidden/out-of-range targets or loose cubes', () => {
    const g = rig(), d = g.debris, i = d.spawn(MAT.stone, 0, 2, 0);
    const make = (id: number, x: number, faction: string, hp: number) => ({
      ...actor(x, faction), id, hp, maxHp: 10, spec: { kind: 'projection' }, scale: 1,
    });
    const hostile = make(1, 3.9, 'projection', 10), hurt = make(2, 1, 'self', 2);
    const healthy = make(3, 1, 'self', 10), far = make(4, 4.01, 'projection', 10);
    const hidden = { ...make(5, 1, 'projection', 10), hidden: true };
    const targets = [hostile, hurt, healthy, far, hidden];
    g.actors.all = () => targets;
    g.enemies = { get: (id: number) => targets.find(e => e.id === id), revealBar: vi.fn() };
    g.router.owns = () => false;
    g.insightBolt = vi.fn();
    const neighbor = d.spawn(MAT.stone, 1, 2, 0);
    pos(g, i); pos(g, i);
    g.polarity = 'negative';
    d.launch(i, 9, 0, 0);
    d.armRapport(i);
    g.tickRapportCubes(0.016);
    const dose = 2 * cubeDamage(MAT.stone, 9);
    expect(g.damageActor).toHaveBeenCalledExactlyOnceWith(hostile, dose, 'item', 'rapport', g.player.id, 1, 0,
      { polarity: 'positive', warm: false, fromAlly: undefined });
    expect(hurt.hp).toBe(Math.min(10, 2 + dose / 2));
    expect(healthy.hp).toBe(10);
    expect(g.insightBolt).toHaveBeenCalledTimes(2);
    expect(d.rapportLevel(neighbor)).toBe(0);
    g.tickRapportCubes(0.01);
    expect(g.insightBolt).toHaveBeenCalledTimes(2);
  });

  it('keeps positive polarity through a real pickup, save/continue and hand throw after changing the player polarity', () => {
    const g = rig(), p = g.player, d = g.debris;
    const i = d.spawn(MAT.stone, p.body.x, p.body.y + 0.5, p.body.z);
    pos(g, i); pos(g, i); pos(g, i); pos(g, i);
    d.cooldown[i] = 0;
    g.touchDebris();
    const snapshot = sampleSnapshot();
    snapshot.player.hand = [...p.hand];
    Object.assign(snapshot.player, p.storeHandCharges());
    const loaded = parseRunSnapshot(snapshot);
    expect(loaded?.player.handCharges).toEqual([-4]);
    expect(loaded?.player.handChargeVersion).toBe(2);
    g.player = new Player();
    g.player.hand = [...loaded!.player.hand];
    g.player.restoreHandCharges(loaded!.player.handCharges);
    g.polarity = 'negative'; g.solid = () => false; g.hands = { placed: vi.fn() };
    g.throwTop();
    const [[slot, charge]] = d.rapport.entries();
    expect(charge).toMatchObject({ level: 4, polarity: 'positive', flying: true, blastArmed: true });
    expect(d.handThrown[slot]).toBe(1);
    expect(g.player.hand).toHaveLength(0);
  });

  it('has brighter second-stage feedback and a single full bomb, including block damage, chain and bomb event', () => {
    const g = rig(), i = g.debris.spawn(MAT.stone, 0.5, 2.5, 0.5);
    const nearby = g.debris.spawn(MAT.bomb, 1.5, 2.5, 0.5);
    g.debris.fuse[nearby] = 8;
    g.actors.all = () => [g.player];
    const events: any[] = [];
    g.bus.on('bombBlast', { source: 'test', priority: 200, fn: (e: any) => events.push(e) });
    neg(g, i);
    expect(g.debris.rapportLevel(i)).toBe(1);
    expect(g.particles.burst.mock.calls[0][4]).toBe(5);
    neg(g, i);
    expect(g.debris.rapportLevel(i)).toBe(2);
    expect(g.particles.burst.mock.calls[1][4]).toBe(11);
    expect(g.blasts.pending).toBe(0);
    const ammo = g.player.bombs;
    neg(g, i);
    expect(g.particles.burst.mock.calls[3][4]).toBe(14);
    neg(g, i);
    expect(g.particles.burst.mock.calls[5][4]).toBe(17);
    crash(g, i);
    expect(g.player.bombs).toBe(ammo);
    expect(g.debris.isAlive(i)).toBe(false);
    expect(g.debris.rapportLevel(i)).toBe(0);
    expect(g.blasts.pending).toBe(1);
    g.blasts.run((blast: any) => g.blast(blast));
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ radius: 3.25, source: 'bomb', polarity: 'negative' });
    expect(g.damageBlock).toHaveBeenCalledWith(0, 0, 0, expect.closeTo(75, -1), 'explosion', 'explosion:bomb');
    expect(g.damageActor).toHaveBeenCalled();
    expect(g.debris.fuse[nearby]).toBeCloseTo(0.12);
  });

  it('explodes only at full charge and only when it both moves and hits fast enough', () => {
    const g = rig(), d = g.debris;
    g.detonatePlayerBomb = vi.fn();
    const twice = d.spawn(MAT.stone, 0, 2, 0);
    neg(g, twice); neg(g, twice);
    crash(g, twice);
    expect(d.isAlive(twice)).toBe(true);
    neg(g, twice); neg(g, twice);
    crash(g, twice, 6);
    expect(d.isAlive(twice)).toBe(true);
    d.pos[twice * 3 + 1] = 0.37;
    d.launch(twice, 12, -2, 0);
    d.armRapport(twice);
    d.update(1 / 60);
    expect(d.isAlive(twice)).toBe(true);
    expect(g.detonatePlayerBomb).not.toHaveBeenCalled();
    crash(g, twice);
    expect(d.isAlive(twice)).toBe(false);
    expect(g.detonatePlayerBomb).toHaveBeenCalledOnce();
  });

  it('never detonates an unarmed fall, a slow kick, or a low normal-speed impact, but a normal throw or running kick works', () => {
    const g = rig(), d = g.debris;
    g.detonatePlayerBomb = vi.fn();
    const drop = d.spawn(MAT.stone, 0.5, 2.5, 0.5);
    d.setRapportCharge(drop, 4);
    for (let k = 0; k < 60; k++) d.update(1 / 60);
    expect(d.isAlive(drop)).toBe(true);
    expect(g.detonatePlayerBomb).not.toHaveBeenCalled();
    const fastFall = d.spawn(MAT.stone, 5.5, 8.5, 0.5);
    d.setRapportCharge(fastFall, 4);
    crash(g, fastFall, 14, false);
    expect(d.isAlive(fastFall)).toBe(true);
    expect(g.detonatePlayerBomb).not.toHaveBeenCalled();
    const wall = (x: number, y: number) => y < 0 || x >= 3;
    const pool = new DebrisSystem(12, wall, () => {});
    g.debris = pool;
    pool.onRapportBlast = i => g.detonateRapportCube(i);
    const shoot = (speed: number, lift: number) => {
      const i = pool.spawn(MAT.stone, 1.5, 1.5, 6.5 + pool.count * 3);
      pool.setRapportCharge(i, 4);
      pool.launch(i, speed, lift, 0);
      pool.armRapport(i);
      for (let n = 0; n < 30; n++) pool.update(1 / 60);
      return i;
    };
    const slow = shoot(4.5, 3.2);
    expect(pool.isAlive(slow)).toBe(true);
    expect(g.detonatePlayerBomb).not.toHaveBeenCalled();
    const thrown = shoot(9, 2);
    expect(pool.isAlive(thrown)).toBe(false);
    const runningKick = shoot(4.5 + 4.6 * 1.3, 3.2);
    expect(pool.isAlive(runningKick)).toBe(false);
    expect(g.detonatePlayerBomb).toHaveBeenCalledTimes(2);
  });

  it('retains the previous maximum ray power despite four charges', () => {
    expect(rapportFlight(4, MAT.stone, 9)).toEqual(rapportFlight(3, MAT.stone, 9));
  });

  it('explodes with its own polarity against a projection and against another loose cube', () => {
    const g = rig(), d = g.debris;
    g.loveBlast = vi.fn(); g.detonatePlayerBomb = vi.fn(); g.polarity = 'negative';
    const foe = { ...actor(0), hp: 10, maxHp: 10, body: { x: 0, y: 1, z: 0, h: 2, hw: 0.4, vx: 0, vz: 0 } };
    g.enemies = { list: [foe] };
    const love = d.spawn(MAT.stone, -0.6, 2, 0);
    for (let n = 0; n < 4; n++) pos(g, love);
    d.launch(love, 12, 0, 0);
    d.armRapport(love);
    g.cubeStrikes();
    expect(d.isAlive(love)).toBe(false);
    expect(g.loveBlast).toHaveBeenCalledOnce();
    expect(g.detonatePlayerBomb).not.toHaveBeenCalled();

    const still = d.spawn(MAT.stone, 5, DEBRIS_SIZE / 2, 5), cold = d.spawn(MAT.stone, 4, DEBRIS_SIZE / 2, 5);
    d.state[still] = 2;
    for (let n = 0; n < 4; n++) neg(g, cold);
    d.launch(cold, 14, 1, 0);
    d.kicked[cold] = 1;
    d.armRapport(cold);
    for (let n = 0; n < 4; n++) d.update(1 / 60);
    expect(d.isAlive(cold)).toBe(false);
    expect(g.detonatePlayerBomb).toHaveBeenCalledOnce();
  });

  it('pulses in size only at full charge', () => {
    expect(rapportScale(2, 0.25)).toBe(1);
    expect(rapportScale(3, 0.25)).toBe(1);
    expect(rapportScale(4, 0.25)).toBeCloseTo(1.15);
    expect(rapportScale(4, 0.75)).toBeCloseTo(0.85);
  });

  it('keeps a cube charged with love in the Ego cave, and detonates a negative one there', () => {
    const g = rig(), love = g.debris.spawn(MAT.stone, 0, 2, 0), cold = g.debris.spawn(MAT.stone, 5, 2, 0);
    g.egoBlocks = {};
    g.detonatePlayerBomb = vi.fn();
    for (let n = 0; n < 4; n++) { pos(g, love); neg(g, cold); }
    crash(g, love); crash(g, cold);
    expect(g.debris.rapportLevel(love)).toBe(4);
    expect(g.debris.isAlive(love)).toBe(true);
    expect(g.debris.isAlive(cold)).toBe(false);
    expect(g.detonatePlayerBomb).toHaveBeenCalledOnce();
  });

  it('uses the canonical damage, exact 2/4-block radii, throttle and only exposed hostile projections while moving', () => {
    const g = rig(), d = g.debris, i = d.spawn(MAT.obsidian, 0, 2, 0);
    const on2 = actor(2), over2 = actor(2.001), on4 = actor(4), over4 = actor(4.001), ally = actor(1, 'self');
    const hidden = { ...actor(1), hidden: true };
    g.actors.all = () => [on2, over2, on4, over4, ally, hidden];
    g.insightBolt = vi.fn();
    neg(g, i);
    d.launch(i, 9, 0, 0);
    g.tickRapportCubes(0.016); // moving, but not player-kicked/thrown
    expect(g.damageActor).not.toHaveBeenCalled();
    d.armRapport(i);
    g.tickRapportCubes(0.016);
    const standard = cubeDamage(MAT.obsidian, 9);
    expect(g.damageActor.mock.calls.map((c: any[]) => c.slice(0, 2))).toEqual([[on2, standard]]);
    neg(g, i);
    g.tickRapportCubes(0.016);
    expect(g.damageActor).toHaveBeenCalledTimes(1); // charge-up must not reset the pulse gate
    g.damageActor.mockClear();
    g.tickRapportCubes(RAPPORT_PULSE_PERIOD);
    expect(g.damageActor.mock.calls.map((c: any[]) => c.slice(0, 2))).toEqual([[on2, 2 * standard], [over2, 2 * standard], [on4, 2 * standard]]);
    g.damageActor.mockClear();
    expect(g.insightBolt.mock.calls.slice(-3).map((c: any[]) => c[3])).toEqual([on2.body, over2.body, on4.body]);
    d.vel[i * 3] = 0;
    g.tickRapportCubes(RAPPORT_PULSE_PERIOD);
    expect(g.damageActor).not.toHaveBeenCalled();
    d.state[i] = 2; // real DebrisSystem resting state
    g.tickRapportCubes(0.016);
    expect(d.rapportLevel(i)).toBe(0);
    expect(rapportFlight(1, MAT.stone, 6).damage).toBeLessThan(rapportFlight(1, MAT.stone, 9).damage);
    expect(rapportFlight(1, MAT.stone, 9).damage).toBeLessThan(standard);
  });

  it('migrates an old full charge in either polarity and keeps a new stage three distinct across serialisation', () => {
    const snap = sampleSnapshot();
    snap.player.hand = [MAT.stone, MAT.dirt, MAT.brick];
    snap.player.handCharges = [-3, 3, 2];
    const old = parseRunSnapshot(snap)!;
    expect(old.player.handCharges).toEqual([-4, 4, 2]);
    expect(old.player.handChargeVersion).toBe(2);
    expect(parseRunSnapshot(old)?.player.handCharges).toEqual([-4, 4, 2]);
    const current = sampleSnapshot();
    current.player.hand = [MAT.stone, MAT.dirt, MAT.brick];
    current.player.handCharges = [-3, 3, 4];
    current.player.handChargeVersion = 2;
    expect(parseRunSnapshot(current)?.player.handCharges).toEqual([-3, 3, 4]);
    delete current.player.handChargeVersion;
    expect(parseRunSnapshot(current)).toBeNull();
  });

  it('retains the right slot on pickup/selection and Continue, but clears it on use and slot recycling', () => {
    const g = rig(), p = g.player, d = g.debris;
    const i = d.spawn(MAT.stone, p.body.x, p.body.y + 0.5, p.body.z);
    neg(g, i); neg(g, i);
    d.cooldown[i] = 0;
    g.touchDebris();
    expect(d.isAlive(i)).toBe(false);
    expect(p.chargeAt(p.activeIndex)).toBe(2);
    p.gain(MAT.dirt);
    p.select(0);
    const snapshot = sampleSnapshot();
    snapshot.player.hand = [...p.hand];
    Object.assign(snapshot.player, p.storeHandCharges());
    expect(parseRunSnapshot(snapshot)?.player.handCharges).toEqual([0, 2]);
    const resumed = new Player();
    resumed.hand = [...p.hand];
    resumed.restoreHandCharges(parseRunSnapshot(snapshot)?.player.handCharges);
    expect(resumed.chargeAt(1)).toBe(2);
    resumed.removeAt(1);
    expect(resumed.chargeAt(0)).toBe(0);
    snapshot.player.handCharges = [2];
    expect(parseRunSnapshot(snapshot)).toBeNull();
    delete snapshot.player.handCharges;
    expect(parseRunSnapshot(snapshot)?.player.handCharges).toBeUndefined();

    const pool = new DebrisSystem(1, () => false, () => {});
    const old = pool.spawn(MAT.stone, 0, 2, 0);
    pool.setRapportCharge(old, 2);
    expect(pool.spawn(MAT.dirt, 0, 2, 0)).toBe(old);
    expect(pool.rapportLevel(old)).toBe(0);
  });
});
