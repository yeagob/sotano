import { Group } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { PRESENCES } from '../src/content/presences';
import boundary from '../src/content/presences/boundary';
import mossling from '../src/content/creatures/mossling';
import { Enemies, PRESENCE_FAREWELL_SECONDS, type EnemyHost } from '../src/entities/enemies';
import { isImaginationBeing } from '../src/entities/growth';
import { TX, type EnemyDef } from '../src/enemies/types';
import type { Rig } from '../src/render/rig';

const frames: { leaving: number; touched: number; hurt: number; silent: number }[] = [];
const light = (def: EnemyDef): EnemyDef => ({
  ...def, surface: '01L', joints: { head: [0, 20 * TX, 0] },
  motion: (r: Rig) => { frames.push({ leaving: r.signs!.leaving!, touched: r.touched, hurt: r.hurt, silent: r.signs!.silent! }); },
});

function stage(def: EnemyDef, id = 1, enemies?: Enemies) {
  const host = { particles: vi.fn(), mote: vi.fn(), actors: () => [], solid: () => false, cue: vi.fn(), died: vi.fn() } as unknown as EnemyHost;
  const set = enemies ?? new Enemies(new Group(), host);
  const e = set.spawn(def, id, 0, 0, 0, 0, 1, 0, 0, new Set(['presence']));
  e.faction = 'neutral';
  e.spawning = 0;
  return { set, e, inner: set as unknown as { draw(e: unknown): void; updateCreatureFades(dt: number): void; lastDt: number } };
}

describe('the shared foundation of the ten Presences', () => {
  it('keeps every Presence out of the rules of the Beings, with or without the 01L surface', () => {
    expect(PRESENCES).toHaveLength(9);
    for (const def of [...PRESENCES, boundary]) {
      expect(def.presence, def.id).toBe(true);
      expect(isImaginationBeing({ spec: { ...def, surface: '01L' } }), def.id).toBe(false);
    }
    expect(isImaginationBeing({ spec: mossling })).toBe(true);
  });

  it('shows the real polarity and the silence, without touching its life or its size', () => {
    const { set, e, inner } = stage(light(PRESENCES[0]!));
    inner.lastDt = 1 / 60;
    frames.length = 0;
    set.presenceIntention(e, true);
    inner.draw(e);
    expect(frames.at(-1)!.touched).toBeGreaterThan(0.7);
    set.presenceIntention(e, false);
    e.tags.add('silent');
    inner.draw(e);
    expect(frames.at(-1)).toMatchObject({ touched: 0, silent: 1, leaving: 0 });
    expect(frames.at(-1)!.hurt).toBeGreaterThan(0.4);
    expect([e.hp, e.scale, e.alive]).toEqual([1, 1, true]);
  });

  it('plays the farewell as a picture only: the actor is gone in the first frame', () => {
    const { set, e, inner } = stage(light(PRESENCES[0]!));
    frames.length = 0;
    expect(set.farewell(e)).toBe(true);
    expect(e.alive).toBe(false);
    for (let t = 0; t < PRESENCE_FAREWELL_SECONDS - 0.05; t += 1 / 60) inner.updateCreatureFades(1 / 60);
    expect(frames[0]!.leaving).toBeLessThan(0.05);
    expect(frames.at(-1)!.leaving).toBeGreaterThan(0.9);
    expect(set.viewOf(e.id)).toBeDefined();
    inner.updateCreatureFades(0.2);
    expect(set.viewOf(e.id)).toBeUndefined();
  });

  it('draws the one who arrives only after the one who leaves', () => {
    const first = stage(light(boundary));
    const second = stage(light(PRESENCES[0]!), 2, first.set);
    first.set.farewell(first.e);
    second.inner.draw(second.e);
    expect(first.set.viewOf(2)!.group.visible).toBe(false);
    second.inner.updateCreatureFades(PRESENCE_FAREWELL_SECONDS);
    second.inner.draw(second.e);
    expect(first.set.viewOf(2)!.group.visible).toBe(true);
  });

  it('keeps the former exit for a Presence that is not redesigned yet', () => {
    const { set, e } = stage({ ...PRESENCES[0]!, surface: undefined });
    expect(set.farewell(e)).toBe(false);
    expect(set.viewOf(e.id)).toBeUndefined();
  });
});
