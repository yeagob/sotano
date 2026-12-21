import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'thinkwaitfast',
  name: 'Thinking, Waiting, Fasting',
  description: 'Three quiet skills: intentions reach further, you recover longer after a hit, and luck finds you.',
  effect: 'Straight flight ×1.25. +0.6 s of invulnerability after being hit. Luck +1. Each copy adds the same bonuses; straight flight adds up to ×1.5 with two copies.',
  inspiredBy: 'Siddhartha (Hermann Hesse): "I can think, I can wait, I can fast"',
  pools: { treasure: 1 },
  tags: ['crown', 'mind', 'will'],
  color: pal('path.mind.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '......pp....',
      '.....pplv...',
      '.....lvv....',
      '...ppppp....',
      '..pplllvv...',
      '...vvvvd....',
      '....ppppp...',
      '..pppllllv..',
      '.pllllvvvvd.',
      '..vvvvdddd..',
      '............',
    ],
    palette: { d: pal('path.mind.shadow'), l: pal('path.mind.glow'), p: pal('bone.paper'), v: pal('path.mind.base') },
  },
  stats: [
    { stat: 'range', layer: 'mul', value: 1.25 },
    { stat: 'invuln', layer: 'add', value: 0.6 },
    { stat: 'luck', layer: 'add', value: 1 },
  ],
});
