import { describe, expect, it } from 'vitest';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { Rng, RunRandom } from '../src/core/rng';

describe('simplified projections: Procrastination', () => {
  it('splits when it is hit, two splits deep, and not on death', () => {
    const main = ENEMY_BY_ID.get('procrastination')!;
    const b = ENEMY_BY_ID.get('procrastination-b')!;
    const c = ENEMY_BY_ID.get('procrastination-c')!;
    expect(main.splitOnHit).toBe(true);
    expect(main.split).toEqual(['procrastination-b', 'procrastination-b']);
    expect(b.splitOnHit).toBe(true);
    expect(b.split).toEqual(['procrastination-c', 'procrastination-c']);
    expect(c.splitOnHit).toBe(false);
    expect(c.split).toBeUndefined();
  });
});

describe('simplified projections: Avoidance', () => {
  // a stand-in for one frame's world: its own record of what the behaviour asked for
  const rig = () => {
    const hidden: boolean[] = [], shots: number[] = [], cues: string[] = [], motes: number[] = [];
    const ctx = {
      dt: 1 / 60,
      draw: () => 0.5,
      target: () => ({ id: 1, x: 2, y: 0, z: 0 }),
      dist: () => 2,
      safe: () => true,
      shootAt: () => { shots.push(1); },
      hide: (_e: unknown, h: boolean) => { hidden.push(h); },
      cue: (_e: unknown, k: string) => { cues.push(k); },
      fx: () => { motes.push(1); },
    };
    const e = { id: 4, state: 'peek', timer: 0, pulse: 0, wishX: 0, wishZ: 0, tags: new Set<string>(), body: { x: 0, y: 0, z: 0, vy: 0 } };
    const frames = (seconds: number, until?: () => boolean) => {
      const av = ENEMY_BY_ID.get('avoidance')!;
      for (let t = 0; t < seconds && !until?.(); t += 1 / 60) av.behaviour.update(e as never, ctx as never);
    };
    return { e, hidden, shots, cues, motes, frames };
  };

  it('shuts after its peek and hides', () => {
    const { e, hidden, frames } = rig();
    frames(1 / 60);
    expect(e.state).toBe('shut');
    expect(e.tags.has('shut')).toBe(true);
    expect(hidden).toEqual([true]);
  });

  it('announces itself with a few motes and a sound while still hidden, then breaks out with a hop', () => {
    const { e, hidden, shots, cues, motes, frames } = rig();
    e.state = 'shut'; e.timer = 0;
    frames(1 / 60);
    expect(e.state).toBe('omen');
    expect(cues).toEqual(['omen']);
    expect(hidden).toEqual([true]);
    frames(0.9);
    expect(e.state).toBe('omen');
    expect(motes.length).toBeGreaterThan(4);
    expect(motes.length).toBeLessThan(30);
    expect(shots).toEqual([]);
    frames(0.2, () => e.state !== 'omen');
    expect(e.state).toBe('emerge');
    expect(hidden).toEqual([true, false]);
    expect(e.tags.has('shut')).toBe(false);
    expect(e.body.vy).toBe(5.5);
    expect(cues).toEqual(['omen', 'leap']);
    expect(shots).toEqual([]);
  });

  it('shoots only after it has been out for half a second to a second, never at once', () => {
    const { e, shots, frames } = rig();
    e.state = 'emerge'; e.timer = 0.55;
    let out = 0;
    for (let t = 0; t < 3 && shots.length === 0; t += 1 / 60) { frames(1 / 60); out += 1 / 60; }
    expect(shots.length).toBe(1);
    expect(out).toBeGreaterThanOrEqual(0.5);
    expect(out).toBeLessThanOrEqual(1);
    expect(e.state).toBe('peek');
  });

  it('steps sideways while it is out, then stands still to aim', () => {
    const { e, frames } = rig();
    e.state = 'omen'; e.timer = 0;
    frames(1 / 60);
    expect(e.state).toBe('emerge');
    frames(0.1);
    expect(Math.hypot(e.wishX, e.wishZ)).toBeGreaterThan(0);
    frames(1, () => e.state === 'peek');
    expect(e.state).toBe('peek');
    expect(e.wishX).toBe(0);
    expect(e.wishZ).toBe(0);
  });

  it('stays out for its peek after the shot, then shuts again', () => {
    const { e, hidden, frames } = rig();
    e.state = 'peek'; e.timer = 1.2;
    frames(1.25);
    expect(e.state).toBe('shut');
    expect(hidden).toEqual([true]);
  });
});

