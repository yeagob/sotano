// The achievement catalogue (docs/design/built/progression/ACHIEVEMENTS.md §1-2): the 40 that ship with
// #147, as data (36 plus the 4 book pages), and the 6 of #179 (the Roots, the way up, the crown, the Listener's pact, the book, bedrock). The names and descriptions are message keys (`achievement.<id>.name|desc`,
// in src/i18n/locales). The tracker that reads this list is src/game/achievements.ts.
//
// An entry says which event may unlock it (`on`), the payload fields that must match (`where`; a list means any
// of its values) and how many matching events it needs across runs (`times`, default 1). A boss has two entries,
// `destroyed` and `converted`; the Shadow's `converted` also takes the stillness ending (`how: 'stillness'`). The Shadow
// has an exclusive route to the tenth floor.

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
export const ACHIEVEMENT_EVENTS = ['bossOvercome', 'meditationComplete', 'brew', 'cook', 'pageReached', 'bookSectionReached', 'playerDied', 'surfaceEnter', 'blockPlaced', 'bookBack', 'bedrockTouch', 'treeStory', 'projectionConverted', 'projectionDestroyed', 'synergyOn', 'presenceMet', 'branchPracticesAll', 'illumination', 'bestiaryComplete', 'wormDismount', 'wormKilled', 'chakrasAll', 'photoPanelFull', 'outerPracticeCollected', 'journeyCloudGlide', 'egoForgiven', 'egoResolved', 'completionPart', 'deityWon', 'treeReconciled', 'hellEntered', 'meditationAnother', 'bossCurrentAscent', 'secretRoomEntered', 'secretBreathingAcquired'] as const;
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
  /** With times, count each value separately and require every one to reach the quota. */
  readonly each?: { readonly field: string; readonly values: readonly string[] };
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
export const KUNDALINI_MEDITATIONS = ['mula', 'sufi', 'fire'] as const;
export type BookAchievementSection = 'tutorial' | 'achievements' | 'practices';

/**
 * The final achievement's id. The completion percentage (COMPLETION.md) does not count it: it is the reward for reaching
 * 100, so counting it would make 100 unreachable.
 */
export const COMPLETION_ACHIEVEMENT = 'completion.full';

/** The bestiary's achievement (issue #360): every variation of every projection seen (completion.ts `bestiaryComplete`). */
export const BESTIARY_ACHIEVEMENT = 'bestiary.full';

/** Kept only for profiles that already earned them. Not unlockable or required for current completion. */
export const RETIRED_BOOK_ACHIEVEMENTS = ['book.page.54', 'book.page.100', 'book.page.7', 'book.page.69'] as const;
export const RETIRED_ACHIEVEMENTS = [...RETIRED_BOOK_ACHIEVEMENTS, 'boss.shadow.max-difficulty', 'mind.crafter', COMPLETION_ACHIEVEMENT, 'projections.converted', 'projections.destroyed', 'chakra.all-in-run', 'synergy.one-clear-cut'] as const;

