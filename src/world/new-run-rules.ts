import { ROOTS_CURVE } from '../content/tables/roots-mastery';
import type { GenInputs } from '../save/run-snapshot';
import { NEW_RUN_ASCENT } from './staircase';
import { NEW_TREE_LAYOUT } from './tree';

export type RunRules = Omit<GenInputs, 'seed' | 'mastery' | 'difficulty' | 'rootsPage' | 'echoFloor' | 'echoKept' | 'staircase' | 'lucidUnlocked' | 'rootsOnboarding'>;

export const NEW_RUN_RULES: Readonly<Required<RunRules>> = Object.freeze({
  treeLayout: NEW_TREE_LAYOUT,
  rootsCurve: ROOTS_CURVE,
  branchMobilityOnly: true,
  wallSlideBranchOnly: true,
  finiteExterior: true,
  rapportTierThree: true,
  rootsExitAltarBehind: true,
  rootsHome: true,
  ascent: NEW_RUN_ASCENT,
});
