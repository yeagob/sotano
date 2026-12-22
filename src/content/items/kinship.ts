import { befriend } from '../../game/friend-intentions';
import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** Half-hearts healed per projection turned to your side: a quarter heart (4 points = a half heart). */
export const KINSHIP_HEAL = 0.5;

export default defineItem({
  id: 'kinship',
  stackable: false,
  name: "Making Friends",
  description: "With a friend, even getting lost is fun.",
  effect: "Each time you convert a projection to your side, you recover a quarter of a heart, up to one heart per room. Allied projections launch positive intentions instead of doing damage, so they can convert others too. Friends make more friends.",
  pools: { treasure: 1 },
  tags: ['heart', 'emotion', 'allies'],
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
      '.........aaaaaaaaa..............................',
      '........aaaaaaaaaa............aaaaaaaaaaa.......',
      '........aaccccccca............aaaaaaaaaaaa......',
      '.......aaadddddddaa..........aabcccccccbaa......',
      '.......aacdddddddda..........abccccccccbaaa.....',
      '......aaadddddddddaa........aabcccccccccbaa.....',
      '......aacdddddddddda........aaccccccccccbaaa....',
      '......aaddddddddddda........aacccccccccccbaa....',
      '......aacdddddddddca........abbcccccccccbbaa....',
      '......aaccddaaddddcaa......aabbcccaacccbbbaa....',
      '......aaccddaaddddcaa......aabbcccaacccbbbaa....',
      '......aacccdaacccccaa......aaabbbbaabcbbbbaa....',
      '......aaccccccccccaaa.......aabbbbbbbbbbbaaa....',
      '......aaacccccccccaa........aaabbbbbbbbbaaa.....',
      '.......aaacccccccaaa.........aabbbbbbbbaaa......',
      '........aaaccccccaa..........aaaaaaaaaaaa.......',
      '.........aaaaaaaaaa...........aaaaaaaaaa........',
      '..........aaaaaaaaa.............................',
      '.........aaaaaaaaaaaaa........aaaaaaaaaa........',
      '........aaaccccccccccaa.e...aaaaaaaaaaaaa.......',
      '........aacccccccccdccaaeaaabbbbbbbbbbbaaa......',
      '.......aaaccccdddddddddeeebbbcbbbbbbbbbbaa......',
      '......aaaccccdddccccceeeeeeeccccccccbbbbaaa.....',
      '......aaccccdddcccccccceeebbbbbbbbcccbbbbaaa....',
      '......aacccccdccccccccaaeaaaaaabbbbcccbbbbaa....',
      '......aacccccccccaaaaaaaea...aabbbbbcbbbbbaa....',
      '......aacccccccccaa..........aabbbbbbbbbbbaa....',
      '......aaccccccccccaa........aabbbbbbbbbbbbaa....',
      '......aaccccccccccaa........aabbbbbbbbbbbbaa....',
      '......aacccccccccccaa......aabbbbbbbbbbbbbaa....',
      '......aacccccccccccaa......aabbbbbbbbbbbaaaa....',
      '......aaaacccaaacccaa......aabbbbaaabbbbaa......',
      '........aacccaaacccaa......aabbbbaabbbbbaa......',
      '........aacccaaaaccaa......aabbbbaabbbbbaa......',
      '.........aacaa..acccaa....aabbbbbaaabbbaa.......',
      '.........aacaa..aaccaa....aabbbbaaaaaaaaa.......',
      '.........aaaaa...accaa....aaaaaaa.aaaaaaa.......',
      '.........aaaaa...aaaaa....aaaaaaa...............',
      '.................aaaaa..........................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x291f3f, 'b': 0xa86cf2, 'c': 0xd2a3ff, 'd': 0xf4ddff, 'e': 0xffcf70 },
  },
  hooks: [
    befriend(),
    hook('factionChange', (e, api) => {
      if (e.targetKind !== 'projection' || e.to !== 'self' || e.friendRewardRoom === undefined) return;
      const m = api.memory(), key = 'friendRoom:' + e.friendRewardRoom;
      const count = m[key] ?? 0;
      if (count >= 4) return;
      m[key] = count + 1;
      api.heal(KINSHIP_HEAL, 'kinship');
    }, { id: 'kinship-heal', priority: 200 }),
  ],
});
