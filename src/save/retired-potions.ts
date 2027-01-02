import { KAIROS_ITEM } from '../content/items/kairos';
import type { CarriedPlain, RunSnapshot, SavedPickup } from './run-snapshot';

// Serialized ids only: a retired flask no longer belongs to the potion catalogue or a loot table.
const RETIRED_POTIONS = new Set(['stride-tonic']);

function retiredFlask(carried: CarriedPlain | null): boolean {
  return typeof carried === 'object' && carried !== null && 'potion' in carried && RETIRED_POTIONS.has(carried.potion);
}

/** Discard only retired flasks and effects before the normal identifier and world checks on Continue/import. */
export function withoutRetiredPotions(snapshot: RunSnapshot): RunSnapshot {
  return kairosAsPotion(withoutRetiredFlasks(snapshot));
}

const isKairos = (item: string | { id: string }) => (typeof item === 'string' ? item : item.id) === KAIROS_ITEM;

function kairosAsPotion(snapshot: RunSnapshot): RunSnapshot {
  const { player, practices, things, rooms } = snapshot;
  const held = practices.items.filter(isKairos).length;
  const laid = things.pickups.some(p => p.item === KAIROS_ITEM);
  if (!held && !laid) return snapshot;
  const asFlask = (p: SavedPickup): SavedPickup => ({ ...p, type: 'flask', item: null, carried: { potion: 'kairos-elixir' } });
  const dropped: SavedPickup[] = Array.from({ length: held }, () => ({
    type: 'flask', x: player.x, y: player.y + 0.6, z: player.z, room: rooms.room, item: null, carried: { potion: 'kairos-elixir' }, heart: 'red',
  }));
  const { [KAIROS_ITEM]: _charge, ...memory } = practices.memory;
  return {
    ...snapshot,
    practices: { ...practices, items: practices.items.filter(i => !isKairos(i)), memory },
    things: { ...things, pickups: [...things.pickups.map(p => (p.item === KAIROS_ITEM ? asFlask(p) : p)), ...dropped] },
  };
}

function withoutRetiredFlasks(snapshot: RunSnapshot): RunSnapshot {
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
