import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'doom-scrolling',
  name: "Doom Scrolling",
  description: "The page has no bottom. The stone hardly moves.",
  effect: "Mining ×0.3 for this run.",
  teaching: "Before scrolling again, ask what you came looking for. If you have found it, you can stop.",
  inspiredBy: 'The Roots · Santiago Dopazo (#802)',
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  harmful: true,
  stackable: false,
  tags: ['brow', 'mind'],
  color: pal('path.mind.glow'),
  quality: 0,
  icon: {
    rows: [
      '...aaaaaa...',
      '..abccccba..',
      '..acaaaaca..',
      '..acaddaca..',
      '..aca..aca..',
      '..acabbaca..',
      '..acaaaaca..',
      '..abaddaba..',
      '...aa..aa...',
      '...bcddcb...',
      '....bccb....',
      '.....bb.....',
    ],
    palette: { a: pal('path.mind.shadow'), b: pal('path.mind.base'), c: pal('path.mind.glow'), d: pal('bone.paper') },
  },
  stats: [
    { stat: 'mining', layer: 'mul', value: 0.3 },
  ],
});
