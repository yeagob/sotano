import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'selfefficacy',
  name: 'Faith',
  description: 'Believing you can climb makes the climb possible.',
  effect: 'A projection hit by an intention runs away from you for 3 seconds instead of attacking, then cannot be scared again for 5 to 10 seconds. Mountain goats and eagles become allies. Reach +1 block.',
  inspiredBy: 'Self-efficacy (Albert Bandura, 1977)',
  pools: { treasure: 1 },
  tags: ['sacral', 'will', 'intent'],
  color: pal('path.will.glow'),
  quality: 3,
  // Faith: a small pennant above a steep snow ridge; the goal is in sight.
  icon: {
    rows: [
      '............',
      '.....cdddd..',
      '.....cddd...',
      '.....c......',
      '....ccc.....',
      '...ccccb....',
      '...ccbcba.c.',
      '..cbbabbacc.',
      '..bbbaabccb.',
      '.bbbaaabbba.',
      '.bbaaaabbaa.',
      '............',
    ],
    palette: { a: pal('rock.f2.dark'), b: pal('path.emotion.glow'), c: pal('bone.paper'), d: pal('path.will.glow') },
  },
  stats: [{ stat: 'reach', layer: 'add', value: 1 }],
  hooks: [
    hook('intentHit', (e, api) => {
      if (e.kind === 'actor') api.frighten(e.target);
    }, { id: 'frighten', priority: 200 }),
  ],
});
