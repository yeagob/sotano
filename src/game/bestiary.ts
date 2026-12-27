import { BOSSES, BOSS_ZONES } from '../content/bosses';
import { CREATURES, CREATURE_LIFE } from '../content/creatures';
import { ENEMIES, rosterOf } from '../content/enemies';
import { MOUNTAIN_WILDLIFE } from '../content/enemies/mountain-wildlife';
import { LAST_FLOOR, LEVELS } from '../content/levels';
import { ELDER_FIRST_FLOOR, MENDER_FLOORS, PRESENCES, TRICKSTER_FIRST_FLOOR } from '../content/presences';
import boundary from '../content/presences/boundary';
import { TIERS, type Tier } from '../enemies/tiers';
import type { EnemyDef } from '../enemies/types';
import { t, type MessageKey } from '../i18n';
import { enemyText } from '../i18n/content';
import { EN } from '../i18n/locales/en';
import { DEITIES } from '../sky/creatures/deities';
import { MINIONS } from '../sky/creatures/minions';
import type { Animal } from '../sky/types';
import { hasVariations, variationId } from './completion';
import { HARBOUR_RAY } from './harbour-ray';
import { HARBOUR_SHARK } from './harbour-shark';

export const FAMILIES = ['projections', 'bosses', 'creatures', 'presences', 'sky', 'exterior'] as const;
export type Family = (typeof FAMILIES)[number];

export interface Look { readonly tier: Tier; readonly ally: boolean }

export type Portrait =
  | { readonly kind: 'being'; readonly def: EnemyDef }
  | { readonly kind: 'guardian' | 'herd'; readonly animal: Animal }
  | { readonly kind: 'ice-giant' }
  | { readonly kind: 'worm' };

export interface Being {
  readonly id: string;
  readonly family: Family;
  readonly portrait: Portrait;
  readonly responds: string;
}

export interface MetBeing extends Being { readonly looks: readonly Look[] }

export interface BestiaryRecord {
  readonly sightings: readonly string[];
  readonly achievements: Readonly<Record<string, number>>;
}

const being = (family: Family, responds: string) => (def: EnemyDef): Being =>
  ({ id: def.id, family, portrait: { kind: 'being', def }, responds });

const ANIMALS = Object.keys(DEITIES) as Animal[];

export const BEINGS: readonly Being[] = [
  ...ENEMIES.map(being('projections', 'projection')),
  ...BOSSES.map(being('bosses', 'projection')),
  ...CREATURES.map(being('creatures', 'creature')),
  ...PRESENCES.map(being('presences', 'presence')),
  being('presences', 'boundary')(boundary),
  ...ANIMALS.flatMap((animal): Being[] => [
    { id: `guardian-${animal}`, family: 'sky', portrait: { kind: 'guardian', animal }, responds: 'guardian' },
    { id: `herd-${animal}`, family: 'sky', portrait: { kind: 'herd', animal }, responds: 'herd' },
  ]),
  ...[HARBOUR_RAY, HARBOUR_SHARK, ...Object.values(MOUNTAIN_WILDLIFE)].map(being('exterior', 'wild')),
  { id: 'ice-giant', family: 'exterior', portrait: { kind: 'ice-giant' }, responds: 'ice-giant' },
  { id: 'worm', family: 'exterior', portrait: { kind: 'worm' }, responds: 'worm' },
];

const ALL_LOOKS: readonly Look[] = TIERS.flatMap(tier => [{ tier, ally: false }, { tier, ally: true }]);
const FIRST_LOOK: Look = { tier: 'black', ally: false };

export const looksOf = (b: Being): readonly Look[] =>
  b.portrait.kind === 'being' && b.family === 'projections' && hasVariations(b.portrait.def) ? ALL_LOOKS : [FIRST_LOOK];

function seenLooks(b: Being, record: BestiaryRecord, seen: ReadonlySet<string>): readonly Look[] {
  const looks = looksOf(b);
  if (looks.length > 1) {
    return looks.filter(l => seen.has(variationId(b.id, l.tier, l.ally)) || (l === ALL_LOOKS[0] && seen.has(b.id)));
  }
  const won = (id: string) => Object.prototype.hasOwnProperty.call(record.achievements, id);
  const met = seen.has(b.id)
    || (b.family === 'exterior' && record.sightings.some(s => s.startsWith(`${b.id}:`)))
    || (b.id === 'worm' && (won('desert.worm.ridden') || won('desert.worm.slain')))
    || (b.family === 'bosses' && (won(`boss.${b.id}.destroyed`) || won(`boss.${b.id}.converted`)));
  return met ? looks : [];
}

