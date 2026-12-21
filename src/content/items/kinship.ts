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
      '............',
      '..ww....ll..',
      '.wwwl..lllv.',
      '.lwwl..vllv.',
      '..ll....vv..',
      '....w..w....',
      '..wwwwwwll..',
      '.wwl.ww.llv.',
      '.wll....lvv.',
      '..lv....vd..',
      '..vd....vd..',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), v: pal('path.mind.base'), l: pal('path.mind.glow'), w: pal('bone.paper') },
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
