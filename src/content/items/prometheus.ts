import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** Tag on a fire seed: a single roll per intention, scaled by the number of copies. */
export const FIRE_SEED = 'fireSeed';
/** Copy 1→4: one in five, four, three, two. */
const SEED_CHANCES = [1/5, 1/4, 1/3, 1/2] as const;
/** A fire seed is this much bigger (its look, and the target it hits). */
const SEED_SIZE = 1.4;
const BURST_RADIUS = 1.6;
const BURST_DAMAGE = 5;
const BURST_FIRE_RADIUS = 1.5;
/** A positive seed gives its warmth back: a quarter heart (half of a half-heart), at most this often. */
const WARMTH_EVERY = 5;
/** Two quarter-hearts per copy, per unique projection room, for the run. */
const WARMTHS_PER_COPY = 2;

export default defineItem({
  id: 'prometheus',
  name: 'Respecting Boundaries',
  description: 'Everyone needs their own space. Learn to recognise and respect it.',
  effect: 'One intention in five (20%) is a fire seed, 40% bigger. A negative seed bursts on impact (1.6 blocks, 5 damage), ignites flammable blocks within 1.5 blocks and never hurts you. A positive seed that hits a projection also heals you a quarter heart, at most every 5 seconds and half a heart per room. At full health nothing is spent.',
  copyEffects: [
    'Fire seeds go from 20% to 25% of your intentions. They can heal you up to 1 heart per room.',
    'Fire seeds go from 25% to 33% of your intentions. They can heal you up to 1.5 hearts per room.',
    'Fire seeds go from 33% to 50% of your intentions. They can heal you up to 2 hearts per room.',
  ],
  pools: { treasure: 1 },
  tags: ['crown', 'emotion', 'fire', 'intent'],
  color: pal('path.emotion.glow'),
  quality: 3,
  maxCopies: 4,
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
      if (e.intent.tags.has(FIRE_SEED)) return;
      if (api.rng().chance(SEED_CHANCES[Math.min(4, Math.max(1, api.copies())) - 1])) {
        e.intent.tags.add(FIRE_SEED);
        e.intent.radius *= SEED_SIZE;
      }
    }, { id: 'seed', priority: 30, oncePerPractice: true }),
    // The burst is damage to projections and fire on blocks only: the player is never in its reach.
    // A positive seed does not burst (positive intentions only mend): the fire you give comes back
    // as warmth instead, a quarter heart at most every WARMTH_EVERY seconds (rule 15).
    hook('intentHit', (e, api) => {
      if (!e.intent.tags.has(FIRE_SEED)) return;
      if (e.intent.polarity !== 'negative') {
        // Genuine projection contact only (including the normal healing/conversion contact).
        // The core still applies the intention's own effect; this just shares warmth with the player.
        if (e.kind !== 'actor') return;
        const room = api.projectionRoom?.(e.target);
        if (room == null) return;
        const mem = api.memory(), now = api.runTime?.() ?? api.time(), c = api.counts();
        const key = `warmth:${room}`;
        if (c.hp >= c.maxHp) return;
        if (now - (mem.warmthAtRun ?? -Infinity) < WARMTH_EVERY) return;
        if ((mem[key] ?? 0) >= WARMTHS_PER_COPY * api.copies()) return;
        api.heal(0.5, 'prometheus');
        if (api.counts().hp <= c.hp) return;
        mem.warmthAtRun = now;
        mem[key] = (mem[key] ?? 0) + 1;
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
    }, { id: 'burst', priority: 200, oncePerPractice: true }),
  ],
});
