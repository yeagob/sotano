import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

// Fire gathers people. Negative bombs leave a ring of real, temporary fire on the ground around their crater.
// A local shield protects the player. Positive blasts extend only their healing (see Game.loveBlast).
export default defineItem({
  id: 'controlledburn',
  name: 'Gather Around the Fire',
  description: 'The fire you light brings warmth and light; tend it well and keep it bright.',
  effect: 'Negative bomb blasts leave a two-block-wide ring of fire around the crater. You are immune to nearby fire for eight seconds. Positive blasts heal up to two blocks farther.',
  stackable: false,
  pools: { treasure: 1 },
  tags: ['solar', 'will', 'explosive', 'bomb', 'fire'],
  color: pal('path.will.glow'),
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
      '...........ffff..................ffff...........',
      '...........fffff.................fffff..........',
      '..........affffff..jjjjjjjjjj...affffff.........',
      '..........fffffqajjjjjjjjjjjjjjjfffffqa.........',
      '..........fqqqqqajj..........jjjfqqqqqa.........',
      '...........aqqqa................jaqqqa..........',
      '..........jjaaa...................aaaj..........',
      '.........jaaaaaaa...............aaaaaaa.........',
      '........jjnnnnnea...............gqgggbaj........',
      '.......jjaeeeeeeqa...........q.aqqqbbbbaj.......',
      '.......jjaeeeeeqqqq......a..qqqqqbbbbbbaj.......',
      '......jjaeeeeeeeeqqq....saa..qaqbbbbbbbbaj......',
      '.....jjjaeeeeeeeeeq.....apa...abbbbbbbbbajj.....',
      '.....jj.aaaaaeeeea......appa..aaaaabbbba.jj.....',
      '.....jj......aaaa......aprpa.......aaaa..jj.....',
      '.....................aapprpa..............jj....',
      '....................appprrra..............jj....',
      '....................appprrrpaa..................',
      '.....................aprrrrra...................',
      '.......ffff........aaaprrrrpaa.......ffff.......',
      '.......fffff......ahacaprrraaha......fffffii....',
      '....iiaffffff....ahaccapppaacaha....affffffi....',
      '.....ifffffqa....aaaaccaaaccaaaa....fffffqa.....',
      '.....ifqqqqqa....ammmaaaaaaammma....fqqqqqa.....',
      '.....iiaqqqa.....aaaaaaahhaaaaaa.....aqqqai.....',
      '......iiaaa.......ahammmaammmaa.......aaai......',
      '......aaaaaaa......aaaaahhaaaa......aaaaaaa.....',
      '......kkkkkda........aaaaaaa........oqooola.....',
      '.....addddddqa...................q.aqqqlllla....',
      '.....adddddqqqq.................qqqqqlllllla....',
      '....addddddddqqq.................qaqlllllllla...',
      '....adddddddddqi................iiallllllllla...',
      '....aaaaaddddaiiiii..........iiiiiaaaaalllla....',
      '.........aaaa...iiiiiiiiiiiiiiii.......aaaa.....',
      '...................iiiiiiiiii...................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x282335, 'b': 0x4c7887, 'c': 0x513f49, 'd': 0x587a72, 'e': 0x74587f, 'f': 0x754650, 'g': 0x78a9ad, 'h': 0x7a717b, 'i': 0x7b5572, 'j': 0x805976, 'k': 0x86ae98, 'l': 0xa46766, 'm': 0xaba5a2, 'n': 0xad81a1, 'o': 0xca8877, 'p': 0xed8257, 'q': 0xf2b793, 'r': 0xffd67a, 's': 0xfff1cc },
  },
  hooks: [
    hook('bombBlast', (e, api) => {
      // a love explosion sets nothing alight
      if (e.polarity !== 'negative' || e.acted.has('controlledburn')) return;
      e.acted.add('controlledburn');
      const { x, y, z, radius } = e;
      api.shieldFire(x, y, z, radius + 4, 8);
      // Run after the blast has carved the crater, so the ring lands on surviving ground.
      api.defer(() => {
        api.igniteArea(Math.floor(x), Math.floor(y), Math.floor(z), radius);
        api.igniteFireRing?.(x, y, z, radius);
      });
    }, { id: 'burn', priority: 200 }),
  ],
});
