import * as THREE from 'three';
import { CREATURE_BY_ID } from '../../../src/content/creatures';
import { BOSS_BY_ID } from '../../../src/content/bosses';
import { pal } from '../../../src/content/palette';
import { Being } from './being';
import { NUEZ } from './nuez-model';
import type { Player } from './sound';

export const TINT: Record<Player | 'nuez', string> = {
  nuez: '#ffd78a', mossling: '#8fcf7a', chirper: '#d9e07a', huddler: '#e09a5a', bubbler: '#6cc7e0', leafling: '#6fd8a0', 'star-mite': '#b9a4f0', cinderwalker: '#f08a6a', inertia: '#7fd6c4',
};
export const NAME: Record<Player, { es: string; en: string }> = {
  mossling: { es: 'Musgo', en: 'Moss' }, chirper: { es: 'Grillo', en: 'Cricket' }, huddler: { es: 'Abrigo', en: 'Shelter' }, bubbler: { es: 'Burbuja', en: 'Bubble' },
  leafling: { es: 'Hoja', en: 'Leaf' }, 'star-mite': { es: 'Estrella', en: 'Star' }, cinderwalker: { es: 'Brasa', en: 'Ember' }, inertia: { es: 'Calma', en: 'Stillness' },
};
export const CREATURES = ['mossling', 'chirper', 'huddler', 'bubbler', 'leafling', 'star-mite', 'cinderwalker'] as const;
export const tintOf = (id: Player | 'nuez') => new THREE.Color(TINT[id]);
export const GOLD = [pal('light.gold'), pal('light.hot'), pal('light.core')];

export const makeHero = (tall = 1.35) => new Being(NUEZ, tall, 'none', 3);
export function makeCreature(id: Player, tall: number, seed: number) {
  const def = CREATURE_BY_ID.get(id)!;
  return new Being(def, tall / Math.max(def.size[1], 0.3), 'creature', seed);
}
export function makeBig(tall: number) {
  const def = BOSS_BY_ID.get('inertia')!;
  return new Being(def, tall / def.size[1], 'big', 40);
}
