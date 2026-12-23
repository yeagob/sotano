import type { Polarity } from '../combat/polarity';
import { cubeDamage } from '../core/damage';

/** A carried charge uses the legacy 1/2 for negative and -1/-2 for positive; zero means uncharged. */
export type CubeCharge = -2 | -1 | 0 | 1 | 2;
export type ChargeLevel = 1 | 2;
export function carryCharge(level: ChargeLevel, polarity: Polarity): Exclude<CubeCharge, 0> {
  return polarity === 'negative' ? level : level === 1 ? -1 : -2;
}
export function unpackCharge(value: Exclude<CubeCharge, 0>): { level: ChargeLevel; polarity: Polarity } {
  return { level: value === 1 || value === -1 ? 1 : 2, polarity: value < 0 ? 'positive' : 'negative' };
}
export const rapportSparkColor = (polarity: Polarity) => polarity === 'positive' ? 'outer.hint.port' : 'light.core';
export const RAPPORT_MIN_SPEED = 3;
export const RAPPORT_PULSE_PERIOD = 0.28;

export interface ChargedCube {
  level: ChargeLevel;
  polarity: Polarity;
  /** Only a player's kick or throw arms continuous damage. */
  flying: boolean;
  nextPulse: number;
  nextSpark: number;
}

export function rapportFlight(level: 1 | 2, material: number, speed: number) {
  return {
    radius: level * 2,
    damage: level * cubeDamage(material, speed),
    knock: level * 2,
  };
}

export function chargedCube(level: ChargeLevel, polarity: Polarity): ChargedCube {
  return { level, polarity, flying: false, nextPulse: 0, nextSpark: 0 };
}
