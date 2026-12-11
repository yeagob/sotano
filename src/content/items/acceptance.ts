import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'acceptance',
  name: 'Acceptance',
  description: 'When you learn to want what you already have, happiness is no longer somewhere else.',
  effect: 'Your own bomb and thrown-block explosions no longer damage you. +1 heart container.',
  hideVisibleCredit: true,
  inspiredBy: 'Radical acceptance (Dialectical Behaviour Therapy)',
  pools: { treasure: 1 },
  tags: ['heart', 'emotion'],
  color: pal('path.emotion.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '.....aa.....',
      '....abba....',
      '.a..abba..a.',
      '.aa.abba.aa.',
      '.aba.aa.aba.',
      '..abaaaaba..',
      '...abbbba...',
      '....aaaa....',
      '..cccccccc..',
      '............',
      '............',
    ],
    palette: { a: pal('path.mind.glow'), b: pal('limestone.hi'), c: pal('path.body.dark') },
  },
  stats: [{ stat: 'maxHearts', layer: 'add', value: 1 }],
  hooks: [
    hook('actorDamage', (e, api) => {
      if (api.isPlayer(e.owner) && e.kind === 'explosion') e.cancel();
    }, { id: 'no-self-harm', priority: 100, target: 'player' }),
  ],
});
