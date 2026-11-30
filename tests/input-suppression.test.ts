// A card's answer suppresses its action until the input is up AND its last press was read (input.ts poll).

import { describe, expect, it } from 'vitest';
import { suppressionLifts } from '../src/input/input';

describe('a suppressed action (input.ts)', () => {
  it('lifts once the input is up and no press is waiting', () => {
    expect(suppressionLifts(false, false)).toBe(true);
  });

  it('stays while the input is held', () => {
    expect(suppressionLifts(true, false)).toBe(false);
  });

  it('stays while a fast click press is still unread, so it cannot dismiss the next card', () => {
    expect(suppressionLifts(false, true)).toBe(false);
  });
});
