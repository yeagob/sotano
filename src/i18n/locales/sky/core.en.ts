// The sky's 'core' messages in English (docs/architecture/SKY.md §12), spread into en.ts. Owned by: R1 writes every key up front; L1, C0, C1 and L2 only use them.

export const SKY_CORE_EN = {
  'level.sky': 'The sky',
  'level.skyDeck': 'The deck',
  'toast.skyEnter': 'In the sky you lose spirit, not health. At 0 spirit you return home and lose half your unprotected practices. Spirit refills only in the Roots.',
  'toast.skyLeave': 'You fall back to the crown of the tree.',
  'toast.spiritFallPractices': 'You lost half your unprotected practices ({n}).',
  'toast.spiritFallPracticesAndOther': { one: 'You lost half your unprotected practices ({n}) and {other} more carried item.', other: 'You lost half your unprotected practices ({n}) and {other} more carried items.' },
  'toast.spiritFallOther': { one: 'You lost {n} carried item. Your practices are safe.', other: 'You lost {n} carried items. Your practices are safe.' },
  'toast.spiritFallNothing': 'You returned to the Roots without losing anything.',
  'toast.skyPuff': 'Only a good intention lands here. The rest puffs away.',
  'sky.allianceProgress': '{name} · Alliance force {hits}/{target}',
  'sky.deity.panda': 'Panda',
  'sky.deity.koala': 'Koala',
  'sky.deity.elephant': 'Elephant',
  'sky.deity.lion': 'Lion',
  'sky.deity.horse': 'Horse',
  'toast.gateOpens': 'The way up opens.',
  'toast.towerDown': 'The tower comes down.',
  'sky.won': 'The guardian yields.',
} as const;
