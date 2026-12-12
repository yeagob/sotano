// The sky's 'horse' messages in Spanish: the same keys as horse.en.ts (docs/architecture/SKY.md §12), spread into es.ts.
// Provisional name of sky floor 5 ("El prado"), for the owner to confirm.

import type { Message } from '..';
import type { SKY_HORSE_EN } from './horse.en';

export const SKY_HORSE_ES: { [K in keyof typeof SKY_HORSE_EN]: Message } = {
  'level.sky5': 'El prado',
  'sky.horse.name': 'El caballo',
  'sky.horse.minion': 'Un caballo de la manada',
  'toast.horseWon': 'El caballo deja de saltar, y el viento se calma.',
  'toast.horseHerds': 'El caballo te arrea y se lleva una práctica.',
  // #359: its words at its defeat, a Presence card (deities/words.ts).
  'sky.horse.words.1': 'Corro con el viento, y el viento no es de nadie.',
  'sky.horse.words.2': 'El aire que respiras ha cruzado cada país, cada ciudad, cada chimenea.',
  'sky.horse.words.3': 'No hay otro cielo. Lo que quemamos y echamos en él, lo respiramos todos.',
  'sky.horse.words.4': 'Mantén limpio el aire. Es lo único que todo ser vivo comparte, aliento a aliento.',
};
