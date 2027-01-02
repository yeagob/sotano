import { describe, expect, it } from 'vitest';
import { Kairos, KAIROS_MARKS, type KairosMark } from '../src/game/kairos';

const block = (n: number): KairosMark => ({ kind: 'block', x: n, y: 0, z: 0 });
const proj = (n: number): KairosMark => ({ kind: 'projection', x: n, y: 1, z: 0, actor: n });

describe('Kairos clock and marks', () => {
  it('starts once, and refuses marks while time runs', () => {
    const k = new Kairos();
    expect(k.mark(block(1))).toBe('idle');
    expect(k.start()).toBe(true);
    expect(k.start()).toBe(false);
    expect(k.stopped).toBe(true);
  });

  it('caps the marks at five and refuses the sixth', () => {
    const k = new Kairos();
    k.start();
    for (let i = 0; i < KAIROS_MARKS; i++) expect(k.mark(block(i))).toBe('added');
    expect(k.mark(block(9))).toBe('full');
    expect(k.marks).toHaveLength(KAIROS_MARKS);
  });

  it('makes the fifth mark ready for release, with no timer', () => {
    const k = new Kairos();
    k.start();
    for (let i = 0; i < KAIROS_MARKS - 1; i++) {
      k.mark(block(i));
      expect(k.readyToRelease).toBe(false);
    }
    k.mark(block(4));
    expect(k.readyToRelease).toBe(true);
    expect(k.end()).toHaveLength(5);
    expect(k.readyToRelease).toBe(false);
  });

  it('end() hands back the marks and leaves nothing behind', () => {
    const k = new Kairos();
    k.start();
    k.mark(block(1));
    k.mark(proj(2));
    const out = k.end();
    expect(out.map(m => m.kind)).toEqual(['block', 'projection']);
    expect(k.stopped).toBe(false);
    expect(k.marks).toHaveLength(0);
    expect(k.end()).toEqual([]);
  });

  it('a new stop starts with no marks from the last one', () => {
    const k = new Kairos();
    k.start();
    k.mark(block(1));
    k.end();
    k.start();
    expect(k.marks).toHaveLength(0);
  });
});
