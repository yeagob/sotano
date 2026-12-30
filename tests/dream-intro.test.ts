import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DREAM, DreamClock, DreamStart, dreamCanSkip, dreamFrame, dreamLids } from '../src/content/dream-intro';
import { ScreenAwake } from '../src/game/screen-awake';
import { HOME_WALK } from '../src/game/vigil-lap';
import { locales } from '../src/i18n';

describe('the opening cinematic (#1285)', () => {
  it('opens the eyes, blinks twice and closes them', () => {
    const shut: number[] = [];
    let was = false;
    for (let t = 2; t < DREAM.walk; t += 0.01) {
      const now = dreamLids(t) < 0.01;
      if (now && !was) shut.push(t);
      was = now;
    }
    expect(dreamLids(0)).toBe(0);
    expect(dreamLids(4)).toBe(1);
    expect(shut).toHaveLength(3);
    expect(shut[2]).toBeLessThan(DREAM.close[1]);
  });

  it('never jumps', () => {
    for (let t = 0; t < DREAM.walk; t += 0.01) expect(Math.abs(dreamLids(t + 0.01) - dreamLids(t))).toBeLessThan(0.06);
  });

  it('keeps the world covered until the hit and clear at the end', () => {
    expect(dreamFrame(DREAM.hit).veil).toBe(1);
    expect(dreamFrame(DREAM.hit - 0.1).flame).toBe(1);
    const end = dreamFrame(DREAM.walk);
    expect(end.veil).toBe(0);
    expect(end.flame).toBe(0);
    expect(end.wake).toBeCloseTo(1);
    expect(end.face).toBe(1);
  });

  it('has one voice in the bedroom, the mother', () => {
    expect(dreamFrame(DREAM.mother + 0.1).mother).toBe(true);
    expect(dreamFrame(1).mother).toBe(false);
    expect(dreamFrame(7.2).mother).toBe(false);
  });

  it('only permits and advertises a skip once the bedroom door is fully shut', () => {
    for (const t of [0, DREAM.mother, DREAM.mother + 1.9, DREAM.door[0], DREAM.door[1] - 0.01]) {
      expect(dreamCanSkip(t)).toBe(false);
      expect(dreamFrame(t).hint).toBe(false);
    }
    for (const t of [DREAM.door[1], 12, 18.3, 60]) {
      expect(dreamCanSkip(t)).toBe(true);
      expect(dreamFrame(t).hint).toBe(true);
    }
  });

  it('holds still with reduced motion', () => {
    expect(dreamFrame(10, true).turn).toBe(0);
    expect(dreamFrame(DREAM.hit, true).flare).toBe(0);
  });

  it('waits for the world at the hit, and not for ever', () => {
    const c = new DreamClock();
    for (let i = 0; i < 60 * 15; i++) c.step(1 / 60, false);
    expect(c.t).toBe(DREAM.hit);
    c.step(1 / 60, true);
    expect(c.t).toBeGreaterThan(DREAM.hit);
    const stuck = new DreamClock();
    for (let i = 0; i < 60 * 60 && stuck.t < DREAM.walk; i++) stuck.step(1 / 60, false);
    expect(stuck.t).toBeGreaterThanOrEqual(DREAM.walk);
  });

  it('starts by itself when the browser lets it sound', () => {
    const s = new DreamStart();
    s.step(0.1, true, false);
    expect(s.running).toBe(false);
    s.step(0.1, true, true);
    expect(s.running).toBe(true);
    expect(s.asking).toBe(false);
  });

  it('asks for a press when the browser keeps it silent, then starts', () => {
    const s = new DreamStart();
    for (let i = 0; i < 600; i++) s.step(1 / 60, false, true);
    expect(s.asking).toBe(true);
    expect(s.running).toBe(false);
    s.press();
    s.step(1 / 60, true, true);
    expect(s.asking).toBe(false);
    expect(s.running).toBe(true);
  });

  it('keeps waiting for the press once the speaker is touched', () => {
    const s = new DreamStart();
    s.wait();
    for (let i = 0; i < 600; i++) s.step(1 / 60, true, true);
    expect(s.asking).toBe(true);
    expect(s.running).toBe(false);
    s.press();
    s.step(1 / 60, true, true);
    expect(s.running).toBe(true);
  });

  it('starts after a press even if the sound never comes', () => {
    const s = new DreamStart();
    s.press();
    for (let i = 0; i < 150; i++) s.step(1 / 60, false, false);
    expect(s.running).toBe(true);
  });

  it('keeps the screen from dimming until it ends, also after a change of tab', async () => {
    const locks: { released: boolean }[] = [], heard = new Set<() => void>();
    const page = { visibilityState: 'visible' as DocumentVisibilityState, addEventListener: (_: string, f: () => void) => heard.add(f), removeEventListener: (_: string, f: () => void) => heard.delete(f) };
    const wake = { request: async () => { const lock = { released: false, release: async () => { lock.released = true; } }; locks.push(lock); return lock; } };
    const settle = () => new Promise(r => setTimeout(r));
    const awake = new ScreenAwake(page as never, wake as never);
    awake.hold();
    await settle();
    awake.hold();
    await settle();
    expect(locks).toHaveLength(1);
    locks[0]!.released = true;
    for (const f of heard) f();
    await settle();
    expect(locks).toHaveLength(2);
    awake.release();
    expect(locks[1]!.released).toBe(true);
    expect(heard.size).toBe(0);
  });

  it('leaves a breath between the lines of the walk, and ends before the song', () => {
    const { stops, seconds } = HOME_WALK;
    stops.forEach((s, i) => expect((stops[i + 1]?.at ?? seconds + 0.7) - s.at - s.for).toBeGreaterThan(0.69));
    expect(DREAM.walk + seconds).toBeLessThan(DREAM.song);
  });

  it('has the song and every voice in every language', () => {
    expect(existsSync('public/audio/intro/requiem-cade-intro.mp3')).toBe(true);
    for (const { code } of locales()) for (const who of ['mother', 'where', ...HOME_WALK.stops.map(s => s.line.split('.').pop())]) expect(existsSync(`public/audio/intro/${code}/${who}.mp3`)).toBe(true);
  });
});
