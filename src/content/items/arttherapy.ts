import { pal } from '../palette';
import { AIR } from '../materials';
import { defineItem, hook, type ItemApi } from '../../items/types';

const STRUCTURE = 4;
/** Half-hearts, as the heal API takes them: a quarter heart is 2 damage points (a heart is 8). */
const HEAL = 0.5;
const ROOMS_PER_FLOOR = 4;
const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
const key = (x: number, y: number, z: number) => `${x},${y},${z}`;

/** What the practice remembers about one run. Keyed by the run's event bus, which is new for every
 *  run, so a new run (or a second copy of the item) never inherits a healed room from another run. */
interface Memory {
  room: number;
  floor: number;
  /** Blocks placed since the player entered the current room. Re-entering starts it over. */
  placed: Set<string>;
  /** Rooms already healed this run, as `floor:room`. Never cleared by leaving or re-entering a room. */
  healed: Set<string>;
  /** Rooms healed on each floor this run. A floor starts at zero the first time it is entered. */
  healedOnFloor: Map<number, number>;
}

const memories = new WeakMap<ItemApi['bus'], Memory>();

function memoryOf(api: ItemApi): Memory {
  let m = memories.get(api.bus);
  if (!m) {
    m = { room: -1, floor: -1, placed: new Set(), healed: new Set<string>(), healedOnFloor: new Map() };
    memories.set(api.bus, m);
  }
  return m;
}

function structure(x: number, y: number, z: number, api: ItemApi, placed: ReadonlySet<string>): number {
  const seen = new Set([key(x, y, z)]);
  const todo = [[x, y, z]];
  while (todo.length) {
    const [a, b, c] = todo.pop()!;
    for (const [dx, dy, dz] of FACES) {
      const k = key(a + dx, b + dy, c + dz);
      if (seen.has(k) || !placed.has(k) || api.materialAt(a + dx, b + dy, c + dz) === AIR) continue;
      seen.add(k);
      todo.push([a + dx, b + dy, c + dz]);
    }
  }
  return seen.size;
}

export default defineItem({
  id: 'arttherapy',
  name: 'Art Therapy',
  description: 'Making something changes you. What your hands make, your heart can read.',
  effect: 'Placing 4 connected blocks in the same room heals a quarter heart. Once per room, and in four rooms per floor at most.',
  pools: { treasure: 1 },
  tags: ['sacral', 'emotion', 'blocks'],
  color: pal('path.emotion.glow'),
  quality: 2,
  stackable: false,
  maxCopies: 1,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '..............aaaaaaaaaaaaaaaaaaaaaa............',
      '.............aallllllllllllllllllcaa............',
      '............aallllllllllllllllllccaa............',
      '...........aallllllllllllllllllcccaa............',
      '..........aallllllllllllllllllccccaa............',
      '..........aaggggggggggggggggggccccaa............',
      '..........aaggggggggggggggggggccccaa............',
      '..........aaggggggggggggggggggccccaa............',
      '..........aaggaxaagggggaxaagggccccaa............',
      '..........aaggaaaagggggaaaagggccccaa............',
      '..........aaggaaaagggggaaaagggccccaa............',
      '..........aaggaaaagggggaaaagggccccaa............',
      '..........aaggggggggggggggggggccccaa............',
      '..........aaggggggddddddggggggccccaa............',
      '..........aaggggggddddddggggggcccaaaaaaaa.......',
      '......aaaaaaggggggggggggggggggccaaaaxxjaa.......',
      '.....aarrraaggggggggggggggggggccaaaaxjjaa.......',
      '....aarrrraaaaaaaaaaaaaaaaaaaacaabaawjjaa.......',
      '....aappppaaaaaaaaaaaaaaaaaaaaaabbaawjjaa.......',
      '....aapppppaafffffffffffffffffbbbbaawjjaa.......',
      '....aapppppaafffffffffffffffffbbbbaawjjaa.......',
      '....aapppppaafffsssssfmmmmmfffbbbbaawjjaa.......',
      '....aapppppaafffsxxxsfmtttmfffbbbbaawjjaa.......',
      '....aapppppaafffsssssfmmmmmfffbbbbaawjaaa.......',
      '....aapppppaafffsssssfmmmmmfffbbbbaaajaa........',
      '....aapppppaafffsssssfmmmmmfffbbbbaaaaa.........',
      '....aaaaaaaaafffsssssfmmmmmfffbbbbaa............',
      '....aaaaaaaaafffffffffffffffffbbbbaa..aaaaaaaaaa',
      '...........aafffffffffffffffffbbbbaa.aavvvvvviaa',
      '....aaaaaaaaafffffffffffffffffbbbaaaaavvvvvviiaa',
      '...aauuuuuhaafffffffffffffffffbbaaa.aaooooooiiaa',
      '..aauuuuuhhaafffffffffffffffffbbaa..aaooooooiiaa',
      '..aaqqqqqhhaaaaaaaaaaaaaaaaaaabaaa..aaooooooiiaa',
      '..aaqqqqqhhaaaaaaaaaaaaaaaaaaaaaaa..aaooooooiaaa',
      '..aaqqqqqhhaaakkkkkkeeaannnnnneeaa..aaaaaaaaaaa.',
      '..aaqqqqqhaaaakkkkkkeaaannnnnneaaa..aaaaaaaaaa..',
      '..aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa...............',
      '..aaaaaaaaa.aaaaaaaaaaaaaaaaaaaa................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x291f3f, 'b': 0x387660, 'c': 0x4673a5, 'd': 0x48769e, 'e': 0x6b4496, 'f': 0x70bc91, 'g': 0x72a9e5, 'h': 0x8d5c3a, 'i': 0x925079, 'j': 0xa67144, 'k': 0xa86cf2, 'l': 0xbde6ff, 'm': 0xc38dce, 'n': 0xd2a3ff, 'o': 0xdf719d, 'p': 0xdf779d, 'q': 0xe1b45e, 'r': 0xedafd2, 's': 0xf1cb75, 't': 0xf4ddff, 'u': 0xfdf1ae, 'v': 0xffa8d1, 'w': 0xffcf70, 'x': 0xfff0c8 },
  },
  hooks: [
    hook('roomEnter', (e, api) => {
      const m = memoryOf(api);
      if (e.room === m.room && e.floor === m.floor) return;
      m.room = e.room;
      m.floor = e.floor;
      m.placed.clear();
    }),
    hook('blockPlace', (e, api) => {
      const m = memoryOf(api);
      m.placed.add(key(e.x, e.y, e.z));
      if (m.room < 0) return;
      const room = `${m.floor}:${m.room}`;
      if (m.healed.has(room)) return;
      const used = m.healedOnFloor.get(m.floor) ?? 0;
      if (used >= ROOMS_PER_FLOOR) return;
      if (structure(e.x, e.y, e.z, api, m.placed) < STRUCTURE) return;
      // Checked before the room and the floor are spent: a heal at full health does nothing, so it must not use them up.
      const { hp, maxHp } = api.counts();
      if (hp >= maxHp) return;
      m.healed.add(room);
      m.healedOnFloor.set(m.floor, used + 1);
      api.heal(HEAL, 'arttherapy');
    }, { id: 'create', priority: 200 }),
  ],
});
