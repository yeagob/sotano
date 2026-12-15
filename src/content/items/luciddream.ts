import { pal } from '../palette';
import { defineItem, hook, type ItemDef } from '../../items/types';
import { SUN_GIFT_GENERATION } from '../../core/seed';
import { PHASE_CAP, PHASE_SECONDS, PHASE_STATUS } from '../../game/phase';

export const LUCID_DREAM_ID = 'luciddream';
export const SUN_ARRIVAL_ACHIEVEMENT = 'sun.illumination';

/** The old lottery entries stay in older seeded runs and never get substituted in a saved pedestal. */
export function lucidDreamPoolItems(items: readonly ItemDef[], generation: number): readonly ItemDef[] {
  return generation >= SUN_GIFT_GENERATION ? items : items.map(item =>
    item.id === LUCID_DREAM_ID ? { ...item, pools: { vault: 1, boss: 0.5 } } : item);
}

// Lucid Dream (docs/design/built/practices/MIRACLES.md, miracle #122): a bomb, a key or a heart that is collected
// starts a phase; the body flies and passes through every block for the time it lasts. The rules that move the body
// are in game/phase.ts and the game's simulation; this item only starts the timer.
export default defineItem({
  id: 'luciddream',
  name: 'Lucid Dream',
  description: 'In a lucid dream you know the walls are made of you. Pick up a bomb, a key or a heart and, for a few seconds, you fly through what holds you.',
  effect: 'Picking up a bomb, key or heart lets you fly for 5 seconds: no gravity, and you pass through every block, bedrock included (more pickups add time, up to 10). Doors stay solid. You always come out in free space.',
  inspiredBy: 'Lucid dreaming (Frederik van Eeden, 1913)',
  pools: { unlock: 1 }, // a permanent Roots gift after reaching the Sun; not a random draw
  tags: ['crown', 'milagros', 'miracle', 'movement'],
  color: pal('path.milagros.glow'),
  quality: 4,
  icon: {
    rows: [
      '............',
      '....pp...r..',
      '..ppl...rpr.',
      '.pplv....r..',
      '.plv........',
      '.plv......l.',
      '.lllv....lv.',
      '.vlllvvvlvv.',
      '..vlllllvv..',
      '...vvvvvv...',
      '.....vv.....',
      '............',
    ],
    palette: { l: pal('path.mind.glow'), p: pal('bone.paper'), r: pal('path.milagros.glow'), v: pal('path.mind.base') },
  },
  hooks: [
    // the phase starts only when the pickup is actually collected: after every hook that could cancel it (priority 200)
    hook('pickupCollect', (e, api) => {
      if (e.cancelled || e.amount <= 0) return;
      api.grantStatus(PHASE_STATUS, PHASE_SECONDS, { add: true, cap: PHASE_CAP });
    }, { id: 'phase', priority: 200 }),
  ],
});
