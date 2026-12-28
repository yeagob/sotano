import type { Rng } from '../core/rng';
import {
  BUILD_CHANCE, BUILD_CHANCE_MAX, BUILD_CHANCE_PER_LUCK, BUILD_FAMILIES, BUILD_THRESHOLD, RELATED_POINTS, SIGNATURE_POINTS,
  type BuildFamily,
} from '../content/tables/builds';

export const buildChance = (luck: number): number =>
  Math.min(BUILD_CHANCE_MAX, BUILD_CHANCE + BUILD_CHANCE_PER_LUCK * Math.max(0, luck));

const points = (family: BuildFamily, held: ReadonlySet<string>): number =>
  family.signature.filter(id => held.has(id)).length * SIGNATURE_POINTS
  + family.related.filter(id => held.has(id)).length * RELATED_POINTS;

const total = (family: BuildFamily): number =>
  family.signature.length * SIGNATURE_POINTS + family.related.length * RELATED_POINTS;

export const familyPractices = (family: BuildFamily): readonly string[] => [...family.signature, ...family.related];

export function growingBuilds(held: Iterable<string>): BuildFamily[] {
  const ids = new Set(held);
  return BUILD_FAMILIES
    .map(family => ({ family, points: points(family, ids) }))
    .filter(b => b.points >= BUILD_THRESHOLD)
    .sort((a, b) => b.points / total(b.family) - a.points / total(a.family))
    .map(b => b.family);
}

export interface BuildFavour {
  readonly held: Iterable<string>;
  readonly luck: number;
  readonly rng: Rng;
}

export function favourBuild(drawn: string, favour: BuildFavour, sameStars: (ids: readonly string[]) => string[]): string {
  const builds = growingBuilds(favour.held);
  if (!builds.length || !favour.rng.chance(buildChance(favour.luck))) return drawn;
  for (const family of builds) {
    const practices = familyPractices(family);
    if (practices.includes(drawn)) return drawn;
    const options = sameStars(practices);
    if (options.length) return favour.rng.pick(options);
  }
  return drawn;
}
