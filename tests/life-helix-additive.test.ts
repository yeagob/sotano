import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Intents, intentFromStats, type IntentHooks } from '../src/combat/intents';
import { BASE_STATS, type Stats } from '../src/core/stats';
import { castOrigin } from '../src/entities/stance';
import { Patience } from '../src/game/patience';

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
});

type Flying = { spec: { damage: number; mining: number }; pos: THREE.Vector3; vel: THREE.Vector3; lifeHelix?: object };
const flying = (intents: Intents) => (intents as unknown as { list: Flying[] }).list;
const plain = (intents: Intents) => flying(intents).filter(t => !t.lifeHelix);
const helix = (intents: Intents) => flying(intents).filter(t => t.lifeHelix);
const snapshot = (list: Flying[]) => list.map(t => ({
  damage: t.spec.damage, mining: t.spec.mining, pos: t.pos.toArray(), vel: t.vel.toArray(),
}));

const forward = new THREE.Vector3(0, 0, 1);
const eye = new THREE.Vector3(0.5, 3.5, 0.5);

function field(extra: Partial<IntentHooks> = {}, max = 200) {
  return new Intents(new THREE.Scene(), {
    solid: () => false, hitBlock: () => false, tier: () => 0, debrisAt: () => -1, hitDebris() {}, enemyAt: () => -1,
    hitEnemy() {}, hit() {}, splash() {}, nearestBlock: () => null, nearestEnemy: () => null, ...extra,
  }, max);
}

const strong: Stats = { ...BASE_STATS, damage: 12, mining: 9, twinCast: 1, spiral: 1, triad: 1 };

function rig(active: boolean, options: { ego?: boolean; patience?: boolean; hooks?: Partial<IntentHooks> } = {}) {
  const intents = field(options.hooks);
  const patience = new Patience();
  if (options.patience) patience.tick(5, true);
  const game = Object.assign(Object.create(Game.prototype), {
    stats: { all: strong, get: (key: keyof Stats) => strong[key] },
    inventory: { synergiesActive: active ? [{ id: 'doublehelix' }] : [], has: (id: string) => id === 'kaizen' && !!options.patience },
    bus: { emit: (_name: string, event: { intent: { volley: number } }) => { event.intent.volley = 3; return { ...event, cancelled: false }; } },
    input: { device: 'keyboard', held: () => true },
    hands: { holding: false, fire: vi.fn() },
    player: { eye, forward, castSide: 1, fireCooldown: 0, muteT: 0, body: { x: 0.5, z: 0.5, vx: 0, vz: 0 } },
    enemies: { mirror() {} },
    rng: { fork: () => ({ range: () => 0.01 }) },
    escortOrigin: () => undefined,
    withEgoBlocks: (fn: () => unknown) => fn(),
    polarity: 'negative', simFrame: 0, patience, intents, egoIntents: intents,
  });
  if (options.ego) game.castEgo(); else game.fire();
  return { game, intents, patience };
}

describe('Hélice de vida only adds', () => {
  it.each([
    ['a cast', {}],
    ['a Patience burst', { patience: true }],
    ['a cast in the Ego cave', { ego: true }],
  ])('keeps every shot of %s, from the same hand, and adds the two strands', (_name, options) => {
    const before = rig(false, options), after = rig(true, options);
    expect(plain(before.intents).length).toBeGreaterThanOrEqual(7);
    expect(helix(before.intents)).toHaveLength(0);
    expect(snapshot(plain(after.intents))).toEqual(snapshot(plain(before.intents)));
    expect(helix(after.intents)).toHaveLength(2);
    expect(after.patience.fraction).toBe(before.patience.fraction);
    expect(after.game.player.castSide).toBe(before.game.player.castSide);
    expect(after.game.hands.fire).toHaveBeenCalledWith(1);
  });

  it('keeps the flight of every shot while the strands fly beside it', () => {
    const before = rig(false).intents, after = rig(true).intents;
    for (let i = 0; i < 20; i++) { before.update(1 / 60); after.update(1 / 60); }
    expect(plain(before).length).toBeGreaterThan(0);
    expect(snapshot(plain(after))).toEqual(snapshot(plain(before)));
  });

  it('deals all the earlier damage to the aimed projection and the damage of the strands on top', () => {
    const total = (active: boolean) => {
      let damage = 0;
      const { intents } = rig(active, { hooks: {
        enemyAt: (x, y, z, r) => Math.hypot(x - 0.5, y - 3.5, z - 5) < 0.6 + r ? 7 : -1,
        helixAimAt: (x, y, z) => Math.hypot(x - 0.5, y - 3.5, z - 5) < 0.6,
        hitEnemy: (_id, _vel, spec) => { damage += spec.damage; },
      } });
      for (let i = 0; i < 60; i++) intents.update(1 / 60);
      return damage;
    };
    const before = total(false);
    expect(before).toBeGreaterThan(0);
    expect(total(true)).toBeGreaterThanOrEqual(before + strong.damage - 1e-6);
  });

  it('never drops a shot in flight to make room for the strands', () => {
    const spec = intentFromStats(BASE_STATS, 'negative');
    const intents = field({}, 6);
    const from = castOrigin(eye, new THREE.Vector3(-1, 0, 0), 1, forward);
    for (let i = 0; i < 6; i++) intents.fire(spec, from, forward, new THREE.Vector3());
    const shots = [...plain(intents)];
    for (let i = 0; i < 8; i++) intents.fireLifeHelix(spec, eye, forward, new THREE.Vector3(), 0.2);
    expect(plain(intents)).toEqual(shots);
    expect(helix(intents)).toHaveLength(6);
    intents.fire(spec, from, forward, new THREE.Vector3());
    expect(plain(intents)).toHaveLength(6);
    expect(plain(intents)[0]).toBe(shots[1]);
    expect(helix(intents)).toHaveLength(6);
  });
});