/** Order is the numbered board contract; persisted identity is always the ID. */
export const ACHIEVEMENTS: readonly AchievementDef[] = [
  // First steps, the book and keepsakes.
  { id: 'book.section.tutorial', on: 'bookSectionReached', where: { section: 'tutorial' } },
  { id: 'book.back', on: 'bookBack' },
  { id: 'climb.surface', on: 'surfaceEnter' },
  { id: 'bedrock.touch', on: 'bedrockTouch' },
  { id: 'brew.first', on: 'brew' },
  { id: 'cook.first', on: 'cook' },
  { id: 'book.section.achievements', on: 'bookSectionReached', where: { section: 'achievements' } },
  { id: 'book.complete', on: 'pageReached', where: { final: true } },
  { id: 'photos.panel.full', on: 'photoPanelFull' },

  // Meditations and familiar presences.
  { id: 'meditation.ground', on: 'meditationComplete', where: { meditation: 'ground' }, times: 3 },
  { id: 'meditation.dusk', on: 'meditationComplete', where: { meditation: 'dusk' }, times: 3 },
  { id: 'meditation.night', on: 'meditationComplete', where: { meditation: 'night' }, times: 3 },
  { id: 'meditation.box', on: 'meditationComplete', where: { meditation: 'box' }, times: 3 },
  { id: 'meditation.warm', on: 'meditationComplete', where: { meditation: 'warm' }, times: 3 },
  { id: 'meditation.river', on: 'meditationComplete', where: { meditation: 'river' }, times: 3 },
  { id: 'meditation.another', on: 'meditationAnother' },
  { id: 'meditation.hour', on: 'meditationComplete', amount: 'seconds', times: 3600 },
  { id: 'presence.cartographer', on: 'presenceMet', where: { presence: 'cartographer' } },
  { id: 'presence.child', on: 'presenceMet', where: { presence: 'child' } },
  { id: 'presence.echo', on: 'presenceMet', where: { presence: 'echo' } },
  { id: 'presence.elder', on: 'presenceMet', where: { presence: 'elder' } },
  { id: 'presence.gardener', on: 'presenceMet', where: { presence: 'gardener' } },
  { id: 'presence.listener', on: 'presenceMet', where: { presence: 'listener' } },
  { id: 'presence.mender', on: 'presenceMet', where: { presence: 'mender' } },
  { id: 'presence.trickster', on: 'presenceMet', where: { presence: 'trickster' } },
  { id: 'presence.wanderer', on: 'presenceMet', where: { presence: 'wanderer' } },

  // Preserve the two retired projection achievements' numbered slots.
  { id: 'book.section.practices', on: 'bookSectionReached', where: { section: 'practices' } },
  { id: 'meditation.kundalini', on: 'meditationComplete', each: { field: 'meditation', values: KUNDALINI_MEDITATIONS }, times: 3 },

  // Dungeon bosses. Pair both outcomes for each boss.
  { id: 'boss.resistance.destroyed', on: 'bossOvercome', where: { boss: 'resistance', how: 'destroyed' } },
  { id: 'boss.resistance.converted', on: 'bossOvercome', where: { boss: 'resistance', how: 'converted' } },
  { id: 'boss.inertia.destroyed', on: 'bossOvercome', where: { boss: 'inertia', how: 'destroyed' } },
  { id: 'boss.inertia.converted', on: 'bossOvercome', where: { boss: 'inertia', how: 'converted' } },
  { id: 'boss.insatiable.destroyed', on: 'bossOvercome', where: { boss: 'insatiable', how: 'destroyed' } },
  { id: 'boss.insatiable.converted', on: 'bossOvercome', where: { boss: 'insatiable', how: 'converted' } },
  { id: 'boss.overwhelm.destroyed', on: 'bossOvercome', where: { boss: 'overwhelm', how: 'destroyed' } },
  { id: 'boss.overwhelm.converted', on: 'bossOvercome', where: { boss: 'overwhelm', how: 'converted' } },
  { id: 'boss.hoard.destroyed', on: 'bossOvercome', where: { boss: 'hoard', how: 'destroyed' } },
  { id: 'boss.hoard.converted', on: 'bossOvercome', where: { boss: 'hoard', how: 'converted' } },
  { id: 'boss.downpour.destroyed', on: 'bossOvercome', where: { boss: 'downpour', how: 'destroyed' } },
  { id: 'boss.downpour.converted', on: 'bossOvercome', where: { boss: 'downpour', how: 'converted' } },
  { id: 'boss.threshold-guardian.destroyed', on: 'bossOvercome', where: { boss: 'threshold-guardian', how: 'destroyed' } },
  { id: 'boss.threshold-guardian.converted', on: 'bossOvercome', where: { boss: 'threshold-guardian', how: 'converted' } },
  { id: 'boss.verdict.destroyed', on: 'bossOvercome', where: { boss: 'verdict', how: 'destroyed' } },
  { id: 'boss.verdict.converted', on: 'bossOvercome', where: { boss: 'verdict', how: 'converted' } },
  { id: 'boss.grudge.destroyed', on: 'bossOvercome', where: { boss: 'grudge', how: 'destroyed' } },
  { id: 'boss.grudge.converted', on: 'bossOvercome', where: { boss: 'grudge', how: 'converted' } },
  { id: 'boss.old-rule.destroyed', on: 'bossOvercome', where: { boss: 'old-rule', how: 'destroyed' } },
  { id: 'boss.old-rule.converted', on: 'bossOvercome', where: { boss: 'old-rule', how: 'converted' } },
  { id: 'boss.furnace.destroyed', on: 'bossOvercome', where: { boss: 'furnace', how: 'destroyed' } },
  { id: 'boss.furnace.converted', on: 'bossOvercome', where: { boss: 'furnace', how: 'converted' } },
  { id: 'boss.impostor.destroyed', on: 'bossOvercome', where: { boss: 'impostor', how: 'destroyed' } },
  { id: 'boss.impostor.converted', on: 'bossOvercome', where: { boss: 'impostor', how: 'converted' } },
  { id: 'boss.many-faces.destroyed', on: 'bossOvercome', where: { boss: 'many-faces', how: 'destroyed' } },
  { id: 'boss.many-faces.converted', on: 'bossOvercome', where: { boss: 'many-faces', how: 'converted' } },
  { id: 'boss.shadow.destroyed', on: 'bossOvercome', where: { boss: 'shadow', how: 'destroyed' } },
  { id: 'boss.shadow.converted', on: 'bossOvercome', where: { boss: 'shadow', how: ['converted', 'stillness'] } },

  // Synergies and chakra discoveries.
  { id: 'synergy.spider-sense', on: 'synergyOn', where: { synergy: 'spider_sense' } },
  { id: 'synergy.somatic-release', on: 'synergyOn', where: { synergy: 'somatic_release' } },
  { id: 'synergy.compound-effect', on: 'synergyOn', where: { synergy: 'compound_effect' } },
  { id: 'synergy.flooding', on: 'synergyOn', where: { synergy: 'flooding' } },
  { id: 'synergy.hearth', on: 'synergyOn', where: { synergy: 'hearth' } },
  { id: 'synergy.doublehelix', on: 'synergyOn', where: { synergy: 'doublehelix' } },
  { id: 'chakra.root', on: 'synergyOn', where: { synergy: 'chakra_root' } },
  { id: 'chakra.sacral', on: 'synergyOn', where: { synergy: 'chakra_sacral' } },
  { id: 'chakra.solar', on: 'synergyOn', where: { synergy: 'chakra_solar' } },
  { id: 'chakra.heart', on: 'synergyOn', where: { synergy: 'chakra_heart' } },
  { id: 'chakra.throat', on: 'synergyOn', where: { synergy: 'chakra_throat' } },
  { id: 'chakra.brow', on: 'synergyOn', where: { synergy: 'chakra_brow' } },
  { id: 'chakra.crown', on: 'synergyOn', where: { synergy: 'chakra_crown' } },
  { id: CHAKRAS_ALL_ACHIEVEMENT, on: 'chakrasAll' },

  // The great tree and the sky.
  { id: 'climb.crown', on: 'treeStory', where: { story: 'canopy' } },
  { id: 'tree.one-voice', on: 'treeReconciled', where: { kind: 'floor' } },
  { id: 'tree.yin-yang', on: 'treeReconciled', where: { kind: 'five-bosses' } },
  { id: 'tree.branches.all', on: 'branchPracticesAll' },
  { id: 'sky.panda.won', on: 'deityWon', where: { animal: 'panda' } },
  { id: 'sky.koala.won', on: 'deityWon', where: { animal: 'koala' } },
  { id: 'sky.elephant.won', on: 'deityWon', where: { animal: 'elephant' } },
  { id: 'sky.lion.won', on: 'deityWon', where: { animal: 'lion' } },
  { id: 'sky.horse.won', on: 'deityWon', where: { animal: 'horse' } },
  { id: 'sun.illumination', on: 'illumination' },

  // Secrets, deep expeditions and the far corners of the surface.
  { id: 'secret.room', on: 'secretRoomEntered' },
  { id: 'secret.remember-breathing', on: 'secretBreathingAcquired' },
  { id: 'landmark.ice', on: 'outerPracticeCollected', where: { source: 'ice:thoughtstopping', item: 'thoughtstopping' } },
  { id: 'landmark.port', on: 'outerPracticeCollected', where: { source: 'port:freediving', item: 'freediving' } },
  { id: 'landmark.mountain', on: 'outerPracticeCollected', where: { source: 'mountain:selfefficacy', item: 'selfefficacy' } },
  { id: 'landmark.desert.journey', on: 'outerPracticeCollected', where: { source: 'desert:journey', item: 'journey' } },
  { id: 'journey.cloud', on: 'journeyCloudGlide' },
  { id: 'desert.worm.ridden', on: 'wormDismount' },
  { id: 'desert.worm.slain', on: 'wormKilled' },
  { id: 'outer.hell', on: 'hellEntered' },
  { id: 'ego.forgiven', on: 'egoForgiven' },
  { id: 'ego.only-love-is-real', on: 'egoResolved' },

  // Late challenges, completion and the final slot.
  { id: 'brew.rebirth', on: 'brew', where: { potion: 'rebirth-draught' } },
  { id: 'climb.boss-current', on: 'bossCurrentAscent' },
  { id: BESTIARY_ACHIEVEMENT, on: 'bestiaryComplete' },
  { id: 'completion.floors', on: 'completionPart', where: { part: 'floors' } },
  { id: 'completion.bosses', on: 'completionPart', where: { part: 'bosses' } },
  { id: 'completion.practices', on: 'completionPart', where: { part: 'practices' } },
  { id: 'completion.recipes', on: 'completionPart', where: { part: 'recipes' } },
  { id: 'sun.platinum', on: 'illumination', where: { platinum: true } },
];

/** The most achievements the catalogue can hold: the mastery level is capped at this. */
export const ACHIEVEMENT_CAP = 100;
