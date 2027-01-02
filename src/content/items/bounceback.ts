import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

// One penalty per rebound, even when the practice is held more than once.
const reducedRebounds = new WeakSet<object>();
const boostedFires = new WeakSet<object>();

export default defineItem({
  id: 'bounceback',
  name: 'Bounce Back',
  description: 'Falling is part of the way; getting up is the way.',
  effect: 'Intentions that don\'t break a block bounce, up to 2 times, keeping 75% of their speed and force each time.',
  copyEffects: ['Your intentions bounce one more time.'],
  pools: { treasure: 1 },
  tags: ['sacral', 'will', 'intent'],
  color: pal('path.will.glow'),
  quality: 2,
  // One knee still down, one foot planted. The shot turns at the hip and rises along the lifted arm.
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '......................................m.........',
      '.....................................mmm........',
      '....................................mmmmm.......',
      '.....................................mmm........',
      '......................................m.........',
      '...................................aaaa.........',
      '...................................alla.........',
      '.......................aaaaa......alllla........',
      '......................adddddaa....alllla........',
      '.....................adddddddda...anllla........',
      '....................addddddddla..alnlla.........',
      '....................addddddddlla.alnlla.........',
      '....................addlllllalla.alnlla.........',
      '.....................dllllllllla.alnlla.........',
      '.....................allllllffa.allnla..........',
      '.....................aallllfllaaalnlla..........',
      '.......................aalllaaaalnlla...........',
      '.....................aakmaaamalllnlla...........',
      '....................akmmmmmmalllnlla............',
      '...................ammmmmmmmkallllla............',
      '.................aakmmmmmmmmkalllla.............',
      '...............aaiiaammmmmmmkkallaa.............',
      '..............aiiiiammmmmmmkkaala...............',
      '..............aiillkmmmmmmmkka.a................',
      '.............aiilakkkkkkkkkkka..................',
      '.............aiilakkkkkkkkkka...................',
      '............aiilahaakkkkkkkka...................',
      '............aiilahhkaakkkkka....................',
      '...........aiiliahhkkkaakaa.....................',
      '...........aiiiahhhkkkkha.......................',
      '.....gba....aiiahhkkkkkkhaa.....................',
      '....agba.....aaahhkkkkkkkhhaa...................',
      '....aagba....ahhaakkkkkkkkkhhaa.................',
      '.....agba..n.aaajakkkkkkkkkkhhha................',
      '.....agba..n.ajjjahkkkkkkkkkhhhha...............',
      '.....aagbannnajjahhhhkkkkkkkkhhha...............',
      '......agbannnajjaaaahhkkkkkkkhhhha..............',
      '......annnnnajjjaa.ahhaahhhhhhhhha..............',
      '.....ceaabnnajjjjjaaaajjahhhhhhha...............',
      '.....ccccannajjjjjjjjjjjjahhhhhha...............',
      '.....ccccccnaaajjjjjjjjaaaaaaaaaa...............',
      '.....ccccccncccaaaaaaaaccccccccc................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x282335, 'b': 0x3b5179, 'c': 0x44354d, 'd': 0x754650, 'e': 0x9e7972, 'f': 0xa47b6b, 'g': 0xb4edf7, 'h': 0xb76251, 'i': 0xd09379, 'j': 0xd17f61, 'k': 0xed8257, 'l': 0xf2b793, 'm': 0xffd67a, 'n': 0xfff1cc },
  },
  hooks: [
    hook('fire', e => {
      e.intent.bounces += 1;
      if (!boostedFires.has(e)) { boostedFires.add(e); e.intent.bounces += 1; }
    }, { id: 'rebound', priority: 20 }),
    hook('intentBounce', e => {
      if (reducedRebounds.has(e)) return;
      reducedRebounds.add(e);
      e.intent.damage *= 0.75;
    }, { id: 'rebound-force', priority: 10 }),
  ],
});
