// The ?test FPS counter (src/debug/fps-counter.ts): the pure measuring over fake frame times, the gate that creates nothing
// without ?test, and the two keys it reads in both catalogs.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { FrameWindow, mountFpsCounter } from '../src/debug/fps-counter';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';

afterEach(() => vi.unstubAllGlobals());

describe('FrameWindow', () => {
  it('reports the frame rate of the frames in the last second', () => {
    const w = new FrameWindow();
    for (let i = 0; i < 120; i++) w.add(1 / 60);
    expect(w.fps()).toBe(60);
    expect(w.worstMs()).toBe(17);
  });

  it('returns the largest frame time of the last second', () => {
    const w = new FrameWindow();
    for (let i = 0; i < 30; i++) w.add(0.016);
    w.add(0.048);
    for (let i = 0; i < 10; i++) w.add(0.02);
    expect(w.worstMs()).toBe(48);
  });

  it('forgets a spike once it is more than a second old', () => {
    const w = new FrameWindow();
    w.add(0.2);
    for (let i = 0; i < 100; i++) w.add(0.016);
    expect(w.worstMs()).toBe(16);
  });

  it('reads zero before any frame', () => {
    const w = new FrameWindow();
    expect(w.fps()).toBe(0);
    expect(w.worstMs()).toBe(0);
  });
});

describe('mountFpsCounter', () => {
  it('creates nothing without ?test', () => {
    // no document is stubbed: touching the DOM here would throw in the node test environment
    expect(mountFpsCounter(new URLSearchParams(''))).toBeNull();
    expect(mountFpsCounter(new URLSearchParams('seed=ABCD'))).toBeNull();
  });

  it('mounts one box with ?test and reads the frames it is given', () => {
    const appended: unknown[] = [];
    const makeEl = () => {
      const e: Record<string, any> = { style: {}, textContent: '', append() {}, setAttribute() {} };
      return e;
    };
    vi.stubGlobal('document', {
      createElement: makeEl,
      body: { append: (x: unknown) => appended.push(x) },
    });
    const counter = mountFpsCounter(new URLSearchParams('test'));
    expect(counter).not.toBeNull();
    expect(appended).toHaveLength(1);
    for (let i = 0; i < 40; i++) counter!.frame(1 / 60);
    const box = appended[0] as { id: string };
    expect(box.id).toBe('test-fps');
  });

  it('has the worst-frame key in both locales', () => {
    expect(EN.messages['test.fps.worst' as keyof typeof EN.messages]).toBeDefined();
    expect(ES.messages['test.fps.worst' as keyof typeof ES.messages]).toBeDefined();
  });
});
