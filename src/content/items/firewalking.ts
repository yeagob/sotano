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
      '............',
      '.....ww.....',
      '..g..ww.....',
      '..f..ss..g..',
      '.gf..ww..f..',
      '.ff.wwww.fg.',
      'gf..wwww..f.',
      'ff.w.ww.w.fg',
      '.fg..ww..gff',
      '.ff.w..w.fff',
      '..fgw.gwgff.',
      '..ffgffgff..',
    ],
    palette: { s: pal('ink.ash'), w: pal('bone.paper'), f: pal('el.fire.base'), g: pal('el.fire.hi') },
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
