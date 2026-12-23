import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

// What you did not look for finds you: a collected resource may leave another beside it.
export default defineItem({
  id: 'serendipity',
  name: 'Be Open to the Unexpected',
  description: 'Stay open, and what you were not looking for may find you.',
  effect: 'Luck +1. Picking up a resource has a 10% chance (+5 percentage points per luck, up to 50%) to leave an identical copy beside it. Half of duplicated bombs appear lit, with your current polarity.',
  pools: { treasure: 1 },
  tags: ['crown', 'emotion', 'bomb', 'luck'],
  color: pal('path.emotion.glow'),
  quality: 2,
  stackable: false,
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
    hook('groundPickupCollected', (e, api) => {
      if (e.spent) return;
      e.considered = true;
      const chance = Math.min(0.5, 0.1 + 0.05 * Math.max(0, api.stats().luck));
      if (!api.rng().chance(chance)) return;
      e.duplicate = e.kind === 'bomb' && api.rng().chance(0.5) ? 'litBomb' : 'pickup';
    }, { id: 'find', priority: 200 }),
  ],
});
