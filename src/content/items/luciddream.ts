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
  effect: 'Pick up a key to fly through blocks, even bedrock, for 3 seconds. Each extra copy adds 2 seconds to the starting duration. Every key you collect before the flight ends adds 2 more seconds than the previous one. Doors remain solid.',
  pools: { unlock: 1 }, // runtime loot eligibility is decided at run start
  tags: ['crown', 'milagros', 'miracle', 'movement'],
  color: pal('path.milagros.glow'),
  quality: 3,
  icon: {
    rows: [
      'kkkk....rrrr', '..k.......r.', '.k.......r..', 'kkkk....rrrr',
      '.lll....lll.', 'lpppl..lpppl', 'lpddl..lpddl', 'lpdkl..lpdkl',
      '.lllkkkklll.', '......k.....', '.....k......', '....kkkk....',
    ],
    palette: { k: pal('path.mind.base'), r: pal('path.milagros.glow'), l: pal('path.mind.glow'), p: pal('bone.paper'), d: pal('path.mind.shadow') },
  },
});
