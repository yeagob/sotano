import type { PalToken } from './palette';

export const CHAKRAS = ['root', 'sacral', 'solar', 'heart', 'throat', 'brow', 'crown'] as const;
export type ChakraId = typeof CHAKRAS[number];

export const CHAKRA_THRESHOLD = 4;

export interface ChakraLook {
  readonly glyph: string;
  readonly element: 'earth' | 'water' | 'fire' | 'air' | 'ether' | 'light' | 'beyond';
  readonly base: PalToken;
  readonly glow: PalToken;
  readonly dark: PalToken;
}

export const CHAKRA_LOOK: Readonly<Record<ChakraId, ChakraLook>> = {
  root: { glyph: '■', element: 'earth', base: 'path.body.base', glow: 'path.body.glow', dark: 'path.body.dark' },
  sacral: { glyph: '●', element: 'water', base: 'path.emotion.base', glow: 'path.emotion.glow', dark: 'path.emotion.dark' },
  solar: { glyph: '▲', element: 'fire', base: 'path.will.base', glow: 'path.will.glow', dark: 'path.will.dark' },
  heart: { glyph: '◆', element: 'air', base: 'path.mind.base', glow: 'path.mind.glow', dark: 'path.mind.dark' },
  throat: { glyph: '⬡', element: 'ether', base: 'chakra.throat.base', glow: 'chakra.throat.glow', dark: 'chakra.throat.dark' },
  brow: { glyph: '◉', element: 'light', base: 'chakra.brow.base', glow: 'chakra.brow.glow', dark: 'chakra.brow.dark' },
  crown: { glyph: '⬟', element: 'beyond', base: 'path.milagros.base', glow: 'path.milagros.glow', dark: 'path.milagros.dark' },
};

export const isChakra = (tag: string): tag is ChakraId => (CHAKRAS as readonly string[]).includes(tag);

export function chakrasOf(def: { tags?: readonly string[] }): ChakraId[] {
  return (def.tags ?? []).filter(isChakra);
}

export function chakraOf(def: { tags?: readonly string[] }): ChakraId | null {
  const found = chakrasOf(def);
  return found.length === 1 ? found[0] : null;
}

export const chakraSynergyId = (c: ChakraId) => `chakra_${c}`;
export const chakraAchievementId = (c: ChakraId) => `chakra.${c}`;

export const CHAKRAS_ALL_ACHIEVEMENT = 'chakra.all';

export function chakrasComplete(unlocked: (id: string) => boolean): boolean {
  return CHAKRAS.every(c => unlocked(chakraAchievementId(c)));
}

export function chakrasRevealed(unlocked: (id: string) => boolean): ReadonlySet<ChakraId> {
  return new Set(CHAKRAS.filter(c => unlocked(chakraAchievementId(c))));
}

export const KUNDALINI_ITEM = 'kundalini';
