// Safety layer 1: static validation of the item and synergy catalogue.
// Runs at startup (problems are logged loudly, bad items are left out of the pools) and in
// tests (problems fail the build). See the sotano-items skill for the rules it enforces.

import { BASE_STATS, type StatName } from '../core/stats';
import { CHAKRAS, chakrasOf } from '../content/chakras';
import { WEAPON_IDS } from '../game/events';
import { ACTOR_EVENTS, DETAILED_ITEM_ICON_SIZE, LEGACY_ITEM_ICON_SIZE, type Effect, type ItemDef, type SynergyDef } from './types';

const STATS = new Set(Object.keys(BASE_STATS) as StatName[]);
const ID = /^[a-z][a-z0-9_-]*$/;

function validateWeapon(d: Effect, at: string): string[] {
  if (!d.weapon) return [];
  const e: string[] = [];
  if (!WEAPON_IDS.includes(d.weapon.id)) e.push(`${at}: unknown weapon "${d.weapon.id}"`);
  if (!(d.weapon.priority >= 0 && d.weapon.priority <= 999)) e.push(`${at}: weapon priority must be within 0..999`);
  return e;
}

export function validateItem(d: ItemDef): string[] {
  const e: string[] = validateWeapon(d, `item "${d.id}"`);
  const at = `item "${d.id}"`;
  if (!ID.test(d.id)) e.push(`${at}: id must be lowercase letters, digits, _ or -`);
  if (!d.name?.trim()) e.push(`${at}: missing name`);
  if (!d.description?.trim()) e.push(`${at}: missing description`);
  if (!d.effect?.trim()) e.push(`${at}: missing effect (what it does, plainly, with numbers)`);
  if (!(d.quality >= 0 && d.quality <= 4 && Number.isInteger(d.quality))) e.push(`${at}: quality must be 0..4`);
  if (d.harmful && (!d.pools.unlock || d.stackable !== false || d.quality > 1)) e.push(`${at}: burdens must be low-quality, non-stacking and unlock-only`);
  if (chakrasOf(d).length !== 1) e.push(`${at}: needs exactly one chakra tag (${CHAKRAS.join(', ')})`);
  if (!Object.values(d.pools).some(w => (w ?? 0) > 0)) e.push(`${at}: in no pool`);
  if ((d.pools.sky ?? 0) > 0 && Object.entries(d.pools).some(([p, w]) => p !== 'sky' && (w ?? 0) > 0)) e.push(`${at}: the sky pool must be its only pool`);
  if ((d.pools.covenant ?? 0) > 0 && Object.entries(d.pools).some(([p, w]) => p !== 'covenant' && (w ?? 0) > 0)) e.push(`${at}: the covenant pool must be its only pool`);
  if ((d.pools.roots ?? 0) > 0 && Object.entries(d.pools).some(([p, w]) => p !== 'roots' && (w ?? 0) > 0)) e.push(`${at}: the roots pool must be its only pool`);
  if ((d.pools.unlock ?? 0) > 0 && Object.entries(d.pools).some(([p, w]) => p !== 'unlock' && (w ?? 0) > 0)) e.push(`${at}: the unlock pool must be its only pool`);
  if ((d.pools.secret ?? 0) > 0 && Object.entries(d.pools).some(([p, w]) => p !== 'secret' && (w ?? 0) > 0)) e.push(`${at}: the secret pool must be its only pool`);
  if (d.rarity !== undefined && d.rarity !== 'special' && d.rarity !== 'unique') e.push(`${at}: rarity must be 'special' or 'unique'`);
  if (d.rarity === 'unique' && !((d.pools.secret ?? 0) > 0)) e.push(`${at}: a unique practice lives only in the secret pool`);
  if (d.stackable !== undefined && typeof d.stackable !== 'boolean') e.push(`${at}: stackable must be true or false (absent means true)`);
  if (d.maxCopies !== undefined && (!Number.isInteger(d.maxCopies) || (d.stackable === false ? d.maxCopies !== 1 : d.maxCopies < 2))) e.push(`${at}: maxCopies must be 1 for a unique practice or an integer >= 2 for a stackable practice`);
  // Each icon is a square on one of the two supported grids, with a colour for every opaque key.
  const rows = d.icon?.rows ?? [];
  if (![LEGACY_ITEM_ICON_SIZE, DETAILED_ITEM_ICON_SIZE].includes(rows.length) || rows.some(r => r.length !== rows.length)) {
    e.push(`${at}: icon must be ${LEGACY_ITEM_ICON_SIZE}×${LEGACY_ITEM_ICON_SIZE} or ${DETAILED_ITEM_ICON_SIZE}×${DETAILED_ITEM_ICON_SIZE}`);
  }
  for (const ch of new Set(rows.join(''))) if (ch !== '.' && !Object.hasOwn(d.icon?.palette ?? {}, ch)) e.push(`${at}: icon uses "${ch}" with no palette colour`);
  for (const m of [...(d.stats ?? []), ...(d.copyStats ?? []).flat()]) {
    if (!STATS.has(m.stat)) e.push(`${at}: unknown stat "${m.stat}"`);
    if (!Number.isFinite(m.value)) e.push(`${at}: non-finite value for ${m.stat}`);
    if (m.layer === 'mul' && m.value <= 0) e.push(`${at}: multiplier for ${m.stat} must be > 0`);
  }
  if (d.copyStatsRepeatLast && !d.copyStats?.at(-1)?.length) e.push(`${at}: copyStatsRepeatLast needs a non-empty final copyStats entry`);
  if (d.copyStats && d.stats) e.push(`${at}: give stats or copyStats, not both`);
  if (d.copyStatFalloff !== undefined) {
    if (!(d.copyStatFalloff > 0 && d.copyStatFalloff < 1)) e.push(`${at}: copyStatFalloff must be between 0 and 1`);
    if (d.copyStats || !d.stats?.some(m => m.layer === 'mul' && m.value > 1) || d.stats.some(m => m.layer === 'final' || (m.layer === 'mul' && m.value <= 1))) {
      e.push(`${at}: copyStatFalloff requires positive multiplicative bonuses in stats, not copyStats`);
    }
  }
  if (d.stack) {
    if (!(Number.isInteger(d.stack.max) && d.stack.max >= 1 && d.stack.max <= 99)) e.push(`${at}: stack max must be an integer 1..99`);
    if (d.stack.initial !== undefined && !(Number.isInteger(d.stack.initial) && d.stack.initial >= 0 && d.stack.initial <= d.stack.max)) e.push(`${at}: initial stacks must be an integer between zero and the maximum`);
    if (!d.stack.stats?.length) e.push(`${at}: a stack needs at least one stat modifier`);
    for (const m of d.stack.stats ?? []) {
      if (!STATS.has(m.stat)) e.push(`${at}: unknown stack stat "${m.stat}"`);
      if (!Number.isFinite(m.value)) e.push(`${at}: non-finite stack value for ${m.stat}`);
      if (!(m.value !== 0)) e.push(`${at}: stack value for ${m.stat} must not be 0`);
      if (m.layer !== 'add' && (m.layer !== 'mul' || m.value <= 1)) e.push(`${at}: stack modifiers need an additive step or a multiplier greater than 1`);
    }
  }
  const ids = new Set<string>();
  for (const h of d.hooks ?? []) {
    if (h.id && ids.has(h.id)) e.push(`${at}: duplicate hook id "${h.id}"`);
    if (h.id) ids.add(h.id);
    if (h.priority !== undefined && (h.priority < 0 || h.priority > 999)) e.push(`${at}: hook priority out of 0..999`);
    if ((ACTOR_EVENTS as readonly string[]).includes(h.event) && !h.target) e.push(`${at}: hook on "${h.event}" needs a target ('player', 'projection' or 'any')`);
  }
  return e;
}

