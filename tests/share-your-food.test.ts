import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ITEM_BY_ID } from '../src/content/items';
import { StatSheet } from '../src/core/stats';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, sfxKairos: silent, sfxHeart: silent, sfxStat: silent, easeMaster: () => {}, setMasterTarget: () => {}, setWorldTimeScale: () => {}, spatial: silent, unlockAudio: () => {} };
});
let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  ({ Game } = await import('../src/game/game'));
  vi.unstubAllGlobals();
}, 60_000);

function setup() {
  const bus = createBus(), stats = new StatSheet(), messages: string[] = [];
  const actors = new Map<number, any>();
  const g: any = Object.create(Game.prototype);
  Object.assign(g, { bus, stats, enemies: { get: (id: number) => actors.get(id) },
    player: { id: 0, invulnT: 0, starT: 0, body: { x: 0, y: 0, z: 0 }, eyeHeight: 1.6 },
    blasts: { current: null }, hud: { effectToast: (_: unknown, id: string) => messages.push(id) },
    hurtEnemy: vi.fn(() => true),
  });
  const inventory = new Inventory(ITEM_BY_ID, [], stats, () => bus, () => g.makeApi());
  g.inventory = inventory;
  const projection = (id: number, faction: string, kind?: string) => {
    const e = { id, kind: 'projection', faction, alive: true, spawning: 0, spec: { kind }, body: { x: 1, y: 0, z: 0, h: 2 }, tags: new Set<string>() };
    actors.set(id, e); return e;
  };
  return { g, inventory, stats, bus, messages, projection };
}

describe('Share Your Food (#1010)', () => {
  it('raises real allied projection hits, not hostile or allied creatures, and follows meals, loss, and restoration', () => {
    const { g, inventory, bus, projection } = setup();
    const ally = projection(1, 'self'), foe = projection(2, 'projection'), creature = projection(3, 'self', 'creature');
    const hit = (owner: number) => { g.damageActor(foe, 3, 'contact', 'test', owner); return g.hurtEnemy.mock.lastCall[1]; };
    expect(hit(ally.id)).toBeCloseTo(3);
    inventory.gain('breakingbread');
    expect(hit(ally.id)).toBeCloseTo(3.35);
    expect(hit(foe.id)).toBeCloseTo(3);
    expect(hit(creature.id)).toBeCloseTo(3);
    bus.emit('drink', { potion: 'meal-small', rooms: 1 });
    expect(hit(ally.id)).toBeCloseTo(3.7);
    const saved = inventory.serialize();
    inventory.restore([]); expect(hit(ally.id)).toBeCloseTo(3);
    inventory.restore(saved); expect(hit(ally.id)).toBeCloseTo(3.7);
    ally.faction = 'projection'; expect(hit(ally.id)).toBeCloseTo(3);
    ally.faction = 'self'; expect(hit(ally.id)).toBeCloseTo(3.7);
    inventory.lose('breakingbread'); expect(hit(ally.id)).toBeCloseTo(3);
  });
  it('shows increase at the cap, then never repeats; potions do not count', () => {
    const { inventory, bus, messages, stats } = setup();
    inventory.gain('breakingbread');
    for (let i = 0; i < 5; i++) bus.emit('drink', { potion: 'meal-small', rooms: 1 });
    expect(inventory.items[0].stacks).toBe(6); expect(messages).toHaveLength(5);
    expect(stats.get('damage')).toBeCloseTo(5.6);
    bus.emit('drink', { potion: 'meal-small', rooms: 1 });
    bus.emit('drink', { potion: 'plain-tonic', rooms: 1 });
    expect(messages).toHaveLength(5);
  });
  it('when player force is capped, reports only allied force', () => {
    const { inventory, bus, messages, stats } = setup();
    stats.add({ stat: 'damage', layer: 'final', value: 999, source: 'test' });
    inventory.gain('breakingbread'); bus.emit('drink', { potion: 'meal-small', rooms: 1 });
    expect(messages).toEqual(['allies']);
  });
});
