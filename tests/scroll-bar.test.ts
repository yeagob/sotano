import { describe, expect, it } from 'vitest';
import { scrollTopAt, thumbOf } from '../src/game/scroll-bar';

describe('the scroll bar of a window', () => {
  const box = (scrollTop: number) => ({ scrollTop, clientHeight: 350, scrollHeight: 850 });

  it('shows nothing when everything fits', () => {
    expect(thumbOf({ scrollTop: 0, clientHeight: 350, scrollHeight: 350 }, 350)).toBeNull();
  });

  it('goes from the top of the track to its end', () => {
    expect(thumbOf(box(0), 350)!.top).toBe(0);
    const end = thumbOf(box(500), 350)!;
    expect(end.top + end.size).toBeCloseTo(350);
  });

  it('keeps a thumb that can be grabbed in a very long list', () => {
    expect(thumbOf({ scrollTop: 0, clientHeight: 100, scrollHeight: 9000 }, 100)!.size).toBe(28);
  });

  it('dragging the thumb is the inverse of scrolling, and stops at both ends', () => {
    for (const top of [0, 120, 500]) expect(scrollTopAt(box(0), 350, thumbOf(box(top), 350)!.top)).toBeCloseTo(top);
    expect(scrollTopAt(box(0), 350, -40)).toBe(0);
    expect(scrollTopAt(box(0), 350, 900)).toBe(500);
  });
});
