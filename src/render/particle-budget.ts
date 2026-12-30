export const PREFERRED_TOTAL_PARTICLE_CAPS = [1020, 720, 480, 260] as const;
export const COSMETIC_PARTICLE_CAPS = [416, 224, 112, 56] as const;
export type ParticleRung = 0 | 1 | 2 | 3;
export const MAX_COSMETIC_PARTICLES = COSMETIC_PARTICLE_CAPS[0];

export function particleRung(value: number): ParticleRung {
  return Math.max(0, Math.min(3, Number.isFinite(value) ? Math.trunc(value) : 0)) as ParticleRung;
}

export function remainingCosmetics(rung: ParticleRung, hard: number, protectedCount: number): number {
  return Math.max(0, Math.min(COSMETIC_PARTICLE_CAPS[rung], Math.min(PREFERRED_TOTAL_PARTICLE_CAPS[rung], Math.floor(hard)) - Math.ceil(protectedCount)));
}

export function distributeParticles(demand: readonly number[], budget: number, first: number, output: number[]): number {
  output.length = demand.length;
  output.fill(0);
  const n = demand.length;
  let left = Math.max(0, Math.floor(budget));
  if (!n || !Number.isFinite(left)) return 0;
  let assigned = 0;
  first = ((first % n) + n) % n;
  while (left) {
    const before = left;
    for (let offset = 0; offset < n && left > 0; offset++) {
      const i = (first + offset) % n;
      if (output[i]! >= Math.floor(demand[i]!)) continue;
      output[i] = output[i]! + 1;
      assigned++;
      left--;
    }
    if (left === before) break;
  }
  return assigned;
}
