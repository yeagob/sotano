import { describe, expect, it } from 'vitest';
import { CHAKRA_THRESHOLD, CHAKRAS } from '../src/content/chakras';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { BEADS_PER_CORD, CORDS, FLOATING, HANGING, KEEPSAKE_INK, KEEPSAKE_ROOM, KEEPSAKES, progressKey, progressLook, type HeldPractice } from '../src/content/keepsakes';
import { pal } from '../src/content/palette';
import { FLOAT_AT, HANG_AT, ROOT_AT, rootStrand } from '../src/render/around-view';
import { PATH_MARKS, sleeveRoll } from '../src/render/arm-progress';

const hold = (...ids: string[]): HeldPractice[] => ids.map((id, uid) => ({ uid, def: ITEM_BY_ID.get(id)! }));
const ofPath = (tag: string, n: number) => ITEMS.filter(i => !i.harmful && i.id !== 'kundalini' && i.tags?.includes(tag)).slice(0, n).map(i => i.id);

describe('the keepsakes of the practices', () => {
  it('gives every practice its own trace, and a burden none', () => {
    expect(ITEMS.filter(i => !i.harmful && !KEEPSAKES[i.id]).map(i => i.id)).toEqual([]);
    expect(ITEMS.filter(i => i.harmful && KEEPSAKES[i.id]).map(i => i.id)).toEqual([]);
  });

  it('draws every form with known inks', () => {
    for (const [form, rows] of Object.entries({ ...HANGING, ...FLOATING })) {
      expect(new Set(rows.map(r => r.length)).size, form).toBe(1);
      for (const ch of rows.join('')) expect('.agd*'.includes(ch) || ch in KEEPSAKE_INK, `${form} ${ch}`).toBe(true);
    }
    for (const token of Object.values(KEEPSAKE_INK)) expect(pal(token)).toBeGreaterThanOrEqual(0);
    for (const c of CHAKRAS) expect(PATH_MARKS[c].every(r => r.length === 5), c).toBe(true);
  });

  it('shows nothing at the start of a run', () => {
    expect(progressLook([])).toMatchObject({ path: null, depth: 0, beads: [], keepsakes: [] });
    expect(sleeveRoll(0)).toBe(0);
    expect(sleeveRoll(1)).toBeGreaterThan(0);
  });

  it('follows the most cultivated path and keeps the first on a tie', () => {
    const heart = ofPath('heart', 3), crown = ofPath('crown', 2);
    expect(progressLook(hold(...crown, ...heart))).toMatchObject({ path: 'heart', depth: 3 });
    expect(progressLook(hold(...crown, ...heart.slice(0, 2))).path).toBe('crown');
  });

  it('turns white once the seven paths are open', () => {
    const open = CHAKRAS.flatMap(c => ofPath(c, CHAKRA_THRESHOLD));
    expect(progressLook(hold(...open)).path).toBe('all');
    expect(progressLook(hold(...open.slice(0, -1))).path).not.toBe('all');
    expect(Object.values(progressLook(hold('kundalini')).grown)).toEqual(CHAKRAS.map(() => 1));
  });

  it('threads a dull bead for a burden and counts it on no path', () => {
    const burden = ITEMS.find(i => i.harmful)!;
    const look = progressLook(hold(burden.id));
    expect(look.beads).toHaveLength(1);
    expect(look.beads[0]!.dull).toBe(true);
    expect(look.path).toBeNull();
    expect(look.keepsakes).toEqual([]);
  });

  it('never shows more than the room allows, and keeps the latest', () => {
    const ids = ITEMS.filter(i => !i.harmful).map(i => i.id), look = progressLook(hold(...ids));
    for (const place of ['hang', 'float', 'worn']) {
      const shown = look.keepsakes.filter(k => k.keepsake.place === place);
      expect(shown.length).toBeLessThanOrEqual(KEEPSAKE_ROOM);
      expect(new Set(shown.map(k => k.keepsake.form)).size).toBe(shown.length);
    }
    expect(look.keepsakes.at(-1)!.id).toBe(ids.at(-1));
    expect(look.beads).toHaveLength(BEADS_PER_CORD * CORDS);
  });

  it('changes its key when a practice is gained or lost', () => {
    const held = hold('satori', 'shield');
    expect(progressKey(held)).not.toBe(progressKey(held.slice(1)));
  });

  it('keeps clear of the centre of the view', () => {
    for (const [x] of FLOAT_AT) expect(Math.abs(x)).toBeGreaterThan(0.8);
    for (const x of HANG_AT) expect(Math.abs(x)).toBeLessThan(0.45);
    for (const c of CHAKRAS) {
      const side = ['left', 'right'].includes(ROOT_AT[c].edge), { cells } = rootStrand(c);
      for (const cell of cells) expect(Math.abs(side ? cell.x : cell.y), c).toBeLessThan(0.11);
      expect(rootStrand(c)).toEqual(rootStrand(c));
    }
  });
});
