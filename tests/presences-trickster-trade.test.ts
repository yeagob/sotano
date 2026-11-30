import { describe, expect, it } from 'vitest';
import { computeStats, type StatMod } from '../src/core/stats';
import { HEART } from '../src/entities/actors';
import {
  healthWithin, tricksterAnswer, tricksterTrades, tricksterVisible, TRICKSTER_CONTAINER_PRICE, TRICKSTER_SOURCE,
} from '../src/content/presences';

// The Trickster's visibility and trade (docs/design/built/presences/TRICKSTER.md): hidden only with exactly one red heart
// container and no other heart; its trade needs two containers, takes one, and clamps the current health.

const alone = { containers: 1, others: 0 };
const oneWithSpecial = { containers: 1, others: 1 };
const two = { containers: 2, others: 0 };
const trade: StatMod = { stat: 'maxHearts', layer: 'add', value: -TRICKSTER_CONTAINER_PRICE, source: TRICKSTER_SOURCE };

describe('the Trickster is hidden only with one red container and no other heart', () => {
  it('one red container alone: hidden, and no trade', () => {
    expect(tricksterVisible(alone)).toBe(false);
    expect(tricksterTrades(alone)).toBe(false);
  });

  it('one red container and one special heart: shown, but no trade (the price needs two containers)', () => {
    expect(tricksterVisible(oneWithSpecial)).toBe(true);
    expect(tricksterTrades(oneWithSpecial)).toBe(false);
  });

  it('two red containers: shown and offered; the start (three containers) is the same', () => {
    expect(tricksterVisible(two)).toBe(true);
    expect(tricksterTrades(two)).toBe(true);
    expect(tricksterVisible({ containers: 3, others: 0 })).toBe(true);
    expect(tricksterTrades({ containers: 3, others: 0 })).toBe(true);
  });

  it('a held heart of any other kind (a layer, a blood heart filling, a star) keeps it shown', () => {
    expect(tricksterVisible({ containers: 1, others: 2 })).toBe(true);
  });
});

describe('the Trickster follows the hearts at each approach', () => {
  it('qualified on approach, then loses a container so only one is left: no offer and no hidden-state card', () => {
    // on approach with two containers the trade is offered
    expect(tricksterVisible(two) && tricksterTrades(two)).toBe(true);
    // the player loses a container: at the next approach it is hidden and offers nothing
    expect(tricksterVisible(alone)).toBe(false);
    expect(tricksterTrades(alone)).toBe(false);
  });

  it('a yes after the player lost a container takes nothing, and the Trickster leaves quietly', () => {
    expect(tricksterAnswer(two, alone, true)).toBe('quiet');
  });

  it('qualified on accept but not on approach: no trade is taken (no card was shown on approach)', () => {
    expect(tricksterAnswer(alone, two, true)).toBe('none');
    expect(tricksterAnswer(undefined, two, true)).toBe('none');
  });

  it('a decline leaves with its laugh, and a yes on a qualified card is the trade', () => {
    expect(tricksterAnswer(two, two, false)).toBe('leave');
    expect(tricksterAnswer(two, two, true)).toBe('trade');
  });
});

describe('the trade takes one red container and clamps the current health', () => {
  const maxHpOf = (mods: StatMod[]) => Math.floor(computeStats(mods).maxHearts) * HEART;

  it('from three containers, one is taken: the maximum drops by one heart', () => {
    expect(computeStats([trade]).maxHearts).toBe(2);
    expect(maxHpOf([trade])).toBe(2 * HEART);
  });

  it('full health is clamped to the new maximum, never left above it', () => {
    const newMax = maxHpOf([trade]);
    expect(healthWithin(3 * HEART, newMax)).toBe(2 * HEART);
    expect(healthWithin(newMax, newMax)).toBe(newMax);
  });

  it('health below the new maximum is kept as it is', () => {
    expect(healthWithin(10, 2 * HEART)).toBe(10);
  });

  it('two trades from three containers leave one container, the stat minimum; health clamps to it', () => {
    const mods = [trade, trade];
    expect(computeStats(mods).maxHearts).toBe(1);
    expect(healthWithin(3 * HEART, maxHpOf(mods))).toBe(HEART);
  });
});