describe('Avoidance: the window it stays out for, drawn on the enemy stream (#575)', () => {
  const CYCLE = 2.05;
  const DT = 1 / 60;

  // One window from its breakout until it shuts: the seconds it is visible, its shots, its cues and its draws.
  const window = (draw: () => number) => {
    const shots: number[] = [], cues: string[] = [];
    let draws = 0;
    const e = {
      id: 4, state: 'omen', timer: 0, pulse: 0, wishX: 0, wishZ: 0, hidden: true,
      tags: new Set<string>(['shut']), body: { x: 0, y: 0, z: 0, vy: 0 },
    };
    const ctx = {
      dt: DT,
      draw: () => { draws++; return draw(); },
      target: () => ({ id: 1, x: 2, y: 0, z: 0 }),
      safe: () => true,
      shootAt: () => { shots.push(1); },
      hide: (_e: unknown, h: boolean) => { e.hidden = h; },
      cue: (_e: unknown, k: string) => { cues.push(k); },
      fx: () => {},
    };
    const av = ENEMY_BY_ID.get('avoidance')!;
    let visible = 0, out = false;
    for (let i = 0; i < 60 * 30; i++) {
      av.behaviour.update(e as never, ctx as never);
      if (!e.hidden) { visible++; out = true; } else if (out) break;
    }
    return { seconds: visible * DT, shots: shots.length, cues, draws };
  };
  const seeded = (seed: number) => { const r = new Rng(seed); return () => r.next(); };

  it('lasts between its current window and five times it, for many seeds', () => {
    const lengths = Array.from({ length: 400 }, (_, i) => window(seeded(i + 1)).seconds);
    for (const s of lengths) {
      expect(s).toBeGreaterThanOrEqual(CYCLE - 2 * DT);
      expect(s).toBeLessThanOrEqual(5 * CYCLE + 2 * DT);
    }
    expect(Math.min(...lengths)).toBeLessThan(3);
    expect(Math.max(...lengths)).toBeGreaterThan(9);
  });

  it('draws once per window, and the same seed gives the same window', () => {
    const a = window(seeded(7));
    const b = window(seeded(7));
    expect(a.draws).toBe(1);
    expect(a.seconds).toBe(b.seconds);
    expect(window(seeded(8)).seconds).not.toBe(a.seconds);
  });

  it('draws from the run stream, so the same run seed gives the same window', () => {
    const run = (root: number) => { const rr = new RunRandom(root); return window(() => rr.stream('ai').next()).seconds; };
    expect(run(99)).toBe(run(99));
  });

  it('the shortest window is the old one: one full cycle with its shot', () => {
    const w = window(() => 0);
    expect(w.seconds).toBeCloseTo(CYCLE, 1);
    expect(w.shots).toBe(1);
    expect(w.cues).toEqual(['leap']);
  });

  it('the window spends its whole draw, the last peek taking the time left', () => {
    expect(window(() => 0.5).seconds).toBeCloseTo(2.05 * (1 + 4 * 0.5), 1);
  });

  it('in a long window it hops, steps, aims and shoots again each cycle, with its cues, and never omens twice', () => {
    const w = window(() => 0.9999);
    expect(w.seconds).toBeCloseTo(2.05 * 5, 1);
    expect(w.shots).toBe(5);
    expect(w.cues.filter(c => c === 'leap')).toHaveLength(5);
    expect(w.cues).not.toContain('omen');
  });
});

describe('simplified projections: Scarcity', () => {
  const scarcity = ENEMY_BY_ID.get('scarcity')!;
  const run = (ctx: Record<string, unknown>, e: Record<string, unknown>) =>
    scarcity.behaviour.update(Object.assign(e, { faction: 'projection' }) as never, { dt: 1 / 60, cue: () => {}, ...ctx } as never);

  it('walks to the nearest prize and takes it when it is in reach', () => {
    const e = { wishX: 0, wishZ: 0, body: { x: 0, z: 0 }, tags: new Set<string>() };
    run({ carried: () => 0, steal: () => false, prize: () => ({ id: -1, x: 5, y: 0, z: 0 }), toward: () => [1, 0] }, e);
    expect(e.wishX).toBe(1);
    let cued = '';
    run({ carried: () => 1, target: () => null, steal: () => true, prize: () => null, toward: () => [0, 0], cue: (_e: unknown, k: string) => { cued = k; } }, e);
    expect(cued).toBe('chirp');
  });

  it('with a prize in its hands it still grabs another', () => {
    let stole = false;
    const e = { wishX: 0, wishZ: 0, body: { x: 0, z: 0 }, tags: new Set<string>(), speed: 1, flyY: -1, hold: 0, state: 'move', timer: 0, pulse: 0 };
    run({ carried: () => 1, steal: () => { stole = true; return true; }, target: () => null, near: () => null, dist: () => 99, toward: () => [0, 0], prize: () => null }, e);
    expect(stole).toBe(true);
  });
});

describe('simplified projections: Isolation', () => {
  it('raises its ice wall once, and never again', () => {
    const iso = ENEMY_BY_ID.get('isolation')!;
    const asked: string[] = [];
    const ctx = { dt: 1 / 60, arena: (_e: unknown, what: string) => asked.push(what) };
    const e = { timer: 0, tags: new Set<string>(), seq: 0, body: { x: 0, y: 0, z: 0 } };
    const emit = iso.behaviour as unknown as { update: (e: unknown, c: unknown) => void };
    emit.update(e, { ...ctx, dt: 3 } as never);
    emit.update(e, { ...ctx, dt: 3 } as never);
    expect(asked).toEqual(['ice']);
  });
});
