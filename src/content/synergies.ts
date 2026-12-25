import { befriend } from '../game/friend-intentions';
import { sameMaterial } from './materials';
import { defineSynergy, hook, type SynergyDef } from '../items/types';
import { CHAIN_SOURCE, NEIGHBOURS, impactAxis } from './items/habitstack';
import { HEARTH } from '../combat/hearth';
import { SPECTRAL_INTENT } from '../combat/spectral';
import { CHAKRA_THRESHOLD } from './chakras';

export { BEFRIEND_HOOK } from '../game/friend-intentions';
export const CROWN_INVULN = 1.5;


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
    id: 'kali',
    name: 'Kali',
    description: 'The goddess who destroys ignorance: the current floor plan is revealed.',
    requires: [{ tag: 'kali-meditation', count: 2 }],
  }),
  defineSynergy({
    id: 'compound_effect',
    name: 'Spectral Intentions',
    description: 'Your intentions pass through destructible blocks and affect everything they touch, retaining their polarity.',
    requires: ['kaizen', 'deepfocus'],
    hooks: [hook('fire', e => { e.intent.tags.add(SPECTRAL_INTENT); }, { id: 'spectral', priority: 20 })],
  }),
  defineSynergy({
    id: 'flooding',
    name: 'Total Expansion',
    description: 'Breaking a block shatters same-material neighbours sharing a side in the impact plane. Healing reaches all same-material face neighbours. Neither chains.',
    requires: ['exposure', 'habitstack'],
    // Exposure replaces Chain of Favors with the same-material, face-sharing effect;
    // its destructive part must also obey the single-plane hotfix.
    suppress: ['habitstack.spread'],
    hooks: [
      hook('blockBreak', (e, api) => {
        if (e.cancelled || e.source === CHAIN_SOURCE || e.source.startsWith('enemy:') || e.source.startsWith('explosion:enemy:')) return;
        const axis = impactAxis(e.face);
        if (axis === null) return;
        for (const d of NEIGHBOURS) {
          if (d[axis] !== 0) continue;
          const [dx, dy, dz] = d;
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
    id: HEARTH,
    name: 'Hearth',
    description: 'Fire cannot hurt you, but lava still can. While touching fire, your intentions have 75% more strength and you cast 25% faster.',
    requires: [{ tag: 'fire', count: 3 }],
    // Later than Stay Calm's ward, so its independent healing still works.
    hooks: [hook('actorDamage', e => {
      if (e.kind === 'fire' && e.source === 'fire') e.cancel();
    }, { id: 'fire-ward', priority: 110, target: 'player' })],
  }),

  defineSynergy({
    id: 'chakra_root',
    name: 'Root Chakra',
    description: 'Increases movement speed by 15% and kick strength by 30%.',
    requires: [{ tag: 'root', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'moveSpeed', layer: 'mul', value: 1.15 }, { stat: 'kick', layer: 'mul', value: 1.3 }],
  }),
  defineSynergy({
    id: 'chakra_sacral',
    name: 'Sacral Chakra',
    description: 'Increases casting rate and jump height by 15%.',
    requires: [{ tag: 'sacral', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'fireRate', layer: 'mul', value: 1.15 }, { stat: 'jump', layer: 'mul', value: 1.15 }],
  }),
  defineSynergy({
    id: 'chakra_solar',
    name: 'Solar Plexus Chakra',
    description: 'Increases Force by 15% and mining power by 20%.',
    requires: [{ tag: 'solar', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'damage', layer: 'mul', value: 1.15 }, { stat: 'mining', layer: 'mul', value: 1.2 }],
  }),
  defineSynergy({
    id: 'chakra_heart',
    name: 'Heart Chakra',
    description: 'Adds 2 Luck. Your allies’ hits on hostile projections become your positive intentions with the same Force, so they can befriend them instead of hurting them.',
    requires: [{ tag: 'heart', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'luck', layer: 'add', value: 2 }],
    hooks: [befriend()],
  }),
  defineSynergy({
    id: 'chakra_throat',
    name: 'Throat Chakra',
    description: 'Increases intention speed by 25% and size by 15%. Your allies’ hits on hostile projections become your positive intentions with the same Force, so they can befriend them instead of hurting them.',
    requires: [{ tag: 'throat', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'shotSpeed', layer: 'mul', value: 1.25 }, { stat: 'size', layer: 'mul', value: 1.15 }],
    hooks: [befriend()],
  }),
  defineSynergy({
    id: 'chakra_brow',
    name: 'Third Eye Chakra',
    description: 'Increases the straight-line flight distance of your intentions by 25% and block placement reach by 1 block.',
    requires: [{ tag: 'brow', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'range', layer: 'mul', value: 1.25 }, { stat: 'reach', layer: 'add', value: 1 }],
  }),
  defineSynergy({
    id: 'chakra_crown',
    name: 'Crown Chakra',
    description: 'Increases invulnerability time after taking damage by 50%.',
    requires: [{ tag: 'crown', count: CHAKRA_THRESHOLD }],
    stats: [{ stat: 'invuln', layer: 'mul', value: CROWN_INVULN }],
  }),
  defineSynergy({
    id: 'doublehelix',
    name: 'Helix of Life',
    description: 'Your intentions keep everything they had, and two strands fly with them. Each strand can affect projections it touches.',
    // Bilateral Stimulation and Spiral Growth each double the fire rate; this halves the pair back to ×2
    requires: ['bilateral', 'spiralgrowth'],
    stats: [{ stat: 'fireRate', layer: 'mul', value: 0.5 }],
  }),
];
