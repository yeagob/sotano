import type { Polarity } from '../combat/polarity';
import { cubeDamage } from '../core/damage';

/** A carried charge is its level for negative and minus its level for positive; zero means uncharged. */
export type CubeCharge = -4 | -3 | -2 | -1 | 0 | 1 | 2 | 3 | 4;
export type ChargeLevel = 1 | 2 | 3 | 4;
export const RAPPORT_MAX_LEVEL = 4;
export const RAPPORT_HAND_CHARGE_VERSION = 2 as const;
export function decodeSavedCharge(value: unknown, version: unknown): CubeCharge | undefined {
  const max = version === undefined ? 3 : RAPPORT_MAX_LEVEL;
  if ((version !== undefined && version !== RAPPORT_HAND_CHARGE_VERSION) || typeof value !== 'number'
      || !Number.isInteger(value) || Math.abs(value) > max) return undefined;
  if (version === undefined && Math.abs(value) === 3) return (Math.sign(value) * RAPPORT_MAX_LEVEL) as CubeCharge;
  return value as CubeCharge;
}
export function carryCharge(level: ChargeLevel, polarity: Polarity): Exclude<CubeCharge, 0> {
  return (polarity === 'negative' ? level : -level) as Exclude<CubeCharge, 0>;
}
export function unpackCharge(value: Exclude<CubeCharge, 0>): { level: ChargeLevel; polarity: Polarity } {
  return { level: Math.abs(value) as ChargeLevel, polarity: value < 0 ? 'positive' : 'negative' };
}
export const rapportSparkColor = (polarity: Polarity) => polarity === 'positive' ? 'outer.hint.port' : 'light.core';
export const RAPPORT_MIN_SPEED = 3;
export const RAPPORT_PULSE_PERIOD = 0.28;
export const RAPPORT_BLAST_SPEED = 9;
export const RAPPORT_BLAST_IMPACT = 8.5;

export const rapportDetonates = (level: 0 | ChargeLevel, speed: number, impact: number, blastArmed: boolean) =>
  blastArmed && level === RAPPORT_MAX_LEVEL && speed >= RAPPORT_BLAST_SPEED && impact >= RAPPORT_BLAST_IMPACT;

export const rapportScale = (level: 0 | ChargeLevel, seconds: number) =>
  level === RAPPORT_MAX_LEVEL ? 1 + 0.15 * Math.sin(seconds * Math.PI * 2) : 1;

export interface ChargedCube {
  level: ChargeLevel;
  polarity: Polarity;
  /** Only a player's kick or throw arms continuous damage. */
  flying: boolean;
  blastArmed: boolean;
  nextPulse: number;
  nextSpark: number;
}

export function rapportFlight(level: ChargeLevel, material: number, speed: number) {
  const power = Math.min(level, 3);
  return {
    radius: power * 2,
    damage: power * cubeDamage(material, speed),
    knock: power * 2,
  };
}

export function chargedCube(level: ChargeLevel, polarity: Polarity): ChargedCube {
  return { level, polarity, flying: false, blastArmed: false, nextPulse: 0, nextSpark: 0 };
}