export function metBeings(record: BestiaryRecord, beings: readonly Being[] = BEINGS): MetBeing[] {
  const seen = new Set(record.sightings);
  return beings.map(b => ({ ...b, looks: seenLooks(b, record, seen) })).filter(b => b.looks.length > 0);
}

const key = (k: string): MessageKey | null => (k in EN.messages ? k as MessageKey : null);
const line = (k: string): string | null => { const found = key(k); return found && t(found); };

export function beingName(b: Being): string {
  const p = b.portrait;
  if (p.kind === 'guardian') return t(`sky.${p.animal}.name` as MessageKey);
  if (p.kind === 'herd') return line(`bestiary.herd.${p.animal}`) ?? t(`sky.deity.${p.animal}` as MessageKey);
  if (b.family === 'presences') return line(`presence.${b.id}.name`) ?? b.id;
  if (b.family === 'exterior') return line(`bestiary.name.${b.id}`) ?? line(`recipes.source.${b.id}`) ?? b.id;
  return p.kind === 'being' ? enemyText(p.def).name : b.id;
}

export function beingIdentity(b: Being): string | null {
  if (b.family === 'presences') return line(`bestiary.identity.${b.id}`);
  if (b.portrait.kind !== 'being' || b.id === HARBOUR_RAY.id || b.id === HARBOUR_SHARK.id) return null;
  return enemyText(b.portrait.def).pattern;
}

export const beingAbout = (b: Being): string | null => line(`bestiary.about.${b.id}`);
export const beingResponds = (b: Being): string | null => line(`bestiary.responds.${b.responds}`);

const VAULT_FLOORS = LEVELS.filter(l => l.vaults && l.floor > 0).map(l => l.floor);
const PRESENCE_FLOORS: Readonly<Record<string, readonly [number, number]>> = {
  listener: [1, LAST_FLOOR],
  trickster: [TRICKSTER_FIRST_FLOOR, LAST_FLOOR],
  echo: [1, LAST_FLOOR],
  wanderer: [1, LAST_FLOOR],
  elder: [ELDER_FIRST_FLOOR, LAST_FLOOR],
  cartographer: [1, LAST_FLOOR],
  child: [1, LAST_FLOOR],
  mender: [Math.min(...MENDER_FLOORS), Math.max(...MENDER_FLOORS)],
  boundary: [Math.min(...VAULT_FLOORS), Math.max(...VAULT_FLOORS)],
};

export function floorsOf(b: Being): readonly [number, number] | null {
  if (b.family === 'projections') {
    const floors = LEVELS.map(l => l.floor).filter(f => f > 0 && rosterOf(f).includes(b.id));
    return floors.length ? [Math.min(...floors), Math.max(...floors)] : null;
  }
  if (b.family === 'bosses') {
    return BOSS_ZONES.find(z => z.keystone === b.id || z.pool.includes(b.id))?.floors ?? null;
  }
  if (b.family === 'creatures') return CREATURE_LIFE.find(l => l.def === b.id)?.floors ?? null;
  return PRESENCE_FLOORS[b.id] ?? null;
}

export function beingPlace(b: Being): string | null {
  const own = line(`bestiary.where.${b.id}`);
  if (own) return own;
  const p = b.portrait;
  if (p.kind === 'guardian' || p.kind === 'herd') {
    return t('bestiary.where.sky', { place: t(`level.sky${DEITIES[p.animal].floor}` as MessageKey).toLowerCase() });
  }
  const floors = floorsOf(b);
  if (floors) {
    const [from, to] = floors;
    if (to === 0) return t('bestiary.where.roots');
    return from === to ? t('bestiary.where.floor', { n: from }) : t('bestiary.where.floors', { from, to });
  }
  const parent = ENEMIES.find(e => e.split?.includes(b.id));
  return parent ? t('bestiary.where.split', { name: enemyText(parent).name }) : null;
}

export const partsOfMinion = (animal: Animal) => MINIONS[animal].model.parts;
export const partsOfDeity = (animal: Animal) => [...DEITIES[animal].model.body, ...DEITIES[animal].model.head];
