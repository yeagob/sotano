// Practice feedback (issue #524): the notices a practice raises during a drink or a door are gathered
// and shown as one toast, so a stat that was just added is not overwritten by the action's own line.

import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { Rng } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { noticeLine, PracticeNotices } from '../src/game/practice-notices';
import { effectMessage } from '../src/i18n/content';
import { Inventory } from '../src/items/inventory';
import type { HostApi, ItemDef } from '../src/items/types';

function setup() {
  const bus: GameBus = createBus();
  const stats = new StatSheet();
  const notices = new PracticeNotices();
  const shown: string[] = [];
  // the same routing as the game's Hud.effectToast: a notice inside a gather is kept, otherwise shown
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn),
    heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => new Rng(1),
    message: (owner: ItemDef, id: string, params?: Record<string, string | number>) => {
      const text = effectMessage(owner, id, params);
      if (text !== null && !notices.take(text)) shown.push(text);
    },
  } as unknown as HostApi;
  const inv = new Inventory(new Map(ITEMS.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => api);
  const drink = (potion: string) => notices.gather(() => bus.emit('drink', { potion, rooms: 1 }));
  return { inv, drink, shown, stats };
}

describe('the gather of practice notices', () => {
  it('a notice inside a gather is kept for that action and not shown on its own', () => {
    const notices = new PracticeNotices();
    expect(notices.take('outside')).toBe(false);
    const { result, lines } = notices.gather(() => {
      expect(notices.take('first')).toBe(true);
      expect(notices.take('second')).toBe(true);
      return 7;
    });
    expect(result).toBe(7);
    expect(lines).toEqual(['first', 'second']);
    expect(notices.take('after')).toBe(false);
  });

  it('the action line leads the gathered notices, in one line joined by a dot', () => {
    expect(noticeLine('Drank a tonic', ['Breaking Bread ×1: damage +0.35'])).toBe('Drank a tonic · Breaking Bread ×1: damage +0.35');
    expect(noticeLine('Door open', [])).toBe('Door open');
    expect(noticeLine(null, ['only a practice'])).toBe('only a practice');
  });

  it('an action with nothing to show shows nothing', () => {
    expect(noticeLine(null, [])).toBeNull();
  });
});

describe('eating or drinking a practice stat', () => {
  it('a meal that grants a stat queues one toast line with the stat name', () => {
    const { inv, drink, shown, stats } = setup();
    inv.gain('breakingbread');
    const before = stats.all.damage;
    const { lines } = drink('meal-small');
    expect(stats.all.damage).toBeGreaterThan(before);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('damage');
    expect(shown).toEqual([]);
    const line = noticeLine('potion.drunk', lines);
    expect(line).toContain(lines[0]);
    expect(line?.split(' · ')).toHaveLength(2);
  });

  it('two practices that grant on one drink share the one toast line', () => {
    const { inv, drink } = setup();
    inv.gain('breakingbread');
    inv.gain('grace');
    const { lines } = drink('meal-small');
    expect(lines).toHaveLength(2);
    expect(noticeLine(null, lines)).toContain(' · ');
  });

  it('a drink that grants nothing queues none', () => {
    const { inv, drink, shown } = setup();
    inv.gain('breakingbread');
    const { lines } = drink('plain-tonic');
    expect(lines).toEqual([]);
    expect(shown).toEqual([]);
    expect(noticeLine('potion.drunk', lines)).toBe('potion.drunk');
  });

  it('a lock spared by a potion (the questioned line) keeps that line first, with the practice notice after it', () => {
    // the questioned path of Game.requestDoor: the practice fires inside the door's gather, and the
    // spared lock's line leads the notices (Game.questioned(lines)), so the notice does not overwrite it
    const { inv, drink } = setup();
    inv.gain('breakingbread');
    const { lines } = drink('meal-small');
    const questioned = 'Restoring Draught: the lock asks one key less';
    const line = noticeLine(questioned, lines);
    expect(line?.startsWith(`${questioned} · `)).toBe(true);
    expect(line).toContain('damage');
  });

  it('a spared lock with no practice notice shows its questioned line alone', () => {
    const { drink } = setup();
    const { lines } = drink('plain-tonic');
    expect(noticeLine('Restoring Draught: the lock asks one key less', lines)).toBe('Restoring Draught: the lock asks one key less');
  });

  it('a drink with no practice held queues none', () => {
    const { drink } = setup();
    expect(drink('meal-small').lines).toEqual([]);
  });

  it('the practice the test uses carries the stack message the feedback names', () => {
    expect(ITEM_BY_ID.get('breakingbread')?.messages?.stack).toContain('damage');
  });
});
