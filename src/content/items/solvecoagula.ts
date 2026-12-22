import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** Most cells one conversion turns: a section of 24 connected cells (issue #370; see docs/design/built/practices/milagros). */
const CAP = 24;
const SOURCE = 'solvecoagula';

export default defineItem({
  id: 'solvecoagula',
  name: 'Solve et Coagula',
  description: 'The old alchemists loosened what had hardened and hardened what had loosened: the same work, run in both directions. Where your intention meets water or lava, the work can run.',
  effect: 'A positive intention that touches lava turns the connected lava (up to 256 cells) into water. A negative one turns connected water into lava, never water you stand in.',
  pools: { treasure: 1, vault: 1 },
  tags: ['crown', 'milagros', 'miracle', 'intent', 'element'],
  color: pal('path.milagros.glow'),
  quality: 3,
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
      '.............a..................................',
      '.............a..................................',
      '............aba.................................',
      '............aba.................................',
      '............abba................................',
      '...........ahhba...................g............',
      '...........ahhba..................gg............',
      '..........dhhbbba................agga...........',
      '.........dddhbbba................gccg...........',
      '.........ddhhbbbba..............agcfg...........',
      '........ddhhbbbbba.............agcffg...........',
      '.......dddhhbbbbbba............agfffca..........',
      '.......ddahhbbbbbba............gffffca..........',
      '......ddahhbbbbbbbba...........afffffa..........',
      '......ddahhbbbbbbbba...........fffgffca.........',
      '.......abhhbbbbbbbbba......a..afffggfca...a.....',
      '.......abhhbbbbbbbbba......aa.affgggffcaaaca....',
      '......abbhhbbbbbbbbba.....accaaffggggfffcccca...',
      '......abbhhbbbbbbbbba.....acfcffggggggfffccca...',
      '......abbhhbbbbbbbbba....accffffggggggffffccca..',
      '......abbhhhbbbbbbbba....accffffgggggggfffccca..',
      '.......abbhhbbbbbbbba.....afffffgggggggffffca...',
      '.......abbhhhbbbbbba......affffggggggggfffcca...',
      '........aabhbbbbbba........ffffggggggggfffca....',
      '..........abbbbbba.........aaaaaaaaaaaaaaaaa....',
      '...........aaaaaa...............................',
      '................................................',
      '................................................',
      '................ee..............................',
      '................eeee.......eee..................',
      '..................eeeeeeeeeee...................',
      '....................eeeeeee.....................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x282335, 'b': 0x61b7db, 'c': 0xad4d50, 'd': 0xb4edf7, 'e': 0xb78cdd, 'f': 0xed8257, 'g': 0xffd67a, 'h': 0xfff1cc },
  },
  // when your intention enters water or lava (once per entry): a negative one turns the connected water to lava, a
  // positive one turns the connected lava to water. The intention keeps flying; it is read again after the change.
  messages: { refused: 'Not here: the lava would reach you.' },
  hooks: [
    hook('intentElement', (e, api) => {
      if (e.element === 'lava' && e.intent.polarity === 'positive') {
        api.convertFluid(e.x, e.y, e.z, 'lava', 'water', CAP, SOURCE);
      } else if (e.element === 'water' && e.intent.polarity === 'negative') {
        if (api.convertFluid(e.x, e.y, e.z, 'water', 'lava', CAP, SOURCE) < 0) api.toast('refused');
      }
    }, { id: 'transmute', priority: 200 }),
  ],
});
