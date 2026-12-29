// The sky's 'core' messages in English (docs/architecture/SKY.md §12), spread into en.ts. Owned by: R1 writes every key up front; L1, C0, C1 and L2 only use them.

export const SKY_CORE_EN = {
  'level.sky': 'The sky',
  'level.skyDeck': 'The deck',
  'toast.skyEnter': 'You are in the sky. Nothing here takes your health.',
  'toast.skyLeave': 'You fall back to the crown of the tree.',
  'toast.spiritFall': 'You fall into the depths. Half of what you carried is gone.',
  'toast.spiritFallNothing': 'You fall into the depths. You had nothing to lose.',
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
