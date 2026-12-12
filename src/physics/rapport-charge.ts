import { cubeDamage } from '../core/damage';

/** A loose cube can hold two stages; the next negative touch discharges it. */
export type CubeCharge = 0 | 1 | 2;
export const RAPPORT_MIN_SPEED = 3;
export const RAPPORT_PULSE_PERIOD = 0.28;

export interface ChargedCube {
  level: 1 | 2;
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

export function chargedCube(level: 1 | 2): ChargedCube {
  return { level, flying: false, nextPulse: 0, nextSpark: 0 };
}
