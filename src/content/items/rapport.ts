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
      '............',
      '.......ww...',
      '....llww....',
      '...llwww.ll.',
      '..lvwww.lvv.',
      '..vwww..vvv.',
      '..wwwwwwww..',
      '.vv..wwwvv..',
      '.vv.wwwwvd..',
      '.dd.wwvvv...',
      '...ww.......',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), v: pal('path.mind.base'), l: pal('path.mind.glow'), w: pal('bone.paper') },
  },
  hooks: [
    hook('looseCubeHit', e => { e.chargeInstead = true; }, { id: 'charge' }),
  ],
});
