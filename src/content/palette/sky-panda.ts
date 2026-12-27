// Palette part 'sky-panda' (docs/architecture/SKY.md §11), spread into PALETTE. Owned by: B1. Rulings: docs/art/sky/panda.md.
// The panda's plush: two felts (an off-white kept off the bone paper and the light's whites, and a warm charcoal
// kept above the void), each a dark, base and hi; the eye, its felt glint (not a glow: nothing in the sky glows
// that the player did not light) and the inside of the mouth, a muted brown-grey that is never red.

export const SKY_PANDA_PALETTE = {
  'plush.panda.white.dark': '#BDB8AD', 'plush.panda.white.base': '#DEDAD0', 'plush.panda.white.hi': '#EAE7DF',
  'plush.panda.black.dark': '#211D1E', 'plush.panda.black.base': '#322D2D', 'plush.panda.black.hi': '#4A4442',
  'plush.panda.eye': '#151214',
  'plush.panda.glint': '#BDB6A8',
  'plush.panda.mouth': '#5E504B',
  'plush.panda.iris': '#7C5F48', 'plush.panda.pad': '#8F7C74', 'plush.panda.cheek': '#C9A396',
} as const;
