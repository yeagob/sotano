import type { MaterialDef } from '../content/materials';

/** Six points gives soft materials one hit, but armor and HP still govern harder blocks. */
export function headImpactMining(enabled: boolean, material: MaterialDef): number {
  return enabled && material.hp > 0 && Number.isFinite(material.hp) && material.pattern !== 'frame' ? 6 : 0;
}
