// The achievement catalogue (docs/design/built/progression/ACHIEVEMENTS.md §1-2): the 40 that ship with
// #147, as data (36 plus the 4 book pages), and the 6 of #179 (the Roots, the way up, the crown, the Listener's pact, the book, bedrock). The names and descriptions are message keys (`achievement.<id>.name|desc`,
// in src/i18n/locales). The tracker that reads this list is src/game/achievements.ts.
//
// An entry says which event may unlock it (`on`), the payload fields that must match (`where`; a list means any
// of its values) and how many matching events it needs across runs (`times`, default 1). A boss has two entries,
// `destroyed` and `converted`; the Shadow's `converted` also takes the stillness ending (`how: 'stillness'`). The Shadow
// has a third, overcome at the maximum difficulty (#353).

import { CHAKRAS_ALL_ACHIEVEMENT } from './chakras';

/**
 * The events the catalogue listens to, all declared in GameEvents (game/events.ts): `pageReached` (the current page of the
 * Roots' book at a run's end, emitted by `Game.endRoots`), `bossOvercome`, `meditationComplete`, `cook`, `brew`, and the
 * five of #179: `playerDied`, `surfaceEnter`, `blockPlaced`, `bookBack`, `bedrockTouch` (all React only), and
 * `completionFull`, emitted once when the completion percentage reaches 100 (COMPLETION.md §8), `completionPart`, emitted
 * once when a category of the percentage (floors, bosses, practices, recipes) reaches 100 (issue #361), and the three of the
 * block, projection and chakra achievements: `projectionConverted`, `projectionDestroyed` and `synergyOn`, and the
 * presences' first exchange, `presenceMet` (one per presence, the codex's rule), `branchPracticesAll`, the six practices
 * of the giant tree's branches held in one run (#329), the ending of illumination, `illumination` (issue #351, once
 * per run when the Sun's light is full), and `bestiaryComplete`, emitted once when every variation of every projection
 * has been seen (COMPLETION.md §2, issue #360), and `wormDismount`, the player stepping off the deep desert's worm after
 * calming it, and `wormKilled`, its death by the third explosion in its mouth (issue #354), and `chakrasAll`, the seven
 * chakra achievements unlocked (issue #362), and `deityWon`, a deity of the sky won (issue #361).
 */
export const ACHIEVEMENT_EVENTS = ['bossOvercome', 'meditationComplete', 'brew', 'cook', 'pageReached', 'playerDied', 'surfaceEnter', 'blockPlaced', 'bookBack', 'bedrockTouch', 'treeStory', 'completionFull', 'projectionConverted', 'projectionDestroyed', 'synergyOn', 'presenceMet', 'branchPracticesAll', 'illumination', 'bestiaryComplete', 'wormDismount', 'wormKilled', 'chakrasAll', 'photoPanelFull', 'outerPracticeCollected', 'journeyCloudGlide', 'egoForgiven', 'egoResolved', 'completionPart', 'deityWon', 'treeReconciled'] as const;
export type AchievementEvent = (typeof ACHIEVEMENT_EVENTS)[number];

export type WhereValue = string | number | boolean | readonly (string | number)[];

export interface AchievementDef {
  /** Stable, shaped `^[a-z0-9.-]+$`: the save refers to it. */
  readonly id: string;
  readonly on: AchievementEvent;
  /** Payload fields that must match. A list value matches any of its items. */
  readonly where?: Readonly<Record<string, WhereValue>>;
  /** Matching events needed across runs (default 1). With `amount`, the sum of that payload field must reach it. */
  readonly times?: number;
  /** A payload field of a number, added to the count instead of 1 (a sum across runs, e.g. seconds of meditation). */
  readonly amount?: string;
}

/** The bosses of the catalogue: the ids of src/content/bosses (each one has a `destroyed` and a `converted` entry). */
export const ACHIEVEMENT_BOSSES = [
  'resistance', 'inertia', 'insatiable', 'overwhelm', 'hoard', 'downpour', 'threshold-guardian',
  'verdict', 'grudge', 'old-rule', 'furnace', 'impostor', 'many-faces', 'shadow',
] as const;

/**
 * The deities of the sky in the catalogue: the keys of DEITIES (src/sky/creatures/deities). A deity takes no harm and is
 * only won (turned to your side), so each has one entry, `sky.<animal>.won` (issue #361). They count in the completion's
 * bosses part beside the 14 floor bosses.
 */
export const ACHIEVEMENT_DEITIES = ['panda', 'koala', 'elephant', 'lion', 'horse'] as const;

/** The meditations of the catalogue: the scene ids of src/content/presences/meditations.ts. */
export const ACHIEVEMENT_MEDITATIONS = ['ground', 'dusk', 'night', 'box', 'warm', 'river'] as const;

