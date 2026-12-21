import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'satori',
  name: 'Satori',
  description: 'A sudden awakening: everything you do is a little more of everything.',
  effect: 'Force +1.5, fire rate +1, speed +30%, straight flight ×1.3, jump ×1.3, mining ×1.3, luck +2. Each copy adds every bonus again; the ×1.3 bonuses add up to ×1.6 with two copies.',
  pools: { treasure: 1, vault: 2 },
  tags: ['crown', 'body', 'mind', 'emotion', 'will'],
  color: pal('path.body.glow'),
  quality: 4,
  icon: {
    rows: [
      '............',
      '....yyyyh...',
      '..yyyyhh....',
      '..yyh.......',
      '.yyh........',
      '.yh...hh.hy.',
      '.yh...hh.hy.',
      '.yyh....hyy.',
      '..yyhhhhyy..',
      '...yyyyyy...',
      '....yyyy....',
      '............',
    ],
    palette: { h: pal('light.core'), y: pal('light.gold') },
  },
  stats: [
    { stat: 'damage', layer: 'add', value: 1.5 },
    { stat: 'fireRate', layer: 'add', value: 1 },
    { stat: 'moveSpeed', layer: 'add', value: 0.3 },
    { stat: 'range', layer: 'mul', value: 1.3 },
    { stat: 'jump', layer: 'mul', value: 1.3 },
    { stat: 'luck', layer: 'add', value: 2 },
    { stat: 'mining', layer: 'mul', value: 1.3 },
  ],
});
