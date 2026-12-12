// Each deity's words at its defeat (issue #359, docs/design/built/sky/guardians/README.md "Words"): a short
// monologue on a Presence card, one plain ecological message per deity, in its own voice. The panda speaks for the
// forests, the koala for the air the trees make, the elephant for water, the lion for the soil, and the horse, the
// last and highest, for the air we all share. The text lives in src/i18n/locales/sky/<animal>.{en,es}.ts.

import type { Animal, DeityWords } from '../../types';

/** Lines per monologue: the issue asks for three to five. */
export const WORDS_LINES = 4;

const wordsOf = (animal: Animal, name: DeityWords['name']): DeityWords => ({
  name,
  lines: [`sky.${animal}.words.1` as const, `sky.${animal}.words.2` as const, `sky.${animal}.words.3` as const, `sky.${animal}.words.4` as const],
});

export const DEITY_WORDS: { readonly [A in Animal]: DeityWords } = {
  panda: wordsOf('panda', 'sky.panda.name'),
  koala: wordsOf('koala', 'sky.koala.name'),
  elephant: wordsOf('elephant', 'sky.elephant.name'),
  lion: wordsOf('lion', 'sky.lion.name'),
  horse: wordsOf('horse', 'sky.horse.name'),
};
