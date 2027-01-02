import { pal } from '../palette';
import { defineItem, type ItemDef } from '../../items/types';

export const LUCID_DREAM_ID = 'luciddream';
export const SUN_ARRIVAL_ACHIEVEMENT = 'sun.illumination';

/** Lucid Dream joins the ordinary tier-3 draw only when the saved run-start decision unlocked it; otherwise it is never drawn. */
export function lucidDreamPoolItems(items: readonly ItemDef[], unlocked?: boolean): readonly ItemDef[] {
  return items.map(item => item.id !== LUCID_DREAM_ID ? item : { ...item, pools: unlocked ? { treasure: 1 } : { unlock: 1 } });
}

export default defineItem({
  id: 'luciddream',
  name: 'Lucid Dream',
  description: 'Walls are made of dreams. And dreams are made of you.',
  effect: 'Pick up a key to fly through blocks, even bedrock, for 3 seconds. Every key you collect before the flight ends adds 2 more seconds than the previous one. Doors remain solid.',
  copyEffects: ['Every key gives you 2 more seconds of flight.'],
  pools: { unlock: 1 }, // runtime loot eligibility is decided at run start
  tags: ['crown', 'milagros', 'miracle', 'movement'],
  color: pal('path.milagros.glow'),
  quality: 3,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '.................................aaaaaaaaa......',
      '.....aaaaaaaaa...................eeeeeeeeee.....',
      '.....dddddddddd..................eeeeeeeeea.....',
      '.....ddddddddda..................aaaaaeeea......',
      '.....aaaaaddda......................aeeea.......',
      '........addda......................aeeea........',
      '.......addda......................aeeea.........',
      '......addda......................aeeea..........',
      '.....addda......................aeeeaaaaaa......',
      '....adddaaaaaa...................eeeeeeeee......',
      '.....ddddddddd...................eeeeeeeee......',
      '.....ddddddddd...................aaaaaaaaa......',
      '.....aaaaaaaaa..................................',
      '................................................',
      '...........aaaa.................aaaa............',
      '.........aafaaaaa.............aafaaaaa..........',
      '........affabbbafaa..........affabbbafaa........',
      '......aaffabacabaffa.......aaffabacabaffa.......',
      '.....affffabaaabafffaa....affffabaaabafffaa.....',
      '....afffffabaaabafffffa..afffffabaaabafffffa....',
      '.....affffabaaabaffffa....affffabaaabaffffa.....',
      '......aaffabaaabafffa......aaffabaaabafffa......',
      '........affabbbafffa.........affabbbafffa.......',
      '.........aaaaaafaaa...........aaaaaafaaa........',
      '............aaaa.................aaaa...........',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '....................aaaaaaaaa...................',
      '....................dddddddddd..................',
      '....................ddddddddda..................',
      '....................aaaaaddda...................',
      '.......................addda....................',
      '......................addda.....................',
      '.....................addda......................',
      '....................addda.......................',
      '...................adddaaaaaa...................',
      '....................ddddddddd...................',
      '....................ddddddddd...................',
      '....................aaaaaaaaa...................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x282335, 'b': 0x72509c, 'c': 0xb4edf7, 'd': 0xb78cdd, 'e': 0xf3a5ab, 'f': 0xfff1cc },
  },
});
