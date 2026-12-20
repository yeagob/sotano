import type { BookAchievementSection } from '../content/achievements';
import { GUIDE_FIRST } from '../content/book/achievement-guide';
import { PRACTICE_GUIDE_START, TOTAL_GUIDE_PAGES } from '../content/book/practice-guide';

/** Compare presentation pages; the authored numbers of story-book pages never enter this mapping. */
export function bookSectionAtLastPage(page: number): BookAchievementSection | undefined {
  if (page === GUIDE_FIRST - 1) return 'tutorial';
  if (page === PRACTICE_GUIDE_START - 1) return 'achievements';
  if (page === GUIDE_FIRST + TOTAL_GUIDE_PAGES - 1) return 'practices';
  return undefined;
}
