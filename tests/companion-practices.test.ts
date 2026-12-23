// Practices for the hand, life, allies and tables (docs/design/built/practices/HAND-LIFE-ALLIES-TABLES.md):
// Furoshiki (two more carried things), Kinship (a turned projection heals a quarter heart, once per room
// visit) and Apprenticeship (every brew and cook heals a quarter heart; brews come out iced).
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/content/items';
import { APPRENTICE_HEAL } from '../src/content/items/apprenticeship';
import { KINSHIP_HEAL } from '../src/content/items/kinship';
import { SYNERGIES } from '../src/content/synergies';
import { ICE } from '../src/content/recipes';
import { flaskSeconds, type Flask } from '../src/content/potions';
import { PotionEffects } from '../src/game/potion-effects';
import { carriedFrom, carriedPlain } from '../src/game/run-carried';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { sampleSnapshot } from './helpers/run-snapshot';
import { PARTS } from '../src/content/parts';
import { BASE_STATS, StatSheet } from '../src/core/stats';
import { brew, feed, newAlembic } from '../src/game/alembic';
import { createBus, type GameBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';

interface Rig { bus: GameBus; inv: Inventory; stats: StatSheet; heals: number[] }

/** The real bus, stat sheet and inventory with the named practices; heals are recorded. */
function rig(items: string[]): Rig {
  const bus = createBus();
  const stats = new StatSheet();
  const heals: number[] = [];
  const mem: Record<string, number> = {};
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn),
    heal: (n: number) => { heals.push(n); }, collect: () => true, damagePlayer: () => {},
    rng: () => ({ next: () => 0.5, pick: (xs: unknown[]) => xs[0] }), message: () => {},
    memory: () => mem, time: () => 0, toast: () => {}, isPlayer: () => true,
  } as unknown as HostApi;
  const inv = new Inventory(new Map(ITEMS.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => api);
  for (const id of items) inv.gain(id);
  return { bus, inv, stats, heals };
}

const turned = (from: 'projection' | 'self' = 'projection') => ({
  target: 7, targetKind: 'projection' as const, def: 'doubt', from, to: 'self' as const, source: 'polarity',
});
const room = (id: number) => ({ room: id, floor: 1, type: 'plain', template: 't', firstVisit: true });

describe('Take Responsibility', () => {
  it('adds three slots to the base two', () => {
    expect(BASE_STATS.carry).toBe(2);
    expect(rig(['furoshiki']).stats.all.carry).toBe(5);
    expect(rig([]).stats.all.carry).toBe(2);
  });

  it('stacks with the other carry practices', () => {
    expect(rig(['furoshiki', 'secondbrain']).stats.all.carry).toBe(7);
  });
});

describe('Making Friends', () => {
  const personal = (room: number) => ({ ...turned(), friendRewardRoom: room });
  it('heals a quarter on each personal conversion, to one heart per actual room', () => {
    const r = rig(['kinship']);
    for (let i = 0; i < 6; i++) r.bus.emit('factionChange', personal(1));
    expect(r.heals).toEqual(Array(4).fill(KINSHIP_HEAL));
    expect(KINSHIP_HEAL * 4).toBe(2); // 2 points per charge, one quarter of an 8-point heart.
    r.bus.emit('roomEnter', room(2));
    r.bus.emit('factionChange', personal(2));
    r.bus.emit('roomEnter', room(1));
    r.bus.emit('factionChange', personal(1));
    expect(r.heals).toHaveLength(5);
  });
  it('retains the budget on save and Continue with existing practice memory', () => {
    const r = rig(['kinship']);
    for (let i = 0; i < 4; i++) r.bus.emit('factionChange', personal(1));
    const s = sampleSnapshot();
    s.practices.items = r.inv.serialize();
    s.practices.memory = r.inv.memoryState();
    const decoded = decodeRunSnapshot(encodeRunSnapshot(s))!;
    const restored = rig([]);
    restored.inv.restore(decoded.practices.items);
    restored.inv.restoreMemory(decoded.practices.memory);
    restored.bus.emit('factionChange', personal(1));
    restored.bus.emit('factionChange', personal(100001));
    expect(restored.heals).toEqual([KINSHIP_HEAL]);
  });
  it('ignores ally conversions, no-room conversions, and other faction changes', () => {
    const r = rig(['kinship']);
    r.bus.emit('roomEnter', room(1));
    r.bus.emit('factionChange', turned());
    r.bus.emit('factionChange', { ...personal(1), to: 'projection' });
    r.bus.emit('factionChange', { ...personal(1), targetKind: 'player' as const });
    expect(r.heals).toEqual([]);
  });
  it('does nothing without the practice', () => {
    const r = rig([]);
    r.bus.emit('factionChange', personal(1));
    expect(r.heals).toEqual([]);
  });
});

