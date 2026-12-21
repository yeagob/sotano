import { befriend } from '../game/friend-intentions';
import { sameMaterial } from './materials';
import { defineSynergy, hook, type SynergyDef } from '../items/types';
import { CHAIN_SOURCE, NEIGHBOURS } from './items/habitstack';
import { VOLATILE, VOLATILE_POSITIVE } from './items/catharsis';
import { CHAKRA_THRESHOLD } from './chakras';

export { BEFRIEND_HOOK } from '../game/friend-intentions';
export const CROWN_INVULN = 1.5;


/** The item ids whose bursts are fire bursts (Hearth warms you when one goes off). */
const FIRE_BURSTS: ReadonlySet<string> = new Set(['prometheus']);

export const SPIDER_SENSE = 'spider_sense';

export const SYNERGIES: readonly SynergyDef[] = [
  defineSynergy({
    id: SPIDER_SENSE,
    name: 'Spider Sense',
    description: 'A red glow warns of an unseen shot about to hit. Time slows: tap left or right to dodge.',
    requires: ['wall-slide', 'lend-a-hand'],
  }),
  defineSynergy({
    id: 'one_clear_cut',
    name: 'One Clear Cut',
    description: 'Clarity and breath become one gesture: charge, release, and a giant blade of light sweeps away everything that drains you.',
    requires: ['occamsrazor', 'kiai'],
    // the combination outranks both items' weapons (docs/architecture/WEAPONS.md §1)
    weapon: { id: 'greatcut', priority: 100 },
  }),
  defineSynergy({
    id: 'somatic_release',
    name: 'Somatic Release',
    description: 'Kicked blocks burst too.',
    requires: ['catharsis', 'grounding'],
    hooks: [hook('kick', e => { e.tags.add(VOLATILE); if (e.polarity === 'positive') e.tags.add(VOLATILE_POSITIVE); }, { id: 'arm-kicks' })],
  }),
  defineSynergy({
    id: 'compound_effect',
    name: 'Compound Effect',
    description: 'Small steps with deep focus go through stone and brick as well.',
    requires: ['kaizen', 'deepfocus'],
    hooks: [hook('fire', e => { e.intent.pierceTier = Math.max(e.intent.pierceTier, 1); }, { id: 'pierce-stone', priority: 20 })],
  }),
  defineSynergy({
    id: 'flooding',
    name: 'Total Expansion',
    description: 'When you break or heal a block, the effect reaches blocks of the same material that share a face with it. It doesn\'t chain.',
    requires: ['exposure', 'habitstack'],
    // Existing exception: Exposure replaces Chain of Favors with this six-face,
    // same-material effect. Its redesign is tracked separately from the practice wave.
    suppress: ['habitstack.spread'],
    hooks: [
      hook('blockBreak', (e, api) => {
        if (e.source === CHAIN_SOURCE) return;
        for (const [dx, dy, dz] of NEIGHBOURS) {
          const x = e.x + dx, y = e.y + dy, z = e.z + dz;
          api.defer(() => {
            if (sameMaterial(api.materialAt(x, y, z), e.material)) api.damageBlock(x, y, z, 999, 'crush', CHAIN_SOURCE);
          });
        }
      }, { id: 'shatter', priority: 200 }),
      // A heal reaches the damaged same-material face neighbours and mends them fully (1e6 is more than any block's HP).
      // The neighbours' repairs carry CHAIN_SOURCE, so they never reach this hook again: no second layer.
      hook('blockRepair', (e, api) => {
        if (e.source === CHAIN_SOURCE) return;
        for (const [dx, dy, dz] of NEIGHBOURS) {
          const x = e.x + dx, y = e.y + dy, z = e.z + dz;
          api.defer(() => {
            if (sameMaterial(api.materialAt(x, y, z), e.material)) api.repairBlock(x, y, z, 1e6, CHAIN_SOURCE);
          });
        }
      }, { id: 'mend', priority: 200 }),
    ],
  }),

  defineSynergy({
    id: 'hearth',
    name: 'Hearth',
    description: 'Three fires keep one warm place. Where a fire bursts from you, you warm yourself a little.',
    requires: [{ tag: 'fire', count: 3 }],
    stats: [{ stat: 'damage', layer: 'add', value: 1 }, { stat: 'fireRate', layer: 'mul', value: 1.1 }],
    hooks: [
      // Stolen Fire's burst warms you, at most every 4 s
      hook('burst', (e, api) => {
        if (!FIRE_BURSTS.has(e.source)) return;
        const m = api.memory(), t = api.time(), c = api.counts();
        if (c.hp >= c.maxHp || t < (m.next ?? 0)) return;
        m.next = t + 4;
        api.heal(0.5);
      }, { id: 'warmth', priority: 200 }),
    ],
  }),

  defineSynergy({
    id: 'chakra_root',
    name: 'Root Chakra',
    description: 'Chakra open: your feet find the ground. Faster, and your kicks land harder.',
    requires: [{ tag: 'root', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'moveSpeed', layer: 'mul', value: 1.15 }, { stat: 'kick', layer: 'mul', value: 1.3 }],
  }),
  defineSynergy({
    id: 'chakra_sacral',
    name: 'Sacral Chakra',
    description: 'Chakra open: you move like water. You cast faster and jump higher.',
    requires: [{ tag: 'sacral', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'fireRate', layer: 'mul', value: 1.15 }, { stat: 'jump', layer: 'mul', value: 1.15 }],
  }),
  defineSynergy({
    id: 'chakra_solar',
    name: 'Solar Plexus Chakra',
    description: 'Chakra open: a steady fire in the centre. More force, and blocks give way sooner.',
    requires: [{ tag: 'solar', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'damage', layer: 'mul', value: 1.15 }, { stat: 'mining', layer: 'mul', value: 1.2 }],
  }),
  defineSynergy({
    id: 'chakra_heart',
    name: 'Heart Chakra',
    description: 'Chakra open: feeling instead of avoiding. Fortune favours you, and a friend\'s hit on a hostile projection is your positive intention, as strong as the hit: it harms nothing and can turn it to your side.',
    requires: [{ tag: 'heart', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'luck', layer: 'add', value: 2 }],
    hooks: [befriend()],
  }),
  defineSynergy({
    id: 'chakra_throat',
    name: 'Throat Chakra',
    description: 'Chakra open: your voice carries. Intentions fly faster and are bigger, and a friend\'s hit on a hostile projection is your positive intention, as strong as the hit: it harms nothing and can turn it to your side.',
    requires: [{ tag: 'throat', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'shotSpeed', layer: 'mul', value: 1.25 }, { stat: 'size', layer: 'mul', value: 1.15 }],
    hooks: [befriend()],
  }),
  defineSynergy({
    id: 'chakra_brow',
    name: 'Third Eye Chakra',
    description: 'Chakra open: a clear sight. Intentions go further and you reach further.',
    requires: [{ tag: 'brow', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'range', layer: 'mul', value: 1.25 }, { stat: 'reach', layer: 'add', value: 1 }],
  }),
  defineSynergy({
    id: 'chakra_crown',
    name: 'Crown Chakra',
    description: 'Chakra open: the self is held more lightly. After you are hurt, you stay untouchable for longer.',
    requires: [{ tag: 'crown', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'invuln', layer: 'mul', value: CROWN_INVULN }],
  }),
  defineSynergy({
    id: 'doublehelix',
    name: 'Double Helix',
    description: 'Two spirals in one rhythm: the pair fires at twice the base rate, not four times, and each strike carries 1.25× force.',
    // Bilateral Stimulation and Spiral Growth each double the fire rate; this halves the pair back to ×2
    requires: ['bilateral', 'spiralgrowth'],
    stats: [{ stat: 'fireRate', layer: 'mul', value: 0.5 }, { stat: 'damage', layer: 'mul', value: 1.25 }],
  }),
];
