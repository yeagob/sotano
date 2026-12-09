import { pal } from '../palette';
import { defineItem } from '../../items/types';

export const FREEDIVING_ID = 'freediving';
/** The familiar blue remains: the player sees further through it, not through walls or lava. */
export function divingVisibility(kind: string, far: number, hasPractice: boolean): number {
  return kind === 'water' && hasPractice ? far * 2.4 : far;
}

export default defineItem({
  id: FREEDIVING_ID, name: 'Freediving',
  description: 'Beneath the port the bustle goes quiet. Between two breaths, there is time to look around.',
  effect: 'Collect it below the harbour dive marker to refill your breath. Your underwater breath lasts four times as long (8 to 32 seconds at base). Water stays blue, but you can see more than twice as far.',
  inspiredBy: 'Freediving: travelling under water on a single breath.',
  pools: { secret: 1 }, rarity: 'unique', quality: 2, tags: ['root', 'body'], color: pal('path.body.glow'),
  icon: {
    rows: [
      '....c.......',
      '...cac......',
      '....c...c...',
      '...........c',
      '....aa......',
      '...abba.....',
      '..abbbaa....',
      '.abbbbba....',
      'abbbbba.....',
      '.aaaa....bb.',
      '......aabba.',
      '.....aaaa...',
    ],
    palette: { a: pal('path.body.dark'), b: pal('path.body.base'), c: pal('path.body.glow') },
  },
  stats: [{ stat: 'breath', layer: 'mul', value: 4 }],
});
