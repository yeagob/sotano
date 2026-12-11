import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'rapport',
  name: 'Rapport',
  description: 'Two things that understand each other pass the current along.',
  effect: 'Negative intentions charge loose blocks. The third hit detonates the block like a bomb, where bombs work. Kicked or thrown charged blocks zap hostile projections while moving: 2 blocks at one charge; 4 blocks and double damage at two. Positive intentions still place blocks.',
  inspiredBy: 'Rapport, the working alliance of therapy (Carl Rogers, On Becoming a Person, 1961)',
  pools: { treasure: 1 },
  tags: ['heart', 'emotion', 'electric', 'blocks'],
  color: pal('path.emotion.glow'),
  quality: 2,
  icon: {
    rows: [
      '........cccc',
      '........bbaa',
      '........bbaa',
      '......ddbbaa',
      '.....dd.....',
      '....ddddd...',
      '......dd....',
      '.....dd.....',
      'cccc.d......',
      'bbaa........',
      'bbaa........',
      'bbaa........',
    ],
    palette: { a: pal('path.emotion.dark'), b: pal('path.emotion.base'), c: pal('path.emotion.glow'), d: pal('bone.paper') },
  },
  hooks: [
    hook('looseCubeHit', e => { e.chargeInstead = true; }, { id: 'charge' }),
  ],
});
