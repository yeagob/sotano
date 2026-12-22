import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';
import { KAIROS_CHARGES } from '../../game/kairos';

// The charge is this practice's scratch memory (ItemApi.memory): it lives while the practice is held,
// survives inventory rebuilds and is never saved. The game reads it (Inventory.memoryFor) and empties
// it on release (Game.releaseKairos).
const CHARGE = 'charge';

function fill(api: { memory(): Record<string, number> }, to: number) {
  const m = api.memory();
  m[CHARGE] = Math.max(m[CHARGE] ?? 0, Math.min(KAIROS_CHARGES, to));
}

export default defineItem({
  id: 'kairos',
  stackable: false,
  name: 'Seize the Opportunity',
  description: "The train of opportunity passes at least once in every life. Stay alert so you can see it coming and get on in time.",
  effect: "Starts charged. Clear 3 rooms or overcome a boss to recharge. Press {miracle} to stop time. Look around and press {cast} to mark without a time limit. Fire on the fifth mark or press {miracle} again: one piercing intention per mark, twice the size and damage.",
  pools: { vault: 1, boss: 0.5 },
  messages: {
    notReady: 'The moment has {n} of {max} charges. Clear rooms to fill it.',
    started: 'Time stopped. No rush. Mark with {cast}. Fire with the fifth mark or {miracle}.',
    released: 'Time runs again.',
  },
  tags: ['crown', 'milagros', 'miracle', 'intent'],
  color: pal('path.milagros.glow'),
  quality: 4,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '......aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.....',
      '.....aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa....',
      '.....aahhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhaa....',
      '....aaahhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhaaa...',
      '.....abhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhba....',
      '.....aahhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhaa....',
      '......aabbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbaa.....',
      '......aaaaaaabdddddddddddddddddddddbaaaaaaa.....',
      '...........aabbffffffffffffffffffdbbaa..........',
      '...........aafbffffffffffffffffffdbbaa..........',
      '............abfbdddddddddddddddddbbba...........',
      '............aafbdddddddddddddddddbbaa...........',
      '............aaafbdddddddddddddddbbaaa...........',
      '.............aafbbdddddddddddddbbaaa............',
      '..............aafbbbdddddddddbbbaaa.............',
      '...............aaffbbdddddddbbbaaa..............',
      '................aaafbbbdddbbbbaaa...............',
      '.................aaafbbbdbbbaaaa................',
      '...................aaabbbbbaaa..................',
      '....................abbbbbbba...................',
      '...................aaabbgbbaaa..................',
      '..................aaabbcccbbaaa.................',
      '.................aaabbcccccbbaaa................',
      '................aaabbccchcccbbaaa...............',
      '...............aaabbcccccccccbbaaa..............',
      '..............aaabbcccccccccccbbaaa.............',
      '..............aabbcccccccgcccccbbaa.............',
      '.............aaabcccccccccccccccbaaa............',
      '............aaabcccccccceccccccccbaaa...........',
      '............aabbccccccceeecccccccbbaa...........',
      '............abbccccccceeeeeeccccccbba...........',
      '...........aabccccccceeeeeeeeccccccbaa..........',
      '...........aabcccceeeeeeeeeeeeeccccbaa..........',
      '......aaaaaaacceeeeeeeeeeeeeeeeeeeccaaaaaaa.....',
      '.....aaabbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbaaa....',
      '.....aahhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhaa....',
      '....aaahhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhaaa...',
      '.....aahhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhaa....',
      '.....aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa....',
      '......aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.....',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x291f3f, 'b': 0x75484d, 'c': 0xa86cf2, 'd': 0xe58ebd, 'e': 0xf3a5cc, 'f': 0xf4ddff, 'g': 0xffcf70, 'h': 0xfff0c8 },
  },
  hooks: [
    hook('roomClear', (_e, api) => {
      fill(api, (api.memory()[CHARGE] ?? 0) + 1);
    }, { id: 'pip', priority: 50 }),
    hook('bossOvercome', (_e, api) => {
      fill(api, KAIROS_CHARGES);
    }, { id: 'boss-fill', priority: 50 }),
  ],
  onGain(api) {
    fill(api, KAIROS_CHARGES);
  },
});
