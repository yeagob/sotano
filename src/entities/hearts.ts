import { HEART } from './actors';
import type { HeartKind } from '../content/heart-art';

export type LayerKind = 'blue' | 'black' | 'stone' | 'berserker';
export interface HeartLayer { kind: LayerKind; hp: number }
/** The blood heart's provisional container: seconds of uninterrupted charge so far (#498). */
export interface BloodCharge { t: number }
export const HEALTH_UNIT = HEART / 100;
export const MAX_TOTAL_HEARTS = 12;
export const STAR_SECONDS = 30;
/** Seconds of charge without a hit before the provisional container becomes a heart container (#498). */
export const BLOOD_CHARGE_SECONDS = 30;
/**
 * The berserker's factors (#554). One berserker heart gives these; every further one applies damage, jump and range
 * again, so two hearts are 1.5 × 1.5 damage and 0.3 × 0.3 range. Move speed is the same for any number of hearts.
 */
export const BERSERK_DAMAGE = 1.5;
export const BERSERK_SPEED = 1.5;
export const BERSERK_JUMP = 1.5;
export const BERSERK_RANGE = 0.3;

export const isLayer = (k: HeartKind): k is LayerKind => k === 'blue' || k === 'black' || k === 'stone' || k === 'berserker';
export const stoneHalve = (amount: number) => Math.floor(amount / HEALTH_UNIT / 2 + 1e-6) * HEALTH_UNIT;
export const heartCount = (hp: number, layers: readonly HeartLayer[]) => Math.ceil(hp / HEART - 1e-9) + layers.length;
export const heartSlots = (maxHearts: number, layers: readonly HeartLayer[]) => maxHearts + layers.length;
/**
 * Containers and extra hearts together stay within MAX_TOTAL_HEARTS: a new heart needs room. A blood charge holds one
 * slot while it runs (it is the provisional container), so it counts here too.
 */
export const hasHeartRoom = (maxHearts: number, layers: readonly HeartLayer[], charging = false) =>
  heartSlots(Math.floor(maxHearts), layers) + (charging ? 1 : 0) < MAX_TOTAL_HEARTS;
/**
 * Whether a heart of this kind would be taken now (`Game.collectHeart`): a red one needs missing health; a layer needs
 * room for one more heart; a blood heart needs room and no charge already running (one provisional container at a time).
 */
export function heartFits(kind: HeartKind, hp: number, maxHp: number, maxHearts: number, layers: readonly HeartLayer[], charging = false): boolean {
  if (kind === 'red') return hp < maxHp;
  if (kind === 'blood') return !charging && hasHeartRoom(maxHearts, layers);
  if (isLayer(kind)) return hasHeartRoom(maxHearts, layers, charging);
  return true;
}
/** The stat source of the heart containers that completed blood charges opened (#146, #498). Cleared on a new run. */
export const BLOOD_SLOT_SOURCE = 'bloodHeart';
export function landHit(layers: HeartLayer[], amount: number, halve = true): { rest: number; dealt: number; lost: LayerKind[]; halved: boolean } {
  const halved = halve && layers.at(-1)?.kind === 'stone';
  let rest = halved ? stoneHalve(amount) : amount;
  const dealt = rest;
  const lost: LayerKind[] = [];
  while (rest > 1e-9 && layers.length) {
    const top = layers[layers.length - 1];
    const d = Math.min(top.hp, rest);
    top.hp -= d; rest -= d;
    if (top.hp <= 1e-9) { layers.pop(); lost.push(top.kind); }
  }
  return { rest: Math.max(0, rest), dealt, lost, halved };
}
/** Advances a blood charge by `dt` seconds and says whether it is complete (it stops at the full time). */
export function tickBloodCharge(c: BloodCharge, dt: number): boolean {
  c.t = Math.min(BLOOD_CHARGE_SECONDS, c.t + dt);
  return c.t >= BLOOD_CHARGE_SECONDS;
}
/** The share of the provisional container that is filled, 0 to 1. */
export const bloodFill = (c: BloodCharge) => Math.min(1, Math.max(0, c.t / BLOOD_CHARGE_SECONDS));

export const berserk = (layers: readonly HeartLayer[]) => layers.some(l => l.kind === 'berserker');
/** The berserker level (#554): one per berserker heart held; a Berserker Draught alone is level one; 0 is off. */
export const berserkLevel = (layers: readonly HeartLayer[], drinking: boolean): number =>
  Math.max(layers.filter(l => l.kind === 'berserker').length, drinking ? 1 : 0);
/** The stat multipliers of a berserker level (level 0 gives none). Each berserker stat is one `mul` modifier. */
export function berserkStats(level: number): { stat: 'damage' | 'moveSpeed' | 'jump' | 'range'; value: number }[] {
  if (level <= 0) return [];
  return [
    { stat: 'damage', value: BERSERK_DAMAGE ** level },
    { stat: 'moveSpeed', value: BERSERK_SPEED },
    { stat: 'jump', value: BERSERK_JUMP ** level },
    { stat: 'range', value: BERSERK_RANGE ** level },
  ];
}

/**
 * The black heart's toxic aura (#178, docs/design/built/player/hearts/BLACK.md): while the player
 * holds at least one black heart, every hostile projection within TOXIC_RADIUS blocks of the player
 * takes TOXIC_DAMAGE once every TOXIC_PERIOD seconds. One aura however many black hearts are held.
 * It never touches blocks, the player, allies (converted projections), creatures or presences.
 */
export const TOXIC_RADIUS = 2;
export const TOXIC_PERIOD = 1;
export const TOXIC_DAMAGE = 3;
/** Seconds between the aura's soot motes on its edge (decoration, not a pulse). */
export const TOXIC_MOTE_EVERY = 0.2;

export const toxic = (layers: readonly HeartLayer[]) => layers.some(l => l.kind === 'black');

/** What the aura reads of an actor: an `Enemy` fits, and so does the player. */
export interface ToxicCandidate {
  kind: string;
  faction: string;
  alive: boolean;
  spawning: number;
  body: { x: number; y: number; z: number; h: number; hw: number };
  spec?: { kind?: string };
}

/**
 * True when the aura centred at (x, y, z) (the player's body centre) hurts `a`: a living, hostile
 * projection, not a creature, whose centre is within TOXIC_RADIUS plus its own half-width.
 */
export function toxicHits(a: ToxicCandidate, x: number, y: number, z: number): boolean {
  if (a.kind !== 'projection' || a.faction !== 'projection' || !a.alive || a.spawning > 0) return false;
  if (a.spec?.kind === 'creature') return false;
  const b = a.body;
  return Math.hypot(b.x - x, b.y + b.h / 2 - y, b.z - z) <= TOXIC_RADIUS + b.hw;
}
