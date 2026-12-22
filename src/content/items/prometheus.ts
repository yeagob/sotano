import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** Tag on a fire seed: one intention in five carries it, and it bursts on impact. */
export const FIRE_SEED = 'fireSeed';
/** Share of intentions that are fire seeds. */
const SEED_CHANCE = 0.2;
/** A fire seed is this much bigger (its look, and the target it hits). */
const SEED_SIZE = 1.4;
const BURST_RADIUS = 1.6;
const BURST_DAMAGE = 5;
const BURST_FIRE_RADIUS = 1.5;
/** A positive seed gives its warmth back: a quarter heart (half of a half-heart), at most this often. */
const WARMTH_EVERY = 5;
/** Warmths per floor: four quarter hearts make one heart. The allowance comes back on a new floor and on a change of
 *  place (a teleport, a biome change), the same events that give the camera's photo back. */
const WARMTHS_PER_FLOOR = 4;

export default defineItem({
  id: 'prometheus',
  name: 'Stolen Fire',
  description: 'Fire carried to others is never lost by the one who gives it.',
  effect: 'One intention in five (20%) is a fire seed. A negative seed bursts on impact (1.6 blocks, 5 damage) and sets flammable blocks within 1.5 blocks on fire. The burst never hurts you. A positive seed warms you instead: a quarter heart, at most every 5 seconds and at most four times per floor (one heart in all), given back on a new floor or a change of place (a teleport, a biome change). Warmth at full health spends nothing.',
  inspiredBy: 'The myth of Prometheus (Hesiod, Aeschylus)',
  pools: { treasure: 1 },
  tags: ['crown', 'emotion', 'fire', 'intent'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '.........................a......................',
      '........................aa......................',
      '.......................acca.....................',
      '.......................acca.....................',
      '......................accea.....................',
      '.....................acceea.....................',
      '.....................aceeeca....................',
      '.....................aeeeeca....................',
      '.....................aeeeeea....................',
      '.....................aeeeeeca...................',
      '....................aeeeeeeca...................',
      '.................a..aeeefeeca...a...............',
      '.................aa.aeeeffeecaaaca..............',
      '................accaaeefffeeeaccca..............',
      '................accceeeffffeeecccca.............',
      '...............acceeeeffffffeeeccca.............',
      '...............acceeeeffffffeeeeccca............',
      '...............acceeeefffffffeeeccca............',
      '................aeeeeefffffffeeeeca.............',
      '................aeeeeffffffffeeecca.............',
      '.................eeeeffffffffeeeca..............',
      '.................aaaaaaaaaaaaaaaaa.....aaa......',
      '.....................................aadddaaa...',
      '..............aaaaa................aaddddgdda...',
      '..........aaaadddddaa...........aaaddddggggga...',
      '.......aaaddddddddgddaaa....aaaaddddgggggggda...',
      '.....aaddddddggggggggdddaaaaddddddggggggggdda...',
      '...aadddddggggggbgggggggddddddggggbgggggddda....',
      '...addggggggggggbbbgggggggggggggbbbgggdddda.....',
      '....adddgggggggggggbbbbbbbbbbbbbgggggdddaa......',
      '....adddddgggggggggggbbbbbbbbbgggggdddda........',
      '.....addddddgggggggggggggggggggggddddda.........',
      '.....aaaaddddddgggggggggggggggddddddaa..........',
      '.........aaaaaddddggggggggggddddddda............',
      '..............aadddddddddddddddddda.............',
      '................aaddddddddddddddaa..............',
      '..................aaaaaaaaaaaaaa................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x282335, 'b': 0xa47b6b, 'c': 0xad4d50, 'd': 0xb8937b, 'e': 0xed8257, 'f': 0xffd67a, 'g': 0xfff1cc },
  },
  hooks: [
    hook('fire', (e, api) => {
      if (api.rng().chance(SEED_CHANCE)) {
        e.intent.tags.add(FIRE_SEED);
        e.intent.radius *= SEED_SIZE;
      }
    }, { id: 'seed', priority: 30 }),
    // The burst is damage to projections and fire on blocks only: the player is never in its reach.
    // A positive seed does not burst (positive intentions only mend): the fire you give comes back
    // as warmth instead, a quarter heart at most every WARMTH_EVERY seconds (rule 15).
    hook('intentHit', (e, api) => {
      if (!e.intent.tags.has(FIRE_SEED)) return;
      if (e.intent.polarity !== 'negative') {
        const mem = api.memory(), now = api.time(), c = api.counts();
        // At full health a warmth is not given, and it spends neither the gap nor the floor's allowance (FIRE decision 6).
        if (c.hp >= c.maxHp) return;
        if (now - (mem.warmedAt ?? -Infinity) < WARMTH_EVERY) return;
        if ((mem.warms ?? 0) >= WARMTHS_PER_FLOOR) return;
        mem.warmedAt = now;
        mem.warms = (mem.warms ?? 0) + 1;
        api.heal(0.5, 'prometheus');
        return;
      }
      if (e.kind === 'block') {
        const x = Math.floor(e.x - 0.5 * e.nx), y = Math.floor(e.y - 0.5 * e.ny), z = Math.floor(e.z - 0.5 * e.nz);
        api.igniteArea(x, y, z, BURST_FIRE_RADIUS);
        api.pulse(e.x, e.y, e.z, BURST_RADIUS, BURST_DAMAGE, 0, pal('el.fire.hi'), 'prometheus');
      } else if (e.kind === 'actor') {
        const at = api.actorAt(e.target);
        if (!at) return;
        api.igniteArea(Math.floor(at.x), Math.floor(at.y), Math.floor(at.z), BURST_FIRE_RADIUS);
        api.pulse(at.x, at.y, at.z, BURST_RADIUS, BURST_DAMAGE, 0, pal('el.fire.hi'), 'prometheus');
      } else {
        api.igniteArea(Math.floor(e.x), Math.floor(e.y), Math.floor(e.z), BURST_FIRE_RADIUS);
        api.pulse(e.x, e.y, e.z, BURST_RADIUS, BURST_DAMAGE, 0, pal('el.fire.hi'), 'prometheus');
      }
    }, { id: 'burst', priority: 200 }),
    // The allowance is given back where the camera's photo is: on a new floor, and when the place changes.
    hook('floorEnter', (_e, api) => { api.memory().warms = 0; }, { id: 'floorReset', priority: 200 }),
    hook('placeChange', (_e, api) => { api.memory().warms = 0; }, { id: 'placeReset', priority: 200 }),
  ],
});
