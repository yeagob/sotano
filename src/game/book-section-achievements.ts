import type { BookAchievementSection } from '../content/achievements';
import { GUIDE_FIRST } from '../content/book/achievement-guide';
import { ACHIEVEMENT_GUIDE_START, POTION_GUIDE_START, TOTAL_GUIDE_PAGES } from '../content/book/practice-guide';

/** Compare presentation pages; the authored numbers of story-book pages never enter this mapping. */
export function bookSectionAtLastPage(page: number): BookAchievementSection | undefined {
  if (page === GUIDE_FIRST - 1) return 'tutorial';
  if (page === POTION_GUIDE_START - 1) return 'practices';
  if (page === ACHIEVEMENT_GUIDE_START - 1) return 'potions';
  if (page === GUIDE_FIRST + TOTAL_GUIDE_PAGES - 1) return 'achievements';
  return undefined;
}
