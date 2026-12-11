import { localEgoReflection } from './narration';
import type { EgoScript } from './protocol';

/** Gameplay uses authored scripts only, including when a private fixture authoring route is configured. */
export function buildEgoReflection(language: string, input: unknown): Promise<EgoScript> {
  return Promise.resolve(localEgoReflection(language, input));
}
