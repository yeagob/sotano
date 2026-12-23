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
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '.............abbbba.............................',
      '...........bdhkkkjhb.........aadddda............',
      '..........ahjkkkkjjhb.......adfjkjjhabb.........',
      '..........ajkkkjjjjba.......ddhjkkkkbhjb........',
      '.........ajjkkkfmuum.......dfomfhjkkjjjb........',
      '.........ajjhhhourso.......amtuumhkkjaha........',
      '.........ajhjobuuopo.......apmumtmbdjaa.........',
      '..........bfpuruusto.......apououttofa..........',
      '..........aamtuuuuqb.......aouuuuuuoa...........',
      '...........aaarutqd.........amtuurfa............',
      '............apusab............dfura.............',
      '...........aamssba............aautmaa...........',
      '..........aiiejphca..........bartohlka..........',
      '.........agiiigcgic.........dkhmmhlnnka.........',
      '.........aiiigeiiic........ahlljknnnnla.........',
      '.........aiigmoeiic........ahllnnnlllla.........',
      '.........abemurfggda.djh..fqhklnnndbbaa.........',
      '..........ajuuusjjjjjorpmmquualnnndruj..........',
      '..........acptuuuuuuummmpuuuoalnnlhpuj..........',
      '..........aicouuuuutouutmmmmaalnnnkduj..........',
      '..........aiicddddddbosrd....alnnkbduj..........',
      '..........aiiiiiigba.aaa....ahlnnlhouj..........',
      '..........aiiiiiiic.........ahlnnnhpuj..........',
      '..........agggggggd.........ahhhhhdmpd..........',
      '..........aaaaaaaaa..........aaaaaaaaa..........',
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
      '................................................',
    ],
    palette: { 'a': 0x27122e, 'b': 0x301933, 'c': 0x363646, 'd': 0x3b2339, 'e': 0x3f4652, 'f': 0x45293d, 'g': 0x45525a, 'h': 0x4e2c48, 'i': 0x547875, 'j': 0x593849, 'k': 0x623b53, 'l': 0x6f3f62, 'm': 0x714d50, 'n': 0x724165, 'o': 0x855d59, 'p': 0x966c61, 'q': 0xb6856e, 'r': 0xc89478, 's': 0xdaa381, 't': 0xf1b48a, 'u': 0xfabb8e },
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
