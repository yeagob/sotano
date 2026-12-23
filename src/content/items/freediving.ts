import { pal } from '../palette';
import { defineItem } from '../../items/types';

export const FREEDIVING_ID = 'freediving';
/** The familiar blue remains: the player sees further through it, not through walls or lava. */
export function divingVisibility(kind: string, far: number, hasPractice: boolean): number {
  return kind === 'water' && hasPractice ? far * 2.4 : far;
}

export default defineItem({
  id: FREEDIVING_ID, name: 'Wu Wei',
  description: "When you stop fighting the current, it carries you",
  effect: 'Pick it up beneath the harbour dive marker to refill your air. Recover air twice as fast when you can breathe. While fully underwater: 4× breath (8 to 32 s at base), 2.4× view range, +90% swim speed, +60% upward speed and +35% damage to submerged foes (up to +6 points per hit). Press and hold jump from the water to leap about ten blocks above the surface.',
  pools: { secret: 1 }, rarity: 'unique', quality: 2, tags: ['root', 'body'], color: pal('path.body.glow'),
  icon: {
    rows: [
      '................................................',
      '................................................',
      '...kkk..........................................',
      '...kffjk....k...................................',
      '...fcbegikkoo...................................',
      '..kgddcbbfioomk.................................',
      '..jbdpdbbefjrrkmmk..............................',
      '..jbcpdcbbbfjoorsok.............................',
      '.kfbclpcbbcbjjoorsokkkkk........................',
      '.kbbbhphccdbefjjojjorssmk.......................',
      '.kfebclpddddbbfffjjooorrmmmk....................',
      '..iebcdplddlddccbegjjjjjioookk..................',
      '..kfebdlpdddplddcbbbaffaafjjjimm................',
      '...fabbdlphddpplldddcbbbeeaafjoomk..............',
      '...iaebcdpphddhppplddddcbbbeafjrsm..............',
      '...kjfbbcdlppdddddpppppplhbbeafjro..............',
      '...msjeebcddpppdddddddhhlppcbeafjjmk............',
      '...knofaebcdddhpppplddddddlphbeaafom............',
      '....koofaabbcddddddlphccccdlpdbeafook...........',
      '.....mojjfaebbcdddllhlbfnofclpdbefjom...........',
      '......orojjaeebbcddplcfntutfcpdcbafjmk..........',
      '......koosrojfabbcdplfnuuuutfpldbefjsk..........',
      '........koosrofabblpjtuuuuutjcldbafrok..........',
      '..........kkoojgbppfntuuuuutnehdbfjom...........',
      '............ojfbplfnttuuuuttneccefok............',
      '...........iifbphemttttttttoibcbjork............',
      '..........kjfbplceknqtttttnnjclaosm.............',
      '.........kjjecpddbfnnntttnmjbpbfrok.............',
      '........koofclldgbbinnnonnjlpbefjo..............',
      '........nsjachhjtobbinnnmjbpcbefjmk.............',
      '........mojebdentufpefiifbppcbeajook............',
      '........knjaebbinnfhpccbbcppdbeefjoomom.........',
      '.........njfebbbffchpldddddplcbeeaffjsok........',
      '.........kojaebbdddlhppddddhppldbbbbajjmk.......',
      '.........kmojaaebcddphppplhddlppphddcbfrsnm.....',
      '..........moojfaeebdhpldhppppplhhlldddbfoom.....',
      '...........korojfaebbdppphdddllppphdddceffjk....',
      '............kosojjffebbccdddddddhlpplddcbeafk...',
      '.............kmoossojfaeebbcccdddddlphdddceafk..',
      '...............kmorsjjjjaaeeeebbcdddhphddcbeai..',
      '.................kkrojooojfffaeebcdddhpddccbefk.',
      '....................koorriiikjaaebcdddppdbbbeai.',
      '.......................kk....kjaaebbcddpdbbbbfk.',
      '..............................kifabbbcdhdcbgik..',
      '................................kifbbbcgccji....',
      '..................................ijjjjkkk......',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x0176cf, 'b': 0x02ade3, 'c': 0x03d2e5, 'd': 0x03e3e5, 'e': 0x0498d9, 'f': 0x06639a, 'g': 0x098daf, 'h': 0x17e6e8, 'i': 0x1c2c55, 'j': 0x1c5163, 'k': 0x23143a, 'l': 0x2be3e8, 'm': 0x32293c, 'n': 0x4a395b, 'o': 0x566251, 'p': 0x61eff1, 'q': 0x745e85, 'r': 0x748a4c, 's': 0x84964b, 't': 0x8b7594, 'u': 0xa7b9c7 },
  },
  stats: [{ stat: 'breath', layer: 'mul', value: 4 }],
});
