import { pal } from '../palette';
import { defineItem } from '../../items/types';

export const FREEDIVING_ID = 'freediving';
/** The familiar blue remains: the player sees further through it, not through walls or lava. */
export function divingVisibility(kind: string, far: number, hasPractice: boolean): number {
  return kind === 'water' && hasPractice ? far * 2.4 : far;
}

export default defineItem({
  id: FREEDIVING_ID, name: 'Wu Wei',
  description: 'Beneath the port the bustle goes quiet. When you stop fighting the current, it carries you.',
  effect: 'Pick it up beneath the harbour dive marker to refill your air. Recover air twice as fast when you can breathe. While fully underwater: 4× breath (8 to 32 s at base), 2.4× view range, +90% swim speed, +60% upward speed and +35% damage to submerged foes (up to +6 points per hit). Press and hold jump from the water to leap about ten blocks above the surface.',
  inspiredBy: 'Wu wei, acting without forcing (Tao Te Ching, chapter 37).',
  pools: { secret: 1 }, rarity: 'unique', quality: 2, tags: ['root', 'body'], color: pal('path.body.glow'),
  icon: {
    rows: [
      '............',
      '..c..dd.....',
      '....dcbd....',
      '..b..bb.....',
      '.........cc.',
      '...ddcccbcc.',
      '..dcccb..bc.',
      '.dcaccc...c.',
      '..cccbcc....',
      '...bba.b....',
      '...b........',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.emotion.base'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stats: [{ stat: 'breath', layer: 'mul', value: 4 }],
});
