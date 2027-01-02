import { describe, expect, it } from 'vitest';
import { meditationEntryRequested, meditationEntryStand, withoutMeditationEntry } from '../src/game/meditation-entry';
import { buildRun } from './helpers';

describe('public Sanctuary link', () => {
  it('only activates for the explicit link and preserves language and other address parts on consumption', () => {
    for (const q of ['', 'lang=es', 'meditation', 'meditation=0', 'meditation=1&test', 'meditation=1&sandbox=blank', 'meditation=1&sky', 'meditation=1&gallery']) {
      expect(meditationEntryRequested(new URLSearchParams(q))).toBe(false);
    }
    expect(meditationEntryRequested(new URLSearchParams('meditation=1&lang=es'))).toBe(true);
    expect(meditationEntryRequested(new URLSearchParams('meditation=1&lang=en'))).toBe(true);
    expect(withoutMeditationEntry(new URL('https://theroots.localplayer.dev/?meditation=1&lang=es&seed=123#play'))).toBe('/?lang=es&seed=123#play');
  });

  it('finds a dry, supported cell within the real chest approach distance, across representative Roots seeds and mastery layouts', () => {
    for (const seed of [1, 7, 42, 131, 777]) for (const mastery of [0, 15, 50, 100]) {
      const { w, floors } = buildRun(seed, 1, undefined, { mastery });
      const f = floors[0], room = f.rooms.find(r => r.type === 'treasure')!;
      const c = f.chests.find(c => c.meditation && c.room === room.id)!;
      expect(c).toBeDefined();
      const at = meditationEntryStand(c, room, (x, y, z) => w.solid(x, y, z), (x, y, z) => w.elemAt(x, y, z) !== 0);
      expect(at, `${seed}/${mastery}`).not.toBeNull();
      const [x, y, z] = at!;
      expect(Math.hypot(x - c.x - .5, z - c.z - .5)).toBeLessThanOrEqual(1.5);
      expect(w.solid(Math.floor(x), y - 1, Math.floor(z))).toBe(true);
      expect(w.solid(Math.floor(x), y, Math.floor(z))).toBe(false);
      expect(w.solid(Math.floor(x), y + 1, Math.floor(z))).toBe(false);
    }
  });

  it('does not destroy or invent blocks if every adjacent position is unsafe', () => {
    expect(meditationEntryStand({ x: 2, y: 1, z: 2 }, { x0: 0, z0: 0, w: 5, d: 5 }, () => true, () => false)).toBeNull();
    expect(meditationEntryStand({ x: 2, y: 1, z: 2 }, { x0: 0, z0: 0, w: 5, d: 5 }, (_x, y) => y === 0, () => true)).toBeNull();
  });
});