export function validateCatalogue(items: readonly ItemDef[], synergies: readonly SynergyDef[]): string[] {
  const e = items.flatMap(validateItem);
  const byId = new Map(items.map(i => [i.id, i]));
  if (byId.size !== items.length) e.push('duplicate item ids');
  const tags = new Set(items.flatMap(i => i.tags ?? []));
  const suppressedBy = new Map<string, string>();
  for (const s of synergies) {
    const at = `synergy "${s.id}"`;
    if (byId.has(s.id)) e.push(`${at}: id collides with an item`);
    for (const r of s.requires) {
      if (typeof r === 'string' ? !byId.has(r) : !tags.has(r.tag)) e.push(`${at}: requirement ${JSON.stringify(r)} can never be met`);
    }
    for (const h of s.hooks ?? []) if (!h.id) e.push(`${at}: every synergy hook needs an id`);
    for (const k of s.suppress ?? []) {
      const [item, hook] = k.split('.');
      if (!byId.get(item)?.hooks?.some(h => h.id === hook)) e.push(`${at}: suppresses "${k}", which doesn't exist`);
      if (suppressedBy.has(k)) e.push(`${at}: "${k}" is already suppressed by ${suppressedBy.get(k)}`);
      suppressedBy.set(k, s.id);
    }
    for (const m of s.stats ?? []) if (!STATS.has(m.stat) || !Number.isFinite(m.value)) e.push(`${at}: bad stat modifier ${m.stat}`);
    e.push(...validateWeapon(s, at));
  }
  return e;
}
