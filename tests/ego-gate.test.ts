import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../src/content/achievements';
import { track } from '../src/game/achievements';

describe('the forgiveness gate', () => {
  it('has a distinct once-only achievement within the 100 cap', () => {
    expect(ACHIEVEMENTS.find(d => d.id === 'ego.forgiven')).toMatchObject({ on: 'egoForgiven' });
    expect(ACHIEVEMENTS.length).toBeLessThanOrEqual(100);
    expect(ACHIEVEMENTS).toHaveLength(100);
    const first = track({ achievements: {}, counts: {} }, 'egoForgiven', {}, 111);
    expect(first.unlocked.map(d => d.id)).toEqual(['ego.forgiven']);
    expect(track(first.state, 'egoForgiven', {}, 222).unlocked).toEqual([]);
  });
});
