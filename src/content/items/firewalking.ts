import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** Seconds between two warmths while you stand in fire. */
const WARM_EVERY = 3;
/** Damage points healed per warmth: a quarter heart. */
const WARM_POINTS = 2;
/** Most damage points healed per room: one heart. */
const WARM_ROOM_CAP = 8;
/** Healing takes half-hearts (ItemApi.heal). */
const WARM_HALF_HEARTS = WARM_POINTS / 4;

export default defineItem({
  id: 'firewalking',
  name: "Stay Calm",
  description: "When everything around you is burning, you don’t have to burn with it.",
  effect: 'Fire never hurts you. Standing in fire heals a quarter heart every 3 seconds (up to 1 heart per room). Lava still burns.',
  pools: { treasure: 1 },
  stackable: false,
  tags: ['solar', 'will', 'fire'],
  color: pal('path.will.glow'),
  quality: 2,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '......................ddddd.....................',
      '.....................ddddddd....................',
      '....................ddddddddd...................',
      '....................addgggdga...................',
      '....................adggggaga...................',
      '....................aggggggga..a................',
      '....................aggggggga.aa................',
      '.....................aggggaa.aeea......i........',
      '.....................aaaaa...aeea...............',
      '.....................acccca.aeefa...............',
      '...................agccccccaeaffa...............',
      '..................agggccccagaagfea..............',
      '.................agggacccaggggggaa..............',
      '..............a.agggacccccaggggaea..............',
      '.............aa.aggacccccccagggaea..............',
      '.......f....aeeaaggaccccccccagaffea...h.........',
      '............aeeaggaacccccccafffffea.............',
      '...........aeefaggaacccccccafffffea.............',
      '..........aeeffa...acccccccafffffaa.............',
      '..........aeaffea..acccccccaffffaeea............',
      '..........aaaffea..aaaaaaaaaffffaeea..a.........',
      '..........aeeaffa..abbbfbbbafffaeefaaaa.........',
      '..........aeeaffeaaabbbabbbaafaeeffaeeea........',
      '.........aeefaffeaabbbaaabbbafaefffeaeea........',
      '......a.aeeffaffeaabbbafabbbaaafffffaeea........',
      '......aaaefifeaffaabbbafaabbbaaffiffeaeea.......',
      '.....aeeaffiifaffabbbaaffaabbafffiifeaeeaa......',
      '....aaeeafiiifeafababafffaaabaffiiiffeaaaea.....',
      '...aeaeaffiiiiffaaaeaaiffaeeaaffiiiifffeeeea....',
      '...aefaafiiiiiifffeeeaiifaefeffiiiiiifffeeea....',
      '..aeeffffiiiiiiffffeeeaiaeeffffiiiiiiffffeeea...',
      '..aeeffffiiiiiiifffeeeaiaeeffffiiiiiiifffeeea...',
      '...afffffiiiiiiiffffeaiiiafffffiiiiiiiffffea....',
      '...affffiiiiiiiifffeeaiiiaffffiiiiiiiifffeea....',
      '....ffffiiiiiiiifffeaiiiiiffffiiiiiiiifffea.....',
      '....aaaaaaaaaaaaaaaaaiiiiiaaaaaaaaaaaaaaaaa.....',
      '..........iiiiiiiiiiiiiiiiiiiiiiiii.............',
      '..........iiiiiiiiiiiiiiiiiiiiiiiii.............',
      '...............aaaaaaaaaaaaaaaaa................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x282335, 'b': 0x3b5179, 'c': 0x61a599, 'd': 0x754650, 'e': 0xad4d50, 'f': 0xed8257, 'g': 0xf2b793, 'h': 0xf3a5ab, 'i': 0xffd67a },
  },
  hooks: [
    // Fire-cause damage to the player is cancelled every frame the player touches fire (the cancel
    // sets no invulnerability, so the event repeats each frame): that frame is the touch. Lava is not.
    hook('actorDamage', (e, api) => {
      if (!(e.kind === 'fire' && e.source === 'fire')) return;
      e.cancel();
      const m = api.memory(), t = api.time(), c = api.counts();
      if (c.hp >= c.maxHp || t < (m.next ?? 0) || (m.room ?? 0) >= WARM_ROOM_CAP) return;
      m.next = t + WARM_EVERY;
      m.room = (m.room ?? 0) + WARM_POINTS;
      api.heal(WARM_HALF_HEARTS);
    }, { id: 'ward', priority: 100, target: 'player' }),
    hook('roomEnter', (_e, api) => { api.memory().room = 0; }, { id: 'reset', priority: 200 }),
  ],
});
