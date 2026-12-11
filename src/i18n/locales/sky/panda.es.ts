// The sky's 'panda' messages in Spanish: the same keys as panda.en.ts (docs/architecture/SKY.md §12), spread into es.ts.

import type { Message } from '..';
import type { SKY_PANDA_EN } from './panda.en';

export const SKY_PANDA_ES: { [K in keyof typeof SKY_PANDA_EN]: Message } = {
  'level.sky1': 'El asiento de bambú',
  'sky.panda.name': 'El panda gigante',
  'sky.panda.minion': 'Pandita',
  'sky.panda.won': 'El panda se posa en su asiento, bien despierto y amable.',
  // #359: its words at its defeat, a Presence card (deities/words.ts).
  'sky.panda.words.1': 'Viniste con calma, así que te hablaré claro.',
  'sky.panda.words.2': 'Mi bambú es un bosque, y un bosque es el hogar de miles de vidas.',
  'sky.panda.words.3': 'Cuando se tala un bosque, no se mudan a otro sitio. Desaparecen.',
  'sky.panda.words.4': 'Deja los bosques en pie. No son tierra vacía esperando un uso.',
};
