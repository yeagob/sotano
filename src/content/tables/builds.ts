export type BuildId = 'bombs' | 'meals' | 'potions' | 'destruction' | 'force' | 'fireRate';

export interface BuildFamily {
  readonly id: BuildId;
  readonly signature: readonly string[];
  readonly related: readonly string[];
}

export const SIGNATURE_POINTS = 2;
export const RELATED_POINTS = 1;
export const BUILD_THRESHOLD = 4;

export const BUILD_CHANCE = 0.1;
export const BUILD_CHANCE_PER_LUCK = 0.05;
export const BUILD_CHANCE_MAX = 0.5;

export const BUILD_FAMILIES: readonly BuildFamily[] = [
  {
    id: 'bombs',
    signature: ['pressurevalve', 'controlledburn', 'boltfromtheblue', 'drlauncher'],
    related: ['acceptance', 'catharsis', 'serendipity', 'kindling', 'rapport'],
  },
  {
    id: 'meals',
    signature: ['mindfuleating', 'breakingbread', 'harahachibu', 'grace', 'nourishment'],
    related: ['apprenticeship'],
  },
  {
    id: 'potions',
    signature: ['teaceremony', 'herbalism', 'distillation', 'spagyric', 'nourishment'],
    related: ['art-of-nourishment', 'apprenticeship'],
  },
  {
    id: 'destruction',
    signature: ['habitstack', 'exposure', 'taoteching', 'manthinketh'],
    related: ['deepfocus', 'stoic', 'lionsmane', 'catharsis'],
  },
  {
    id: 'force',
    signature: ['meditations', 'tummo', 'resonance', 'ahamoment'],
    related: ['stoic', 'deepfocus', 'manthinketh', 'selfreliance', 'satori', 'herbalism', 'breakingbread', 'nourishment'],
  },
  {
    id: 'fireRate',
    signature: ['selfreliance', 'bilateral', 'triangulation', 'ruleofthree', 'spiralgrowth', 'dualprocess'],
    related: ['kaizen', 'satori', 'grace', 'spagyric', 'nourishment'],
  },
];