describe('Apprenticeship', () => {
  const heart = PARTS.find(p => p.source === 'panic' && p.kind === 'heart')!;
  function distill(bus: GameBus, iced = false) {
    const a = newAlembic();
    feed(a, heart);
    if (iced) feed(a, ICE);
    return brew(a, 'negative', bus, 4, 5, 6).flask!;
  }

  it.each([0, 1, 2, 3])('scales both tables at %i copies without stacking recipe ice twice', n => {
    const r = rig(Array(n).fill('apprenticeship'));
    const flask = distill(r.bus);
    r.bus.emit('cook', { meal: 'meal-small', part: 'flesh' });
    expect(r.heals).toEqual(Array(2 * n).fill(0.5));
    expect(flaskSeconds(flask)).toBe([180, 240, 270, 300][n]);
    expect(flaskSeconds(distill(r.bus, true))).toBe([240, 240, 270, 300][n]);
    expect(flaskSeconds({ potion: 'ember-tonic' })).toBe(180);
  });

  it('keeps the brew-time bonus through a save and loss of the practice', () => {
    const r = rig(['apprenticeship', 'apprenticeship']);
    const s = sampleSnapshot();
    s.player.hand[0] = carriedPlain(distill(r.bus));
    r.inv.lose('apprenticeship');
    expect(flaskSeconds(distill(r.bus))).toBe(240);
    r.inv.lose('apprenticeship');
    expect(flaskSeconds(distill(r.bus))).toBe(180);
    const saved = decodeRunSnapshot(encodeRunSnapshot(s))!;
    const effects = new PotionEffects(r.stats);
    effects.drink(carriedFrom(saved.player.hand[0]) as Flask);
    expect(effects.active[0].seconds).toBe(270);
  });

  it('does not time instant effects or heal on a failed brew', () => {
    const r = rig(['apprenticeship', 'apprenticeship']);
    const a = newAlembic();
    feed(a, heart);
    brew(a, 'positive', r.bus, 4, 5, 6);
    expect(r.heals).toEqual([]);
    const instant = newAlembic();
    feed(instant, ICE);
    const flask = brew(instant, 'positive', r.bus, 4, 5, 6).flask!;
    expect(flaskSeconds(flask)).toBe(0);
    expect(flask.extraSeconds).toBeUndefined();
    expect(r.heals).toEqual([0.5, 0.5]);
  });

  it('heals a quarter heart on every brew and every cook', () => {
    const r = rig(['apprenticeship']);
    r.bus.emit('brew', { potion: 'ember-tonic', iced: false, contents: 1, x: 0, y: 0, z: 0 });
    r.bus.emit('cook', { meal: 'meal-small', part: 'flesh' });
    expect(r.heals).toEqual([APPRENTICE_HEAL, APPRENTICE_HEAL]);
    expect(APPRENTICE_HEAL * 4).toBe(2);
  });

  it('brews come out iced, and the alembic hands the flask back iced', () => {
    const r = rig(['apprenticeship']);
    const a = newAlembic();
    feed(a, heart);
    const out = brew(a, 'negative', r.bus, 4, 5, 6);
    expect(out.flask).toEqual({ potion: 'ember-tonic', iced: true });
  });

  it('without the practice a brew is not iced', () => {
    const r = rig([]);
    const a = newAlembic();
    feed(a, heart);
    expect(brew(a, 'negative', r.bus, 4, 5, 6).flask).toEqual({ potion: 'ember-tonic' });
  });
});

import { Vector3 } from 'three';
import { fireCompanion } from '../src/game/companion';
import { intentFromStats } from '../src/combat/intents';
import type { IntentSpec } from '../src/game/events';
import { isBoundToRun, isDuplicable, isRerollable } from '../src/items/pool';

function checkEcho(id: string, speed: number, force: number, distance: number) {
  const { inv } = rig([id]);
  const d = inv.companion!;
  expect(d.id).toBe(id);
  expect(isBoundToRun(d)).toBe(true);
  expect(isDuplicable(d)).toBe(false);
  expect(isRerollable(d)).toBe(false);
  expect(inv.gain(id)).toBeNull();
  const next = rig([]);
  next.inv.restore(inv.serialize());
  expect(next.inv.companion?.id).toBe(id);
  for (const polarity of ['negative', 'positive'] as const) {
    const shot = intentFromStats({ ...BASE_STATS, shotSpeed: 1.6, range: 1.4, triad: 1, spiral: 1 }, polarity);
    shot.volley = 3;
    const shots: IntentSpec[] = [];
    fireCompanion(next.inv.companion, { fire: s => { shots.push(s); } }, shot, new Vector3(), new Vector3(0,0,-1), new Vector3(1,0,0));
    expect(shots).toHaveLength(1);
    const echo = shots[0];
    expect(echo.polarity).toBe(polarity);
    expect(echo.damage).toBeCloseTo(shot.damage * force);
    expect(echo.speed).toBeCloseTo(shot.speed * speed);
    expect(echo.speed * echo.flight).toBeCloseTo(shot.speed * shot.flight * distance);
    expect(echo.formation).toBeUndefined();
    expect(echo.volley).toBe(1);
  }
}
it('Friendship echoes one ordinary intention at one third speed, force and straight distance', () => {
  checkEcho('friendship', 1/3, 1/3, 1/3);
});
it('Teachers upgrades the same companion and does not multiply the speed twice in flight distance', () => {
  checkEcho('teachers', 1.2, 1.3, 1.3);
  for (const order of [['teachers', 'friendship'], ['friendship', 'teachers']]) {
    const { inv } = rig(order);
    expect(inv.serialize()).toEqual(['teachers']);
    inv.restore(order);
    expect(inv.serialize()).toEqual(['teachers']);
    expect(inv.gain('friendship')).toBeNull();
    expect(inv.companion?.id).toBe('teachers');
  }
});
