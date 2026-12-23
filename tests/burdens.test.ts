import { vi } from 'vitest';
vi.hoisted(() => { vi.stubGlobal('matchMedia', () => ({ matches: false })); });
import { Game } from '../src/game/game';
import { intentFromStats } from '../src/combat/intents';
import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { BASE_STATS, StatSheet } from '../src/core/stats';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import { isDuplicable, isHandedOut, isRerollable, isBoundToRun } from '../src/items/pool';
import type { HostApi } from '../src/items/types';
import { validateItem } from '../src/items/validate';

function rig() {
  const bus = createBus(), stats = new StatSheet();
  const inv = new Inventory(ITEM_BY_ID, SYNERGIES, stats, () => bus, () => ({ bus }) as HostApi);
  return { inv, stats };
}
describe('Optional burdens', () => {
  for (const item of ITEMS.filter(i => i.harmful)) it(item.id + ' is never a reward and stays for this run only', () => {
    expect(validateItem(item)).toEqual([]);
    expect(isHandedOut(item)).toBe(true);
    expect(isBoundToRun(item)).toBe(true);
    expect(isDuplicable(item)).toBe(false);
    expect(isRerollable(item)).toBe(false);
    const { inv } = rig();
    expect(inv.gain(item.id)).toBeTruthy();
    expect(inv.gain('doom-scrolling')).toBeNull();
    for (const tag of item.tags!) expect(inv.countTag(tag)).toBe(0);
    expect(inv.lose(item.id)).toBe(false);
    expect(inv.loseCopy(inv.items[0].uid)).toBe(false);
    const next = rig();
    next.inv.restore(inv.serialize());
    expect(next.inv.has(item.id)).toBe(true);
    expect(next.inv.serialize(true)).toEqual([]);
  });
  it('accepts a burden only in the Roots before descent; no reward event or pool mutation', () => {
    const { inv, stats } = rig();
    let saves = 0;
    const game = Object.assign(Object.create(Game.prototype), {
    runItemById: new Map(ITEM_BY_ID),
      inventory: inv, stats, depth: 0, maxDepth: 0, hud: { setItems: () => {} }, clampHealth: () => {},
      runSave: { request: () => { saves++; } },
    }) as Game;
    expect(game.chooseBurden('grounding')).toBe(false);
    game.maxDepth = 1;
    expect(game.chooseBurden('doom-scrolling')).toBe(false);
    game.maxDepth = 0;
    expect(game.chooseBurden('doom-scrolling')).toBe(true);
    expect(game.chooseBurden('doom-scrolling')).toBe(false);
    expect(saves).toBe(1);
    expect(intentFromStats(stats.all, 'negative').mining).toBeCloseTo(1.05);
  });
  it('#804 Keeping Up Appearances changes only its stated stats', () => {
    const { inv, stats } = rig();
    inv.gain('keeping-up');
    expect(stats.all).toEqual({ ...BASE_STATS, maxHearts: BASE_STATS.maxHearts + -1 });
    stats.add({ stat: 'maxHearts', layer: 'add', value: -2, source: 'test' });
    expect(stats.get('maxHearts')).toBe(1);
    const continued = rig();
    continued.inv.restore(inv.serialize());
    expect(continued.stats.get('maxHearts')).toBe(2);
  });
  it('#801 Consumerism changes only its stated stats', () => {
    const { inv, stats } = rig();
    inv.gain('consumerism');
    expect(stats.all).toEqual({ ...BASE_STATS, carry: BASE_STATS.carry - 1, reach: BASE_STATS.reach * 0.85, throw: BASE_STATS.throw * 0.85 });
  });
  it('#807 Smoking changes only its stated stats', () => {
    const { inv, stats } = rig();
    inv.gain('smoking');
    expect(stats.all).toEqual({ ...BASE_STATS, breath: BASE_STATS.breath * 0.8 });
  });
  it('#808 Drinking changes only its stated stats', () => {
    const { inv, stats } = rig();
    inv.gain('drinking');
    expect(stats.all).toEqual({ ...BASE_STATS, range: BASE_STATS.range * 0.70 });
  });
  it('#810 Anxious Eating changes only its stated stats', () => {
    const { inv, stats } = rig();
    inv.gain('anxious-eating');
    expect(stats.all).toEqual({ ...BASE_STATS, moveSpeed: BASE_STATS.moveSpeed * 0.9 });
  });
  it('Doom Scrolling alters mining only, including after Continue', () => {
    const { inv, stats } = rig();
    inv.gain('doom-scrolling');
    const expected = { ...BASE_STATS, mining: BASE_STATS.mining * 0.3 };
    expect(stats.all).toEqual(expected);
    inv.restore(inv.serialize());
    expect(stats.all).toEqual(expected);
  });
});

it('grants companions from authentic alliance events, once, in either order; not for wildlife', () => {
  for (const bossFirst of [true, false]) {
    const { inv } = rig();
    const bus = createBus();
    const gained: string[] = [];
    const g = Object.assign(Object.create(Game.prototype), {
    runItemById: new Map(ITEM_BY_ID),
      bus, inventory: inv, keeper: { live: true }, realm: 'dungeon', listenEgoJournal: () => {},
      journalAuthentic: () => false, achieved: () => {}, showGain: (id: string) => gained.push(id),
      bossRooms: new Map([[1, {}]]), floors: new Map([[1, { boss: 'boss' }]]),
    });
    g.listenAchievements();
    const convert = (def: string) => { bus.emit('projectionConverted', { def, boss: false }); bus.flush(); };
    const boss = () => { g.creditBossAlly(1); bus.flush(); };
    convert('mountain-goat');
    expect(gained).toEqual([]);
    if (bossFirst) boss();
    convert('doubt');
    convert('critic');
    boss();
    boss();
    expect(gained).toEqual(bossFirst ? ['teachers'] : ['friendship', 'teachers']);
    expect(inv.serialize()).toEqual(['teachers']);
  }
});
