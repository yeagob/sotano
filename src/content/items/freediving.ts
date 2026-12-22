import { pal } from '../palette';
import { defineItem } from '../../items/types';

export const FREEDIVING_ID = 'freediving';
/** The familiar blue remains: the player sees further through it, not through walls or lava. */
export function divingVisibility(kind: string, far: number, hasPractice: boolean): number {
  return kind === 'water' && hasPractice ? far * 2.4 : far;
}

export default defineItem({
  id: FREEDIVING_ID, name: 'Wu Wei',
  description: "When you stop fighting the current, it carries you",
  effect: 'Pick it up beneath the harbour dive marker to refill your air. Recover air twice as fast when you can breathe. While fully underwater: 4× breath (8 to 32 s at base), 2.4× view range, +90% swim speed, +60% upward speed and +35% damage to submerged foes (up to +6 points per hit). Press and hold jump from the water to leap about ten blocks above the surface.',
  pools: { secret: 1 }, rarity: 'unique', quality: 2, tags: ['root', 'body'], color: pal('path.body.glow'),
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '...................ggg..........................',
      '..................g...g.........................',
      '.................g.....g........g...............',
      '.................g.....g.......g.g..............',
      '.................g.....g........g...............',
      '..................g...g.........................',
      '...................ggg...ggg....................',
      '........................g...g.........dd........',
      '........................g...g.........dd........',
      '........................g...g.........dd........',
      '.........................ggg....aaa...dd........',
      '..............................aahhhaa.dd........',
      '..............................ahaaaaaadd........',
      '.............................ahhaffffddd........',
      '.............................ahhaffffda.........',
      '.......................aaaa..ahhaaaaaaa.....a...',
      '.....................aaeeeeaaaahhhhha.aaaaaaf...',
      '...................aaeeeeeeeeaaahhhaaaaffffff...',
      '..................aeeeeffffafea.aaaaafffaaaaa...',
      '.................aeeeeffffffaaaaaaffffaa........',
      '................aeeefffeeeeffffffffaaa..........',
      '...............aeeefffeeeeeaaaaafaa.............',
      '..............aeefffeeeeeeeea...a...............',
      '.............aabeefeeeeeeeaa....................',
      '.............abbbabeeeeeea......................',
      '.............abbabbbeeeaa.......................',
      '............abbbabbbbaa.........................',
      '............abbabbbba...........................',
      '....aaaaaaaabbabbbba............................',
      '...accccabbbbabbbbba............................',
      '..accccccabbbabbbba.............................',
      '.accccccaaaaabbbba..............................',
      '..acaaaaaaaabbbba...............................',
      '..aa..acccabbbbba...............................',
      '.....acccccabbba................................',
      '.....accccaaaa..................................',
      '....acccaa......................................',
      '...accaa........................................',
      '....aa..........................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x211d32, 'b': 0x342f49, 'c': 0x40baab, 'd': 0x458b88, 'e': 0x52759c, 'f': 0x8fcbee, 'g': 0xbcf3ed, 'h': 0xd58c69 },
  },
  stats: [{ stat: 'breath', layer: 'mul', value: 4 }],
});
