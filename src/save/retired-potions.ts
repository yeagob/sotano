import type { CarriedPlain, RunSnapshot } from './run-snapshot';

// Serialized ids only: a retired flask no longer belongs to the potion catalogue or a loot table.
const RETIRED_POTIONS = new Set(['stride-tonic']);

function retiredFlask(carried: CarriedPlain | null): boolean {
  return typeof carried === 'object' && carried !== null && 'potion' in carried && RETIRED_POTIONS.has(carried.potion);
}

/** Discard only retired flasks and effects before the normal identifier and world checks on Continue/import. */
export function withoutRetiredPotions(snapshot: RunSnapshot): RunSnapshot {
  const { player, things, extra } = snapshot;
  const handSlots = player.hand.map((_, slot) => slot).filter(slot => !retiredFlask(player.hand[slot]));
  const potions = player.potions.filter(effect => !RETIRED_POTIONS.has(effect.potion));
  const pickupSlots = things.pickups.map((_, slot) => slot)
    .filter(slot => things.pickups[slot].type !== 'flask' || !retiredFlask(things.pickups[slot].carried));
  const labs = things.labs.map(lab => lab.bulb.some(retiredFlask) ? { ...lab, bulb: lab.bulb.filter(c => !retiredFlask(c)) } : lab);
  const handChanged = handSlots.length !== player.hand.length;
  const pickupsChanged = pickupSlots.length !== things.pickups.length;
  const labsChanged = labs.some((lab, i) => lab !== things.labs[i]);
  if (!handChanged && potions.length === player.potions.length && !pickupsChanged && !labsChanged) return snapshot;

  return {
    ...snapshot,
    player: {
      ...player, potions,
      ...(handChanged ? {
        hand: handSlots.map(i => player.hand[i]),
        activeSlot: handSlots.indexOf(player.activeSlot),
        ...(player.handCharges ? { handCharges: handSlots.map(i => player.handCharges![i]) } : {}),
      } : {}),
    },
    things: { ...things, labs, ...(pickupsChanged ? { pickups: pickupSlots.map(i => things.pickups[i]) } : {}) },
    // The ceremony keeps a pickup index rather than an id, so removing one must never redirect it.
    extra: pickupsChanged ? { ...extra, serpent: pickupSlots.indexOf(extra.serpent) } : extra,
  };
}
