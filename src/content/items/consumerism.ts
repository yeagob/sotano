import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'consumerism',
  name: "Compulsive Shopping",
  description: "The thrill of buying fades once you pay; what you grow within goes with you on your way.",
  effect: "Carry one fewer block. Placement reach is reduced by 15% and throw speed by 15%.",
  teaching: "Sometimes you shop to soothe anxiety or to feel a little happier. The thrill of buying soon fades, and the thing you wanted so much can end up gathering dust. When you feel like buying something, pause and ask yourself: “Do I want this, or do I want the feeling I hope buying it will give me?” If you’re looking to feel better, think about how you could spend that time and money on growing instead, like learning something new, picking up a hobby again, or travelling.",
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  harmful: true,
  stackable: false,
  tags: ['solar', 'will'],
  color: pal('path.will.glow'),
  quality: 0,
  icon: {
    rows: [
      '...cccccc...',
      '.aadaaaadaa.',
      'cadddaadddab',
      '.adaaaadaaa.',
      'cadddaadddab',
      'caaadaaaadab',
      'cadddaadddab',
      '.aadaaaadaa.',
      '.bcaaaaaacb.',
      '..baddddab..',
      '...aaaaaa...',
      '............',
    ],
    palette: { a: pal('heart.black.base'), b: pal('bone.faded'), c: pal('bone.dim'), d: pal('mat.youngleaf.hi') },
  },
  stats: [
    { stat: 'carry', layer: 'add', value: -1 },
    { stat: 'reach', layer: 'mul', value: 0.85 },
    { stat: 'throw', layer: 'mul', value: 0.85 },
  ],
});
