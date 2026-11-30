// Palette part 'sky-totality' (docs/architecture/SKY.md §11), spread into PALETTE. Owned by: AB (strata), TT. Rulings: docs/art/sky/.

export const SKY_TOTALITY_PALETTE = {
  // Totality's strata as fog and clear colour by height (src/sky/atmosphere.ts, docs/art/sky/blocks.md):
  // the day sky (`sky.day`) deepens to cyan and violet, black in the void, a dusk of plum and rose, and
  // the Sun's pale corona at the top: the one warmth that is not the player's (docs/art/sky/README.md).
  'sky.strata.cyan': '#1F6E94',
  'sky.strata.violet': '#2C2160',
  'sky.strata.void': '#05040A',
  'sky.strata.plum': '#2A1C2C',
  'sky.strata.dawn': '#7A5A6E',
  'sky.strata.corona': '#DCC497',
  // the Sun's fire (src/sky/render/sun.ts, docs/art/sky/totality.md §5, owner 2026-11-30): a white-hot core, a pale
  // flame yellow, the orange of the flame at the limb and an ember for the outer tongues and the far halo. Each is
  // ΔE ≥ 20 from light.gold, light.core, light.ember, life.heart and the attack red (tests/sun-fire.test.ts).
  'sky.sun.core': '#FFFFFF',
  'sky.sun.body': '#FFE48F',
  'sky.sun.flame': '#FF8A1F',
  'sky.sun.ember': '#E0641E',
  // the Earth seen from the void: its sea, and the thin air at its limb (src/sky/render/earth.ts)
  'sky.earth.sea': '#2F6F8F',
  'sky.earth.rim': '#9FD8F2',
} as const;
