import { describe, expect, it } from 'vitest';
import { LAST_FLOOR, tollOf } from '../src/content/levels';
import { PART_KINDS, PARTS } from '../src/content/parts';
import { ITEM_BY_ID } from '../src/content/items';
import { isBoundToRun } from '../src/items/pool';
import { handTollIds, practiceTollEntries, rememberTollScroll, restoreTollScroll, TOLL_SCROLLERS, tollIndex, type TollRoot } from '../src/game/toll';

describe('the way down asks a toll', () => {
  it('reads only a plain, non-negative whole index: no sign, no fraction, no spare zeros', () => {
    expect(tollIndex('0')).toBe(0);
    expect(tollIndex('7')).toBe(7);
    for (const bad of ['-1', '1.5', '0.0', '01', '', 'x', undefined]) expect(tollIndex(bad), String(bad)).toBeNull();
  });

  it('lets a block or a part in the hand be given, one hand slot each', () => {
    for (const kind of PART_KINDS) {
      const part = PARTS.find(p => p.kind === kind)!;
      expect(handTollIds([part]), part.id).toEqual(['hand:0']);
    }
    const hand = [3, ...PART_KINDS.map(kind => PARTS.find(p => p.kind === kind)!)];
    expect(handTollIds(hand)).toEqual(['hand:0', 'hand:1', 'hand:2', 'hand:3', 'hand:4']);
    expect(handTollIds([])).toEqual([]);
  });

  it('asks one thing on the Roots in a new run', () => {
    expect(tollOf(0)).toEqual({ count: 1, practices: false });
  });

  it('asks two things on floor 1, one more each level, five from floor 4', () => {
    for (let k = 1; k <= 4; k++) expect(tollOf(k), `floor ${k}`).toEqual({ count: k + 1, practices: false });
  });

  it('asks practices from floor 5 on: one, two, three and four', () => {
    for (let k = 5; k <= 8; k++) expect(tollOf(k), `floor ${k}`).toEqual({ count: k - 4, practices: true });
  });

  it('is free from the last floor, which opens into silence, and above the roots', () => {
    expect(tollOf(LAST_FLOOR)).toBeNull();
    expect(tollOf(-1)).toBeNull();
  });
});

// The window is the DOM in the game, so the node test environment stands in for it: a window is its scrolling parts by
// selector, and a rebuild (what choosing a tile does to the markup) makes new parts, each at the top, as the browser does.
function windowOf(tops: Record<string, number>): TollRoot {
  const parts = new Map(Object.entries(tops).map(([selector, scrollTop]) => [selector, { scrollTop }]));
  return { querySelector: selector => parts.get(selector) ?? null };
}
const rebuilt = (selectors: readonly string[]) => windowOf(Object.fromEntries(selectors.map(s => [s, 0])));

describe('choosing a tile keeps the window where it was scrolled', () => {
  it('keeps the card offset of a long list when a tile lower down is chosen and unchosen', () => {
    let root = windowOf({ '.card': 340, '.offering-layout': 0 });
    for (let toggle = 0; toggle < 3; toggle++) {
      const kept = rememberTollScroll(root);
      root = rebuilt(TOLL_SCROLLERS);
      restoreTollScroll(root, kept);
      expect(root.querySelector('.card')?.scrollTop, `toggle ${toggle}`).toBe(340);
    }
  });

  it('keeps the phone offsets: the first section and the summary list, not the top', () => {
    const kept = rememberTollScroll(windowOf({ '.card': 0, '.offering-layout': 0, '.offering-layout > section:first-child': 180, '.offering-summary ul': 60 }));
    const root = rebuilt(TOLL_SCROLLERS);
    restoreTollScroll(root, kept);
    expect(root.querySelector('.offering-layout > section:first-child')?.scrollTop).toBe(180);
    expect(root.querySelector('.offering-summary ul')?.scrollTop).toBe(60);
  });

  it('remembers nothing for a window never drawn, and skips a part that is gone', () => {
    expect(rememberTollScroll(windowOf({}))).toEqual([]);
    const kept = rememberTollScroll(windowOf({ '.card': 90 }));
    expect(kept).toEqual([['.card', 90]]);
    expect(() => restoreTollScroll(windowOf({}), kept)).not.toThrow();
  });
});

describe('stacked practices in the toll window', () => {
  it('offers each payable copy with a unique tile and readable ordinal', async () => {
    const { practiceTollEntries } = await import('../src/game/toll');
    const items = [{ def: { id: 'a' }, locked: false }, { def: { id: 'a' }, locked: false },
      { def: { id: 'b' }, locked: false }, { def: { id: 'a' }, locked: true }];
    expect(practiceTollEntries(items, it => !it.locked).map(({ id, ordinal, total }) => ({ id, ordinal, total }))).toEqual([
      { id: 'item:0', ordinal: 1, total: 2 }, { id: 'item:1', ordinal: 2, total: 2 },
      { id: 'item:2', ordinal: 1, total: 1 },
    ]);
  });

  it('offers only the copies the way down may take: promised, harmful and companion copies are left out of the count too', () => {
    const held = ['teaceremony', 'teaceremony', 'menders-thread', 'anxious-eating', 'teaceremony'].map(id => ({ def: ITEM_BY_ID.get(id)! }));
    const entries = practiceTollEntries(held, it => !isBoundToRun(it.def));
    // the ids stay the copies' indexes in the inventory, which is what the payment reads
    expect(entries.map(({ id, ordinal, total }) => ({ id, ordinal, total }))).toEqual([
      { id: 'item:0', ordinal: 1, total: 3 }, { id: 'item:1', ordinal: 2, total: 3 }, { id: 'item:4', ordinal: 3, total: 3 },
    ]);
  });

  it('a practice that does not stack is offered once, with no ordinal', () => {
    const held = [{ def: ITEM_BY_ID.get('affirmation')! }];
    expect(practiceTollEntries(held, it => !isBoundToRun(it.def)).map(({ id, total }) => ({ id, total }))).toEqual([{ id: 'item:0', total: 1 }]);
  });
});