/**
 * The final achievement's id. The completion percentage (COMPLETION.md) does not count it: it is the reward for reaching
 * 100, so counting it would make 100 unreachable.
 */
export const COMPLETION_ACHIEVEMENT = 'completion.full';

/** The bestiary's achievement (issue #360): every variation of every projection seen (completion.ts `bestiaryComplete`). */
export const BESTIARY_ACHIEVEMENT = 'bestiary.full';

/** Kept only for profiles that already earned them. Not unlockable or required for current completion. */
export const RETIRED_BOOK_ACHIEVEMENTS = ['book.page.54', 'book.page.100'] as const;

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  // Bosses destroyed: their health reaches zero (14).
  { id: 'boss.resistance.destroyed', on: 'bossOvercome', where: { boss: 'resistance', how: 'destroyed' } },
  { id: 'boss.inertia.destroyed', on: 'bossOvercome', where: { boss: 'inertia', how: 'destroyed' } },
  { id: 'boss.insatiable.destroyed', on: 'bossOvercome', where: { boss: 'insatiable', how: 'destroyed' } },
  { id: 'boss.overwhelm.destroyed', on: 'bossOvercome', where: { boss: 'overwhelm', how: 'destroyed' } },
  { id: 'boss.hoard.destroyed', on: 'bossOvercome', where: { boss: 'hoard', how: 'destroyed' } },
  { id: 'boss.downpour.destroyed', on: 'bossOvercome', where: { boss: 'downpour', how: 'destroyed' } },
  { id: 'boss.threshold-guardian.destroyed', on: 'bossOvercome', where: { boss: 'threshold-guardian', how: 'destroyed' } },
  { id: 'boss.verdict.destroyed', on: 'bossOvercome', where: { boss: 'verdict', how: 'destroyed' } },
  { id: 'boss.grudge.destroyed', on: 'bossOvercome', where: { boss: 'grudge', how: 'destroyed' } },
  { id: 'boss.old-rule.destroyed', on: 'bossOvercome', where: { boss: 'old-rule', how: 'destroyed' } },
  { id: 'boss.furnace.destroyed', on: 'bossOvercome', where: { boss: 'furnace', how: 'destroyed' } },
  { id: 'boss.impostor.destroyed', on: 'bossOvercome', where: { boss: 'impostor', how: 'destroyed' } },
  { id: 'boss.many-faces.destroyed', on: 'bossOvercome', where: { boss: 'many-faces', how: 'destroyed' } },
  { id: 'boss.shadow.destroyed', on: 'bossOvercome', where: { boss: 'shadow', how: 'destroyed' } },

  // Bosses turned to your side: good intentions convert them; the Shadow's stillness ending counts too (14).
  { id: 'boss.resistance.converted', on: 'bossOvercome', where: { boss: 'resistance', how: 'converted' } },
  { id: 'boss.inertia.converted', on: 'bossOvercome', where: { boss: 'inertia', how: 'converted' } },
  { id: 'boss.insatiable.converted', on: 'bossOvercome', where: { boss: 'insatiable', how: 'converted' } },
  { id: 'boss.overwhelm.converted', on: 'bossOvercome', where: { boss: 'overwhelm', how: 'converted' } },
  { id: 'boss.hoard.converted', on: 'bossOvercome', where: { boss: 'hoard', how: 'converted' } },
  { id: 'boss.downpour.converted', on: 'bossOvercome', where: { boss: 'downpour', how: 'converted' } },
  { id: 'boss.threshold-guardian.converted', on: 'bossOvercome', where: { boss: 'threshold-guardian', how: 'converted' } },
  { id: 'boss.verdict.converted', on: 'bossOvercome', where: { boss: 'verdict', how: 'converted' } },
  { id: 'boss.grudge.converted', on: 'bossOvercome', where: { boss: 'grudge', how: 'converted' } },
  { id: 'boss.old-rule.converted', on: 'bossOvercome', where: { boss: 'old-rule', how: 'converted' } },
  { id: 'boss.furnace.converted', on: 'bossOvercome', where: { boss: 'furnace', how: 'converted' } },
  { id: 'boss.impostor.converted', on: 'bossOvercome', where: { boss: 'impostor', how: 'converted' } },
  { id: 'boss.many-faces.converted', on: 'bossOvercome', where: { boss: 'many-faces', how: 'converted' } },
  { id: 'boss.shadow.converted', on: 'bossOvercome', where: { boss: 'shadow', how: ['converted', 'stillness'] } },

  // The Shadow at the maximum difficulty (#353): overcome in any way (destroyed, converted or stillness) in a run carved
  // at mastery level 99 or more (owner: from 99 the maximum counts, MAX_DIFFICULTY_FROM in enemies/difficulty.ts). The
  // level is capped at 100, so the list holds every level from 99 (1).
  { id: 'boss.shadow.max-difficulty', on: 'bossOvercome', where: { boss: 'shadow', mastery: [99, 100] } },

  // The deities of the sky won: negative intentions never touch them, so winning (turning one to your side) is their one
  // way down, the owner's "derrota" (issue #361) (5).
  { id: 'sky.panda.won', on: 'deityWon', where: { animal: 'panda' } },
  { id: 'sky.koala.won', on: 'deityWon', where: { animal: 'koala' } },
  { id: 'sky.elephant.won', on: 'deityWon', where: { animal: 'elephant' } },
  { id: 'sky.lion.won', on: 'deityWon', where: { animal: 'lion' } },
  { id: 'sky.horse.won', on: 'deityWon', where: { animal: 'horse' } },

  // Meditations: a sitting completed three times, across runs (6).
  { id: 'meditation.ground', on: 'meditationComplete', where: { meditation: 'ground' }, times: 3 },
  { id: 'meditation.dusk', on: 'meditationComplete', where: { meditation: 'dusk' }, times: 3 },
  { id: 'meditation.night', on: 'meditationComplete', where: { meditation: 'night' }, times: 3 },
  { id: 'meditation.box', on: 'meditationComplete', where: { meditation: 'box' }, times: 3 },
  { id: 'meditation.warm', on: 'meditationComplete', where: { meditation: 'warm' }, times: 3 },
  { id: 'meditation.river', on: 'meditationComplete', where: { meditation: 'river' }, times: 3 },
  // Meditation time: the sittings finished, from any Boundary, added up across runs to an hour (3600 s).
  { id: 'meditation.hour', on: 'meditationComplete', amount: 'seconds', times: 3600 },

  // Stations: the first potion brewed, the first meal cooked, the Rebirth Draught brewed by either recipe (3).
  { id: 'brew.first', on: 'brew' },
  { id: 'cook.first', on: 'cook' },
  { id: 'brew.rebirth', on: 'brew', where: { potion: 'rebirth-draught' } },

  // Keep the original tutorial ID; a genuine advance or full review at the actual last page can complete the book.
  { id: 'book.page.7', on: 'pageReached', where: { page: 7 } },
  { id: 'book.complete', on: 'pageReached', where: { final: true } },
  { id: 'book.page.69', on: 'pageReached', where: { page: 69 } },

  // Physical acquisition of each landmark's exclusive practice, never entry or a generic item gain.
  { id: 'landmark.ice', on: 'outerPracticeCollected', where: { source: 'ice:thoughtstopping', item: 'thoughtstopping' } },
  { id: 'landmark.port', on: 'outerPracticeCollected', where: { source: 'port:freediving', item: 'freediving' } },
  { id: 'landmark.mountain', on: 'outerPracticeCollected', where: { source: 'mountain:selfefficacy', item: 'selfefficacy' } },
  { id: 'landmark.desert.journey', on: 'outerPracticeCollected', where: { source: 'desert:journey', item: 'journey' } },
  { id: 'journey.cloud', on: 'journeyCloudGlide' },

  // The way up: a climb from the Roots into the surface, into the crown (2). `death.roots` was removed (issue #361).
  { id: 'climb.surface', on: 'surfaceEnter', where: { from: 0 } },
  { id: 'climb.crown', on: 'treeStory', where: { story: 'canopy' } },

  // Mind Crafter: 1000 blocks placed after the first pact with the Listener, counted across runs (1).
  { id: 'mind.crafter', on: 'blockPlaced', where: { afterPact: true }, times: 1000 },

  // The tutorial's backward turn remains, and bedrock touched on any side.
  { id: 'book.back', on: 'bookBack' },
  { id: 'bedrock.touch', on: 'bedrockTouch' },

  // The whole game: the completion percentage reaches 100 (COMPLETION.md §8). Name and text proposed, pending the owner's name.
  { id: COMPLETION_ACHIEVEMENT, on: 'completionFull' },

  // The four categories of the main menu at 100% (issue #361, COMPLETION.md §8): each unlocks when its part of the
  // percentage reaches 100 (`completionPart`, `part` names it). The bestiary has none: `bestiary.full` is its achievement (#360).
  { id: 'completion.floors', on: 'completionPart', where: { part: 'floors' } },
  { id: 'completion.bosses', on: 'completionPart', where: { part: 'bosses' } },
  { id: 'completion.practices', on: 'completionPart', where: { part: 'practices' } },
  { id: 'completion.recipes', on: 'completionPart', where: { part: 'recipes' } },

  // Ordinary projections only (`boss: false`): the bosses have their own achievements. Turned to your side, and destroyed
  // (health to zero by harm), 100 times each across runs (2).
  { id: 'projections.converted', on: 'projectionConverted', where: { boss: false }, times: 100 },
  { id: 'projections.destroyed', on: 'projectionDestroyed', where: { boss: false }, times: 100 },

  { id: 'chakra.root', on: 'synergyOn', where: { synergy: 'chakra_root' } },
  { id: 'chakra.sacral', on: 'synergyOn', where: { synergy: 'chakra_sacral' } },
  { id: 'chakra.solar', on: 'synergyOn', where: { synergy: 'chakra_solar' } },
  { id: 'chakra.heart', on: 'synergyOn', where: { synergy: 'chakra_heart' } },
  { id: 'chakra.throat', on: 'synergyOn', where: { synergy: 'chakra_throat' } },
  { id: 'chakra.brow', on: 'synergyOn', where: { synergy: 'chakra_brow' } },
  { id: 'chakra.crown', on: 'synergyOn', where: { synergy: 'chakra_crown' } },
  { id: CHAKRAS_ALL_ACHIEVEMENT, on: 'chakrasAll' },

  // Synergies: the first time each one's synergy turns on, from two practices held together or three of one tag (6).
  { id: 'synergy.one-clear-cut', on: 'synergyOn', where: { synergy: 'one_clear_cut' } },
  { id: 'synergy.somatic-release', on: 'synergyOn', where: { synergy: 'somatic_release' } },
  { id: 'synergy.compound-effect', on: 'synergyOn', where: { synergy: 'compound_effect' } },
  { id: 'synergy.flooding', on: 'synergyOn', where: { synergy: 'flooding' } },
  { id: 'synergy.hearth', on: 'synergyOn', where: { synergy: 'hearth' } },
  { id: 'synergy.doublehelix', on: 'synergyOn', where: { synergy: 'doublehelix' } },

  // Presences: the first exchange with each one, once each (9, the nine of PRESENCES). The id is the presence's (`presence` of `presenceMet`).
  { id: 'presence.cartographer', on: 'presenceMet', where: { presence: 'cartographer' } },
  { id: 'presence.child', on: 'presenceMet', where: { presence: 'child' } },
  { id: 'presence.echo', on: 'presenceMet', where: { presence: 'echo' } },
  { id: 'presence.elder', on: 'presenceMet', where: { presence: 'elder' } },
  { id: 'presence.gardener', on: 'presenceMet', where: { presence: 'gardener' } },
  { id: 'presence.listener', on: 'presenceMet', where: { presence: 'listener' } },
  { id: 'presence.mender', on: 'presenceMet', where: { presence: 'mender' } },
  { id: 'presence.trickster', on: 'presenceMet', where: { presence: 'trickster' } },
  { id: 'presence.wanderer', on: 'presenceMet', where: { presence: 'wanderer' } },

  // The giant tree's six branches (#329, the owner's criterion): the six branch practices held in the same run (1). It is
  // what opens "Andar despacio" (Camina Despacio, #340; the hook in src/game/branch-gifts.ts).
  { id: 'tree.branches.all', on: 'branchPracticesAll' },
  // The ending of illumination: the last platform carried the player into the Sun (issue #351, the owner's direction) (1).
  { id: 'sun.illumination', on: 'illumination' },
  { id: 'ego.forgiven', on: 'egoForgiven' },
  { id: 'ego.only-love-is-real', on: 'egoResolved' },
  // The bestiary complete: every projection seen in Black, Yellow and Red, hostile and as an ally (issue #360) (1).
  { id: BESTIARY_ACHIEVEMENT, on: 'bestiaryComplete' },
  // The deep desert's worm: stepping off it after calming it (issue #354, the owner's criterion: the dismount, not the
  // taming) (1).
  { id: 'desert.worm.ridden', on: 'wormDismount' },
  // The deep desert's worm, the other way: killing it with three explosions in its mouth (issue #354, the owner's
  // criterion). One of the two in a run: a worm that gave its dismount cannot be killed, and a dead one gives none (1).
  { id: 'desert.worm.slain', on: 'wormKilled' },
  { id: 'tree.one-voice', on: 'treeReconciled', where: { kind: 'floor' } },
  { id: 'tree.yin-yang', on: 'treeReconciled', where: { kind: 'five-bosses' } },
  { id: 'photos.panel.full', on: 'photoPanelFull' },
];

/** The most achievements the catalogue can hold: the mastery level is capped at this. */
export const ACHIEVEMENT_CAP = 100;
