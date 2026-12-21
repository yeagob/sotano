import { describe, expect, it } from 'vitest';
import { GUIDE_FIRST } from '../src/content/book/achievement-guide';
import { ACHIEVEMENT_GUIDE_START, POTION_GUIDE_START, TOTAL_GUIDE_PAGES } from '../src/content/book/practice-guide';
import { bookSectionAtLastPage } from '../src/game/book-section-achievements';
import { RootsBook, rootsLayout } from '../src/game/roots-book';

const layout = rootsLayout();
const endings = [GUIDE_FIRST - 1, POTION_GUIDE_START - 1, ACHIEVEMENT_GUIDE_START - 1, GUIDE_FIRST + TOTAL_GUIDE_PAGES - 1];

describe('the book section achievement boundaries', () => {
  it('uses the last displayed page of each section, never the first page of the next section', () => {
    expect(endings.map(bookSectionAtLastPage)).toEqual(['tutorial', 'practices', 'potions', 'achievements']);
    for (const page of [...endings.map(n => n + 1).filter(n => !endings.includes(n)), 69]) {
      expect(bookSectionAtLastPage(page)).toBeUndefined();
    }
  });

  it('encounters all four section endings on genuine forward laps, not on restore or backtracking', () => {
    const awards: string[] = [];
    const book = new RootsBook({
      pages: 82, current: 1, guidePages: TOTAL_GUIDE_PAGES,
      onForwardTurn: (from, to) => {
        expect(to).toBe(from + 1);
        const s = bookSectionAtLastPage(to);
        if (s) awards.push(s);
      },
    });
    const lap = (order: readonly string[]) => {
      for (const room of order) book.enterRoom(room);
    };
    const forward = [...layout.ring.slice(1), layout.ring[0]];
    const back = [...layout.ring.slice(1)].reverse().concat(layout.ring[0]);
    for (let i = 1; i < endings.at(-1)!; i++) lap(forward);
    expect(awards).toEqual(['tutorial', 'practices', 'potions', 'achievements']);
    book.importState(book.exportState());
    lap(back);
    expect(awards).toHaveLength(4);
  });
});
