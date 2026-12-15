import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** Half-hearts healed by each brew and each cook: a quarter heart. */
export const APPRENTICE_HEAL = 0.5;

export default defineItem({
  id: 'apprenticeship',
  name: 'Apprenticeship',
  description: 'The hands learn the table before the head does.',
  effect: 'Every brew and cook heals you a quarter heart. Brewed flasks come out iced: a timed potion lasts 60 seconds longer.',
  inspiredBy: 'The craft apprenticeship (guild tradition)',
  pools: { treasure: 1 },
  tags: ['throat', 'mind', 'tables'],
  color: pal('path.mind.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '.......phh..',
      '...p..phhp..',
      '..h..phhp...',
      '...p.hi.....',
      '..hhpphhhp..',
      '.hbbbbbbbbh.',
      '..phhbbbbp..',
      '...ppbbbi...',
      '....pbbi....',
      '...hhhhhp...',
      '............',
    ],
    palette: { i: pal('ink.bevel'), b: pal('path.mind.base'), p: pal('chakra.throat.base'), h: pal('bone.paper') },
  },
  hooks: [
    // the bulb's brew comes out iced (alembic.ts reads `iced` back from the event)
    hook('brew', e => { e.iced = true; }, { id: 'apprentice-ice', priority: 20 }),
    hook('brew', (_e, api) => api.heal(APPRENTICE_HEAL, 'apprenticeship'), { id: 'apprentice-brew', priority: 200 }),
    hook('cook', (_e, api) => api.heal(APPRENTICE_HEAL, 'apprenticeship'), { id: 'apprentice-cook', priority: 200 }),
  ],
});
