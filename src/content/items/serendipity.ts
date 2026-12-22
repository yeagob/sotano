import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

// What you did not look for finds you: some of your bomb blasts leave a key, a bomb or a heart behind.
export default defineItem({
  id: 'serendipity',
  name: 'Serendipity',
  description: 'What you did not look for finds you, if you stay open to it. Some of what you set off comes back as something you can use.',
  effect: 'Luck +1. Each of your bomb blasts has a 25% chance (+5% per luck, up to 60%) to leave a key, a bomb or a heart.',
  pools: { treasure: 1 },
  tags: ['crown', 'emotion', 'bomb', 'luck'],
  color: pal('path.emotion.glow'),
  quality: 2,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................aaaaaaaa........................',
      '...............aaaaaaaaaa.......................',
      '..............aaabbbbccaaa......................',
      '.............aaabbbcccccaa...aaaaaa.............',
      '.............aaccccbbbccaaa.aaaaaaaa............',
      '.............aaccbbbbbbccaaaaabcccaaa...........',
      '.............aaccbbbbbbcccaaabbcccbaaa..........',
      '.............aabbbbbbbbbcaaabbbbbcbbaa..........',
      '.............aaabbbbbbbbcaabbbbbbcbbaa..........',
      '..............aaabbbbbbbcabbbbbbbbcbaa..........',
      '...............aaaaaabbbdabbbbbbbbcbaa..........',
      '..............aaaaaaaabbdbbbbbbbbbccaa..........',
      '............aaaacccccaadddbbbbbbbcccaa..........',
      '...........aaaaccccccbadddabbbbccccaaa..........',
      '..........aaaccccbbbdddddddddccccaaaa...........',
      '..........aacccbbbbbbbadddbaccccaaaa............',
      '..........aaccbbbbbbbaadddbbaaaaaa..............',
      '..........aabcbbbbbbaacadbbbbaaaa...............',
      '..........aabcbbbbbbaacadbbbbbaaaa..............',
      '..........aabbcbbbbbaaccaabbbbabaaa.............',
      '..........aabbcbbbbbaaccbaabbbbabaa.............',
      '..........aaabcccbbaaacccbabbbbbaaa.............',
      '...........aaacccbaaaaaccbaabbbbbaa.............',
      '............aaaaaaaa.aaaccbaabbbbaa.............',
      '.............aaaaaa...aaccccaabbbba.............',
      '......................aaaccbbabbbbba............',
      '.......................aaaaaaaabbbbba...........',
      '........................aaaaaaaabbbbba..........',
      '...............................aabbbbba.........',
      '.................................abbbbba........',
      '..................................abbbbba.......',
      '...................................abbbbba......',
      '....................................abbba.......',
      '.....................................aba........',
      '......................................a.........',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x291f3f, 'b': 0x359674, 'c': 0xb8e4a5, 'd': 0xfff0c8 },
  },
  stats: [{ stat: 'luck', layer: 'add', value: 1 }],
  hooks: [
    hook('bombBlast', (e, api) => {
      // one roll per blast, however many copies are held
      if (e.acted.has('serendipity')) return;
      e.acted.add('serendipity');
      const { x, y, z } = e;
      // the chance is read from luck now, the roll happens at the end of the frame
      const chance = Math.min(0.6, 0.25 + 0.05 * Math.max(0, api.stats().luck));
      api.defer(() => {
        if (!api.rng().chance(chance)) return;
        api.spawnPickup(api.rng().pick(['key', 'bomb', 'heart'] as const), x, y, z);
      });
    }, { id: 'find', priority: 200 }),
  ],
});
