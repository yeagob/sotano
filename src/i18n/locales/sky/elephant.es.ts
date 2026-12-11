// The sky's 'elephant' messages in Spanish: the same keys as elephant.en.ts (docs/architecture/SKY.md §12), spread into es.ts.
// Provisional: 'level.sky3' is a first Spanish name for the owner to confirm; the two toasts are provisional with the attacks.

import type { Message } from '..';
import type { SKY_ELEPHANT_EN } from './elephant.en';

export const SKY_ELEPHANT_ES: { [K in keyof typeof SKY_ELEPHANT_EN]: Message } = {
  'level.sky3': 'Los canales',
  'toast.sky3.won': 'El elefante deja su peso en el suelo. El agua se va de los canales.',
  'toast.sky3.lift': 'La trompa te sujeta y se queda con una práctica.',
  // #359: its words at its defeat, a Presence card (deities/words.ts).
  'sky.elephant.name': 'El elefante',
  'sky.elephant.words.1': 'Recuerdo cada río del que bebí. Muchos están secos ahora.',
  'sky.elephant.words.2': 'Toda el agua que hay ha estado siempre aquí. Da la vuelta: del cielo al mar, y a ti.',
  'sky.elephant.words.3': 'Lo que viertes hoy en la tierra, alguien lo bebe mañana.',
  'sky.elephant.words.4': 'No malgastes el agua ni la envenenes. Es la misma agua para todo lo que vive.',
};
