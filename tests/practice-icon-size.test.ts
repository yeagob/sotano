import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID } from '../src/content/items';
import { validateItem } from '../src/items/validate';

const base = ITEM_BY_ID.get('bilateral')!;
const icon = (width: number, height = width, key = 'x') => ({
  rows: [key.repeat(width), ...Array<string>(height - 1).fill('.'.repeat(width))],
  palette: { x: 0 },
});

describe('practice icon authoring grid', () => {
  it.each([12, 48])('accepts a square %i grid', size => {
    expect(validateItem({ ...base, icon: icon(size) })).toEqual([]);
  });
  it.each([[48, 12], [12, 48], [24, 24]])('rejects unsupported dimensions %i×%i', (width, height) => {
    expect(validateItem({ ...base, icon: icon(width, height) })).toContain('item "bilateral": icon must be 12×12 or 48×48');
  });
  it('still rejects unassigned detail palette keys', () => {
    expect(validateItem({ ...base, icon: icon(48, 48, 'y') })).toContain('item "bilateral": icon uses "y" with no palette colour');
  });
});
