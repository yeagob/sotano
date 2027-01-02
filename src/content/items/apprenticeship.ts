import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** Half-hearts healed by each brew and each cook: a quarter heart. */
export const APPRENTICE_HEAL = 0.5;

export default defineItem({
  id: 'apprenticeship',
  name: 'Learning',
  description: 'Knowledge is information; wisdom is action.',
  effect: 'Cooking or brewing restores a quarter heart. You brew iced potions: timed effects last 60 seconds longer.',
  copyEffects: ['Cooking or brewing restores another quarter heart. Timed effects of your potions last 30 seconds longer.'],
  pools: { treasure: 1 },
  tags: ['throat', 'mind', 'tables'],
  color: pal('path.mind.glow'),
  quality: 2,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '.....................................aaaaa......',
      '...................g...............aaaaaaaa.....',
      '...................g............aaaaddiddaaa....',
      '..................ggg..........aaadiiiijiiaaa...',
      '................ggggggg........aadijjjjjfidaa...',
      '..................ggg.........aadijjjffffidaa...',
      '.............j.....g.........aaaijjjffffiiaaa...',
      '.............j.....g.........aadiijfffffidaa....',
      '............jjj..............aadiifffffidaaa....',
      '............jjj..............aadiiffffiidaa.....',
      '.........jjjjjjjjj...........aadiiiiiiidaaa.....',
      '............jjj.............aaaiiiiidddaaa......',
      '............jjj............aaaiiiiaaaaaa........',
      '.............j............aaaijiiaaaaaa.........',
      '.............j...........aaaijjjaa..............',
      '.......i.................aaijjjia...............',
      '.......i................aadjjjiaa...............',
      '......iii..............aaajjjiaa................',
      '....iiiiiii...........aaajjjiaa.................',
      '......iii............aaajjjiaa..................',
      '.......i.......aaaaaaaajjjiaaaaaaa..............',
      '.......i....aaaaaaaaaajjjiiaaaaaaaaa............',
      '..........aaagggaaaaajjjiiaaaaaaaaaaaaa.........',
      '......aaaaaggaaaaaaajjjiiaaaaaaaaaaaagaaaa......',
      '......aagaaaaaaaaaajjjiiaaaaaaaaaaaaaaagaa......',
      '......aagggaaaaaaaaijiiaaaaaaaaaaaaaagggga......',
      '......aaghhggaaaaaaiiiaaaaaaaaaaaaaagghhgaa.....',
      '......aaaaghhggaaaaaaaaaaaaaaaaaaagghhgaaaa.....',
      '.......aaaaaahhhhhhhhhhhhhhhhhhhhhhhggaaa.......',
      '.......aabegaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.......',
      '.......aabbggeaaaaaaaaaaaaaaaaaaaaaaaabaa.......',
      '........aabegggeeeeeeeeeeeeeeeeeeeeeebbaa.......',
      '........aabbgggeeeeeeeeeeeeeeeeeeeeeebaa........',
      '.........aabggggeeeeeeeeeeeeeeeeeeeeeaaa........',
      '.........aabbgggeeeeeeeeeeeeeeeeeeeeaaa.........',
      '..........aabggggeeeeeeeeeeeeeeeeeeeaa..........',
      '..........aaabgggeeeeeeeeeeeeeeeeceaaa..........',
      '...........aaaabggggeeeeeeeeeeeccccaa...........',
      '.............aaabgggggggeeeeeecccaaa............',
      '..............aaaaaccccccccccccca...............',
      '................aaaccccccccccca.................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x291f3f, 'b': 0x6b4496, 'c': 0x704396, 'd': 0x75484d, 'e': 0xa86cf2, 'f': 0xd29150, 'g': 0xd2a3ff, 'h': 0xf4ddff, 'i': 0xffcf70, 'j': 0xfff0c8 },
  },
  hooks: [
    // One hook per copy. Count the first independently of any ice in the recipe.
    hook('brew', e => {
      e.iced = true;
      e.extraSeconds = e.extraSeconds === undefined ? 0 : e.extraSeconds + 30;
    }, { id: 'apprentice-ice', priority: 20 }),
    hook('brew', (_e, api) => api.heal(APPRENTICE_HEAL, 'apprenticeship'), { id: 'apprentice-brew', priority: 200 }),
    hook('cook', (_e, api) => api.heal(APPRENTICE_HEAL, 'apprenticeship'), { id: 'apprentice-cook', priority: 200 }),
  ],
});
