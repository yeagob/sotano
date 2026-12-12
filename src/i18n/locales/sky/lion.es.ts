// The sky's 'lion' messages in Spanish: the same keys as lion.en.ts (docs/architecture/SKY.md §12), spread into es.ts.
// 'La llanura' is the Spanish working name for sky floor 4 (owner to confirm with 'The plain').

import type { Message } from '..';
import type { SKY_LION_EN } from './lion.en';

export const SKY_LION_ES: { [K in keyof typeof SKY_LION_EN]: Message } = {
  'level.sky4': 'La llanura',
  'sky.lion.name': 'El león',
  'sky.lion.minion': 'Un león de la manada',
  'toast.skyLionWon': 'El león se tumba, y su manada se tumba con él.',
  'toast.skyLionScruff': 'El león te sujeta por la nuca y se queda con una de tus prácticas.',
  // #359: its words at its defeat, a Presence card (deities/words.ts).
  'sky.lion.words.1': 'Esta llanura parece roca y polvo. Mira mejor: está viva.',
  'sky.lion.words.2': 'Un palmo de buena tierra tarda siglos en hacerse, y una mala temporada en perderse.',
  'sky.lion.words.3': 'Todo lo que comes creció de ella. Si envenenas la tierra, envenenas tu propio pan.',
  'sky.lion.words.4': 'Cuida la tierra que pisas. Alimenta a toda mi manada, y a la tuya también.',
};
