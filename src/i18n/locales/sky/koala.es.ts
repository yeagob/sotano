// The sky's 'koala' messages in Spanish: the same keys as koala.en.ts (docs/architecture/SKY.md §12), spread into es.ts.
// Provisional: 'level.sky2' is a first Spanish name for the owner to confirm.

import type { Message } from '..';
import type { SKY_KOALA_EN } from './koala.en';

export const SKY_KOALA_ES: { [K in keyof typeof SKY_KOALA_EN]: Message } = {
  'level.sky2': 'Las ramas',
  'toast.skyKoalaHug': 'Un koala se agarra a ti: salta tres veces para soltarte',
  'toast.skyKoalaHoldFast': 'El koala te abraza fuerte y se queda con una de tus prácticas',
  'toast.skyKoalaWon': 'El koala suelta su rama',
  // #359: its words at its defeat, a Presence card (deities/words.ts).
  'sky.koala.name': 'El koala',
  'sky.koala.words.1': 'Me agarro a mi rama porque el árbol nos sostiene a todos.',
  'sky.koala.words.2': 'El aire que respiras lo hacen las hojas, y la vida diminuta del mar.',
  'sky.koala.words.3': 'Cuando arden los bosques, su humo cruza el mundo, y todos lo respiramos.',
  'sky.koala.words.4': 'Protege los árboles viejos y planta otros nuevos. Sin ellos, no hay nada que respirar.',
};
