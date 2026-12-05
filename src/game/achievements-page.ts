// The menu's Achievements section in the page (issue #503): draws achievements-view.ts into `#achievements` each time
// the section opens and when the language changes while it is open. It holds the save record the game was given
// (main.ts), the same object the achievement keeper updates, and only reads it: nothing here tracks, unlocks or writes.

import { onLocaleChange } from '../i18n';
import type { AchievementState } from './achievements';
import { achievementsHtml } from './achievements-view';
import type { LandingMenu } from './landing-menu';

export function initAchievementsPage(menu: LandingMenu, record: Pick<AchievementState, 'achievements'>) {
  const el = document.getElementById('achievements');
  if (!el) return;
  const draw = () => { el.innerHTML = achievementsHtml(record); };
  menu.whenShown('achievements', draw);
  onLocaleChange(() => { if (menu.current === 'achievements') draw(); });
}
