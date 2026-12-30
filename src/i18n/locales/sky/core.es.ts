// The sky's 'core' messages in Spanish: the same keys as core.en.ts (docs/architecture/SKY.md §12), spread into es.ts.

import type { Message } from '..';
import type { SKY_CORE_EN } from './core.en';

export const SKY_CORE_ES: { [K in keyof typeof SKY_CORE_EN]: Message } = {
  'level.sky': 'El firmamento',
  'level.skyDeck': 'La cubierta',
  'toast.skyEnter': 'En el cielo no pierdes salud, sino espíritu. A 0 de espíritu vuelves al hogar y pierdes la mitad de tus prácticas no protegidas. Solo se recarga en las Raíces.',
  'toast.skyLeave': 'Caes de vuelta a la copa del árbol.',
  'toast.spiritFallPractices': 'Has perdido la mitad de tus prácticas no protegidas ({n}).',
  'toast.spiritFallPracticesAndOther': { one: 'Has perdido la mitad de tus prácticas no protegidas ({n}) y {other} objeto más.', other: 'Has perdido la mitad de tus prácticas no protegidas ({n}) y {other} objetos más.' },
  'toast.spiritFallOther': { one: 'Has perdido {n} objeto. Tus prácticas se conservan.', other: 'Has perdido {n} objetos. Tus prácticas se conservan.' },
  'toast.spiritFallNothing': 'Has vuelto a las Raíces sin perder nada.',
  'toast.skyPuff': 'Solo una buena intención llega hasta aquí. Lo demás se disipa.',
  'sky.allianceProgress': '{name} · Fuerza de alianza {hits}/{target}',
  'sky.deity.panda': 'Panda',
  'sky.deity.koala': 'Koala',
  'sky.deity.elephant': 'Elefante',
  'sky.deity.lion': 'León',
  'sky.deity.horse': 'Caballo',
  'toast.gateOpens': 'El camino hacia arriba se abre.',
  'toast.towerDown': 'La torre se derrumba.',
  'sky.won': 'El guardián cede.',
};
