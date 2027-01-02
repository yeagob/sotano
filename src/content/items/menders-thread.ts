import { pal } from '../palette';
import { defineItem } from '../../items/types';

// The Mender's Thread (COVENANT.md; owner, #228, D10): the Covenant's Thread held as an inventory item, dropped by the
// Mender after a Give and picked up like any practice. Its only pool is 'covenant', which ItemPools never draws from, and
// it is promised (items/pool.ts `isPromised`): no capture, toll or other rule takes it. It has no recipe: a recipe would
// be a second source, and the Covenant's pieces have one source each. Its gold thread is repair, gold's reserved use
// (DECISIONS.md §14.4), the only light token in an icon whose concept is not light itself. Its owner-approved practice is Listening to the Heart.
export default defineItem({
  id: 'menders-thread',
  name: 'Listening to the Heart',
  description: 'When you care for your heart, it begins to speak to you. Remember to care for the hearts of others too.',
  effect: 'Adds one full heart container, heals one heart and extends invulnerability after damage by half a second.',
  copyEffects: ['Another heart healed when you picked it up.'],
  pools: { covenant: 1 },
  tags: ['heart', 'emotion'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '.......................................f........',
      '.......................................f........',
      '......................................fff.......',
      '......................................fff.......',
      '...................................fffffffff....',
      '.....................................cfff.......',
      '.....................................cfff.......',
      '....................................cccf........',
      '..................................accc.f........',
      '.................................accc...........',
      '.............aaaaa...........aaaaaccda..........',
      '............abbbbba.........abbbaccca...........',
      '...........abbbbbbba.......abbbbcccda...........',
      '..........abbbbbbbbba.....abbbbaccdaa...........',
      '.........abbbbbfffbbba...abbbbacccabba..........',
      '.........abbbbfbbbbbbba.abbbebcccdabba..........',
      '.........abbbfbbbbbbbbbabbbeecccdabbba..........',
      '.........abbbbbbbbbbbbbbbbbbeccddabbba..........',
      '.........abbbbbbbbbbbbbbbbbbcccdabbbba..........',
      '.........abbbbbbbbbbbbbbebaadceeabbbba..........',
      '.........abbbbbbbbbbbbbeeeddddeabbbbba..........',
      '..........abbbbbbbbbbbbbeeddaaabbbbba...........',
      '..........abbbbbbbbbbbbadeeaabbbbbbba...........',
      '...........abbbbbbbbbbbadeeebbbbbbba............',
      '............abbbbbbbbbaddaebbbbbbba.............',
      '............abbbbbbebbaddabbbbbbbba.............',
      '...........a.abbbbeeeaddaabbbbbbba..............',
      '.........aaaddabbbbeeaddabbbbbbba...............',
      '.......aaadddddaabbbeedaabbbbbba................',
      '.....aaadddaaadddabaeeeabbbbbba.................',
      '.....adddaa..aadddaadedabbbbba..................',
      '......daa.....aaaddddaabbbbba...................',
      '......a.........aadaabbbbbba....................',
      '.................aa.abbbbba.....................',
      '.....................abbba......................',
      '......................aba.......................',
      '.......................a........................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x211d32, 'b': 0x7e69ac, 'c': 0xb8c2c2, 'd': 0xecaa43, 'e': 0xffefc7, 'f': 0xfffbec },
  },
  copyStats: [
    [{ stat: 'maxHearts', layer: 'add', value: 1 }, { stat: 'invuln', layer: 'add', value: 0.5 }],
    [{ stat: 'maxHearts', layer: 'add', value: 1 }, { stat: 'invuln', layer: 'add', value: 0.25 }],
  ],
  copyStatsRepeatLast: true,
  // Fill the container actually gained and heal one additional heart. At the 15-container cap,
  // no new container is created, so the one-heart extra is all that can be healed.
  onGain(api, before) {
    const containersAdded = Math.max(0, Math.floor(api.stats().maxHearts) - Math.floor(before.maxHearts));
    api.heal(2 + 2 * containersAdded, 'menders-thread');
  },
});
