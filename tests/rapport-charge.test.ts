import { beforeAll, describe, expect, it, vi } from 'vitest';
import { BlastQueue } from '../src/combat/blasts';
import { AIR, MAT } from '../src/content/materials';
import rapport from '../src/content/items/rapport';
import { cubeDamage } from '../src/core/damage';
import { Player } from '../src/entities/player';
import { createBus } from '../src/game/events';
import { DebrisSystem } from '../src/physics/debris';
import { RAPPORT_PULSE_PERIOD, rapportFlight } from '../src/physics/rapport-charge';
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
    player, debris, bus, blasts: new BlastQueue(),
    stats: { get: (name: string) => name === 'bombRadius' ? 3.25 : name === 'bombDamage' ? 75 : 1 },
    particles: { burst: vi.fn() }, world: { get: () => AIR },
    actors: { all: () => [] }, bombCause: new Map(), hud: { shake: vi.fn() },
    wormBlast: vi.fn(), damageBlock: vi.fn(), blastDoors: vi.fn(), damageActor: vi.fn(),
    router: { blast: vi.fn() },
  });
  return g;
}

const neg = (g: Record<string, any>, i: number) => g.hitCube(i, 2, 1, 0, 'negative');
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

    const charged = g.debris.spawn(MAT.stone, 2, 2, 2);
    neg(g, charged);
    g.mendCube = vi.fn();
    g.hitCube(charged, 0, 0, 0, 'positive');
    expect(g.mendCube).toHaveBeenCalledExactlyOnceWith(charged, 0, 0, 0);
    expect(g.debris.rapportLevel(charged)).toBe(1);
    expect(g.blasts.pending).toBe(0);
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
    neg(g, i);
    expect(g.player.bombs).toBe(ammo);
    expect(g.debris.isAlive(i)).toBe(false);
    expect(g.debris.rapportLevel(i)).toBe(0);
    expect(g.blasts.pending).toBe(1);
    g.blasts.run((blast: any) => g.blast(blast));
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ radius: 3.25, source: 'bomb', polarity: 'negative' });
    expect(g.damageBlock).toHaveBeenCalledWith(0, 2, 0, 75, 'explosion', 'explosion:bomb');
    expect(g.damageActor).toHaveBeenCalled();
    expect(g.debris.fuse[nearby]).toBeCloseTo(0.12);
  });

  it('keeps a twice-charged cube in the Ego cave instead of trying to detonate a forbidden bomb', () => {
    const g = rig(), i = g.debris.spawn(MAT.stone, 0, 2, 0);
    g.egoBlocks = {};
    for (let n = 0; n < 3; n++) neg(g, i);
    expect(g.debris.rapportLevel(i)).toBe(2);
    expect(g.debris.isAlive(i)).toBe(true);
    expect(g.blasts.pending).toBe(0);
  });

  it('uses the canonical damage, exact 2/4-block radii, throttle and only exposed hostile projections while moving', () => {
    const g = rig(), d = g.debris, i = d.spawn(MAT.obsidian, 0, 2, 0);
    const on2 = actor(2), over2 = actor(2.001), on4 = actor(4), over4 = actor(4.001), ally = actor(1, 'self');
    const hidden = { ...actor(1), hidden: true };
    g.actors.all = () => [on2, over2, on4, over4, ally, hidden];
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
    d.vel[i * 3] = 0;
    g.tickRapportCubes(RAPPORT_PULSE_PERIOD);
    expect(g.damageActor).not.toHaveBeenCalled();
    d.state[i] = 2; // real DebrisSystem resting state
    g.tickRapportCubes(0.016);
    expect(d.rapportLevel(i)).toBe(0);
    expect(rapportFlight(1, MAT.stone, 6).damage).toBeLessThan(rapportFlight(1, MAT.stone, 9).damage);
    expect(rapportFlight(1, MAT.stone, 9).damage).toBeLessThan(standard);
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
    expect(parseRunSnapshot(snapshot)?.player.handCharges).toEqual([2, 0]);
    const resumed = new Player();
    resumed.hand = [...p.hand];
    resumed.restoreHandCharges(parseRunSnapshot(snapshot)?.player.handCharges);
    expect(resumed.chargeAt(0)).toBe(2);
    resumed.removeAt(0);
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
