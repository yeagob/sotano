// Content texts in the current language. Items, synergies, enemies and materials keep their
// English in their own definitions; catalogs translate them by id. Every accessor returns a new
// object and falls back field by field to the definition, so a missing translation shows English
// and nothing here ever writes to a definition (localized text must never reach the simulation).

import { CHAKRAS, chakraSynergyId, type ChakraId } from '../content/chakras';
import { SYNERGIES } from '../content/synergies';
import { ENEMY_BY_ID } from '../content/enemies';
import { CREATURE_BY_ID } from '../content/creatures';
import { ITEM_BY_ID } from '../content/items';
import { MAT, mat } from '../content/materials';
import type { PartDef } from '../content/parts';
import type { EnemyDef } from '../enemies/types';
import type { Tier } from '../enemies/tiers';
import type { ItemDef, SynergyDef } from '../items/types';
import { catalog, fill, t, type MessageKey, type Params } from '.';

export const PATHS = ['milagros', 'body', 'mind', 'emotion', 'will'] as const;
export type PathTag = (typeof PATHS)[number];

export function itemText(d: ItemDef) {
  const tr = catalog().content.items[d.id] ?? {};
  return {
    name: tr.name ?? d.name,
    description: tr.description ?? d.description,
    effect: tr.effect ?? d.effect,
    copyEffects: tr.copyEffects ?? d.copyEffects,
    inspiredBy: tr.inspiredBy ?? d.inspiredBy,
  };
}

/** A practice's teaching (issue #202): a phrase that carries it into everyday life and two or three lines on how to live
 *  it. Message keys `teach.<id>.quote` and `teach.<id>.lesson`, in every catalog (tests/i18n.test.ts). */
export function practiceTeaching(d: ItemDef) {
  return { quote: t(`teach.${d.id}.quote` as MessageKey), lesson: t(`teach.${d.id}.lesson` as MessageKey) };
}

/** A message an item or synergy shows (`messages`, raised with `api.toast(id)`), in the current
 *  language, falling back to the definition's English; null if the effect has no such message. */
export function effectMessage(owner: ItemDef | SynergyDef, id: string, params?: Params): string | null {
  const tr = 'effect' in owner ? catalog().content.items[owner.id] : catalog().content.synergies[owner.id];
  const text = tr?.messages?.[id] ?? owner.messages?.[id];
  return text === undefined ? null : fill(text, params);
}

export function synergyText(s: SynergyDef) {
  const tr = catalog().content.synergies[s.id] ?? {};
  return { name: tr.name ?? s.name, description: tr.description ?? s.description };
}

/** The same localized mechanical effect appears in the opening card and Practices panel. */
export function chakraEffect(c: ChakraId): string {
  const power = SYNERGIES.find(s => s.id === chakraSynergyId(c));
  if (!power) throw new Error(`Missing chakra power: ${c}`);
  return synergyText(power).description;
}

export function enemyText(e: EnemyDef) {
  const tr = catalog().content.enemies[e.id] ?? {};
  return { name: tr.name ?? e.name, pattern: tr.pattern ?? e.pattern, cause: tr.cause ?? tr.name ?? e.name };
}

export function partText(p: PartDef) {
  const tr = catalog().content.parts[p.id] ?? {};
  const item = p.familyItem;
  if (!item) return { name: tr.name ?? p.name, description: tr.description ?? p.description };
  const being = ENEMY_BY_ID.get(p.source) ?? CREATURE_BY_ID.get(p.source);
  const sourceKey = `recipes.source.${p.source}` as MessageKey;
  const source = being ? enemyText(being).name : catalog().messages[sourceKey] ? t(sourceKey) : p.source;
  return {
    name: t(`parts.name.${item.kind}`, { family: t(`recipes.familyName.${item.family}`) }),
    description: t('parts.origin', { source }),
  };
}

export function materialName(id: number) {
  const m = mat(id === MAT.affirmedcrate ? MAT.crate : id);
  return catalog().content.materials[m.key] ?? m.name;
}

export const isPath = (tag: string): tag is PathTag => (PATHS as readonly string[]).includes(tag);
export const pathName = (tag: PathTag) => t(`path.${tag}`);
export const chakraName = (c: ChakraId) => t(`chakra.${c}`);
export const chakraNames = () => Object.fromEntries(CHAKRAS.map(c => [c, chakraName(c)])) as Record<ChakraId, string>;

/** Causes with their own message (`cause.<id>`). */
type CauseId<K = MessageKey> = K extends `cause.${infer C}` ? C : never;
const CAUSES = ['judgement', 'bomb', 'contact', 'item', 'console', 'lava', 'fire', 'drown', 'suffocate', 'toll', 'worm', 'harbour-ray', 'harbour-shark', 'mountain-goat', 'golden-eagle', 'ice-giant'] as const satisfies readonly CauseId[];

/**
 * What a damage `source` id means to the player, for the death screen. Sources come from the
 * damage pipeline: an enemy id ('doubt'), 'enemy:<id>' (its explosion), 'explosion:<source>',
 * an item id, an item's own source label (`ItemDef.causes`), or a fixed cause ('bomb', 'judgement'…).
 */
export function causeName(source: string): string {
  let s = source;
  for (;;) {
    const m = /^(?:explosion|enemy|item):(.+)$/.exec(s);
    if (!m) break;
    s = m[1];
  }
  const enemy = ENEMY_BY_ID.get(s);
  if (enemy) return enemyText(enemy).cause;
  const item = ITEM_BY_ID.get(s) ?? ownerOfCause(s);
  if (item) return t('cause.practice', { name: itemText(item).name });
  if ((CAUSES as readonly string[]).includes(s)) return t(`cause.${s as (typeof CAUSES)[number]}`);
  return t(source.startsWith('explosion') || source.startsWith('enemy:') ? 'cause.explosion' : 'cause.unknown');
}

/** A projection's colour tier as the player reads it ('yellow tier'); Black is the projection itself. */
export const tierName = (tier: Tier) => t(`tier.${tier}`);

/** The death screen's cause, naming the tier of a Yellow or Red projection ('Doubt (yellow tier)'). */
export function tieredCause(source: string, tier?: Tier): string {
  const name = causeName(source);
  return tier && tier !== 'black' ? t('tier.named', { name, tier: tierName(tier) }) : name;
}

export function deathCause(source: string, depth: number, tier?: Tier): string {
  const cause = tieredCause(source, tier);
  return t(/^(?:los|las) /.test(cause) ? 'death.cause.many' : 'death.cause', { cause, n: depth });
}

let causeOwners: Map<string, ItemDef> | null = null;
function ownerOfCause(source: string) {
  if (!causeOwners) {
    causeOwners = new Map();
    for (const d of ITEM_BY_ID.values()) for (const c of d.causes ?? []) causeOwners.set(c, d);
  }
  return causeOwners.get(source);
}
