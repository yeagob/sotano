import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** Half-hearts healed by each brew and each cook: a quarter heart. */
export const APPRENTICE_HEAL = 0.5;

export default defineItem({
  id: 'apprenticeship',
  name: 'Learning',
  description: 'Knowledge is information; wisdom is action.',
  effect: 'Cooking or brewing restores a quarter heart. You brew iced potions: timed effects last 60 seconds longer. Each extra copy adds another quarter heart and 30 seconds.',
  inspiredBy: 'The craft apprenticeship (guild tradition)',
  pools: { treasure: 1 },
  tags: ['throat', 'mind', 'tables'],
  color: pal('path.mind.glow'),
  quality: 2,
  icon: {
    rows: [
      '.........hh.',
      '..h......hw.',
      '.h...h..hw..',
      '..h.h..hw...',
      '.....hww....',
      '...dhwwddd..',
      'h.hbhhbbbh.h',
      'hhhhhhhhhhhh',
      '.bhbbbbbbbd.',
      '.bhbbbbbbbd.',
      '..bbbbbbbd..',
      '...dddddd...',
    ],
    palette: { w: pal('copper.hi'), b: pal('path.mind.base'), d: pal('path.mind.shadow'), h: pal('bone.paper') },
  },
  hooks: [
    // One hook per copy. Count the first independently of any ice in the recipe.
    hook('brew', e => {
      e.iced = true;
      e.extraSeconds = e.extraSeconds === undefined ? 0 : e.extraSeconds + 30;
    }, { id: 'apprentice-ice', priority: 20 }),
    hook('brew', (_e, api) => api.heal(APPRENTICE_HEAL, 'apprenticeship'), { id: 'apprentice-brew', priority: 200 }),
    hook('cook', (_e, api) => api.heal(APPRENTICE_HEAL, 'apprenticeship'), { id: 'apprentice-cook', priority: 200 }),
  ],
});
