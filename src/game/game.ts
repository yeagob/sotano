import { QualityAdapter } from '../render/quality-adapter';
import { adornments } from '../render/adornments';
import { qualityOn, qualityObserve, qualityPixels, qualityDecor } from '../render/quality-flags';
import { headImpactMining } from './head-impact-mining';
import { dodgeStep, impactTime, lateralSign, spiderSenseEdge, SPIDER_SCALE, SPIDER_WINDOW, SpiderCooldown, type ThreatShot } from './spider-sense';
import { CardinalJourney, reachesHorizon } from '../audio/cardinal-journey';
import { FootstepPace, footstepUnder } from '../audio/footsteps';
import { SHARK_LANES, isMarine, marineSlot, validMarineSlot } from './marine-habitats';
// The game loop: ties together the stacked dungeon, player, intentions, loose cubes, bombs,
// doors, pickups, projections (enemies), items and rendering. Rule of thumb for this file:
// anything an item might want to change reads a stat or emits an event (docs/architecture/ITEMS.md §3).

import * as THREE from 'three';
import { BuildCount, CHILD_BUILD_BLOCKS } from './build-count';
import { easeMaster, resumeAudio, setMasterTarget, setWorldTimeScale, sfx, sfx2, sfx3, sfxBoss, sfxKairos, sfxStat, sfxUi, sfxWorld, spatial, suspendAudio, unlockAudio, updateOuterWindSound } from '../audio/sfx';
import { CREATURE_RULE, MOTIF_RULE, pickVoice, uiCueFor, voiceState } from '../audio/cues';
import { browserDimensionPage, DimensionRealm } from '../realms/dimension';
import { RealmLoader, type LiveRealm } from '../realms/loader';
import { pageSpinner } from '../realms/spinner';
import { releaseRealm, restoreRealm } from '../realms/release';
import { inSecretPortal, inSecretRoom, secretGiftSpot, type SecretRoom } from '../world/secret-room';
import { BlastQueue } from '../combat/blasts';
import { insightColor, insightRay } from '../render/insight';
import { allyHeal, barShare, convertedHp, isConverted, meetsIntention, relapseHp, resolveHit, type Polarity } from '../combat/polarity';
import { Patience, patienceBurst } from './patience';
import { intentFromStats, Intents } from '../combat/intents';
import { splashBurst } from '../combat/splash';
import { createWeapon, type Weapon, type WeaponHost } from '../combat/weapons';
import { Missiles, MISSILE_RANGE, MISSILE_SPEED, muzzleBlocked } from '../combat/missiles';
import { TouchRouter } from '../combat/touch-router';
import { assistedDirection, lookEase, pickAim, type AimBox, type AimPick } from '../combat/aim-assist';
import { authoredOuterPractice, stampOuterPractice } from './outer-practice-achievements';
import { ENEMIES, ENEMY_BUDGET, ENEMY_BY_ID, pickWave, waveBudget } from '../content/enemies';
import { LAVA_FLOOR, LAVA_TOP, SEA } from '../world/void';
import { lavaPools, poolToWater, type LavaCell } from '../world/calm-lava';
import { BIOME_R } from '../world/biomes';
import { BOSS_BY_ID, bossFor, bossSpawnLife } from '../content/bosses';
import { Clone } from '../clone/clone';
import type { Threat } from '../clone/brain';
import type { CloneHost } from '../clone/host';
import { BLAST_ACTOR_DAMAGE, BOMB_FUSE, lightBomb, type BombBlast } from './bomb';
import { chakraEffect, chakraNames, enemyText, itemText, materialName, partText } from '../i18n/content';
import {farthestCell, gatherMoteColor, gatherMotesDue, nearCell, OMEN_BREACH, OMEN_BREACH_COLOR, OMEN_GATHER, pickSpawnCell, SLAM_SHAKE, slamMotesPerDoor, spawnBlocked, splitWaves,
  type Cell, type Omen, waveDue } from './omens';
import { fireCompanion } from './companion';
import { FriendshipFrame } from './friendship-frame';
import { CompanionFlight } from './companion-flight';
import { FlyingCompanionView } from '../render/flying-companion';
import { updateComparison } from './comparison-burden';
import { GENERATION_ITEMS, ITEM_BY_ID, ITEMS, RETIRED_ITEM_BY_ID, branchMobilityItems, isBranchMobilityId, rapportTierItems } from '../content/items';
import { NOURISHMENT_ACHIEVEMENT, NOURISHMENT_GUARDIAN, NOURISHMENT_ITEM } from '../content/items/art-of-nourishment';
import { SECRETS_ITEM } from '../content/items/bookofsecrets';
import type { RecipeAccess, RecipeTab } from './recipe-navigation';
import { AIR, MAT, mat, MATERIALS, isPlaceable, sameMaterial } from '../content/materials';
import {
  DEFAULT_AFFINITY, ELEMENTS, EL_FIRE, EL_LAVA, EL_WATER, elemByte, elemDef, elemKind, elemLevel, fluidHeight, isFalling, type ElementDef, type ElementKey,
} from '../content/elements';
import { ROOM_H, ROOM_TEMPLATES } from '../content/rooms';
import { exteriorPart, PART_BY_ID, rollParts, type PartDef } from '../content/parts';
import { secretPieceOf, type SecretPiece } from '../world/secret-room';
import { carriedDef, flaskDef, flaskRooms, isFlask, POTIONS, type Flask, type PotionId, type PotionOutcome } from '../content/potions';
import { SKY_ARRIVAL_NEAR, travelRefusal, type TravelRefusal, type TravelTarget } from '../content/travel';
import { COVENANT_PIECES } from '../content/presences/covenant';
import { RUN_VERSION } from '../save/run-version';
import { classifyRun, type BossFlags, type EgoCheckpoint, type ExtraPart, type GenInputs, type ResumeResult, type RunSnapshot } from '../save/run-snapshot';
import { calmRefusal, type CalmView } from '../save/run-calm';
import type { RunAutosave } from '../save/run-autosave';
import { captureWorld, restoreWorld } from '../save/run-world';
import { beingDef, carriedFrom, carriedPlain } from './run-carried';
import { withoutRetiredPotions } from '../save/retired-potions';
import { flaskName } from '../content/potion-text';
import { heartTollPlan, tollIndex } from './toll';
import { rootsGateDoor, rootsGateOf, rootsLapHalfway, rootsRightDoor, rootsThresholdPractice } from './roots-onboarding';
import { adoptMeta, defaultMeta, noStore, type FirstKind, type LoadedMeta, type MetaState, type MetaStore } from './meta';
import { bookSectionAtLastPage } from './book-section-achievements';
import { debugRootsPage, openRoots, roomKeyOf, type RootsKeeper, type WallSink } from './roots-keeper';
import { FIRST_BOOK_PAGE } from './roots-book';
import { mastery as achievedMastery, PLATINUM_ACHIEVEMENT, type Payload } from './achievements';
import { AchievementKeeper, cardKeys, noticeMillis, sittingPayload, tollMayOpen, type AchievementNotice } from './achievement-keeper';
import { HeightWatch } from './height-watch';
import { drawRootsItems, drawRootsPractice, redrawRootsSite, rootsFork, rootsPracticeY, rootsSites, type RootsSite } from './roots-draws';
import { callActive, chestAnswersCall, RootsCall } from './roots-call';
import { offerPedestal, rollChestContents, rollChestFlask, rollChestKeyBonus } from './chest-draws';
import { STILLNESS_TAG } from '../content/bosses/shadow';
import { summonPool } from '../content/bosses/summons';
import { cellOverlap, cellTaken, placementShift } from './placement';
import { RecountClock, strandedIn } from './room-watchdog';
import { HEARTH, hearthCastingStats } from '../combat/hearth';
import { SYNERGIES } from '../content/synergies';
import { pal } from '../content/palette';
import { LEVELS, level, tollOf } from '../content/levels';
import { blockDamage, cubeDamage, type DamageKind } from '../core/damage';
import { fx, seedFx } from '../core/fx';
import { hash3, RunRandom, RUNTIME_STREAMS } from '../core/rng';
import { canReplayGeneration, decodeSeed, encodeSeed, formatSeed, GEN_VERSION, randomRoot } from '../core/seed';
import { ROOM_CLEAR, rollRoomClearReward } from '../content/tables/rewards';
import { BASE_STATS, StatSheet, type StatLayer, type StatMod, type StatName } from '../core/stats';
import { birthHp, type Enemy } from '../enemies/types';
import type { FieldEffect } from '../enemies/attacks';
import { Doors, type Door } from '../entities/doors';
import { Enemies, SUFFOCATION_INTERVAL, SUFFOCATION_TICK } from '../entities/enemies';
import { SolidBreath } from '../physics/solid-breath';
import { Pickups, PICKUP_GRAVITY, reachesItem, type Pickup, type PickupType } from '../entities/pickups';
import { divingVisibility, FREEDIVING_ID } from '../content/items/freediving';
import { PortFittings } from '../render/port-fittings';
import { HomeFittings } from '../render/home-fittings';
import { HARBOUR_RAY, HarbourReefs, saltwater } from './harbour-ray';
import { HARBOUR_SHARK, HarbourShark } from './harbour-shark';
import { MOUNTAIN_LIFE, MountainWildlife } from './mountain-wildlife';
import { VigilKeeper } from './vigil-keeper';
import { isResident, PresenceResidents, residentPlaces, type Visit } from './presence-residents';
import { HomeMeetings } from './home-meetings';
import { homeSites, presenceHomes, type HomeSite } from '../world/presence-homes';
import { castleEntered, followedWay, GUIDES, guidePlaces, nextWay, placeName, type GuidePlace, type WayCue } from './guides';
import {
  echoAtHome, HOME_ASK, HOME_BUILD_REACH, HOME_CALM_REACH, HOME_GARDEN, HOME_QUESTION, HOME_WALK_CELLS, homeElderPage, homeGardenAsks, homeGift, homeGreeting,
  homeLine, homeOffer, homeStory, RESIDENT,
} from '../content/presences/homes';
import { MOUNTAIN_WILDLIFE } from '../content/enemies/mountain-wildlife';
import { poseMountainWildlife } from '../render/mountain-wildlife';
import { wuWeiAttackKind, wuWeiDamage } from '../physics/wu-wei';
import { Chests, OPEN_TIME, type ChestView } from '../entities/chests';
import { chestFacing } from './chest-facing';
import { ejectAngle, throwReach, type Ground } from '../entities/eject';
import { Alembics } from '../entities/alembics';
import { Kitchens } from '../entities/kitchens';
import { COOKS, cook as kitchenCook, mealOf, newKitchen, type Kitchen } from './kitchen';
import { Player, nextCastSide, type Carried, type PlayerMedium } from '../entities/player';
import { dashTouches, DASH_DAMAGE, DASH_MINING } from '../entities/dash';
import { castOrigin, crouchedContact } from '../entities/stance';
import { Input, activeDevice, isTouchDevice, onDeviceChange } from '../input/input';
import { DOUBLE_TAP_MS } from '../input/bindings';
import { TIER_FOUR_QUALITY, TierFourWelcome } from './tier-four';
import { auraMotes, dashFovKick, streakSpawns, AURA_LIFE, AURA_SIZE, STREAK_LIFE, STREAK_THICK } from './dash-feel';
import { PolarityHint } from './polarity-hint';
import { hotFrom, hurtAngle, hurtKnock, hurtPan, type HurtFrom } from './hurt-feedback';
import { controlParams } from '../input/labels';
import { TouchControls } from '../input/touch';
import { FullscreenButton } from '../input/fullscreen-button';
import { Inventory, type GainResult, type SavedItem } from '../items/inventory';
import type { BuildFavour } from '../items/build-luck';
import { CHOICE_MAX_QUALITY, ItemPools, canRerollAny, choiceOffers, duplicateChoices, duplicatePractice, gainChosen, isDuplicable, isHandedOut, isBoundToRun, isSkyGift, lastRerollable, rerollChoices, rerollEachHeld, rerollHeld, rerollPractice } from '../items/pool';
import { fallLoss, pickFallLoss } from '../items/fall-loss';
import { isStackable, type HostApi, type ItemDef, type PoolName } from '../items/types';
import { validateCatalogue, validateItem } from '../items/validate';
import { CUBE_HIT_SPEED, DEBRIS_SIZE, DebrisSystem } from '../physics/debris';
import { RAPPORT_MAX_LEVEL, RAPPORT_MIN_SPEED, RAPPORT_PULSE_PERIOD, rapportFlight, rapportSparkColor, unpackCharge, type ChargeLevel } from '../physics/rapport-charge';
import { rayBox, raycastVoxels, type VoxelHit } from '../physics/raycast';
import { castHook, HOOK_RANGE, hookMiss, missPoint, ropeHolds, TIE_Y } from '../physics/grapple';
import { rightButtonVerb } from '../input/context-button';
import { GrappleRopeView } from '../render/grapple-rope';
import { CEREMONY, ChakraCeremony, kundaliniSpot, mapPose, SERPENT_DROP_HEIGHT, type CeremonyCue, type Pose } from './chakra-ceremony';
import { Kairos, KAIROS_CHARGES, KAIROS_HOMING, KAIROS_REACH, type KairosMark } from './kairos';
import { worldFrame } from './time-scale';
import { BREWS, BULB, brew as labBrew, brewPolarity, isCold, HIT_GAP as LAB_HIT_GAP, feed as labFeed, newAlembic, tickLabs, type Alembic } from './alembic';
import { alembicOutput } from './alembic-output';
import { laboratoryStations, laboratoryGiftSpot, rollLaboratoryGift } from './laboratory-gift';
import { legacyPotionSeconds, PotionEffects } from './potion-effects';
import { practiceNotices } from './practice-notices';
import { boxHits, type Body } from '../physics/voxel-collide';
import { recoveredLoadPosition } from './load-position';
import { buildAtlas } from '../render/atlas';
import { ChunkRenderer, EXTERIOR_VIEW, EXTERIOR_VOID_VIEW, OUTER_VIEW, VOID_VIEW } from '../render/chunks';
import { trimZones } from '../world/trim-zones';
import { TreeLandmark } from '../render/tree-landmark';
import { outsideTree, TREE_LANDMARK_APPROACH, TREE_LANDMARK_FAR, TREE_LANDMARK_NATIVE, TREE_LANDMARK_FULL_NATIVE, TREE_LANDMARK_SCENIC_NEAR, treeNativeRows } from '../world/tree-landmark';
import { OuterSightlineView } from '../render/outer-sightline-view';
import { OUTER_SIGHTLINE_START } from '../world/outer-sightlines';
import { CrackView, CutHalves, DebrisView, HALF_LIFE as CUT_HALF_LIFE, HoleMarks } from '../render/debris-view';
import { LOVE_BLAST, MISSILE_TRAIL, MissileView } from '../render/missile-view';
import { Hands } from '../render/hands';
import { type MoteSpec, Particles } from '../render/particles';
import { photoSettled, photoSettleAt } from './photo-wait';
import { WindView } from '../render/wind-view';
import { OuterAtmosphere } from '../render/outer-atmosphere';
import { calmClimate, coastSunCorridor, exteriorWeight, holdCoastalSun, sampleClimate, WEST_SUN_FIRST_LIGHT } from '../render/outer-climate';
import { OuterWindView } from '../render/outer-wind';
import { landmarkExposure } from '../render/outdoor-exposure';
import { Wind } from './wind';
import { AirForces } from '../physics/air-forces';
import { currentVoice, panelImages, Tablets } from '../render/tablets';
import { RoomDressing } from '../render/room-dressing';
import { ChalkTutorial, chalkKeepouts } from '../render/chalk';
import { HomeDressing } from '../render/home-dressing';
import { AllyHome } from '../render/ally-home';
import { chalkLasts, spareBlocks, type ChalkState } from '../render/chalk-lessons';
import { HOME_MOOD, type HomeLevel } from '../render/home-rooms';
import { shotPanelFace, shotProjector } from '../render/light-steps';
import { RoomLight, roomLightOff } from '../render/room-light';
import { BOMB_LIGHT_ENERGY, BOMB_LIGHT_RADIUS, BURST_ENERGY, BURST_LIFE, BURST_SPILL, burstEnvelope, DynamicLights } from '../render/dynamic-lights';
import { addFriendlyLights } from '../render/friendly-light';
import { addPlayerLight } from '../render/player-light';
import { PageStone } from '../render/page-stone';
import { MasteryStone } from '../render/mastery-stone';
import { ChakraWall, chakraWallBlocks } from '../render/chakra-wall';
import { boardPx, nearestPrint, PhotoBoard, photoBoardPx } from '../render/photo-board';
import { capturePhoto } from '../render/photo-capture';
import { cameraLedState, clampZoom, keyRefusal, keyOpensPhoto, rechargeOnZoneChange, zoneChangeRecharges, photoBoardBlocks, photoBoardMount, photoId, PhotoAlbum, polaroidGranted, polaroidSpot, POLAROID_ITEM, tollOpensPhoto, ZOOM_STEP, zoomedFov, type PhotoReason } from './polaroid';
import { photoAfterDelete } from './photos-view';
import { VIEW_ZOOM_REPEAT_S } from './photo-viewer';
import { dataUrlBlob, photoFileName, pngOf, sharePhoto } from './photo-share';
import { shareSite, siteShareToast, siteUrl } from './site-share';
import { downloadBlob } from './download';
import { masteryStoneBlocks, masteryStoneMount, masteryStoneShown } from '../render/mastery-layout';
import { type RoomKey, bookMessage, bookPageMessages, elderBookPages, elderPageMessages, loadBook, type Lang } from '../content/book';
import { chakraWallMount, controlLabelKey, fillControls, pageStoneMount, panelMount, type Mount } from '../render/panel-layout';
import { locale, onLocaleChange, t, type MessageKey } from '../i18n';
import {
  BAND, bandOf, carveFloor, cellOf, createDungeonWorld, inRoomSpace, depthOf, DOOR_FRAME, FIRST_FLOOR, floorY, LAST_FLOOR, holeContains, openHole, openShadowExit, pedestalSlots, planDungeon, ROOM_ID_STRIDE, SKY_LIMIT, SURFACE, SURFACE_Y,
  type DungeonPlan,
  type ChestSpec, type FloorResult, type RoomInfo,
} from '../world/floor';
import { JOURNEY_ANCHOR, JOURNEY_ID, OUTER_LANDMARK_KEYS, outerChestAnchors, outerPracticeAnchors, stationWidth, type StationAnchor } from '../world/outer-landmark';
import type { DuneFooting } from '../physics/sand-travel';
import { outerLandmarkFactoryForRun } from '../world/outer-landmark-content';
import { outerDrawableItems, validateOuterRewardPickups } from './outer-landmark-rewards';
import { NEW_RUN_RULES, type RunRules } from '../world/new-run-rules';
import { ascentOf, carveStairNow, STAIR_START_FLOOR, SURFACE_ARRIVAL } from '../world/staircase';
import { treeWakeView, wakesAtTree, type TreeWakeView } from '../world/tree-wake';
import { CROWN_STORY, crownWakeView } from '../world/crown-wake';
import { CROWN_WHERE } from './crown-welcome';
import type { VoxelSpace } from '../world/space';
import { CHUNK, type VoxelWorld } from '../world/world';
import { OUTER_ZONE_BIOME, outerZoneColumn, zoneStandY, type OuterZone } from '../world/outer-zones';
import { BOMB_FIRE_RING_WIDTH, ElementSim, igniteFireRing } from '../world/elements';
import { CANOPY_FLOOR_R, CROWN_RX, GiantTree, STARS_DISC_R, TREE_STORIES, TREE_ZONES } from '../world/tree';
import { GROUND } from '../world/grid';
import { BALL_R, BRANCH_PRACTICES } from '../world/branches';
import { SKY_AXIS } from '../sky/floors/tree';
import { roundMapCovers, skyRoundMap, treeRoundMap, type RoundMap } from './round-map';
import { HabitatLife, SLAIN } from './habitat-life';
import { biomeTerrainOf, planStory, storyProbe, type BiomeTerrain } from '../world/habitats';
import { TREE_HABITATS } from '../content/creatures/habitats';
import { life, type Flock } from '../enemies/life';
import { setScale } from '../entities/growth';
import { inLeaves, LEAVES_GIFT_SPOT } from '../world/crown';
import { floorStarMap, type StarMap, type StarMarks } from './star-map';
import { floorMapPickups } from './map-controls';
import { outerMapMarks, outerMapSlice, outerMapZone, type OuterMapMark } from './outer-local-map';
import { compassBearing, prescienceFrame, type PrescienceFrame } from './prescience-compass';
import { mapPlace, TunnelLog } from './minimap';
import { ambientCreatures, CREATURE_BY_ID } from '../content/creatures';
import { ROOTED_HP, rootedChance } from '../content/rooted';
import { spawnTier, tierStats, type Tier } from '../enemies/tiers';
import { difficultyOf } from '../enemies/difficulty';
import { requestOf } from '../content/presences/requests';
import { echoReleases, keepForEcho } from '../content/presences/echo';
import { covenantComplete, keepPiece, remembersInRun, NO_COVENANT, type Covenant, type CovenantSource } from '../content/presences/covenant';
import { ChoiceGuard, choiceOutcome, offerOutcome } from '../content/presences/consent';
import { FOLLOW_HEIGHT, FOLLOW_REACH, WanderLap, circuitCells } from '../content/presences/wanderer-walk';
import { LISTENER_LESSON_CHOICE, crownGivesLight, lessonLine, lessonPathOf } from '../content/presences/lesson';
import { MENDERS_THREAD, gainKeepsThread, menderDropsThread } from '../content/presences/thread';
import { gardenerSpotOf } from '../content/presences/gardener-spot';
import { gardenGroundOf } from '../world/garden-ground';
import { MENDED_SEAM_S, MENDED_TAG, ReleaseLog, countsAsRelease, projectionToMend } from '../content/presences/mended';
import { ElderReading, type ElderPlace, elderPageOf, elderResume } from '../content/presences/elder-story';
import { type OfferPick, PRESENCE_BY_ID, PRESENCE_CHOICE, PRESENCE_OFFER_QUESTION, PRESENCE_TALK, GIFT_OFFER, directionOf, leavesAfterOffer, presenceReaction, pushedOut, TALK_REACH, findPresenceOffer, gardenerAsks, answerDue, unlocksPresence, menderComesTo, type PresenceId, type RoomPresence, type HeartsHeld, healthWithin, TRICKSTER_CONTAINER_PRICE, TRICKSTER_SOURCE, tricksterAnswer, tricksterTrades, tricksterVisible } from '../content/presences';
import { CHAKRAS, chakraAchievementId, chakraSynergyId, CHAKRAS_ALL_ACHIEVEMENT, KUNDALINI_ITEM, chakrasComplete, chakrasRevealed, chakrasUnlockedIn } from '../content/chakras';
import { CATEGORY_ACHIEVEMENTS, EGO_CAVE_FLOOR, SUN_FLOOR, completedCategories, seenId } from './completion';
import { SIGHT_EVERY_S, trulySeen, type SightCandidate, type SightEyes } from './true-sight';
import { LUCID_DREAM_ID, lucidDreamPoolItems, SUN_ARRIVAL_ACHIEVEMENT } from '../content/items/luciddream';
import { downloadRootsBook } from './book-download';
import { rewardBand, secretMeditationsOpen, type Outcome, type SequenceId } from '../content/presences/meditations';
import { clampLevel, CRATE_CHANCE_CAP, rootsCurveOf, rootsRewards } from '../content/tables/roots-mastery';
import boundaryDef, { SANCTUARY_RADIUS } from '../content/presences/boundary';
import { VIGIL_FACE } from '../content/presences/vigil-light';
import { crateChanceInBand, floorCrateChance, rollCrateReward } from '../content/tables/crates';
import { floorHeartChances, heartChancesOnBand, rollHeart } from '../content/tables/hearts';
import { IMAGINATION_GIFTS, imaginationGiftRate, type ImaginationSpecies, claimCreatureGrowthGift, rollCreatureGrowthHeart, rollListenerGift, rollTricksterPractice, rollWandererGift, rollElderGift, rollChildGift, rollMenderGift } from '../content/tables/heart-gifts';
import { HEART_FX, type HeartKind } from '../content/heart-art';
import { GROWTH_MAX, growsUnder, isImaginationBeing } from '../entities/growth';
import { BLOOD_SLOT_SOURCE, berserkLevel, berserkStats, hasHeartRoom, heartFits, isLayer, landHit, stoneHalve, STAR_SECONDS, tickBloodCharge, TOXIC_DAMAGE, TOXIC_MOTE_EVERY, TOXIC_PERIOD, TOXIC_RADIUS, toxic, toxicHits, type LayerKind, type ToxicCandidate } from '../entities/hearts';
import { type AchievementPlace, setEcho, sfxHeart, starTheme } from '../audio/sfx';
import { applyFov, brightnessOf, clampLookSpeed, FOV_DEFAULT, LOOK_SPEED_DEFAULT, loadSettings, prefersReducedMotion, saveSettings, stepBrightness, stepFov, stepLookSpeed, type Settings } from './settings';
import { brightnessMultiplier, clampBrightness, lightSourceScale } from '../render/brightness';
import { ActorRegistry, ContactGate, HALF_HEART, HEART, hostile, type Actor, type Faction } from '../entities/actors';
import { createBus, WEAPONS_KEEPING_SHOT, type Cause, type GameBus, type IntentSpec, type Owner, type PickupKind, type WeaponId } from './events';
import { attachDevlog, carriedName, cell, devlog } from '../debug/devlog';
import { Hud } from './hud';
import { CHECKPOINT_TAG, arrivalDoor, arrivalOf, arrivalYaw, releasedRooms, standingSpot, type Spot } from './checkpoint';
import { CheckpointMark } from './checkpoint-mark';
import { CloudLayer } from './cloud-layer';
import { lucidExtension, PHASE_STATUS, PHASE_WARN_S, RESCUE_RADIUS, rescueSpot } from './phase';
import { carveSandbox, carriedFromId, type SandboxRoom, type Scenario } from '../sandbox/scenario';
import { playSkyCue } from '../audio/sky';
import { swapRealm } from '../sky/realm';
import { RealmGate, SKY_FLOOR_OUT } from '../sky/gate';
import { SkyRealm } from '../sky/sky-realm';
import { CLOUD_JOURNEY_RAMP, cloudDuneFooting, cloudJourneyGliding } from '../sky/cloud-travel';
import { CLOUD_ORDER, cloudWakeView, cloudPracticeLanding } from '../sky/floors/cloud-sanctuaries';
import { ASCENSION, onLast } from '../sky/totality/ascension';
import { egoLaunchVelocity } from '../sky/totality/threshold';
import { createEgoJournal } from '../ego/dialogue/journal';
import { createEgoJournalRecorder, startEgoJournalRecorder } from '../ego/dialogue/journal-recorder';
import { localHistoryEnabled, userJournalStorage } from './ego-journal-settings';
import { createDreamAnswers } from './dream-answers';
import type { DreamPick } from '../content/dream-questions';
import { EgoCollapse, collapseBounds } from '../ego/collapse';
import { EgoCaveDissolve } from '../ego/cave-assembly';
import { EgoArrival } from '../ego/arrival';
import { EgoBlockPlay } from '../ego/block-play';
import { EgoLavaFlow, egoDryStand } from '../ego/lava-flow';
import { EgoLavaView } from '../render/ego-lava-view';
import { EgoCaveWorld } from '../ego/cave-world';
import { EGO_ARENA, EGO_CAVE_FOG, EGO_CAVE_AMBIENT, egoCaveSafe } from '../world/ego-cave';
import { createEgoSteering, type EgoSteer } from '../ego/native-steering';
import { EgoRealmRuntime } from '../ego/realm-runtime';
import { EgoProjectionFeedback } from '../ego/projection-feedback';
import { egoSummonKind, nativeCaveProjections } from '../ego/native-projections';
import { EGO_SIGHT, hunting } from '../ego/projection-hunt';
import { EGO_BOSS_START_Z, EGO_CHARGE_DAMAGE, EGO_DISSOLVE_SECONDS, launchEgoCharge, SeparationEncounter } from '../ego/separation-encounter';
import { EgoAttackSound } from '../ego/attack-sound';
import { EgoScorePlayer, EgoScoreDirector } from '../ego/score-player';
import { SeparationFace } from '../ego/separation-face';
import { EGO_SUMMON_CAP, EGO_SUMMON_TAG, egoSummonBand } from '../ego/summon-band';
import { localEgoReflection, mountEgoDialogue, type EgoDialogueOverlay } from '../ego/dialogue';
import { DreamIntro } from './dream-intro';
import { MenuLight } from '../render/menu-light';
import { Morning } from './morning';
import { IlluminationFinale } from './illumination-finale';
import { FINALE_MAX_FRAME_S } from '../sky/totality/finale-timing';
import { ALLY_KINDS, AllyTally, allyKindOf, type AllyKind } from './ally-tally';
import {
  ALLY_GIFT_REACH, ALLY_GIFT_ROOMS, copyAllyGiftMemory, countAllyRoom, missingAllyExchangeParts,
  newAllyGiftMemory, rejoinForGifts, rollAllyExchange, rollAllyStation, type AllyExchangeNeed,
} from './ally-gifts';
import { AscentCompanions, roster } from './ascent-companions';
import { CompanionView } from '../render/companion-view';
import { MeditationAudio } from '../audio/meditation';
import { meditationEntryStand } from './meditation-entry';
import { clipUrl, htmlPlayer } from '../audio/meditation-voice';
import { ASCENT_BLOCKS, AscentBlocks, type BlockMusic } from './ascent-blocks';
import { MeditationSky, STAR_DIM } from '../sky/render/meditation-sky';
import { mixColour } from '../sky/atmosphere';
import { loadPrefs } from './meditation-view';
import { SEQUENCE, SEQUENCE_IDS } from '../content/presences/meditations';
import { SPIRIT_MAX, type Cell as SkyCell, type RealmGateHost, type RealmHost, type RealmKind, type RealmSet, type SkyBounds, type SkyHost, type SkyActor, type SkyLayout, type SkyPlayer, type SkyRealmSet, type SkyFx, type SkyWorldApi, type Travel } from '../sky/types';
import { SkyWorld } from '../sky/world/sky-world';
import type { Rng } from '../core/rng';
import { CourseRunner } from '../world/course';
import { SandWorm, WORM, crushDamage } from '../entities/sand-worm';
import type { WormImpulse } from '../entities/worm-escape';
import { wormSlot, wormRideNotice } from './worm-feedback';
import { IceGiants, wardenFootstepShake } from '../entities/ice-giants';
import { IceGiantsView } from '../render/ice-giants-view';
import { WormView } from '../render/worm-view';
import { sheltersDesertChest } from '../world/desert-castle';
import { SandFall } from '../world/sand-fall';
import { inWormDesert, WORM_CALL_MARGIN, wormDesertCentre } from '../world/worm-desert';
import { BIOME } from '../world/biomes';
import { music } from '../audio/music';
import { OuterEpicCue, portWaterColumn, wormSurfaced } from '../audio/outer-epic';
import { musicZoneOf } from '../content/music/place';
import { wormReward } from './worm-rewards';
import { branchGifts, branchSwapCandidates, holdsAllBranchPractices, walkSlowSpot, WALK_SLOW_ITEM, BRANCH_SWAP_MOVEMENT } from './branch-gifts';
import { freezeProjection } from '../core/freeze';
import { frightenProjection } from '../core/fear';
import { FreezeCrystals, CRYSTAL_FREEZE, type CrystalPoint, type CrystalTarget } from '../combat/freeze-crystals';
import { FreezeCrystalView } from '../render/freeze-crystal-view';
import { GROUNDING_ID, GROUNDING_PUSH_SCALE, repelGroundingContact } from '../combat/grounding';
import { TempWater } from '../world/temp-water';
import { WATER_PACE } from '../sky/laws/water';

const IS_TOUCH = matchMedia('(pointer: coarse)').matches;

/** The boss-hole marks of each world (issue #1000), kept per world object rather than on the Game instance. */
const HOLE_MARKS = new WeakMap<VoxelSpace, HoleMarks>();
function holeMarksOf(world: VoxelSpace): HoleMarks {
  let marks = HOLE_MARKS.get(world);
  if (!marks) { marks = new HoleMarks(); HOLE_MARKS.set(world, marks); }
  return marks;
}

// safety layer 1 at startup: report catalogue problems, and keep invalid items out of the pools
/** One reward a presence or a creature launches (launchGiftPickups). */
type GiftReward = { type: 'item'; item: ItemDef } | { type: 'heart'; heart: HeartKind } | { type: 'key' | 'bomb' };
/** The whole arc, in radians, the Echo's released bombs or keys fan across (launchGiftPickups); a single gift needs none. */
const ECHO_RELEASE_ARC = 2.4;
const CATALOGUE_ERRORS = validateCatalogue(ITEMS, SYNERGIES);
for (const e of CATALOGUE_ERRORS) console.error('[items]', e);

const MAX_CUBES = IS_TOUCH ? 1000 : 2000;
const HOME_AGAIN_REACH = 9;
const RESIDENT_AVOIDS = new Set([MAT.chest, MAT.chestopen, MAT.pedestal, MAT.kitchen, MAT.alembic]);
const DUNGEON_FOG = new THREE.Color(pal('fog.f1'));
const VOID_FOG = new THREE.Color(pal('fog.warm'));
const VOID_FAR = 90;
/** The fog of a fall in open air (the Void's cavern, a dug shaft): far enough to reach the sea 150 blocks down, so the
 *  sea shows from the top of the fall and clears as the body nears it. */
const FALL_FAR = 170;
/** The fog of each underground floor (its level's), blended to the sky near the surface. */
const LEVEL_FOG = LEVELS.map(l => new THREE.Color(pal(l.fog)));
const SKY = new THREE.Color(pal('sky.day'));
/** The cosmos above the tree. */
const NIGHT = new THREE.Color(pal('ui.night'));
/** Above this height the dungeon's sky opens into the sky realm (docs/architecture/SKY.md §2.4). */
const SKY_TOP = SURFACE_Y + SKY_LIMIT - 1.5;
/** The genocide route's curse: damage, movement and jump times this for the rest of the run (owner, HABITATS.md). */
const GUILT_FACTOR = 0.5;
const GUILT_SOURCE = 'guilt';
/** Seconds of stillness in silence before you are carried up to heaven. */
const SILENCE_STILL = 3;

/** A dome of faint stars, shown as you climb into the night above the tree (never warm light). */
function makeStars(): THREE.Points {
  const n = 600, pos = new Float32Array(n * 3);
  let s = 1;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, h = 0.15 + r() * 0.85, d = 400;
    pos.set([Math.cos(a) * Math.sqrt(1 - h * h) * d, h * d, Math.sin(a) * Math.sqrt(1 - h * h) * d], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: pal('bone.dim'), size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
  m.frustumCulled = false;
  m.visible = false;
  return m;
}
/** The practices' light (DECISIONS §15.1): radius in blocks and energy of a practice lying in the world. */
const PRACTICE_LIGHT_RADIUS = 3;
const PRACTICE_LIGHT_ENERGY = 0.55;

/** Pickup colours for bursts: the key's gold, the seed's ember, life's red. */
const MAGNET_SPEED = 9;
const POP_IN_PULL = 0.45;
const PICKUP_FX = { key: pal('light.gold'), bomb: pal('light.ember'), heart: pal('life.heart') } as const;

const PART_DROP_DELAY = 0.6;
const COUNTER_CAP = 99;
/** The stat sources play adds that a run save keeps (RUN-SAVE §6.2); guilt and berserk are rebuilt from their flags. */
const SAVED_SOURCES = [BLOOD_SLOT_SOURCE, TRICKSTER_SOURCE, 'toll'] as const;
/** Every kind of pickup a run save may hold (RUN-SAVE §6.2). */
const PICKUP_TYPES: ReadonlySet<string> = new Set<PickupType>(['key', 'bomb', 'heart', 'item', 'part', 'flask']);
/** The Reflecting Draught's view: a practice within about 23 degrees of the look counts as the one the player looks at (issue #311). */
const REFLECT_VIEW_COS = Math.cos(0.4);
/** The score a practice out of view adds, so every practice in view is nearer the choice than any out of view. */
const REFLECT_OUT_OF_VIEW = 1e6;

/** The sandbox's fixed step (seconds). */
export const SANDBOX_DT = 1 / 60;
const SPAWN_GAP = 0.45;
/** The six face neighbours of a voxel (fluid sections spread over these). */
const FACES: [number, number, number][] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
/** Seconds after entering a boss room until the boss counts as overcome (no bosses yet). */
const HOLE_DELAY = 1.5;
const LAST_HOME_SECONDS = 6;
const LAST_HOME_LIMIT = 14;
const BOSS_WAKE = 1.2;
/** Seconds of the fade to black before a new run (R). The fade back waits for the world's meshes. */
const RESTART_FADE = 0.45;
const MENU_LIGHT_AHEAD = 2.7;
/** Seconds of the fade to black when the Sun sends a player without the guardians back to the base of the sky. */
const EXPEL_FADE = 1.6;
const DEATH_GRACE = 1.2;
const RESTART_HOLD_MAX = 2;
/** On the way back from the dimension the run's chunks are sent to the mesher this many budgets a frame (the spinner is up). */
const RETURN_MESH_BUDGETS = 10;
/** Per frame: at most this many block-break sounds and particle bursts (a great cut breaks dozens). */
const BREAK_SFX_PER_FRAME = 4;
const BREAK_FX_PER_FRAME = 24;
/** Discharge's ring: seconds from the landing to its full radius, and the view's shake (a light one). */
const WAVE_TIME = 0.35;
const WAVE_SHAKE = 0.12;
/** Loose cubes a single weapon strike may leave behind; the rest of its cuts vanish as dust. */
const STRIKE_DEBRIS: Record<WeaponId, number> = { intent: 0, blade: 16, beam: 24, greatcut: 24 };
/** Cubes a single blade swing shows cut in two; the rest of the rubble in reach turns to dust. */
const SLICED_CUBES_PER_STRIKE = 24;
/** Seconds between contact wear ticks (the `crush` stat is damage per second). */
const CONTACT_TICK = 0.25;
/** Damage points a blast deals to every actor in range (8 = one heart to the player). */

/** Element effects per frame at most (particles, sounds): a big fire or a flood never floods the screen. */
const ELEMENT_FX_PER_FRAME = 10;
const ELEMENT_SFX_PER_FRAME = 2;
/** Seconds between element hits on a projection (the player has its invulnerability). */
const ELEMENT_HIT_GAP = 0.5;
/** Seconds between drowning hits once breath runs out. */
const DROWN_GAP = 1.5;
/** Seconds the body has to land in the lava after the Outer Void's trap opens; its projections rise then (OUTER-VOID.md). */
const BURNING_LANDING_S = 6;
/** Breath refills this many times faster than it drains. */
const BREATH_REFILL = 4;

/** A thrown block that hits a projection shoves it along the impact by this much velocity (blocks/s), at the throw's
 *  base speed; a faster throw shoves harder, between half and one and a half times. It rides the projection's own walk
 *  blend, so it slides about a block on the ground, and any wall stops it (moveBody). Other hits keep their knockback
 *  (issue #534). */
const THROW_KNOCK = 9;
const THROW_BASE_SPEED = 9;

/** An intention's touch on an actor: its polarity, and whether this is the stroke's first touch on it (`warm`). */
interface IntentTouch { polarity: Polarity; warm: boolean; fromAlly?: true }

interface Blast { x: number; y: number; z: number; radius: number; damage: number; actorDamage: number; source: string; owner: Owner; cause: Cause; furyPolarity?: Polarity }
/** A ring of light on the ground, from a landing, expanding over WAVE_TIME. */
interface Wave { x: number; y: number; z: number; radius: number; color: number; age: number }

/** A normal room: its roster in waves (docs/design/built/encounters/SPAWNS-AND-WAVES.md). `wave` is -1 until the first one starts. */
function treeFloor(floor: number) { return floor >= 1 && floor <= 5; }
function treeRoomKey(r: RoomInfo) { return `${r.floor}/${r.gx}/${r.gz}`; }
function rosterTag(r: RoomInfo) { return `tree-room:${treeRoomKey(r)}`; }

interface RoomState {
  cleared: boolean; started: boolean; sealed: boolean;
  /** A cleared room's one repeat roll and repair have been spent on return, regardless of the result. */
  revisited?: true;
  /** Its doors shut for this fight (at least one doorway is left): only then does a clear count for the room-dependent potions. */
  shut: boolean;
  waves: string[][]; wave: number;
  /** The current wave's projections still to announce, the gap to the next, and the breath before the next wave. */
  queue: string[]; next: number; breath: number; armed: boolean; waveT: number;
}

/** A challenge room: every time you walk in, three waves (harder each wave and each visit). */
interface ChallengeState { entries: number; wave: number; active: boolean; shut: boolean; done: boolean; queue: string[]; next: number; wasInside: boolean }
const CHALLENGE_WAVES = 3;
const WAVE_GAP = 1.4;
/** The breath between two waves of a normal room (docs/design/built/encounters/SPAWNS-AND-WAVES.md). */
const BREATH = 1.5;

/** The save record and the store it is written through (main.ts gives the browser's; the sandbox and the tests give none). */
export interface GameSave { readonly meta: LoadedMeta; readonly store: MetaStore; readonly photos?: MetaStore }

/** `rewarded`: the floor's reward (the practice on the pedestal, the boss's achievement) was given this run (issue #537). */
interface BossRoom { lift?: boolean; room: number; wake: number; spawned: boolean; defeated: boolean; t: number; open: boolean; warned: boolean; dust: number; asked: boolean; rewarded: boolean; allyThisRun?: boolean }

type FallUnit = { kind: 'item'; id: string } | { kind: 'key' } | { kind: 'bomb' } | { kind: 'hand'; at: number };

export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV_DEFAULT, 1, 0.05, 200);
  private fovNow = FOV_DEFAULT;
  readonly tierFour = new TierFourWelcome();
  /** The graphics switches: the practices' light and the intentions' light (DECISIONS §15.1); saved with the field of view. */
  private lightPractice = true;
  /** The Graphics page's torch light: the rooms' shade and torches (render/room-light.ts); off is the classic light. */
  private lightTorch = true;
  /** The Graphics page's light on objects: projections, the chest, pickups, loose cubes and the hands take the rooms' light. */
  private lightObject = true;
  private pickupPreview = true;
  private autoJumpSaved: boolean | undefined;
  private lookSpeedNow = LOOK_SPEED_DEFAULT;
  /** The brightness in effect (-50 to +50) and the value the player saved (undefined until the bar is moved). */
  private brightnessNow = 0;
  private brightnessSaved: number | undefined;
  /** The torches', fires' and practice lights' emission at the brightness (brightness.ts). */
  private lightScale = 1;
  /** The hands are drawn in their own scene at the origin: this maps it onto the eye, for the room light (render/room-light.ts). */
  private readonly handsFrame = { value: new THREE.Matrix4() };
  private objectScan = 0;
  /** The love explosions' bursts of light still glowing: where, how far, and when each went off (game time). */
  private lightBursts: { color?: number; x: number; y: number; z: number; r: number; at: number }[] = [];
  /** The rooms' torch light below ground (docs/art/LIGHTING.md §3), rebuilt with each run; none in the sandbox. */
  private roomLight?: RoomLight;
  private lightIntention = true;
  private readonly evenLight = isTouchDevice();
  /** The light the practices and the intentions give off, read by the chunk and door materials (render/dynamic-lights.ts). */
  private dynamicLights = new DynamicLights();
  readonly input: Input;
  readonly hud = new Hud();
  readonly hands: Hands;
  readonly player = new Player(() => this.inventory?.has(GROUNDING_ID) ? GROUNDING_PUSH_SCALE : 1);
  readonly stats = new StatSheet();
  readonly potions = new PotionEffects(this.stats);
  readonly inventory: Inventory;
  bus: GameBus = createBus();
  /** All of the run's randomness, derived from its root (docs/architecture/RNG.md). */
  rng!: RunRandom;
  dungeon!: DungeonPlan;
  pools!: ItemPools;
  /** The run's 32-bit root seed and its shareable code ("ABCDEFGH"). */
  seed = 0;
  seedCode = '';
  /** Floor the player is on now (by height), and the deepest one reached. */
  depth = 1;
  /** The raw band of the body last frame (`bandOf`: 0 the Roots, -1 the surface), for the way up (ACHIEVEMENTS §1). */
  private rawBand: number | undefined;
  private surfaceReached = false;
  private hellReached = false;
  /** The giant tree's story the body was in last frame (for `treeStory`, emitted when it changes). */
  private treeStoryNow: string | undefined;
  private fromCrown = false;
  private peaceful = false;
  private crownView: TreeWakeView | null = null;
  /** The Outer Void zone the body stood in last frame (`exteriorMapZone`), for its first-time record (COMPLETION §2). */
  private outerZoneNow: string | null = null;
  /** The sides of the player's body that touched bedrock last frame, so each side emits once when it starts (`bedrockTouches`). */
  private bedrockSides = new Set<string>();
  maxDepth = FIRST_FLOOR;
  /** The active world (docs/architecture/SKY.md §2.1): the dungeon's for now, the sky's once realms swap. */
  world!: VoxelSpace;
  /** Always the dungeon's world [M10]: every dungeon-only caller takes it, so none can be handed the sky. */
  dw!: VoxelWorld;
  /** The world the player is in (docs/architecture/SKY.md §2.1). Below the crown it is the dungeon. */
  private readonly isolatedEgoTest: boolean;
  private egoJournal = createEgoJournalRecorder(null);
  private egoJournalStarted = false;
  private readonly dreamAnswers = createDreamAnswers(userJournalStorage);
  private dreamT = 0;
  private egoQueued = false;
  private lastHome = 0;
  private egoPreparing = false;
  private egoBase: RunSnapshot | null = null;
  private egoPhase: EgoCheckpoint | null = null;
  private egoScene: THREE.Scene | null = null;
  private egoCollapse: EgoCollapse | null = null;
  private egoArrival: EgoArrival | null = null;
  private egoAttackSound: EgoAttackSound | null = null;
  private readonly egoScore = new EgoScorePlayer();
  private readonly egoScoreDirector = new EgoScoreDirector((cue, pan) => this.egoScore.play(cue, pan));
  private egoCaveDissolve: EgoCaveDissolve | null = null;
  private egoRuntime: EgoRealmRuntime<Enemy> | null = null;
  private egoWorld: EgoCaveWorld | null = null;
  private egoBlocks: EgoBlockPlay | null = null;
  private egoFlow: EgoLavaFlow | null = null;
  private egoFlowView: EgoLavaView | null = null;
  private egoSteer:EgoSteer|undefined;
  private egoBlasts:{x:number;y:number;z:number;r:number;damage:number;actorDamage:number;source:string}[]=[];

  private egoEnemies: Enemies | null = null;
  private egoFeedback: EgoProjectionFeedback | null = null;
  private egoIntents: Intents | null = null;
  private egoFace: SeparationFace | null = null;
  private egoEncounter: SeparationEncounter | null = null;
  private egoOverlay: EgoDialogueOverlay | null = null;
  private egoSpeaking = false;
  private egoShot = 0;
  private egoLava = 0;
  private egoSaveClock = 0;
  private egoSteps = 0;
  private egoMinions: Enemy[] = [];
  private egoSummonMade = 0;
  private realm: RealmKind = 'dungeon';
  /** The inactive world's set: the dungeon's while in the sky, the sky's below. Null until the sky is first reached. */
  private stash: RealmSet | null = null;
  private sky: SkyRealm | null = null;
  private deityVictoryQueue: {actor:SkyActor;name:MessageKey;lines:readonly MessageKey[]}[] = [];
  private deityVictory: {actor:SkyActor;depart:number} | null = null;
  /** The run's friends by kind (ally-tally.ts), fed from factionChange and the sky's won guardians; never saved. */
  private allies = new AllyTally();
  /** Projection gift identities are not runtime actor IDs, which can change on Continue. */
  private nextAllyGiftSlot = 0;
  /** Bounces or phase through both halves of an alembic never spend a second trial for the same projectile. */
  private allyGiftShots = new WeakSet<object>();
  /** The ascent companions (ILLUMINATION.md §3): null until the first checkpoint of the final ascent. */
  private companions: AscentCompanions | null = null;
  private companionView: CompanionView | null = null;
  /** The meditations whose sounds the companions play, one per kind that joins; its own bus, apart from the Sanctuary's. */
  private readonly companionAudio = new MeditationAudio();
  private companionChimes = 0;
  /** The Friendship or Teachers companion flying beside the player (issue #994); the echo leaves from where it is. */
  private readonly friendshipFrame = new FriendshipFrame();
  private readonly escortFlight = new CompanionFlight();
  private escortView!: FlyingCompanionView;
  private readonly escortSolid = (x: number, y: number, z: number) => this.solid(x, y, z);
  /** The meditations of the ascent (ILLUMINATION.md §3a): the 40-second blocks of sky and sound, from the first checkpoint on. */
  private ascentBlocks: AscentBlocks | null = null;
  private ascentSky: MeditationSky | null = null;
  private readonly blockVoice = htmlPlayer();
  private readonly climbMusic: BlockMusic = {
    start() {}, stop() {}, pause() {}, tick() {},
    setLevel: (level, easeS = 0.6) => music.songLevel(level, Math.max(0.4, easeS)),
  };
  /** The meditations completed in this run (meditationComplete), for the companions' sounds. */
  private heardThisRun: string[] = [];
  /** The ending of illumination: the card is shown; once it is gone the run ends. */
  private illuminated = false;
  private finale: IlluminationFinale | null = null;
  private dream: DreamIntro | null = null;
  private morning: Morning | null = null;
  private menuLight: MenuLight | null = null;
  private dreamOver: (() => void) | null = null;
  private readonly dreamSeat = new THREE.Vector3();
  private lightShown = 0;
  /** Every non-projection actor an intention, stroke or blast can reach (SKY.md §5.7): the sky's creatures while the sky is active. */
  private readonly router = new TouchRouter();
  private readonly freezeCrystals = new FreezeCrystals();
  private readonly freezeCrystalView = new FreezeCrystalView(this.scene);
  private readonly tempWater = new TempWater();
  private readonly dungeonRoot = new THREE.Group();
  /** One realm live at a time (docs/architecture/REALMS.md): the dungeon (or the sky) or the dimension. */
  private readonly loader = new RealmLoader(pageSpinner());
  /** The dimension while it is open; the run stands still and draws nothing under it. */
  private dimension: DimensionRealm | null = null;
  /** On the way back from the dimension: called once the run's chunks are meshed again. */
  private returning: (() => void) | null = null;
  /** Remember Breathing was taken this run from the secret room (issue #595): the room places it at most once per run. */
  private dimensionGiven = false;
  /** The body stood inside the secret room's portal last frame: it opens only on stepping in. */
  private inPortal = false;
  /** The realm sets that were left and released (only the current realm stays loaded): each is restored when it is current again. */
  private released = new WeakSet<object>();
  /** The light in the secret room's stone frame. */
  private portalView: THREE.Mesh | null = null;
  private readonly skyRoot = new THREE.Group();
  private gate!: RealmGate;
  /** The sky's spirit (SkyHost.spirit): special attacks drain it; at zero the player goes underground. */
  private spirit = SPIRIT_MAX;
  /** Captures so far in this run: the seed path of each practice taken. */
  private captures = 0;
  private cloudWins: string[] = [];
  private cloudGifts: string[] = [];
  private cloudLosses: string[] = [];
  private readonly guardianGiftPickups = new WeakSet<Pickup>();
  private checkpointCloudProgress() {
    if (this.runDebug || this.sandbox !== null || this.meta.readOnly || !this.runSave) return;
    if (this.runSave.cloudCheckpoint(this.runId, this.cloudWins, this.cloudGifts, {
      losses: this.cloudLosses, spirit: this.spirit, captures: this.captures,
      playMs: Math.max(0, Math.round((this.time - this.playStart) * 1000)), respawnLost: !this.respawn,
    })) this.cloudLosses = [];
  }
  /** The floor the next passage down lands on (SkyHost.sendUnderground), carved when the passage runs. */
  private underground: number | null = null;
  private fallLost = 0;
  private fallPracticeLost: number | null = null;
  floors = new Map<number, FloorResult>();
  /** The laboratories' alembics, keyed only by the hearth (left) cell (game/alembic.ts). */
  private labs = new Map<number, Alembic>();
  /** The kitchens, by the world index of their block (game/kitchen.ts). */
  private kitchens = new Map<number, Kitchen>();
  rooms = new Map<number, RoomInfo>();
  debris!: DebrisSystem;
  doors!: Doors;
  pickups!: Pickups;
  enemies!: Enemies;
  room = -1;
  /** Every room entered this run, on every floor (global ids): a floor keeps its explored rooms on the minimap (#302). */
  visited = new Set<number>();
  /** The blocks broken in the dungeon this run: the minimap's tunnels (#302). */
  readonly tunnels = new TunnelLog();
  /** Keep simulating while the mouse isn't captured (for automated tests). */
  simulateUnlocked = false;
  private deadT = 0;
  readonly touch: TouchControls;
  /** The scenario this world was built from, or null in a normal run (docs/architecture/SANDBOX.md). */
  sandbox: Scenario | null = null;
  /** Sandbox: the world only moves through `step()` (the console steps it). */
  paused = false;
  private presenceReplies = new Map<number, number>();
  /** Each walking Wanderer's lap, by its enemy id: the followers' count of cells walked (wanderer-walk.ts). */
  private wanderLaps = new Map<number, WanderLap>();
  /** The world cells of each room's circuit, cached per room (circuitOf). */
  private circuits = new WeakMap<object, [number, number][] | null>();
  /** The presences met this run, in the order met: the codex (CODEX.md). */
  private codex: PresenceId[] = [];
  /** The Covenant's pieces held in this run, in the order given (COVENANT.md). Kept for the run only. */
  private covenant: Covenant = NO_COVENANT;
  /** Whether this run has heard a Listener's Lesson (a path answered): the crown then gives the Light (reachCrown). */
  private heardLesson = false;
  /** The Elder's story in progress (elder-story.ts) and the enemy it is on; the encounters begun in this run (each draws
   *  its own start page); whether the Elder's reward is given in this run (it gives it once). */
  private elderStory: { reading: ElderReading; page: string; enemyId: number } | null = null;
  /** The page and block the Elder's reading is kept at, when the player left in the middle of a page (this run only). */
  private elderProgress: ElderPlace | null = null;
  private elderEncounters = 0;
  private elderGiven = false;
  /** Whether the Mender has dropped its Thread in this run (thread.ts): it drops it once. */
  private threadDropped = false;
  /** The projections released in this run, by floor, for the Mender's integration (mended.ts). */
  private releases = new ReleaseLog();
  /** Seconds to the next gold mote of each mended ally's seam (mended.ts, DECISIONS.md §14.4). */
  private seamT = 0;
  /** Set when the Mender's exchange brought a projection back, for the line on its card. */
  private mendedNow = false;
  /** The Covenant's pieces held, for the inventory's labels (read only). */
  get covenantPieces(): Covenant { return this.covenant; }
  /** The Children the player agreed to build with: each enemy id maps to the placement mark when the build began (CHILD.md). */
  private childBuilds = new Map<number, number>();
  /** Whether the run's Mender has come (MENDER.md): it comes once, to the first vault opened on its floor. */
  private menderCame = false;
  /** The materials the Gardener has taken, by its enemy id: it asks for the rest on a later visit (GARDENER.md). */
  private gardenGiven = new Map<number, number[]>();
  /** The offer on the card: the hand slot and part it asks for (index -1 and no part for a gift). */
  private pendingPresenceOffer: { id: PresenceId; enemyId: number; index: number; carried?: Carried; rest?: OfferPick[]; secret?: SecretPiece[]; held?: HeartsHeld; home?: true } | null = null;
  /** The Rebirth Draught's confirm card is open (it shares the offer card; see `askRebirth`). */
  private pendingRebirth = false;
  private vigil = this.newVigil();
  /** A travel potion's offer card is open (issue #430): the potion and where it takes the player; the flask waits in hand. */
  private pendingTravel: { potion: PotionId; target: TravelTarget } | null = null;
  /** The practices a Rebirth Draught keeps, read by the next new run (null for any other new run). */
  private rebirthKeep: SavedItem[] | null = null;
  /** The Reconsidering Tincture's question is open: its flask waits in hand for yes (the practice goes) or no (issue #345). */
  private pendingLetGo = false;
  /** The Shedding Draught's question is open: its flask waits in hand for yes (every rerollable practice goes) or no (issue #344). */
  private pendingShed = false;
  /** The held-practice chooser is open (issue #346; the Twinning and Reflecting potions reuse it, #311): the practice ids it
   *  lists, and what the pick does with the flask that waits in hand. */
  private pendingHeldChoice: { potion: PotionId; ids: readonly string[]; onPick: (id: string, flask: Flask) => void } | null = null;
  /** The choice card on screen: the presence that asks, and the enemy it is on (PRESENCE_CHOICE). */
  private pendingPresenceChoice: { id: PresenceId; enemyId: number } | null = null;
  /** The choice card's grace: a confirm right after it opens is ignored (consent.ts). */
  private choiceGuard = new ChoiceGuard();

  private activated = new Set<number>();
  private roomState = new Map<number, RoomState>();
  private challenges = new Map<number, ChallengeState>();
  /** Omens open now: projections announcing themselves at a spawn point (docs/design/built/encounters/SEAL-AND-OMENS.md). */
  private omens: Omen[] = [];
  /** Per room: how many spawns it has announced, so each spawn point roll has its own seed path. */
  private spawnSeq = new Map<number, number>();
  /** A summoned being's actor id → its summoner's (the Shadow's summons, issue #372). */
  private summoner = new Map<number, number>();
  /** Per live projection: the spawn count of its omen, the seed path of its parts. */
  private projectionSeq = new Map<number, number>();
  /** The tier of every Yellow or Red projection of the run, kept past its death so the death screen can name it. */
  private projectionTier = new Map<number, Tier>();
  private camDir = new THREE.Vector3();
  /** Every chest of the activated floors (the blocks themselves live in the world). */
  private chests: { spec: ChestSpec; opened: boolean; refused: boolean; view: ChestView }[] = [];
  private chestViews!: Chests;
  private alembicViews!: Alembics;
  private kitchenViews!: Kitchens;
  private boundaryRing = new Map<number, [number, number, number][]>();
  /** The Boundaries whose broken ring has already spoken in this break (a card once per break, see updateBoundaries). */
  private boundarySpoke = new Set<number>();
  private iceWalls = new Map<number, [number, number, number][]>();
  private spits: { t: number; run: () => void }[] = [];
  private ridingLift: number | null = null;
  private liftSpent: number | null = null;
  private liftMotesAt = 0;
  private bossRooms = new Map<number, BossRoom>();   // floor → its boss room's state
  /** The run's checkpoint (game/checkpoint.ts), set by Waymark; null until one is picked up. */
  private respawn: Spot | null = null;
  /** Player status timers (seconds left by id: 'phase' is Lucid Dream). Cleared with a run. */
  private phaseLinks = 0;
  private phasePeak = 0;
  private statuses = new Map<string, number>();
  private checkpointMark!: CheckpointMark;
  /** The cloud layer above the route's top pad (cloud-layer.ts, STARS.md). */
  private cloudLayer!: CloudLayer;
  private outerAtmosphere: OuterAtmosphere | null = null;
  private outerWind: OuterWindView | null = null;
  private readonly climateFrame = calmClimate();
  private bossUsed = new Set<string>();
  /** R: > 0 while fading to black; then the new run stays dark until its meshes are ready. */
  private restartT = 0;
  /** The Sun's refusal: > 0 while fading to black, then the player is set down at the base of the sky under a card. */
  private expelT = 0;
  private revealT = -1;
  private groundBand = FIRST_FLOOR;
  private atlas = buildAtlas();
  private chunks!: ChunkRenderer;
  private debrisView: DebrisView;
  private cutHalves: CutHalves;
  private cracks: CrackView;
  private particles: Particles;
  /** The forces of the air on the body (ENTITIES.md, "Forces in the air"); the wind is one source, a practice may filter it. */
  readonly airForces = new AirForces();
  private skyAir: AirForces | null = null;
  private skyWind: Wind | null = null;
  private skyWindView: WindView | null = null;
  private intents: Intents;
  private api: HostApi;
  private time = 0;
  private affirmationNextAt = 0;
  /** Simulation frames run so far, and the frame of the last fluid conversion (one per frame: `convertFluid`). */
  private simFrame = 0;
  private fluidFrame = -1;
  /** Every actor of the run (the player and projections), one id space. */
  readonly actors = new ActorRegistry();
  private contacts = new ContactGate();
  /** Queued explosions (chain safety: a few per frame, chains capped). */
  private blasts = new BlastQueue<Blast>();
  private waves: Wave[] = [];
  /** Seconds since the sealed-room watchdog last recounted, and whether this step recounts (room-watchdog.ts). */
  private roomWatch = new RecountClock();
  private recountRooms = false;
  /** The loaded intention's polarity (docs/design/built/intentions/POLARITY.md); F switches it. */
  private polarity: Polarity = 'positive';
  get polarityNow() { return this.polarity; }
  /** The sky's spirit, and whether the player is in the sky: the HUD's outline shows only there (SKY.md §5.2). */
  get spiritNow() { return this.spirit; }
  get inSky() { return this.realm === 'sky'; }
  /** The stroke in progress (a swing, a beam or a great cut): its polarity, and the targets it has
   *  already touched, so a beam grows a creature and carries its stroke's effects once, not on every tick
   *  (each tick still moves a projection's bar by its own damage). */
  private stroke: { polarity: Polarity; warmed: Set<number>; intent: IntentSpec | null; weapon: WeaponId } = { polarity: 'positive', warmed: new Set(), intent: null, weapon: 'intent' };
  /** Bombs set off by a blast carry its chain to their own explosion. */
  private bombCause = new Map<number, Cause>();
  /** Bombs on the floor that are not the player's (the Shadow's), by cube: what each blast does. */
  private bombBlast = new Map<number, BombBlast>();
  /** Fire shields (Controlled Burn): where fire never hurts you, and until when (game time). */
  private fireShields: { x: number; y: number; z: number; r: number; until: number }[] = [];
  /** Bombs in flight, launched by a double tap with the `missile` stat (Dr. Launcher). */
  private missiles = new Missiles();
  private missileView: MissileView;
  /** Tender la mano (#1076): the rope and hook drawn from the right hand (provisional art). */
  private ropeView: GrappleRopeView;
  /** The right button is held for the hook (its press was the hook's, not a placement): its release swings or cuts. */
  private hookPress = false;
  /** Game time of the last press of the fire control, for the double tap. */
  private lastCastTap = -Infinity;
  /** The double-tap hint has been shown this run. */
  private missileHinted = false;
  readonly quality?: QualityAdapter;
  private fpsAcc = 0; private fpsN = 0; fps = 0;
  private failures = new Set<string>();

  private guard(step: string, fn: () => void) {
    try { fn(); } catch (err) {
      this.quality?.invalidate();
      const key = `${step}:${(err as Error)?.stack ?? String(err)}`;
      if (this.failures.has(key)) return;
      this.failures.add(key);
      console.error(`[frame] ${step} failed`, err);
    }
  }
  /** The weapon replacing the intention, if any (docs/architecture/WEAPONS.md). */
  private weapon: Weapon | null = null;
  private weaponId: WeaponId = 'intent';
  private weaponHost: WeaponHost;
  private strikeDebris = 0;
  /** Seconds the player has been pressing against blocks since the last contact tick. */
  private contactT = 0;
  private polarityHint = new PolarityHint();
  private breakSfx = 0;
  /** The near beings' voices (audio/cues.ts): when a projection's motif and a creature's idle call last sounded. */
  private motifVoices = voiceState();
  private creatureVoices = voiceState();
  private breakFx = 0;
  private fogColor = new THREE.Color();
  /** The giant tree above the surface (L5) and whether its chunks were sent to be meshed. */
  tree!: GiantTree;
  /** The flocks of friendly creatures in the tree's stories and the biomes (game/habitat-life.ts), and their run's seed. */
  habitats!: HabitatLife;
  /** Authored Wu Wei discovery makes the coastal beings allies for the rest of this run. */
  private marinePeace = false;
  private exteriorPartClaims = new Set<string>();
  private harbour: HarbourReefs | null = null;
  private harbourSharks: HarbourShark[] = [];
  private marineAllies = new Set<string>();
  private mountainWildlife: MountainWildlife | null = null;
  private homeResidents: PresenceResidents | null = null;
  private homeFittings: HomeFittings | null = null;
  private homeMeetings = new HomeMeetings();
  private homeLap: { lap: WanderLap; cells: number } | null = null;
  private portFittings: PortFittings | null = null;
  private habitatSeed = 0;
  /** The genocide route was taken this run: every creature of the tree killed (HABITATS.md "The genocide route"). */
  private guilt = false;
  private habitatTerrain: BiomeTerrain | null = null;
  private story = NaN;
  private treeLandmark: TreeLandmark | null = null;
  private outerSightlines: OuterSightlineView | null = null;
  private extraTreeDetail = false;
  /** The loop (L4): silence once visited opens the sky's top; seconds standing still in it. */
  private silenceSeen = false;
  /** The Leaves (D14) were entered this run: their name is said once. */
  private leavesSeen = false;
  /** What the star map shows beyond what you walked (D15): the Cartographer's marks. */
  private starMarks: { secret?: StarMarks['secret']; charted: Set<number> } = { charted: new Set() };
  /** The pieces of the Cartographer's secret given this run (issue #414): a silk and a shell, each taken from the hand. */
  private secretGiven = new Set<SecretPiece>();
  /** Both pieces were given: the secret room shows on the map, its floor's minimap and star map. */
  secretRevealed = false;
  /** The star map was opened at least once in this run: its controls row shows from then on (CONTROL_GATES, issue #349). */
  starMapSeen = false;
  private stillT = 0;
  /** The Leaves' gift (issue #316): the jump practice over the ring's east stone, laid at run start. */
  private leavesGift: Pickup | null = null;
  /** The branches' gifts (issue #329): the mobility practice at the centre of each branch's ball, laid at run start. */
  private branchGifts: Pickup[] = [];
  /** The round map last built (roundMap): rebuilt only when its id changes. */
  private roundCache: RoundMap | null = null;
  /** The branch courses' moving pieces (src/world/course.ts), one runner per branch once the branch story has grown. */
  private courses: CourseRunner[] = [];
  /** The deep desert's worm (issue #354, worm-desert/WORM.md): one per run, null in the sandbox and without the Outer Void. */
  worm: SandWorm | null = null;
  /** The worm's own stream (the run's `worm` fork), kept so a run save can carry its words. */
  private wormRng: Rng | null = null;
  private wormView: WormView | null = null;
  private iceGuards: IceGiants | null = null;
  private iceGuardsView: IceGiantsView | null = null;
  /** The kill's pedestal was laid this run (once per run). */
  private wormKnifeLaid = false;
  private waking = false;
  private gone = new Set<string>();
  private departed = new Set<string>();
  private journeyTaken = false;
  private journeyNeedsClear = false;
  /** The last denied intention's sound (throttled, so the sound does not stack). */
  private wormDeafAt = -Infinity;
  /** The tame card has just opened: the next seating gives no piloting toast over it (#648). */
  private wormTameCard = false;
  /** The crouch switch of this frame stepped off a tame worm (#648): it does not also switch the crouch on. */
  private wormCrouchSpent = false;
  /** Falling sand (worm-desert/README.md): sand with air under it falls, a budget of blocks a step. */
  readonly sandFall = new SandFall();
  private wormCutFxAt = -Infinity;
  private sandSettleFxAt = -Infinity;
  private readonly footstepPace = new FootstepPace();
  private duneFxAt = -Infinity;
  private readonly solidBreath = new SolidBreath();
  /** The run held the six branch practices at once (the achievement's moment, emitted once a run). */
  private branchesAll = false;
  private readonly rite = new ChakraCeremony();
  private riteDrawn = -1;
  private serpent: Pickup | null = null;
  private serpentFalling = false;
  /** How many of the tree's water boxes were woken (the galleries' waterfall flows once its story grows). */
  private watersWoken = 0;
  /** What the HUD says about where you are (a floor, or a level of the tree). */
  private zone = '';
  /** The floor the HUD last named, so a change of floor is named even when the zone did not change. */
  private shownDepth = -1;
  /** When the music zone was last read (tickMusic). */
  private musicAt = 0;
  private outerEpic = new OuterEpicCue();
  private stars: THREE.Points;
  /** The Roots' wall panels (tablets.ts), and the page stone of the start room (page-stone.ts). */
  private tablets!: Tablets;
  /** The lamps and dirt of every carved room (render/room-dressing.ts, issue #502). Rebuilt at each run start. */
  private dressing?: RoomDressing;
  private home?: HomeDressing;
  private allyHome?: AllyHome;
  private homeLava: LavaCell[][] = [];
  private chalk?: ChalkTutorial;
  private homeForced?: HomeLevel;
  private pageStone!: PageStone;
  /** The save record (meta.ts). It is written through `metaStore` when a run advances the Roots' page; achievements (D2) save the same way. */
  private readonly meta: LoadedMeta;
  private readonly metaStore: MetaStore;
  /** The achievements of the session (achievement-keeper.ts): they track on the run's bus, and their cards queue here. */
  private readonly keeper: AchievementKeeper;
  /** The blocks placed in this run, fed from `blockPlaced` (build-count.ts): the Child's build reads it. */
  builds = new BuildCount();
  /** Warns once a run when the player's height is not a finite number (height-watch.ts). */
  private readonly heightWatch = new HeightWatch();
  /** The Roots' mastery level this run started with (REWARDS §6): read once at run start, never during the run. */
  private runMastery = 0;
  /** Whether this run's level came from the debug override (S.mastery): such a run counts as level 0 for achievements. */
  private runMasteryDebug = false;
  /** The run's global difficulty (#352): 1 + min(level, 100) / 100 from `runMastery`, read once at run start. */
  private runDifficulty = 1;
  /** Debug (S.mastery): the level the next runs start with, in memory only. Null reads the save. */
  private debugMastery: number | null = null;
  /** The run save (RUN-SAVE §6): a random id made at the run's start, the game time the run started at, the generation
   *  inputs read from the record then (§6.1), and whether a debug override (S.roots, S.mastery) started it. */
  private runId = '';
  private awakeningGiftPending = false;
  /** Bumped whenever the bomb and key counts are set wholesale (new run, save load, sandbox), so the HUD takes the new value as its baseline and plays no pickup pulse (#1083). */
  countersEpoch = 0;
  private playStart = 0;
  /** Stable map instance shared with Inventory; updated before generating each run. */
  private runItemById = new Map(ITEM_BY_ID);
  private startInputs: Omit<GenInputs, 'seed'> = { mastery: 0, difficulty: 1, rootsPage: 1, echoFloor: null, echoKept: null, staircase: false };
  /** The run carves the corner staircase and its walkway (a run saved before issue #900). */
  private cornerAscent(): boolean { return this.startInputs.staircase && ascentOf(this.startInputs.ascent) === 'corner'; }
  /** The run carves the heart well under the giant tree's centre (issue #900). */
  private heartAscent(): boolean { return this.startInputs.staircase && ascentOf(this.startInputs.ascent) === 'heart'; }
  private runDebug = false;
  /** A resumed run's saved generation inputs (RUN-SAVE §6.1), read by `begin` and `carve` in place of the record; null
   *  for a fresh run. */
  private resumeInputs: GenInputs | null = null;
  /** The run's autosave (RUN-SAVE §10, issue #497), attached by main.ts; null in the tests, the sandbox and the lab. */
  private runSave: RunAutosave | null = null;
  private milestonePending = false;
  private restoringCloudCheckpoint = false;
  /** The frame's input context, last frame: opening the menu from play asks for a save. */
  private autosaveCtx = '';
  /** Floor 0's Roots pedestals (extra practices and the altar): each site, the item it shows and its pickup (roots-draws.ts). */
  private rootsLapUnlocked = false;
  private rootsPracticeCollected = false;
  private rootsSpots: { site: RootsSite; item: string | null; again: number; pickup: Pickup | null }[] = [];
  /** The Roots' call (issue #295): from mastery level 50 what the Roots lay comes to the player. Null below it and in the sandbox. */
  private call: RootsCall | null = null;
  private callTrailT = 0;
  /** Every item the Roots drew this run (pedestals, chests, the Sanctuary): the Roots never offer one of them twice. */
  private rootsDrawn = new Set<string>();
  /** The Sanctuary sittings' draws of each Roots chest, one fork per chest, kept across a "not now" (roots-draws.ts). */
  private rootsGuards = new Map<string, Rng>();
  /** How many floor-0 hearts had their kind rolled this run: each roll takes its own fork (`rootsFork(…'heart', n)`). */
  private rootsHearts = 0;
  /** Debug (S.roots): the page the next runs start on, in memory only; null reads the save (roots-keeper.ts `startPage`). */
  private debugRootsPage: number | null = null;
  /** The Roots' walls of this run (roots-keeper.ts); undefined in the sandbox. */
  private roots: RootsKeeper | undefined;
  /** Each Roots room's box and the view frustum: the walls turn only out of sight (PAGES §3). */
  private rootsBoxes = new Map<string, THREE.Box3>();
  private readonly frustum = new THREE.Frustum();
  private readonly frustumM = new THREE.Matrix4();
  private readonly sightFrustum = new THREE.Frustum();
  private readonly sightBox = new THREE.Box3();
  private sightT = 0;
  /** The shown page's pictures are loading: the run's start fade waits for them (PANELS §8). */
  private wallsLoading = false;
  private wallsToken = 0;
  /** The page stone's block (x, y, z) and whether it was broken this run: the stone goes until the next run (PAGES §4). */
  private stoneBlock: [number, number, number] | undefined;
  private stoneGone = false;
  private masteryStone!: MasteryStone;
  private masteryBlocks: [number, number, number][] = [];
  private chakraWall!: ChakraWall;
  private chakraBlocks: [number, number, number][] = [];
  readonly album: PhotoAlbum;
  private photoBoard!: PhotoBoard;
  private photoBlocks: [number, number, number][] = [];
  /** Where the board hangs (photoBoardMount), for a shot's point on the wall to find its print (#500). */
  private photoMount: { x: number; y: number; w: number; h: number } | null = null;
  private photoSpent = new Set<number>();
  /** The outer zone of the last frame of this run, for the camera's recharge on a change of biome (issue #899); undefined until the first frame, so a run that opens in a zone recharges nothing. */
  private photoZone: string | undefined = undefined;
  /** The full-screen photo's zoom keys repeat while held: the seconds until the next step (issue #529). */
  private viewZoomT = 0;
  /** The camera out: the floor, why it opened, and its zoom (1 is the player's own view; polaroid.ts ZOOM_MIN..ZOOM_MAX). */
  private photo: { floor: number; reason: PhotoReason; zoom: number } | null = null;
  private photoTaken = 0;
  /** A press whose photo is not yet rendered: taken from the press's pose, once its break effects have settled (#1090). */
  private pendingShot: { floor: number; at: number; id: string; pose: THREE.PerspectiveCamera; armed: boolean; settleAt: number } | null = null;
  /** The automatic camera of a hole opened by a toll: entered once the hole's break effects have settled (#1090). */
  private pendingToll: { floor: number; settleAt: number } | null = null;
  /** The game time at which the latest break effect (a burst of chips, a slice) ends: a photo waits for the effects alive at its press (#1090). */
  private breakFxEndsAt = -Infinity;
  private readonly walls: WallSink = {
    show: (room, side, panel, page) => this.tablets.show(room, side, panel, page),
    stone: page => this.setStone(page),
  };
  /** Fire, water and lava (docs/architecture/ELEMENTS.md §9). */
  elements!: ElementSim;
  private elemFx = 0;
  private elemSfx = 0;
  private drownT = 0;
  /** The player's vertical speed at the end of the last frame: the splash's size when this frame's landing stopped it. */
  private playerLastVy = 0;
  /** lavaWalk (posttraumatic): the seconds the body has stood in lava since it last left it (see lavaWalkLeft). */
  private lavaSpent = 0;
  /** A dig has opened the way down: seconds left for the body to land in the lava, when its projections rise beside it
   *  (OUTER-VOID.md, "The lava trap"). 0 when nothing is pending. */
  private burningDue = 0;
  /** A body falling down a dug way (digFall) that has not landed yet. The fall counts every floor it passes, one by one,
   *  and it pays no tolls and enters no boss room: the floors' holes and fights are not part of it (OUTER-VOID.md). */
  private falling = false;
  /** Elements the player's body was in last frame (for elementEnter / elementLeave). */
  private playerIn = new Set<ElementKey>();
  private playerMedium: PlayerMedium = { feet: null, head: null };

  /** `save`: the record and its store (main.ts). Without it the game plays on a fresh record in memory that is never written. */
  constructor(canvas: HTMLCanvasElement, seed?: string, save?: GameSave, private readonly backdropOnly = false, initialGen: number = GEN_VERSION, isolatedEgoTest = false) {
    this.isolatedEgoTest=isolatedEgoTest;
    this.meta = isolatedEgoTest ? defaultMeta() : save?.meta ?? defaultMeta();
    this.metaStore = isolatedEgoTest ? noStore : save?.store ?? noStore;
    this.keeper = new AchievementKeeper(this.meta, this.metaStore);
    this.album = new PhotoAlbum(isolatedEgoTest ? noStore : save?.photos ?? noStore);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    if (qualityOn && !this.backdropOnly && !isolatedEgoTest) {
      this.quality = new QualityAdapter(this.renderer, (auto, limit, percent, decor) => {
        this.hud.setQuality(auto, limit, percent, decor);
        if (qualityDecor) this.particles?.setCosmeticRung(Math.max(decor, isTouchDevice() ? 1 : 0));
      },
        qualityObserve, qualityPixels, qualityDecor);
      this.quality.policy.cosmeticFloor = isTouchDevice() ? 1 : 0;
      canvas.addEventListener('webglcontextlost', () => this.quality?.invalidate(true));
      canvas.addEventListener('webglcontextrestored', () => {
        this.quality?.restore();
        this.resize();
      });
    } else this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.autoClear = false;
    this.input = new Input(canvas, () => !this.backdropOnly && !this.paused && !this.rite.active
      && !this.hud.newsOpen && !this.hud.bannerOpen && this.worldRuns(this.input.playing));
    this.touch = new TouchControls(this.input);
    // the phone's way back to fullscreen after it was left (#161); its failures use the shared toast
    new FullscreenButton(this.input, key => this.hud.toast(key));
    this.hands = new Hands(1, this.atlas);
    this.scene.fog = new THREE.Fog(DUNGEON_FOG, 6, 34);
    // each world's scene objects hang under its own group; only the active one is visible (SKY.md §2.3)
    this.scene.add(this.dungeonRoot, this.skyRoot);
    this.skyRoot.visible = false;
    this.escortView = new FlyingCompanionView(this.scene);
    this.gate = new RealmGate(this.realmGateHost());
    this.scene.add(new THREE.HemisphereLight(pal('light.core'), pal('rock.f1.outline'), 2.0));
    const sun = new THREE.DirectionalLight(pal('sky.albedo'), 1.0);
    sun.position.set(0.4, 1, 0.3);
    this.scene.add(sun);
    this.particles = new Particles(this.scene, 900);
    this.particles.setCosmeticRung(Math.max(this.quality && qualityDecor ? this.quality.decor : 0, isTouchDevice() ? 1 : 0));
    this.stars = makeStars();
    this.scene.add(this.stars);
    this.debrisView = new DebrisView(this.scene, this.atlas, MAX_CUBES);
    this.missileView = new MissileView(this.scene);
    this.ropeView = new GrappleRopeView(this.scene);
    this.cutHalves = new CutHalves(this.scene, this.atlas);
    this.cracks = new CrackView(this.scene);
    // a cracking block's cracks take the light of the block under them (practices and intentions too)
    for (const m of this.cracks.materials) this.dynamicLights.attach(m);
    this.intents = new Intents(this.scene, {
      spectralPass: (x, y, z) => this.spectralPass(x, y, z),
      spectralBoundary: (x, y, z) => this.spectralBoundary(x, y, z),
      solid: (x, y, z) => this.solid(x, y, z),
      tier: (x, y, z) => mat(this.world.get(x, y, z)).tier,
      hitPanel: (p, n, t) => {
        if (this.photo || this.hud.screenOpen || this.hud.bannerOpen || this.player.dead || this.sandbox) return false;
        const canvas = this.tablets?.hit(p.x, p.y, p.z, n.z, t.polarity);
        if (!canvas) return false;
        // a negative intention only darkens the sheet (tablets.hit); a positive one opens its tutorial (issue #1086)
        return shotPanelFace(canvas, t.polarity, c => this.readWallPanel(c));
      },
      // a tutorial projector's lamp opens its tutorial; a torch or wall lamp steps its light (issue #1086)
      shootLight: (x, y, z, r, polarity) => {
        if (this.photo || this.hud.screenOpen || this.player.dead) return false;
        const canvas = this.tablets?.lampAt(x, y, z, r);
        if (canvas) return shotProjector(canvas, this.hud.bannerOpen, c => this.readWallPanel(c));
        if (this.hud.bannerOpen) return false;
        return this.dressing?.shootLight(x, y, z, r, polarity) ?? false;
      },
      hitBlock: (hit, t, shot) => this.intentHitsBlock(hit, t.mining, t.polarity, shot),
      absorbAt: (x, y, z, r) => this.absorbBlocksAt(x, y, z, r),
      debrisAt: (x, y, z, r) => this.debrisAt(x, y, z, r),
      hitDebris: (i, v, t) => this.knockCube(i, v, t.knock, t.polarity),
      enemyAt: (x, y, z, r, polarity) => {
        if (polarity === 'positive') this.enemies.revealHealthyAlliesAt(x, y, z, r);
        const routed = this.router.at(x, y, z, r, polarity);
        return routed >= 0 ? routed : this.enemies.at(x, y, z, r, e => this.meets(e, polarity));
      },
      helixAimAt: (x,y,z,polarity) => this.enemies.at(x,y,z,0,e=>e.faction==='projection' && this.meets(e,polarity))>=0,
      enemyCenter: (id, out) => {
        const enemy = this.enemies.get(id);
        if(enemy)return out.set(enemy.body.x, enemy.body.y + enemy.body.h * .5, enemy.body.z);
        const routed=this.router.targets().find(t=>t.id===id);
        return routed?out.set(routed.x,routed.y+routed.h*.5,routed.z):undefined;
      },
      mirrorAxis: id => (this.enemies.get(id)?.def === 'hall-of-mirrors' ? 'z' : null),
      touched: (x, y, z, polarity, mining, damage, flight) => {
        if (this.below && this.iceGuards?.touch(x, y, z, polarity === 'negative' ? mining : 0)) return true;
        if (this.wormIntention(x, y, z, polarity, damage)) return true;
        this.hearPresences(x, y, z, polarity, flight);
        return false;
      },
      shieldAt: (x, y, z, r, polarity) => (polarity === 'negative' ? this.router.shieldAt(x, y, z, r) : -1),
      hitEnemy: (uid, v, t, at) => {
        const l = Math.hypot(v.x, v.z) || 1;
        this.intentTouch(uid, t.damage, v.x / l, v.z / l, 'intent', 'intent', t.polarity, true, undefined, at);
      },
      splash: (p, color, big, force) => splashBurst(this.particles, p, color, big, force),
      elementAt: (x, y, z) => this.elementAt(x, y, z)?.key ?? null,
      quenched: p => this.elementFx('hiss', Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)),
      entered: (spec, x, y, z, element) => { this.bus.emit('intentElement', { intent: spec, x, y, z, element }); },
      hit: (kind, target, p, n, v, spec, block) => this.intentHit(kind, target, p, n, v, spec, block),
      nearestBlock: (p, r) => this.nearestSolid(p, r),
      nearestEnemy: (p, r, polarity) => this.nearestMeetable(p, r, polarity),
      bounced: b => { this.bus.emit('intentBounce', b); },
    });
    this.api = this.makeApi();
    this.weaponHost = this.makeWeaponHost();
    this.inventory = new Inventory(this.runItemById, SYNERGIES, this.stats, () => this.bus, () => this.api,
      (id, copy) => this.rng.fork('item', id, copy), RETIRED_ITEM_BY_ID, id => this.hasProfileChakraPower(id));
    document.addEventListener('mousedown', unlockAudio);
    document.addEventListener('ego-history-changed',()=>{
      if(!localHistoryEnabled())this.egoJournal=createEgoJournalRecorder(null,null,this.egoJournal.summary());
    });
    addEventListener('keydown', unlockAudio);
    addEventListener('resize', () => this.resize());
    onLocaleChange(() => this.tablets?.redraw());
    onLocaleChange(() => this.chalk?.redraw());
    onLocaleChange(() => this.showChakraWall());
    onLocaleChange(() => sfxUi.play('toggle'));
    onDeviceChange(() => this.tablets?.redraw());
    onDeviceChange(() => this.chalk?.redraw());
    this.input.onPadChange = on => this.hud.toast(on ? 'toast.padConnected' : 'toast.padDisconnected');
    this.hud.rumble = (strength, ms) => this.input.rumble(strength, ms);
    this.hud.onAct = act => this.act(act);
    this.hud.setPhotos(this.album.cache);
    this.album.onChange(() => { this.hud.setPhotos(this.album.cache); this.photoBoard?.show(this.album.cache); });
    this.hud.onFov = fov => this.setFov(fov);
    this.hud.onBrightness = v => this.setBrightness(v);
    this.hud.onLookSpeed = v => this.setLookSpeed(v);
    const saved = loadSettings();
    this.quality?.initialize(saved.adaptiveQuality !== false, saved.graphicsProfile ?? 0);
    this.fovNow = applyFov(this.camera, saved.fov);
    this.lightPractice = saved.practiceLight;
    this.lightIntention = saved.intentionLight;
    this.lightTorch = saved.torchLight;
    this.lightObject = saved.objectLight;
    this.pickupPreview = saved.pickupPreview;
    this.hud.setPickupPreview(this.pickupPreview);
    this.autoJumpSaved = saved.autoJump;
    this.hud.setAutoJump(this.autoJump);
    this.lookSpeedNow = clampLookSpeed(saved.lookSpeed);
    this.input.lookScale = this.lookSpeedNow / 100;
    this.hud.setLookSpeed(this.lookSpeedNow);
    this.brightnessSaved = saved.brightness;
    this.brightnessNow = brightnessOf(saved, isTouchDevice());
    this.lightScale = this.emissionAt(this.brightnessNow);
    this.hud.setEvenLight(this.evenLight);
    this.hud.setLights(this.lightPractice, this.lightIntention, this.lightTorch, this.lightObject);
    this.hud.setFov(this.fovNow);
    this.hud.setBrightness(this.brightnessNow);
    this.input.onBlur = () => this.touch.clear();
    this.resize();
    if (!this.backdropOnly) this.newRun(seed, undefined, { genVersion: initialGen });
  }

  // ───────────────────────── runs and floors ─────────────────────────

  /**
   * Starts a new run: a fresh dungeon, items, counters and pools; floor 1.
   * `seed`: a seed code ("ABCD-EFGH"), a numeric root (tests), or nothing for a fresh random run.
   * Everything structural (all floor plans, rock themes, pedestal items) is decided here.
   * `opts.keepSaved`: the stored run is not deleted (the fallback after a refused Continue or a refused file's run,
   * save-flow.ts): it is replaced only when this run saves over it, once it has really started.
   */
  newRun(seed?: string | number, keep?: readonly SavedItem[], opts?: { keepSaved?: boolean; genVersion?: number }) {
    if (this.spiderReaction) this.clearSpiderReaction();
    this.egoJournal.finish('ended'); this.egoJournal.flush();
    this.cancelKairos();
    let root: number | null = typeof seed === 'number' ? seed >>> 0 : typeof seed === 'string' ? decodeSeed(seed) : null;
    const invalid = typeof seed === 'string' && root === null;
    root ??= randomRoot();
    const preserveBranchGifts = this.startInputs.branchMobilityOnly === true;
    const preserveWallSlide = this.startInputs.wallSlideBranchOnly === true;
    this.resumeInputs = null;
    // a new run (the menu, R, a death's restart, the Rebirth Draught) ends the saved one (RUN-SAVE §10)
    if (!opts?.keepSaved) void this.runSave?.discard();
    const requested = opts?.genVersion ?? GEN_VERSION;
    this.begin(root, null, canReplayGeneration(requested) ? requested : GEN_VERSION);
    if(this.isolatedEgoTest){
      this.egoPhase={version:1,phase:'cave'};
      this.enterEgoCave(false);
      return;
    }
    this.awakeningGiftPending = !keep;
    if (this.keeper.transcended && !this.backdropOnly) this.wakeInCrown();
    music.runStart();
    // a Rebirth Draught keeps the practices (with their stacks) and nothing else: the restore installs their effects
    if (keep) {
      // A new-rule Rebirth carries legitimately acquired gifts; a pre-rule run cannot prove their source.
      this.inventory.restore(keep.filter(i => {
        const id = typeof i === 'string' ? i : i.id;
        return (preserveBranchGifts || !isBranchMobilityId(id)) && (preserveWallSlide || id !== 'wall-slide');
      }));
      const bounded = new Map(this.inventory.items.filter(i => i.def.maxCopies !== undefined).map(i => [i.def.id, i.def]));
      for (const def of bounded.values()) {
        this.pools.syncCopyCapacity(def, this.inventory.copyCount(def.id));
        if (this.pools.isTaken(def.id)) this.reofferRoots(def.id);
      }
      this.hud.setItems(this.inventory.items.map(i => i.def));
      this.syncWeapon();
      this.player.hp = this.maxHp;
    }
    this.hud.toast(invalid ? 'toast.seedInvalid' : 'toast.newRun', { input: String(seed ?? ''), seed: this.seedLabel });
  }

  /**
   * The sandbox (docs/architecture/SANDBOX.md): the run's rock, but a single sealed room built from
   * the scenario on its floor's band, with its items, hand and projections. Everything else runs
   * unchanged. Cosmetic randomness is seeded too, so the same scenario stepped the same way replays.
   */
  newSandbox(s: Scenario) {
    this.cancelKairos();
    this.resumeInputs = null;
    this.begin((s.seed ?? 1) >>> 0, s);
  }

  private begin(root: number, sandbox: Scenario | null, genVersion: number = GEN_VERSION) {
    this.awakeningGiftPending = false;
    this.rootsLapUnlocked = false;
    this.rootsPracticeCollected = false;
    this.cardinalJourney.reset();
    this.clearEgo();
    this.treeLandmark?.dispose(); this.treeLandmark = null;
    this.roundCache = null; // same story number can have a different section after Continue
    this.outerSightlines?.dispose(); this.outerSightlines = null;
    this.extraTreeDetail = false;
    this.egoJournal=createEgoJournalRecorder(null);
    this.egoJournalStarted=false;
    this.hud.resetInventoryPanels();
    this.endRoots();
    this.closeDimension();
    this.leaveSky();
    this.dimensionGiven = false; this.inPortal = false;
    if (this.portalView) { this.dungeonRoot.remove(this.portalView); this.portalView.geometry.dispose(); (this.portalView.material as THREE.Material).dispose(); this.portalView = null; }
    this.hud.clearSpiritRefill();
    this.fallLost = 0; this.fallPracticeLost = null;
    this.milestonePending = false;
    this.spirit = SPIRIT_MAX; this.cloudWins=[];this.cloudGifts=[];this.cloudLosses=[]; this.captures = 0; this.underground = null;
    this.sandbox = sandbox;
    // the sandbox and the lab unlock nothing and write nothing (ACHIEVEMENTS §2); their Roots are level 0
    this.keeper.live = !this.backdropOnly && sandbox === null;
    this.keeper.debugRun = this.isolatedEgoTest;
    this.heightWatch.reset();
    this.rawBand = undefined;
    this.surfaceReached = this.hellReached = this.fromCrown = false;
    this.peaceful = true;
    this.crownView = null;
    // a resumed run regenerates from the inputs it was saved with (RUN-SAVE §6.1), never from the record as it is now
    const resume = this.resumeInputs;
    this.runMastery = sandbox ? 0 : clampLevel(resume?.mastery ?? this.debugMastery ?? achievedMastery(this.meta));
    this.runMasteryDebug = !sandbox && !resume && this.debugMastery !== null;
    this.runDifficulty = resume && !sandbox ? resume.difficulty : difficultyOf(this.runMastery);
    seedFx(sandbox ? root : null);
    this.seed = root;
    this.seedCode = encodeSeed(root);
    this.rng = new RunRandom(root, genVersion);
    this.hud.setSeed(this.seedLabel);
    this.polarity = 'positive';
    this.polarityHint.reset();
    this.hud.setPolarity(this.polarity);
    this.dungeon = planDungeon(this.rng);
    const lucidUnlocked = resume ? resume.lucidUnlocked : this.keeper.live && !this.meta.readOnly &&
      this.keeper.unlocked(SUN_ARRIVAL_ACHIEVEMENT);
    this.phaseLinks = 0;
    this.phasePeak = 0;
    const outerFactory = sandbox ? undefined : outerLandmarkFactoryForRun(this.rng);
    // Retire the existing practice from both weighted rolls and the all-items fallback, but only in the new world.
    const rules: RunRules = resume ?? NEW_RUN_RULES;
    const branchOnly = rules.branchMobilityOnly === true;
    const wallSlideOnly = rules.wallSlideBranchOnly === true;
    const rapportTierThree = rules.rapportTierThree === true;
    const runCatalogue = rapportTierItems(branchMobilityItems(GENERATION_ITEMS, branchOnly, wallSlideOnly), rapportTierThree);
    this.runItemById.clear();
    for (const item of runCatalogue) if (ITEM_BY_ID.has(item.id)) this.runItemById.set(item.id, item);
    const generated = lucidDreamPoolItems(outerDrawableItems(runCatalogue.filter(i => validateItem(i).length === 0), outerFactory !== undefined), lucidUnlocked);
    const reservations = new ItemPools(generated);
    // Keep every other seeded pedestal unchanged while retiring Dowsing from actual play.
    reservations.reserve(pedestalSlots(this.dungeon), this.rng.fork('reserve'));
    this.pools = new ItemPools(generated.filter(i => this.runItemById.has(i.id)));
    this.pools.importState(reservations.exportState());
    this.particles.crateOpenings.clear();
    this.chunks?.dispose();
    this.doors?.dispose();
    this.pickups?.dispose();
    this.chestViews?.dispose();
    this.alembicViews?.dispose();
    this.kitchenViews?.dispose();
    this.enemies?.dispose();
    this.tablets?.dispose();
    this.tablets = new Tablets(this.dungeonRoot);
    this.home?.dispose();
    this.home = undefined;
    this.allyHome?.dispose();
    this.allyHome = undefined;
    this.homeLava = [];
    this.chalk?.dispose();
    this.chalk = undefined;
    this.dressing?.dispose();
    // the rooms' torch light: below ground, every run but the sandbox; `?lighting=classic` compares with the old light
    const classic = new URLSearchParams(globalThis.location?.search).get('lighting') === 'classic';
    this.roomLight = !sandbox && !classic ? new RoomLight(SURFACE_Y - 0.5) : undefined;
    if (!this.roomLight) roomLightOff();
    if (this.roomLight) { this.roomLight.even = this.evenLight; this.roomLight.enabled = this.evenLight || this.lightTorch; this.roomLight.objects = this.evenLight || this.lightObject; this.roomLight.brightness = this.brightnessNow; }
    this.dressing = new RoomDressing(this.dungeonRoot, this.roomLight);
    this.objectScan = 0;
    this.pageStone?.dispose();
    this.pageStone = new PageStone(this.dungeonRoot);
    this.stoneGone = false; this.stoneBlock = undefined;
    this.masteryStone?.dispose();
    this.masteryStone = new MasteryStone(this.dungeonRoot);
    this.masteryBlocks = [];
    this.chakraWall?.dispose();
    this.chakraWall = new ChakraWall(this.dungeonRoot);
    this.chakraBlocks = [];
    this.photoBoard?.dispose();
    this.photoBoard = new PhotoBoard(this.dungeonRoot);
    this.photoBlocks = [];
    this.photoMount = null;
    this.photoSpent.clear();
    this.photoZone = undefined;
    this.dropPendingPhotos();
    this.leavePhoto();
    // the walls exist before floor 0 is carved: the page the run starts on decides its layout (EASY-LAYOUT §7)
    this.roots = openRoots(sandbox !== null, {
      record: this.meta,
      store: this.metaStore,
      book: () => loadBook(currentVoice().lang),
      images: panelImages,
      inView: room => this.rootsInView(room),
      onForwardTurn: (from, to) => {
        const section = to === from + 1 ? bookSectionAtLastPage(to) : undefined;
        if (section) this.bus.emit('bookSectionReached', { section });
      },
      startPage: resume ? undefined : this.debugRootsPage ?? undefined,
      resumePage: resume?.rootsPage,
      beforeHome: resume !== null && !resume?.rootsHome,
    });
    this.runDebug = !sandbox && (this.runMasteryDebug || (!resume && this.debugRootsPage !== null));
    const treeLayout = rules.treeLayout;
    this.startInputs = {
      ...(treeLayout ? { treeLayout } : {}),
      ...(lucidUnlocked === undefined ? {} : { lucidUnlocked }),
      mastery: this.runMastery, difficulty: this.runDifficulty, rootsPage: resume?.rootsPage ?? this.roots?.current ?? 1,
      // the mastery table's curve (issue #902): a run resumed from before it keeps the old one, so floor 0 regenerates as carved
      rootsCurve: rootsCurveOf(rules.rootsCurve),
      ...(rules.branchMobilityOnly === undefined ? {} : { branchMobilityOnly: rules.branchMobilityOnly }),
      ...(rules.wallSlideBranchOnly === undefined ? {} : { wallSlideBranchOnly: rules.wallSlideBranchOnly }),
      ...(rules.finiteExterior === undefined ? {} : { finiteExterior: rules.finiteExterior }),
      ...(rules.rapportTierThree === undefined ? {} : { rapportTierThree: rules.rapportTierThree }),
      // Earlier saved runs keep the exact generated pedestal and pickup location.
      ...(rules.rootsExitAltarBehind === undefined ? {} : { rootsExitAltarBehind: rules.rootsExitAltarBehind }),
      ...(rules.rootsHome === undefined ? {} : { rootsHome: rules.rootsHome }),
      ...(!sandbox && (resume ? resume.rootsOnboarding === true : true) ? { rootsOnboarding: true } : {}),
      echoFloor: resume ? resume.echoFloor : this.keeper.fade ?? null,
      echoKept: resume ? resume.echoKept : this.keeper.fadeKept ?? null,
      staircase: resume ? resume.staircase : this.keeper.staircase,
      // the ascent the staircase carves (issue #900): the heart well for a new run, its own for a resumed run
      ascent: ascentOf(rules.ascent),
    };
    this.runId = randomRoot().toString(16).padStart(8, '0');
    if (this.runDebug) this.markDebugCommand();
    this.playStart = this.time;
    this.affirmationNextAt = this.time;
    this.dw = createDungeonWorld(this.rng, this.dungeon, outerFactory, this.startInputs.finiteExterior === true);
    this.world = this.dw;
    const box = sandbox ? carveSandbox(this.dw, this.rng, sandbox) : null;
    // the play-write log (RUN-SAVE §7) records what the player changes from here on; generation (carved floors, the
    // tree's stories, the staircase) is never logged. The sandbox and the lab are not saved, so they keep it off.
    if (!sandbox) this.dw.enableLog();
    // the giant tree grows once per run above the surface, from its own fork (docs/architecture/RNG.md)
    this.tree = new GiantTree(this.dw, SURFACE_Y, i => this.rng.fork('tree', i), () => this.cornerAscent(),
      () => this.heartAscent(), treeLayout ?? {});
    this.habitats = new HabitatLife({
      spawn: (flock, k, area, x, y, z, scale, tags) => this.spawnHabitatMember(flock, k, area, x, y, z, scale, tags),
      remove: e => this.removeHabitatMember(e),
      unhide: e => { e.hp = e.maxHp; this.enemies.hide(e, false); },
    });
    this.habitatSeed = this.rng.fork('habitats').u32();
    this.guilt = false;
    this.habitatTerrain = null;
    this.skyAir = null; this.skyWind = null; this.skyWindView?.clear();
    this.story = NaN; this.silenceSeen = false; this.leavesSeen = false; this.stillT = 0;
    this.courses = []; this.branchesAll = false; this.watersWoken = 0;
    this.abortRite();
    this.serpent = null; this.serpentFalling = false;
    this.sandFall.clear();
    this.wormCutFxAt = this.sandSettleFxAt = -Infinity;
    this.duneFxAt = -Infinity;
    this.solidBreath.step(0, false, SUFFOCATION_INTERVAL);
    this.worm = this.newWorm(sandbox !== null);
    this.portFittings?.dispose(); this.portFittings = null;
    this.marinePeace = false;
    this.marineAllies.clear();
    this.exteriorPartClaims.clear();
    this.harbour = this.newHarbour(sandbox !== null);
    this.harbourSharks = SHARK_LANES
      .flatMap(([offshore,along],i) => this.newHarbourShark(sandbox !== null, offshore, along, i) ?? []);
    this.mountainWildlife = this.newMountainWildlife(sandbox !== null);
    this.homeResidents = this.newHomeResidents(sandbox !== null);
    this.homeFittings?.dispose();
    this.homeFittings = this.homeResidents ? new HomeFittings(this.dungeonRoot, presenceHomes(this.dw.terrain), SURFACE_Y, (x, y, z) => this.world.get(x, y, z), m => { this.roomLight?.attach(m); this.dynamicLights.attach(m); }) : null;
    this.homeMeetings.restore(undefined);
    this.homeLap = null;
    this.vigil.reset();
    this.iceGuardsView?.dispose(); this.iceGuardsView = null;
    this.iceGuards = this.newIceGuards(sandbox !== null);
    this.wormKnifeLaid = false;
    this.waking = false; this.gone.clear(); this.departed.clear();
    this.journeyTaken = false;
    this.journeyNeedsClear = false;
    this.motifVoices = voiceState(); this.creatureVoices = voiceState();
    this.starMarks = { charted: new Set() }; this.hud.setCharted(this.starMarks.charted); this.starMapSeen = false;
    this.secretGiven.clear(); this.secretRevealed = false; this.zone = ''; this.presenceReplies.clear(); this.wanderLaps.clear();
    this.childBuilds.clear(); this.gardenGiven.clear(); this.builds = new BuildCount(); this.menderCame = false;
    this.codex = [];
    this.covenant = NO_COVENANT;
    this.heardLesson = false;
    this.elderStory = null;
    this.elderEncounters = 0;
    this.elderGiven = false;
    this.elderProgress = null;
    this.threadDropped = false;
    this.releases.clear();
    this.showCodex();
    this.pendingPresenceOffer = null;
    this.input.modal = false;
    setMasterTarget(0.35);
    this.elements = this.elementSim(this.world, this.rng.fork('elements').u32());
    this.playerIn.clear(); this.drownT = 0; this.lavaSpent = 0; this.burningDue = 0; this.falling = false;
    this.chunks = new ChunkRenderer(this.world, this.dungeonRoot, this.atlas, 48);
    this.chunks.weather();
    if (!this.sandbox) {
      const biomes = this.dw.terrain?.biomes, { zones, bare } = trimZones({ tree: this.tree, size: this.dw, surfaceY: SURFACE_Y, landmarks: biomes?.outerLandmarks, homes: biomes?.homes });
      this.chunks.adorn(zones, bare);
    }
    if (this.dressing) this.dressing.stone = this.chunks.material;
    this.roomLight?.attach(this.chunks.material, true);
    // water is not a light: it takes the rooms' shade and torches like the blocks (lava and fire keep their own glow)
    this.roomLight?.attach(this.chunks.waterMaterial);
    this.outerAtmosphere?.hide();
    this.outerWind?.hide();
    if (!sandbox) {
      this.outerAtmosphere ??= new OuterAtmosphere(this.dungeonRoot);
      this.outerAtmosphere.lightMaterial(this.chunks.material);
      this.outerAtmosphere.lightMaterial(this.chunks.waterMaterial, true);
    }
    for (const m of this.cracks.materials) this.roomLight?.attach(m);
    this.dynamicLights.attach(this.chunks.material);
    this.debris = this.newDebris();
    for (const id of [...this.clones.keys()]) this.endClone(id);
    this.blasts.clear(); this.bombCause.clear(); this.bombBlast.clear(); this.fireShields = []; this.lightBursts = [];
    this.missiles.clear(); this.lastCastTap = -Infinity; this.missileHinted = false;
    this.doors = new Doors(this.dungeonRoot, this.roomLight, this.dynamicLights);
    this.pickups = new Pickups(this.dungeonRoot);
    this.checkpointMark = new CheckpointMark(this.dungeonRoot);
    this.cloudLayer = new CloudLayer(this.dungeonRoot);
    this.respawn = null;
    // a random heart's kind reads the chances of its band: floor 0 halves the star heart, the surface keeps its numbers (REWARDS §3)
    // a heart's kind on floor 0 takes its own fork, so the Roots' crates never move the hearts stream the floors below read
    this.pickups.heartKind = y => rollHeart(
      bandOf(y) === FIRST_FLOOR ? rootsFork(this.rng, 'heart', this.rootsHearts++) : this.rng.stream('hearts'),
      heartChancesOnBand(bandOf(y), floorHeartChances(this.rng, depthOf(y))), Math.max(0, depthOf(y)),
    );
    this.chestViews = new Chests(this.dungeonRoot);
    this.alembicViews = new Alembics(this.dungeonRoot);
    this.kitchenViews = new Kitchens(this.dungeonRoot);
    // the dungeon's allies give way to the player (issue #327); the sky's set has none (out of scope)
    this.enemies = new Enemies(this.dungeonRoot, this.enemyHost(), {
      player: () => this.escortee(),
      settled: room => this.floorSettled(room),
      floor: room => this.rooms.get(room)?.floor ?? -1,
      unsafe: (x, y, z) => !!elemDef(this.world.elemAt(x, y, z)),
    });
    this.potions.clear();
    this.ridingLift = null;
    this.liftSpent = null;
    this.liftMotesAt = 0;
    this.floors.clear(); this.labs.clear(); this.kitchens.clear(); this.rooms.clear(); this.activated.clear(); this.roomState.clear(); this.challenges.clear(); this.omens = []; this.spawnSeq.clear(); this.summoner.clear(); this.projectionSeq.clear(); this.projectionTier.clear(); this.bossRooms.clear(); this.bossUsed.clear(); this.chests = []; this.spits = [];
    this.nextAllyGiftSlot = 0;
    this.allyGiftShots = new WeakSet();
    this.bus = createBus();
    attachDevlog(this.bus);
    this.resetEnding();
    this.listenAchievements();
    this.showCompletion();
    this.patience?.reset();
    this.inventory.restore([]);
    updateComparison(this.stats, -1, []);
    this.stats.removeSource('toll');
    this.stats.removeSource(GUILT_SOURCE);
    this.syncWeapon();
    const p = this.player;
    this.countersEpoch++;
    p.hand = []; p.keys = 0; p.bombs = 1; p.layers = []; p.starT = 0; p.blood = null; this.setBerserk(false, true); this.setBerserkLevel(0); this.stats.removeSource(BLOOD_SLOT_SOURCE); this.stats.removeSource(TRICKSTER_SOURCE); p.hp = this.maxHp; p.dead = false; p.invulnT = 0; p.breath = this.stats.get('breath'); this.lavaSpent = 0; this.burningDue = 0; this.falling = false;
    p.clearStates();
    this.tempWater.clear();
    this.freezeCrystals.reset();
    this.freezeCrystalView.clear();
    this.statuses.clear();
    // actors: one id space per run, the player first
    this.actors.reset();
    this.contacts.clear();
    p.id = this.actors.newId();
    p.room = -1;
    this.actors.add(p);
    // the run starts among the roots (floor 0, the tutorial); a sandbox on its own floor
    const k = box ? box.floor.floor : FIRST_FLOOR;
    if (box) {
      this.addFloor(box.floor);
      // what the scenario placed was set before the simulation existed: every cell of the room looks once
      const r = box.room;
      for (let z = r.z0 - 1; z <= r.z0 + r.d; z++) for (let y = r.y0 - 3; y <= r.y0 + r.height; y++)
        for (let x = r.x0 - 1; x <= r.x0 + r.w; x++) this.elements.wake(x, y, z);
    } else this.carve(FIRST_FLOOR);
    // the staircase, once the Shadow is overcome: carved from floor 0 up to the surface in every later run (issue #450)
    if (!box && this.startInputs.staircase) carveStairNow(this.dw, [...this.floors.values()], STAIR_START_FLOOR, ascentOf(this.startInputs.ascent));
    // the Roots' practices are drawn now, after every pedestal of every floor has been reserved (REWARDS §4); they never
    // mark an item taken (roots-draws.ts)
    const roots0 = this.floors.get(FIRST_FLOOR);
    this.rootsDrawn = new Set();
    this.rootsGuards.clear();
    this.rootsHearts = 0;
    const rootsCurve = rootsCurveOf(this.startInputs.rootsCurve);
    const rootsItems = roots0 ? drawRootsItems(this.pools, this.rng, roots0, this.runMastery, this.rootsDrawn, rootsCurve) : new Map<string, string>();
    this.rootsSpots = roots0 ? rootsSites(roots0, this.runMastery, rootsCurve).map(site => ({ site, item: rootsItems.get(site.key) ?? null, again: 0, pickup: null })) : [];
    this.activate(k);
    if (!box) {
      this.registerOuterChests();
      this.registerOuterStations();
    }
    // the Roots' call answers for what floor 0 laid now (keys, bombs, hearts, the pedestals' practices), and later for
    // what its free chests hold; never the Sanctuary's practice, which stays shut until its sitting (CALL.md)
    this.call = callActive(this.runMastery, sandbox !== null) ? new RootsCall(this.pickups.list) : null;
    if (!box) this.placeOuterPractices();
    // the Leaves' gift (#316), after the call: the crown's practice is never the Roots' to call
    this.leavesGift = box ? null : this.placeLeavesGift();
    this.branchGifts = box ? [] : this.placeBranchGifts();
    if (!box) this.placePolaroid();
    if (!box) this.placeKundalini();
    if (!box) this.spawnGardener();
    this.carve(FIRST_FLOOR + 1);
    if (!box && roots0?.hole && !this.startInputs.rootsOnboarding) this.openRootsHole(roots0.hole);
    p.spawnAt(...this.floors.get(k)!.spawn);
    p.yaw = box ? 0 : arrivalYaw(this.floors.get(k)!); p.pitch = 0;
    this.stream();
    this.depth = this.maxDepth = this.groundBand = k;
    this.room = -1;
    this.visited = new Set();
    this.tunnels.clear();
    this.hud.hideDeath();
    this.hud.closePresenceOffer();
    this.hud.dismissBanner();
    this.hud.setItems(this.inventory.items.map(i => i.def));
    this.hud.setFloor(this.floors.get(k)!, k);
    this.bus.emit('floorEnter', { depth: k, arrival: arrivalOf(this.floors.get(k)!.spawn) });
    if (this.roots) this.hangRoots(this.roots);
    if (box && sandbox) this.furnish(box, sandbox);
  }

  /** The sandbox room's contents: practices (quietly, no banners), hand, keys, counters and projections. */
  private furnish(box: SandboxRoom, s: Scenario) {
    for (const id of s.items ?? []) this.grant(id);
    const p = this.player;
    p.hand = (s.hand ?? []).map(carriedFromId);
    p.bombs = p.keys = COUNTER_CAP;
    this.countersEpoch++;
    p.hp = this.maxHp;
    if (s.god) p.invulnT = 1e9;
    for (const [x, y, z] of box.keys) this.pickups.add('key', x + 0.5, y + 0.5, z + 0.5, box.room.id);
    const [ox, oy, oz] = box.origin;
    for (const e of s.enemies ?? []) this.sandboxSpawn(e.def, ox + e.at[0] + 0.5, oy + e.at[1], oz + e.at[2] + 0.5, e.faction);
  }

  get canChooseBurden() {
    return this.depth === FIRST_FLOOR && this.maxDepth === FIRST_FLOOR && !this.inventory.items.some(i => i.def.harmful);
  }

  chooseBurden(id: string) {
    if (!this.canChooseBurden || !this.runItemById.get(id)?.harmful || !this.grant(id)) return false;
    this.runSave?.request();
    return true;
  }

  /** Gains a practice without its banner (the sandbox and the lab). */
  grant(id: string) {
    const r = this.inventory.gain(id);
    if (!r) return false;
    if (!r.instance.def.harmful) {
      this.pools.gained(r.instance.def, r.instance.def.maxCopies === undefined ? undefined : this.inventory.copyCount(id));
      this.reofferRoots(id);
      this.bus.emit('itemGained', { id, uid: r.instance.uid });
    }
    this.clampHealth();
    this.hud.setItems(this.inventory.items.map(i => i.def));
    return true;
  }

  private grantAwakeningGift(ctx: string) {
    if (!this.awakeningGiftPending || ctx !== 'play' || !this.hud.menu.started || this.dream || this.morning ||
        this.backdropOnly || this.sandbox || this.runDebug || this.isolatedEgoTest || this.gate.busy) return;
    this.awakeningGiftPending = false;
    if (this.keeper.claimAwakeningGift(() => {
      if (!this.inventory.has(LUCID_DREAM_ID) && !this.grant(LUCID_DREAM_ID)) return false;
      this.bus.flush();
      if (!this.runSave?.saveMilestone(this)) this.requestMilestone();
      return true;
    })) this.hud.toast('toast.lucidGift');
  }

  /** A projection (or a creature) at a world position in the sandbox room, out at once (no omen). */
  sandboxSpawn(defId: string, x: number, y: number, z: number, faction?: Faction) {
    const r = this.rooms.get(this.floors.get(this.depth)?.rooms[0]?.id ?? -1);
    if (!r) return null;
    // the Boundary as a vault places it (updateBoundaries reads its tag), without the Sanctuary's ring: a sandbox has no chest
    if (defId === boundaryDef.id) {
      const e = this.enemies.spawn(boundaryDef, this.actors.newId(), r.id, x, y, z, birthHp(boundaryDef), boundaryDef.speed, 0, new Set(['boundary']));
      e.faction = 'neutral';
      e.spawning = 0;
      this.actors.add(e);
      return e;
    }
    const presence = PRESENCE_BY_ID.get(defId);
    if (presence) {
      const e = this.enemies.spawn(presence, this.actors.newId(), r.id, x, y, z, birthHp(presence), presence.speed, 0, new Set(['presence']));
      e.faction = 'neutral';
      e.spawning = 0;
      this.actors.add(e);
      return e;
    }
    const creature = CREATURE_BY_ID.get(defId);
    if (creature) {
      const e = this.enemies.spawn(creature, this.actors.newId(), r.id, x, y, z, birthHp(creature), creature.speed, 0, new Set(['creature']));
      e.faction = 'neutral';
      e.spawning = 0;
      this.actors.add(e);
      return e;
    }
    const seq = this.spawnSeq.get(r.id) ?? 0;
    this.spawnSeq.set(r.id, seq + 1);
    const e = this.spawnEnemy(defId, r, seq, x, y, z);
    if (e) { e.spawning = 0; if (faction) this.setFaction(e, faction, 'sandbox'); }
    return e;
  }

  /** Advances the world by one fixed step without input from the mouse (the lab, the paused sandbox). */
  step(dt = SANDBOX_DT) {
    this.simulate(dt);
    this.input.endFrame();
  }

  /** "ABCD EFGH · v1": what the player shares to replay this run. */
  get seedLabel() {
    return `${formatSeed(this.seedCode)} · v${this.rng.genVersion}`;
  }

  // ───────────────────────── the run save (RUN-SAVE §4, §6, §7) ─────────────────────────

  /** Attaches the run's autosave (main.ts): from here on checkpoints save the run, and a death, the ending or a new run
   *  deletes it (RUN-SAVE §10). Never in the sandbox or the lab. */
  attachRunSave(save: RunAutosave) {
    if (!this.isolatedEgoTest) this.runSave = save;
  }

  /** Called by gameplay-altering debug commands before they change the run. */
  markDebugCommand(): void {
    if (!this.keeper.live || this.keeper.debugRun) return;
    this.keeper.debugRun = true;
    const runId = this.runId;
    queueMicrotask(() => {
      if (this.runId === runId && this.keeper.debugRun) this.hud.toast('toast.debugAchievementsOff');
    });
    this.runSave?.request();
  }

  /** The save record this tab holds (read-only view): the import plan reads it (src/save/transfer.ts). */
  get saveRecord(): Readonly<LoadedMeta> { return this.meta; }

  /** Takes over a record already written to the store (an import, merged by saveMeta), and redraws what shows it. */
  adoptRecord(from: MetaState) {
    adoptMeta(this.meta, from);
    this.inventory.rebuild();
    this.showCompletion();
    this.showChakraWall();
  }

  /** An unmanned tame worm is safe to save without its live pose once the player is away from its body. */
  private wormCheckpointAway(): boolean {
    const t = this.dw?.terrain, w = this.worm, { x, z } = this.player.body;
    return !!(t?.biomes.outerLandmarks?.desert && w?.checkpointAway() &&
      (w.segments.length ? w.segments.every(s => Math.hypot(s.x - x, s.z - z) > 48) : !t.deepAt(x, z)));
  }

  /** The state the calm rule reads (RUN-SAVE §4), as plain values: `calmRefusal` (save/run-calm.ts) decides. */
  calmView(): CalmView {
    const states = [...this.roomState.values()];
    return {
      sandbox: this.sandbox !== null,
      debug: this.runDebug,
      readOnly: this.meta.readOnly === true,
      dead: this.player.dead,
      realm: this.dimension ? 'dimension' : this.realm,
      sanctuaryOpen: this.hud.sanctuaryOpen,
      onGround: this.player.body.onGround,
      inElement: this.playerIn.size > 0,
      falling: this.falling || this.serpentFalling,
      roomSealed: states.some(r => r.sealed),
      fighting: states.some(r => r.started && !r.cleared) || this.omens.length > 0,
      challenge: [...this.challenges.values()].some(c => c.active),
      boss: [...this.bossRooms.values()].some(b => b.spawned && !b.defeated) || (this.worm !== null && !this.worm.calm && !this.wormCheckpointAway()),
      bombs: (this.debris.fuse.some(f => f > 0) ? 1 : 0) + this.bombBlast.size,
      intentions: this.intents.count,
      missiles: this.missiles.list.length,
      projectiles: this.enemies.pressure().projectiles,
      blasts: this.blasts.pending,
      delayed: this.spits.length + (this.returning ? 1 : 0),
      window: this.hud.bannerOpen || this.hud.tollOpen || this.pendingPresenceOffer !== null || this.pendingPresenceChoice !== null || this.pendingRebirth || this.pendingLetGo || this.pendingShed || !!this.pendingHeldChoice,
      rite: this.rite.active || this.vigil?.walking || this.photo !== null || this.transitioning || this.kairos.stopped || this.burningDue > 0 || this.illuminated,
      timeScale: this.timeScale,
    };
  }

  /** The run as this calm moment holds it (RUN-SAVE §6), or null when the moment is not calm (§4). Writes nothing. */
  snapshot(now = Date.now(), checkpoint?: 'milestone' | 'sky-entry'): RunSnapshot | null {
    if(this.isolatedEgoTest||(this.waking&&wakesAtTree(this.rng.genVersion)))return null;
    if (this.egoPhase && this.egoBase) return this.player.dead ? null : this.egoSnapshot(now);
    const calm = this.calmView();
    if (checkpoint) {
      if (this.bus.pending || this.pendingTravel || this.pendingPresenceOffer || this.pendingPresenceChoice ||
          this.pendingRebirth || this.pendingLetGo || this.pendingShed || this.pendingHeldChoice || this.hud.tollOpen) return null;
      calm.window = false;
      calm.onGround = true;
      calm.intentions = 0;
      calm.projectiles = 0;
      if (checkpoint === 'sky-entry' && this.gate.busy && !this.rite.active && !this.vigil?.walking &&
          !this.photo && !this.kairos.stopped && !this.burningDue && !this.illuminated &&
          this.restartT <= 0 && this.expelT <= 0 && this.revealT < 0) calm.rite = false;
    }
    if (calmRefusal(calm) !== null) return null;
    const p = this.player, b = p.body;
    const random = {} as RunSnapshot['random'];
    for (const name of RUNTIME_STREAMS) random[name] = this.rng.streamState(name);
    const dungeonRoom = (room: number) => this.rooms.has(room);
    const beings = this.enemies.list.filter(e => e.alive && dungeonRoom(e.room));
    const allies: Record<string, string[]> = {};
    for (const kind of ALLY_KINDS) allies[kind] = [...this.allies.defs(kind)];
    const lying = this.pickups.list.filter(q => !q.taken);
    for (const e of beings) if (e.def === 'scarcity') lying.push(...this.enemies.carriedPickups(e));
    const openedOuterChests = this.chests.flatMap(c => c.spec.outerId && c.opened ? [c.spec.outerId] : []).sort();
    return {
      header: {
        runVersion: RUN_VERSION, genVersion: this.rng.genVersion, runId: this.runId, savedAt: now, floor: this.depth,
        seedLabel: this.seedLabel, playMs: Math.max(0, Math.round((this.time - this.playStart) * 1000)),
      },
      ...(this.keeper.debugRun ? { debugAchievementsOff: true } : {}),
      inputs: { seed: this.seed, ...this.startInputs },
      egoJournal: this.egoJournalPart(),
      world: captureWorld({ w: this.dw, floors: [...this.floors.keys()], stories: this.tree.grownOrder(), terrain: this.dw.terrain }),
      rooms: {
        ...(this.liftSpent == null ? {} : { liftSpent: this.liftSpent }),
        visited: [...this.visited], activated: [...this.activated],
        rooms: [...this.roomState].map(([id, r]) => ({
          id, cleared: r.cleared, started: r.started, ...(r.revisited ? { revisited: true } : {}),
        })),
        challenges: [...this.challenges].map(([room, c]) => ({ room, entries: c.entries, done: c.done })),
        bosses: [...this.bossRooms].map(([floor, r]) => ({ floor, lift: r.lift, spawned: r.spawned, defeated: r.defeated, open: r.open, asked: r.asked, warned: r.warned, rewarded: r.rewarded, ...(r.allyThisRun ? { allyThisRun: true } : {}) })),
        room: this.room, depth: this.depth, maxDepth: this.maxDepth,
      },
      things: {
        chests: this.chests.filter(c => !c.spec.outerId).map(c => ({ opened: c.opened, refused: c.refused })),
        ...(openedOuterChests.length ? { openedOuterChests } : {}),
        doors: this.doors.list.map(d => ({ locked: !!d.locked, broken: d.broken })),
        pickups: lying.map(q => ({
          ...(q.outerRewardId ? { outerRewardId: q.outerRewardId } : {}),
          ...(q.unexpectedSpent ? { unexpectedSpent: true as const } : {}),
          ...(q.hailed ? { hailed: true as const } : {}),
          type: q.type, x: q.x, y: q.y, z: q.z, room: q.room, item: q.item?.id ?? null,
          carried: q.carried ? carriedPlain(q.carried) : null, heart: q.heart,
        })),
        respawn: this.respawn ? { x: this.respawn.x, y: this.respawn.y, z: this.respawn.z } : null,
        labs: [...this.labs].map(([at, l]) => ({ at, bulb: l.bulb.map(carriedPlain), brews: l.brews })),
        kitchens: [...this.kitchens].map(([at, k]) => ({ at, cooks: k.cooks })),
      },
      projections: {
        ...(this.nextAllyGiftSlot > 0 ? { nextAllyGiftSlot: this.nextAllyGiftSlot } : {}),
        list: beings.map(e => ({
          id: e.id, def: e.def, tier: e.tier ?? 'black', faction: e.faction, room: e.room, x: e.body.x, y: e.body.y, z: e.body.z,
          yaw: e.face ?? 0, hp: e.hp, maxHp: e.maxHp, scale: e.scale, tags: [...e.tags],
          ...(e.faction === 'self' && e.joined !== undefined ? { joined: e.joined } : {}),
          ...(e.allyGifts ? { allyGifts: copyAllyGiftMemory(e.allyGifts) } : {}),
        })),
        spawnSeq: [...this.spawnSeq],
        projectionTier: [...this.projectionTier],
        byId: {
          presenceReplies: [...this.presenceReplies].map(([id, n]) => [id, [n]]),
          gardenGiven: [...this.gardenGiven].map(([id, ms]) => [id, [...ms]]),
          childBuilds: [...this.childBuilds].map(([id, n]) => [id, [n]]),
        },
        allies,
      },
      player: {
        x: b.x, y: b.y, z: b.z, yaw: p.yaw, pitch: p.pitch, hp: p.hp, layers: p.layers.map(l => ({ kind: l.kind, hp: l.hp })),
        starT: p.starT, blood: p.blood ? { t: p.blood.t } : null, breath: p.breath, keys: p.keys, bombs: p.bombs,
        hand: p.hand.map(carriedPlain), ...p.storeHandCharges(), activeSlot: p.activeSlot, polarity: this.polarity, berserk: this.berserkOn,
        // the phase is not saved (Lucid Dream, owner decision #613): a resumed run has no phase
        statuses: [...this.statuses].filter(([id]) => id !== PHASE_STATUS),
        ...this.affirmationCooldownPart(),
        potions: this.potions.active.map(a => ({ potion: a.potion, rooms: Math.ceil(a.seconds / 60), locks: a.locks, seconds: a.seconds, totalSeconds: a.totalSeconds, ...(a.echo !== undefined ? { echo: a.echo } : {}) })),
      },
      practices: { items: this.inventory.serialize(), memory: this.inventory.memoryState(), pools: this.pools.exportState() },
      story: {
        flags: {
          dimensionGiven: this.dimensionGiven, heardLesson: this.heardLesson,
          elderGiven: this.elderGiven, threadDropped: this.threadDropped, menderCame: this.menderCame, guilt: this.guilt,
          silenceSeen: this.silenceSeen, leavesSeen: this.leavesSeen, secretRevealed: this.secretRevealed, starMapSeen: this.starMapSeen,
          wormKnifeLaid: this.wormKnifeLaid, branchesAll: this.branchesAll, missileHinted: this.missileHinted, stoneGone: this.stoneGone,
          ...(this.startInputs.rootsOnboarding ? { rootsLapUnlocked: this.rootsLapUnlocked, rootsPracticeCollected: this.rootsPracticeCollected } : {}),
          ...(this.journeyTaken ? { journeyTaken: true } : {}),
          ...(this.fromCrown ? { fromCrown: true } : {}),
          ...(this.peaceful ? { peaceful: true } : {}),
          ...(this.marinePeace ? { marinePeace: true } : {}),
        },
        counters: {
          spirit: this.spirit, captures: this.captures, elderEncounters: this.elderEncounters, rootsHearts: this.rootsHearts,
          builds: this.builds.mark(),
        },
        lists: {
          ...(this.cloudWins.length ? {cloudWins:this.cloudWins.slice(),cloudGifts:this.cloudGifts.slice()} : {}),
          ...(this.marineAllies.size ? { marineAllies: [...this.marineAllies].sort() } : {}),
          ...(this.gone.size ? { gone: [...this.gone] } : {}), departed: [...this.departed],
          codex: [...this.codex], covenant: [...this.covenant], secretGiven: [...this.secretGiven], rootsDrawn: [...this.rootsDrawn],
          heardThisRun: [...this.heardThisRun], elderProgress: this.elderProgress ? [this.elderProgress.page, String(this.elderProgress.block)] : [],
        },
        numbers: { photoSpent: [...this.photoSpent], charted: [...this.starMarks.charted] },
      },
      extra: this.captureExtra(lying),
      random,
    };
  }

  /** The run's logs and memories (RUN-SAVE §6.2) that have their own small layouts. */
  private captureExtra(lying: readonly Pickup[]): ExtraPart {
    const e = this.elderStory, w = this.worm;
    const mountainWildlife = this.mountainWildlife?.snapshot();
    const habitatMemory = this.habitats.snapshot(), homeMeetings = this.homeMeetings.snapshot();
    return {
      tunnels: this.tunnels.exportCols(),
      releases: this.releases.exportState(),
      elder: e ? { page: e.page, at: e.reading.position, left: e.reading.hasLeft, enemyId: e.enemyId } : null,
      wanderLaps: [...this.wanderLaps].map(([id, lap]) => [id, ...lap.state()]),
      summoner: [...this.summoner],
      projectionSeq: [...this.projectionSeq],
      ...(this.iceGuards ? { iceGuards: this.iceGuards.save(), iceSquadCount: this.iceGuards.guards.length, iceBeamBlocks: this.iceGuards.saveBeamIce() } : {}),
      ...(this.harbour ? { harbourSpent: this.harbour.snapshot() } : {}),
      ...(this.exteriorPartClaims.size ? { exteriorPartClaims: [...this.exteriorPartClaims].sort() } : {}),
      ...(mountainWildlife?.length ? { mountainWildlife } : {}),
      ...(habitatMemory.length ? { habitatMemory } : {}),
      ...(homeMeetings ? { homeMeetings } : {}),
      worm: w && this.wormRng ? { ...w.saveState(this.wormCheckpointAway()), rng: this.wormRng.state() } : null,
      serpent: this.serpent ? lying.indexOf(this.serpent) : -1,
      rootsGuards: [...this.rootsGuards].map(([k, r]) => [k, r.state()]),
      lavaSpent: this.lavaSpent,
      sources: SAVED_SOURCES.flatMap(src => this.stats.modsOf(src)),
      book: this.roots ? this.roots.exportBook() : null,
    };
  }

  /** The run's logs and memories back (after the beings: `id` maps a saved actor id to its new one). */
  private restoreExtra(x: ExtraPart, laid: readonly Pickup[], id: (old: number) => number) {
    this.habitats.restore(x.habitatMemory);
    this.homeMeetings.restore(x.homeMeetings);
    this.showCodex();
    this.exteriorPartClaims = new Set(x.exteriorPartClaims ?? []);
    this.tunnels.importCols(x.tunnels);
    this.releases.importState(x.releases.map(([f, defs, tiers]) => [f, defs, tiers as Tier[]]));
    if (x.elder) {
      const reading = new ElderReading(elderPageMessages(x.elder.page) ?? 0, x.elder.at);
      if (x.elder.left) reading.leave();
      this.elderStory = { reading, page: x.elder.page, enemyId: id(x.elder.enemyId) };
    } else this.elderStory = null;
    this.wanderLaps = new Map(x.wanderLaps.map(([k, active, last, steps]) => [id(k), WanderLap.from([active, last, steps])]));
    this.summoner = new Map(x.summoner.map(([k, v]) => [id(k), id(v)]));
    this.projectionSeq = new Map(x.projectionSeq.map(([k, v]) => [id(k), v]));
    // An earlier v52 preview that already visited the castle must not materialize a new company mid-save.
    this.iceGuards?.restore(x.iceGuards ?? [], x.iceSquadCount ?? (x.iceGuards?.length ? 3 : undefined));
    this.iceGuards?.restoreBeamIce(x.iceBeamBlocks);
    if (x.harbourSpent) this.harbour?.restore(x.harbourSpent);
    this.mountainWildlife?.restore(x.mountainWildlife);
    if (this.worm && x.worm) {
      this.worm.loadState(x.worm);
      this.wormRng?.setState(x.worm.rng);
    }
    this.serpent = x.serpent >= 0 ? laid[x.serpent] ?? null : null;
    this.rootsGuards = new Map(x.rootsGuards.map(([k, words]) => { const r = this.rng.fork('restore', k); r.setState(words); return [k, r]; }));
    this.lavaSpent = x.lavaSpent;
    for (const src of SAVED_SOURCES) this.stats.removeSource(src);
    for (const m of x.sources) if ((SAVED_SOURCES as readonly string[]).includes(m.source)) this.stats.add({ stat: m.stat as StatName, layer: m.layer as StatLayer, value: m.value, source: m.source } satisfies StatMod);
    if (x.book) this.roots?.importBook(x.book);
    this.updateHome(true);
  }

  /**
   * Rebuilds a saved run (RUN-SAVE §7 Resume): regenerates it from the saved inputs through `begin`, carves the saved
   * floors and grows the saved stories in their order, checks each floor's fingerprint (§9.3), then writes the voxel log,
   * the mountains' exceptions and the run's state, and wakes the elements over the changed cells. A refused save leaves
   * nothing half-applied of its play: the run then stands regenerated at the saved seed (or untouched, for a version or a
   * bad id), and the caller starts a new one.
   */
  resume(snapshot: RunSnapshot): ResumeResult {
    if(this.isolatedEgoTest)return {ok:false,reason:'invalid'};
    this.dropPendingPhotos();
    const cls = classifyRun(snapshot, { runVersion: RUN_VERSION, genVersion: GEN_VERSION });
    if (cls !== 'resumable') return { ok: false, reason: cls === 'readOnly' ? 'newer' : 'older' };
    const s = withoutRetiredPotions(snapshot);
    const unknown = this.unknownIds(s);
    if (unknown) return { ok: false, reason: 'invalid', detail: unknown };
    this.cancelKairos();
    this.resumeInputs = s.wake ? { ...s.inputs, staircase: true } : s.inputs;
    this.begin(s.inputs.seed >>> 0, null, s.header.genVersion);
    this.keeper.debugRun = s.debugAchievementsOff === true;
    const history=localHistoryEnabled()&&!this.backdropOnly?createEgoJournal(userJournalStorage()):null;
    this.egoJournal=createEgoJournalRecorder(history,s.egoJournal?.handle,s.egoJournal?.summary);
    this.egoJournalStarted=true;
    if (!this.backdropOnly) music.runStart();
    if (s.wake) return this.wakeCarried(s);
    for (const k of s.world.floors) this.carve(k);
    for (const i of s.world.stories) if (Number.isInteger(i) && i >= 0 && i < TREE_STORIES.length && !this.tree.isGrown(i)) this.growStory(i);
    const world = restoreWorld(this.dw, s.world);
    if (!world.ok) return { ok: false, reason: world.reason };
    if (!this.backdropOnly && this.dw.terrain?.biomes.outerLandmarks?.desert) this.sandFall.wakeRestored(s.world.terrain);
    const outerRewards = new Map(this.pickups.list.flatMap(p => p.outerRewardId && p.item ? [[p.outerRewardId, p.item.id] as const] : []));
    const savedPickups = validateOuterRewardPickups(s.things.pickups, outerRewards);
    if (!savedPickups) {
      return { ok: false, reason: 'terrain', detail: 'Unknown outer practice anchor' };
    }
    for (const k of s.rooms.activated) this.activate(k);
    this.restoreRooms(s);
    const laid = this.restoreThings({ ...s, things: { ...s.things, pickups: savedPickups } });
    this.restorePractices(s);
    this.restorePlayer(s);
    this.restoreStory(s);
    if (this.backdropOnly) this.doors.poseForBackdrop(d => this.rootsDoorHeld(d));
    if (this.startInputs.rootsOnboarding && this.bossRooms.get(FIRST_FLOOR)?.open) this.home?.rebuild('roots-door');
    const remap = this.restoreProjections(s);
    if (this.inventory.has('comparison-burden')) updateComparison(this.stats, this.room, this.enemies.list);
    this.restoreGardener(s.projections.byId.gardenGiven ?? []);
    this.reconcileBosses();
    this.restoreExtra(s.extra, laid, old => remap.get(old) ?? old);
    const currentRoom = this.rooms.get(this.room);
    if (currentRoom && !this.backdropOnly) this.visitTreeRoom(currentRoom);
    for (const name of RUNTIME_STREAMS) this.rng.setStreamState(name, s.random[name]);
    // template water and lava settle again over what the player changed (decision 5)
    for (const [x, y, z] of world.changed) { this.elements.wake(x, y, z); for (const [dx, dy, dz] of FACES) this.elements.wake(x + dx, y + dy, z + dz); }
    this.runId = s.header.runId;
    this.playStart = this.time - s.header.playMs / 1000;
    this.story = NaN;
    this.stream();
    if (!this.recoverLoadedPlayer()) return { ok: false, reason: 'terrain', detail: 'No free space for the restored player' };
    // Continue may put an old player directly beside the new pickup. Merely loading that
    // position is not collecting it: step away from its touch radius once, then return.
    const journey = this.pickups.list.find(p => p.outerRewardId === JOURNEY_ANCHOR && !p.taken);
    const feet = this.player.body;
    this.journeyNeedsClear = !!journey && reachesItem(journey, feet.x, feet.y, feet.z);
    this.hud.setItems(this.inventory.items.map(i => i.def));
    const f = this.floors.get(this.depth);
    if (f) this.hud.setFloor(f, this.depth);
    if (s.ego && !s.debugAchievementsOff && Array.from({length:LAST_FLOOR},(_,i)=>i+1).every(f=>s.rooms.bosses.some(b=>b.floor===f&&b.allyThisRun)) && this.floors.get(LAST_FLOOR)?.boss === 'shadow' && !this.backdropOnly) {
      this.egoBase = s; this.egoPhase = structuredClone(s.ego);
      if (s.ego.phase === 'collapse') this.startEgoCollapse();
      else if (s.ego.phase === 'sun') this.finishEgo();
      else this.enterEgoCave(true);
    } else if (s.story.flags.cloudResume && this.cloudWins.length && !this.backdropOnly) {
      const sky = this.skyRealm();
      const last = sky.plans.floors.find(f => f.animal === this.cloudWins.at(-1));
      if (last && sky.creatures.deityOf(last.animal)?.won) {
        const at = cloudPracticeLanding(last.index);
        this.restoringCloudCheckpoint = true;
        try { this.gate.arrive({ to: 'sky', at: [at.x + 2, at.y, at.z], float: false }); }
        finally { this.restoringCloudCheckpoint = false; }
      }
    } else if (this.egoGateReady && this.depth === LAST_FLOOR && !this.backdropOnly) this.egoQueued = true;
    return { ok: true };
  }

  /** The first id in a snapshot this build does not know (an item, a being, a carried thing), or null. */
  private unknownIds(s: RunSnapshot): string | null {
    // a retired practice (paused, #997) is still a known id: a saved copy restores inert
    for (const it of s.practices.items) { const id = typeof it === 'string' ? it : it.id; if (!this.runItemById.has(id) && !RETIRED_ITEM_BY_ID.has(id)) return `item ${id}`; }
    for (const q of s.things.pickups) {
      if (!PICKUP_TYPES.has(q.type)) return `pickup ${q.type}`;
      if (q.item !== null && !this.runItemById.has(q.item)) return `item ${q.item}`;
      if (q.carried !== null && !carriedFrom(q.carried)) return `carried ${JSON.stringify(q.carried)}`;
      if (!(q.heart in HEART_FX)) return `heart ${q.heart}`;
    }
    for (const c of [...s.player.hand, ...s.things.labs.flatMap(l => l.bulb)]) if (!carriedFrom(c)) return `carried ${JSON.stringify(c)}`;
    for (const l of s.player.layers) if (!isLayer(l.kind as HeartKind)) return `layer ${l.kind}`;
    for (const q of s.player.potions) if (!(q.potion in POTIONS)) return `potion ${q.potion}`;
    for (const e of s.projections.list) if (!beingDef(e.def)) return `being ${e.def}`;
    for (const id of s.story.lists.codex ?? []) if (!PRESENCE_BY_ID.has(id)) return `presence ${id}`;
    for (const id of s.story.lists.covenant ?? []) if (!(COVENANT_PIECES as readonly string[]).includes(id)) return `covenant ${id}`;
    for (const id of s.story.lists.secretGiven ?? []) if (id !== 'silk' && id !== 'shell') return `secret ${id}`;
    for (const kind of Object.keys(s.projections.allies)) if (!(ALLY_KINDS as readonly string[]).includes(kind)) return `ally ${kind}`;
    return null;
  }

  private restoreRooms(s: RunSnapshot) {
    const r = s.rooms;
    this.liftSpent = r.liftSpent ?? null;
    for (const f of r.rooms) {
      const st = this.roomState.get(f.id);
      if (st) { st.cleared = f.cleared; st.started = f.started; st.sealed = false; st.revisited = f.revisited; }
    }
    for (const c of r.challenges) this.challenges.set(c.room, { entries: c.entries, wave: 0, active: false, shut: false, done: c.done, queue: [], next: 0, wasInside: false });
    for (const q of r.bosses) {
      const room = this.floors.get(q.floor)?.rooms.find(x => x.type === 'boss');
      const boss = this.floors.get(q.floor)?.boss;
      const lift = q.lift ?? (treeFloor(q.floor) && q.defeated && !!boss && this.keeper.bossAllied(boss));
      if (room) this.bossRooms.set(q.floor, { room: room.id, lift, wake: 0, spawned: q.spawned, defeated: q.defeated, t: 0, open: q.open || (q.floor === FIRST_FLOOR && !this.startInputs.rootsOnboarding), warned: q.warned, dust: 0, asked: q.asked, rewarded: q.rewarded, ...(q.allyThisRun ? { allyThisRun: true } : {}) });
    }
    this.visited = new Set(r.visited);
    this.room = r.room;
    this.depth = this.groundBand = r.depth;
    this.maxDepth = r.maxDepth;
  }

  private openOuterChests(ids: readonly string[] = []) {
    const opened = new Set(ids);
    for (const live of this.chests) {
      const s = live.spec;
      if (!s.outerId || !opened.has(s.outerId)) continue;
      live.opened = true;
      // The saved terrain delta normally already cleared it. The keyed state also guards against an
      // opened formula chest reappearing, without deleting a block the player put there afterwards.
      if (this.dw.get(s.x, s.y, s.z) === MAT.chest) this.dw.set(s.x, s.y, s.z, AIR);
      this.chestViews.remove(live.view);
    }
  }

  private wakeCarried(s: RunSnapshot): ResumeResult {
    const deepest = Math.min(Math.max(s.rooms.maxDepth, FIRST_FLOOR), LAST_FLOOR), body = this.player.body;
    this.restorePractices({ ...s, practices: { ...s.practices, pools: { ...this.pools.exportState(), taken: s.practices.pools.taken } } });
    this.clearCollected(s);
    for (let k = FIRST_FLOOR + 1; k <= deepest + 1; k++) this.carve(k);
    const { flags, counters, lists, numbers } = s.story;
    this.restoreStory({ ...s, story: { flags, numbers, counters: { ...counters, rootsHearts: this.rootsHearts }, lists: { ...lists, rootsDrawn: [...this.rootsDrawn] } } });
    for (let k = FIRST_FLOOR + 1; k <= deepest; k++) this.activate(k);
    this.maxDepth = deepest;
    for (const q of [...s.rooms.bosses].sort((a, b) => a.floor - b.floor)) if (q.floor <= deepest) this.reopenWay(q);
    this.openOuterChests(s.things.openedOuterChests);
    this.restorePlayer({ ...s, player: { ...s.player, x: body.x, y: body.y, z: body.z, hp: this.player.hp, breath: 0 } });
    this.player.hp = s.player.hp > 0 ? Math.min(s.player.hp, this.maxHp) : this.maxHp;
    this.player.breath = this.stats.get('breath');
    this.nextAllyGiftSlot = s.projections.nextAllyGiftSlot ?? 0;
    for (const [kind, defs] of Object.entries(s.projections.allies)) for (const d of defs) this.allies.record(kind as AllyKind, d);
    this.restoreGardener(s.projections.byId.gardenGiven ?? []);
    this.restoreExtra(s.extra, [], old => old);
    if (this.homeMeetings.done.has('boundary')) this.openHomeDoor(this.homes().find(h => h.id === 'boundary'));
    for (const name of RUNTIME_STREAMS) this.rng.setStreamState(name, s.random[name]);
    this.runId = s.header.runId;
    this.playStart = this.time - s.header.playMs / 1000;
    this.story = NaN;
    this.stream();
    this.hud.setItems(this.inventory.items.map(i => i.def));
    this.waking = s.wake === 'card';
    if (wakesAtTree(this.rng.genVersion)) this.wakeAtTree(); else this.wakeInClouds();
    return { ok: true };
  }

  private get wakeGround() {
    return {
      firm: (x: number, y: number, z: number) => this.solid(x, y, z),
      open: (x: number, y: number, z: number) => !this.solid(x, y, z) && !elemDef(this.world.elemAt(x, y, z)),
    };
  }

  private wakeAt(view: TreeWakeView) {
    this.teleport(...view.at);
    this.player.yaw = view.yaw;
    this.player.pitch = view.pitch;
    this.stream();
  }

  private wakeAtTree() {
    if (!this.tree.isGrown(0)) this.growStory(0);
    const view = treeWakeView(this.tree, this.wakeGround);
    if (!view) throw new Error('No safe ground at the foot of the tree');
    this.wakeAt(view);
  }

  private wakeInCrown() {
    if (!this.tree.isGrown(CROWN_STORY)) this.growStory(CROWN_STORY);
    const view = crownWakeView(this.tree, this.wakeGround);
    if (!view) return;
    this.crownView = view;
    this.fromCrown = true;
    this.wakeAt(view);
    this.vigil.perch(view.at, view.yaw);
  }

  private wakeInClouds() {
    const body = this.player.body;
    const cloud = this.skyRealm().plans.floors.at(-1)!, view = cloudWakeView(cloud);
    this.gate.arrive({ to: 'sky', at: view.at, float: false });
    this.skyRealm().hush();
    this.player.yaw = Math.atan2(body.x - cloud.seat.x - 0.5, body.z - cloud.seat.z - 0.5);
    this.player.pitch = view.pitch;
  }

  private clearCollected(s: RunSnapshot) {
    const taken = new Set(s.practices.pools.taken);
    const collected = (id: string) => taken.has(id) || (this.inventory.has(id) && !this.isStackableId(id));
    for (const id of new Set([...taken, ...this.inventory.items.map(i => i.def.id)])) if (collected(id)) this.reofferRoots(id);
    for (const q of [...this.pickups.list]) {
      if (q.taken || !q.item) continue;
      const claimed = q.outerRewardId === JOURNEY_ANCHOR && s.story.flags.journeyTaken === true;
      if (claimed || collected(q.item.id)) this.pickups.take(q);
    }
  }

  private reopenWay(q: BossFlags) {
    const f = this.floors.get(q.floor), arena = f?.rooms.find(r => r.type === 'boss');
    if (!f || !arena) return;
    const open = q.open || !f.hole || (q.floor === FIRST_FLOOR && !this.startInputs.rootsOnboarding);
    this.bossRooms.set(q.floor, {
      room: arena.id, lift: q.lift, wake: 0, spawned: true, defeated: true, t: 0, open, warned: false, dust: 0, asked: false,
      rewarded: true, ...(q.allyThisRun ? { allyThisRun: true } : {}),
    });
    const room = this.roomState.get(arena.id);
    if (room) { room.cleared = true; room.started = true; }
    if (!open || !f.hole) return;
    if (f.boss === 'shadow' && f.silence) openShadowExit(this.dw, f.hole, arena, f.silence);
    else openHole(this.dw, f.hole);
  }

  private welcomeBack(ctx: string) {
    if (ctx !== 'play' || this.gate.busy || this.hud.bannerOpen) return;
    this.waking = false;
    const [name, lines]: [MessageKey, MessageKey[]] = wakesAtTree(this.rng.genVersion)
      ? ['wake.tree.name', ['wake.line.world', 'wake.tree.run', 'wake.tree.down']]
      : ['wake.name', ['wake.line.world', 'wake.line.run', 'wake.line.down']];
    this.hud.presenceCard(name, lines, undefined, 'wake.kicker', () => this.runSave?.woken(this.runId), true);
  }

  private restoreThings(s: RunSnapshot): Pickup[] {
    const t = s.things;
    const dungeonChests = this.chests.filter(c => !c.spec.outerId);
    t.chests.forEach((c, i) => {
      const live = dungeonChests[i];
      if (!live) return;
      live.opened = c.opened; live.refused = c.refused;
      // an opened chest has dispensed: its model leaves the scene, the opened block comes from the voxel log
      if (c.opened) this.chestViews.remove(live.view);
    });
    this.openOuterChests(t.openedOuterChests);
    t.doors.forEach((d, i) => {
      const live = this.doors.list[i];
      if (!live) return;
      if (d.broken) this.doors.break(live);
      else if (!d.locked && live.locked) this.doors.unlock(live);
    });
    // regenerated pickups the save still holds keep their objects (the Roots' spots and the gifts point at them); the
    // rest were taken; what play dropped is laid again
    const free = this.pickups.list.filter(q => !q.taken), used = new Set<Pickup>(), laid: Pickup[] = [];
    for (const sp of t.pickups) {
      const item = sp.item ? this.runItemById.get(sp.item) ?? null : null;
      const carried = sp.carried ? carriedFrom(sp.carried) ?? null : null;
      const same = free.filter(q => !used.has(q) && q.outerRewardId === sp.outerRewardId && q.type === sp.type && (q.item?.id ?? null) === sp.item && q.room === sp.room && q.heart === sp.heart
        && JSON.stringify(q.carried ? carriedPlain(q.carried) : null) === JSON.stringify(sp.carried));
      same.sort((a, b2) => Math.hypot(a.x - sp.x, a.y - sp.y, a.z - sp.z) - Math.hypot(b2.x - sp.x, b2.y - sp.y, b2.z - sp.z));
      const q = same[0] ?? this.pickups.add(sp.type as PickupType, sp.x, sp.y, sp.z, sp.room, item, 0, typeof carried === 'number' ? null : carried, sp.heart as HeartKind);
      if (sp.outerRewardId) q.outerRewardId = sp.outerRewardId;
      q.unexpectedSpent = sp.unexpectedSpent;
      q.hailed = sp.hailed;
      q.x = sp.x; q.y = sp.y; q.z = sp.z; q.vx = q.vy = q.vz = 0; q.flying = false;
      used.add(q);
      laid.push(q);
      // Preserve the saved pickup indices used by restoreExtra without reviving a retired practice.
      if (sp.item && !item) this.pickups.take(q);
    }
    for (const q of free) if (!used.has(q)) {
      // Older castle saves pre-date this fixed reward. Only its regenerated, stamped pickup may be
      // introduced; the explicit flag prevents respawning it if a player later loses the practice.
      if (q.outerRewardId === JOURNEY_ANCHOR && q.item?.id === JOURNEY_ID && !s.story.flags.journeyTaken &&
          !s.practices.items.some(i => (typeof i === 'string' ? i : i.id) === JOURNEY_ID)) continue;
      this.pickups.take(q);
    }
    this.branchGifts = this.branchGifts.map(anchor => laid.find(q =>
      q.type === 'item' && q.room === anchor.room && q.item &&
      (q.item.id === anchor.item?.id || BRANCH_SWAP_MOVEMENT.includes(q.item.id)) &&
      q.x === anchor.x && q.y === anchor.y && q.z === anchor.z) ?? anchor);
    this.setRespawn(t.respawn);
    for (const l of t.labs) { const lab = this.labs.get(l.at); if (lab) { lab.bulb = l.bulb.map(c => carriedFrom(c)!); lab.brews = l.brews; } }
    for (const k of t.kitchens) { const kit = this.kitchens.get(k.at); if (kit) kit.cooks = k.cooks; }
    return laid;
  }

  private restorePractices(s: RunSnapshot) {
    this.patience?.reset();
    this.inventory.restore(s.practices.items, true);
    this.inventory.restoreMemory(s.practices.memory);
    this.pools.importState(s.practices.pools);
    this.pools.reconcileHeld(this.inventory.items.map(i => i.def));
    this.syncWeapon();
  }

  private recoverLoadedPlayer(): boolean {
    const p = this.player, b = p.body;
    const fallback = [this.floors.get(this.depth)?.spawn, this.floors.get(FIRST_FLOOR)?.spawn]
      .flatMap(at => at ? [{ x: at[0], y: at[1], z: at[2] }] : []);
    for (let i = 0; i <= TREE_STORIES.length; i++) {
      const at = recoveredLoadPosition((x, y, z) => this.solid(x, y, z),
        (x, y, z) => !!elemDef(this.world.elemAt(x, y, z)), b, this.world.sy, fallback);
      if (!at) return false;
      if (at.x === b.x && at.y === b.y && at.z === b.z) return true;
      Object.assign(b, at, { vx: 0, vy: 0, vz: 0, onGround: true });
      this.groundBand = bandOf(at.y);
      this.depth = depthOf(at.y);
      this.stream();
    }
    return false;
  }

  private restorePlayer(s: RunSnapshot) {
    const p = this.player, q = s.player;
    p.spawnAt(q.x, q.y, q.z);
    p.body.onGround = true;
    p.yaw = q.yaw; p.pitch = q.pitch;
    p.layers = q.layers.map(l => ({ kind: l.kind as LayerKind, hp: l.hp }));
    p.starT = q.starT;
    p.blood = q.blood ? { t: q.blood.t } : null;
    p.keys = q.keys; p.bombs = q.bombs;
    this.countersEpoch++;
    p.hand = q.hand.map(c => carriedFrom(c)!);
    p.restoreHandCharges(q.handCharges);
    p.activeSlot = q.activeSlot;
    this.polarity = q.polarity;
    this.hud.setPolarity(this.polarity);
    this.setBerserk(q.berserk, true);
    this.setBerserkLevel(q.berserk ? berserkLevel(p.layers, true) : 0);
    this.statuses = new Map(q.statuses.filter(([id]) => id !== PHASE_STATUS));
    this.affirmationNextAt = this.time + (q.affirmationCooldownMs ?? 0) / 1000;
    this.potions.clear();
    for (const a of q.potions) {
      const f: Flask = { potion: a.potion as PotionId };
      if (a.echo !== undefined) f.echo = a.echo;
      this.potions.drink(f);
      const live = this.potions.active.find(x => x.potion === a.potion);
      if (live) { live.seconds = a.seconds !== undefined ? Math.max(0, a.seconds) : legacyPotionSeconds(live.potion, a.rooms); live.totalSeconds = Math.max(0.001, live.seconds, a.totalSeconds ?? live.seconds); live.locks = a.locks; }
    }
    // health last: the practices and potions above set its maximum
    p.hp = q.hp;
    p.breath = q.breath;
  }

  private restoreStory(s: RunSnapshot) {
    const { flags: f, counters: c, lists: l, numbers: n } = s.story;
    this.cloudWins=(l.cloudWins??[]).slice();this.cloudGifts=(l.cloudGifts??[]).slice();
    this.dimensionGiven = f.dimensionGiven ?? false;
    this.heardLesson = f.heardLesson ?? false; this.elderGiven = f.elderGiven ?? false; this.threadDropped = f.threadDropped ?? false;
    this.menderCame = f.menderCame ?? false; this.silenceSeen = f.silenceSeen ?? false; this.leavesSeen = f.leavesSeen ?? false;
    this.secretRevealed = f.secretRevealed ?? false; this.starMapSeen = f.starMapSeen ?? false; this.wormKnifeLaid = f.wormKnifeLaid ?? false;
    this.rootsLapUnlocked = f.rootsLapUnlocked ?? false;
    this.rootsPracticeCollected = f.rootsPracticeCollected ?? false;
    this.journeyTaken = f.journeyTaken ?? false;
    this.fromCrown = f.fromCrown ?? false;
    this.peaceful = f.peaceful ?? false;
    // Older runs predate this flag; the unique practice proves that it was already found.
    this.marinePeace = f.marinePeace ?? this.inventory.has(FREEDIVING_ID);
    this.marineAllies = new Set((l.marineAllies ?? []).filter(validMarineSlot));
    this.branchesAll = f.branchesAll ?? false; this.missileHinted = f.missileHinted ?? false;
    if (f.guilt && !this.guilt) {
      this.guilt = true;
      for (const stat of ['damage', 'moveSpeed', 'jump'] as const) this.stats.add({ stat, layer: 'mul', value: GUILT_FACTOR, source: GUILT_SOURCE });
    }
    if (f.stoneGone) { this.stoneGone = true; this.pageStone.hide(); }
    this.spirit = c.spirit ?? this.spirit; this.captures = c.captures ?? 0; this.elderEncounters = c.elderEncounters ?? 0;
    this.rootsHearts = c.rootsHearts ?? 0;
    for (let i = this.builds.mark(); i < (c.builds ?? 0); i++) this.builds.record();
    this.gone = new Set(l.gone); this.departed = new Set(l.departed);
    this.codex = (l.codex ?? []) as PresenceId[];
    this.showCodex();
    this.covenant = (l.covenant ?? []) as Covenant;
    this.secretGiven = new Set((l.secretGiven ?? []) as SecretPiece[]);
    this.rootsDrawn = new Set(l.rootsDrawn ?? []);
    this.heardThisRun = [...(l.heardThisRun ?? [])];
    const ep = l.elderProgress ?? [];
    this.elderProgress = ep.length === 2 && Number.isFinite(Number(ep[1])) ? { page: ep[0], block: Number(ep[1]) } : null;
    this.photoSpent = new Set(n.photoSpent ?? []);
    this.starMarks = { charted: new Set(n.charted ?? []) };
    if (this.secretRevealed) {
      const secret = [...this.floors.values()].find(f => f.secret)?.secret;
      if (secret) this.markSecret(secret);
    }
    this.hud.setCharted(this.starMarks.charted);
  }

  /** The beings of the activated floors: each regenerated one the save still holds keeps its actor id (and what is keyed
   *  by it, as the Boundary's ring); the save's state is laid over it. A regenerated one the save lacks was released; a
   *  saved one with no match (an ally that followed, a mended one) is spawned again under a new id. */
  private restoreProjections(s: RunSnapshot): Map<number, number> {
    const free = this.enemies.list.filter(e => e.alive && this.rooms.has(e.room)), used = new Set<Enemy>();
    const remap = new Map<number, number>();
    this.nextAllyGiftSlot = s.projections.nextAllyGiftSlot ?? 0;
    for (const q of s.projections.list) {
      let e = free.find(x => !used.has(x) && x.def === q.def && x.room === q.room);
      if (!e) {
        const def = beingDef(q.def)!;
        const stats = q.tier === 'black' ? { speed: def.speed, contactDamage: def.contactDamage } : tierStats(def, q.tier as Tier, q.maxHp);
        e = this.enemies.spawn(def, this.actors.newId(), q.room, q.x, q.y, q.z, q.maxHp, stats.speed, stats.contactDamage, new Set(), q.tier as Tier);
        this.actors.add(e);
      }
      used.add(e);
      remap.set(q.id, e.id);
      Object.assign(e.body, { x: q.x, y: q.y, z: q.z, vx: 0, vy: 0, vz: 0 });
      e.faction = q.faction as Faction; e.spawning = 0;
      e.maxHp = q.maxHp; e.hp = q.hp; e.tags = new Set(q.tags); e.joined = q.joined;
      if (q.allyGifts && this.canGiveAllyGifts(e)) e.allyGifts = copyAllyGiftMemory(q.allyGifts);
      else if (e.faction === 'self' && this.canGiveAllyGifts(e)) {
        e.allyGifts = newAllyGiftMemory(this.nextAllyGiftSlot++, Math.max(0, Math.round(s.header.playMs)));
      }
      if (q.yaw !== 0 || e.face !== undefined) e.face = q.yaw;
      // Older saves can contain projections that grew while allied, even if they later relapsed.
      const scale = e.spec.kind === 'boss' || (e.spec.kind ?? 'projection') === 'projection' ? 1 : q.scale;
      if (e.scale !== scale) setScale(e, scale);
    }
    for (const e of free) if (!used.has(e)) { this.enemies.dissolve(e); this.actors.remove(e.id); }
    const id = (old: number) => remap.get(old) ?? old;
    this.spawnSeq = new Map(s.projections.spawnSeq);
    this.projectionTier = new Map(s.projections.projectionTier.map(([k, v]) => [id(k), v as Tier]));
    const by = s.projections.byId;
    this.presenceReplies = new Map((by.presenceReplies ?? []).map(([k, v]) => [id(k), v[0] ?? 0]));
    this.gardenGiven = new Map((by.gardenGiven ?? []).map(([k, v]) => [id(k), [...v]]));
    this.childBuilds = new Map((by.childBuilds ?? []).map(([k, v]) => [id(k), v[0] ?? 0]));
    for (const [kind, defs] of Object.entries(s.projections.allies)) for (const d of defs) this.allies.record(kind as AllyKind, d);
    return remap;
  }

  /** Carves floor k into the world (one floor ahead of the player), from the run's plan. */
  private carve(k: number) {
    if (k > LAST_FLOOR || this.floors.has(k)) return;
    if (this.sandbox) return;
    // the boss is drawn first: its room is large unless it asks for a small one (issue #131)
    const boss = bossFor(k, this.rng.fork('floor', k, 'boss'), this.bossUsed);
    const f = carveFloor(this.dw, this.rng, k, this.dungeon.plans[k], {
      templates: ROOM_TEMPLATES,
      pedestalItem: room => {
        const id = this.pools.reservedFor(String(room));
        return id && this.runItemById.has(id) ? id : null;
      },
      enemies: ENEMY_BUDGET,
      bossSmallRoom: !!(boss && BOSS_BY_ID.get(boss)?.smallRoom),
      // the Roots' layout, read once at run start (EASY-LAYOUT §7); only floor 0 reads it
      easyRoots: k === FIRST_FLOOR && (this.roots?.easyRoots ?? false),
      clearRootsDressing: k === FIRST_FLOOR,
      // the depth the last run faded on, read at run start from the save (ECHO.md); undefined when no Echo waits
      echoFloor: this.resumeInputs ? this.resumeInputs.echoFloor ?? undefined : this.keeper.fade,
      // the Roots' mastery level, read once at run start (REWARDS §4-§6); only floor 0 reads it
      mastery: this.runMastery,
      rootsCurve: rootsCurveOf(this.startInputs.rootsCurve),
      rootsExitAltarBehind: this.startInputs.rootsExitAltarBehind,
      rootsHome: this.startInputs.rootsHome,
      // the global difficulty (#352): more projections in each room above level 0, on the room's own roster fork
      difficulty: this.runDifficulty,
    });
    f.boss = boss;
    if (f.boss) this.bossUsed.add(f.boss);
    this.addFloor(f);
  }

  private chalkState(): ChalkState { return { polarity: this.polarity, carrying: this.player.hand.length > 0 }; }

  private openRootsHole(hole: NonNullable<FloorResult['hole']>) {
    openHole(this.dw, hole);
    this.home?.rebuild('roots-door');
  }

  dressHome(level?: HomeLevel) {
    this.homeForced = level;
    this.updateHome(true);
  }

  private homeLevel(key: RoomKey): HomeLevel {
    if (this.homeForced) return this.homeForced;
    return this.roots?.variant === 'teaching' && this.startInputs.rootsHome === true && !this.roots.book.lessonDone(key) ? 'first' : 'full';
  }

  private allyHere() {
    const r = this.rooms.get(this.room), f = r && this.floors.get(r.floor);
    const boss = r?.type === 'boss' && r.floor > FIRST_FLOOR && !this.sandbox && this.bossRooms.get(r.floor)?.defeated ? f?.boss : undefined;
    const ally = boss ? this.enemies.list.find(e => e.alive && e.def === boss && e.faction === 'self' && this.rooms.get(e.room)?.floor === r!.floor) : undefined;
    return ally && { r: r!, f: f!, ally };
  }

  private get lastHomeOver(): boolean {
    return (this.egoQueued || this.egoPreparing) && ((this.allyHome?.stood ?? 0) >= LAST_HOME_SECONDS || this.lastHome >= LAST_HOME_LIMIT);
  }

  private get lastHomeHolds(): boolean {
    return !!this.allyHere() && !(this.lastHomeOver && !this.allyHome?.state?.share);
  }

  private updateAllyHome(dt: number) {
    const here = this.allyHere();
    this.lastHome = here && (this.egoQueued || this.egoPreparing) ? this.lastHome + dt : 0;
    if (!here || this.lastHomeOver) { this.allyHome?.update(dt, null); return; }
    const { r, f, ally } = here;
    this.allyHome ??= new AllyHome(this.dungeonRoot, this.dw, this.roomLight, this.dressing, {
      prepare: async o => { await this.renderer.compileAsync(o, this.camera, this.scene); },
      still: prefersReducedMotion,
      opened: () => {
        sfx.mend();
        const room = this.allyHere()?.r;
        this.homeLava = room ? lavaPools(this.dw, room, (px, pz) => inRoomSpace(room, px, pz)) : [];
      },
    });
    const hole = f.hole, { x, y, z } = ally.body;
    this.allyHome.update(dt, { room: r, boss: ally.def, hx: r.hx, hz: r.hz, doors: r.doors, from: { x, y, z }, keep: (cx, cz) => !!hole && holeContains(hole, cx, cz) });
    this.calmHomeLava();
  }

  private calmHomeLava() {
    if (!this.homeLava.length) return;
    this.homeLava = this.homeLava.filter(pool => {
      const met = pool.find(([x, y, z]) => this.allyHome!.reached(x + 0.5, y + 0.5, z + 0.5));
      if (!met) return true;
      for (const [x, y, z] of poolToWater(this.dw, pool)) this.elements.wakeAround(x, y, z);
      this.elementFx('steam', met[0], met[1], met[2]);
      return false;
    });
  }

  private updateHome(now = false) {
    const home = this.home, rooms = this.floors.get(FIRST_FLOOR)?.rooms;
    if (!home || !rooms) return;
    for (const r of rooms) {
      const key = roomKeyOf(r), level = this.homeLevel(key), lesson = level === 'first';
      if ((lesson || chalkLasts(key)) && !this.chalk?.has(key)) {
        this.chalk ??= new ChalkTutorial(this.dungeonRoot, this.dw);
        this.chalk.addRoom(key, r, this.chalkState(), lesson);
      }
      if (home.levelOf(key) === level) continue;
      if (!now && this.roots && !this.roots.book.unseen(key)) continue;
      home.setLevel(key, level);
      this.chalk?.setRoom(key, lesson, this.chalkState());
      if (!now) return;
    }
  }

  private guideLap(r: RoomInfo) {
    const chalk = this.chalk, ring = this.roots?.book.layout.ring, floor = this.floors.get(FIRST_FLOOR);
    if (!chalk || !ring || !floor || r.floor !== FIRST_FLOOR) return;
    const key = roomKeyOf(r), at = ring.indexOf(key), n = ring.length;
    if (at < 0) return;
    chalk.enter(key, ring);
    chalk.update(1, this.chalkState());
    for (const near of floor.rooms) if ([key, ring[(at + 1) % n], ring[(at + n - 1) % n]].includes(roomKeyOf(near))) this.leaveBlocks(roomKeyOf(near), near);
  }

  private leaveBlocks(key: RoomKey, r: RoomInfo) {
    const chalk = this.chalk!, d = this.debris;
    let need = chalk.openSquares(key) - this.player.hand.length;
    const loose: { x: number; z: number }[] = [];
    for (let i = 0; i < d.max; i++) {
      const x = d.pos[i * 3], y = d.pos[i * 3 + 1], z = d.pos[i * 3 + 2];
      if (d.isAlive(i) && x >= r.x0 && x < r.x0 + r.w && z >= r.z0 && z < r.z0 + r.d && y >= r.y0 - 3 && y < r.y0 + r.height) loose.push({ x, z });
    }
    need -= loose.length;
    for (const spare of spareBlocks(key, chalk.wayOf(key))) {
      if (need <= 0) return;
      const x = r.x0 + spare.x, z = r.z0 + spare.z;
      if (loose.some(c => Math.hypot(c.x - x, c.z - z) < 1)) continue;
      d.spawn(MAT.dirt, x, r.y0 + 0.3, z);
      need--;
    }
  }

  /** Registers a carved floor: its rooms and their combat state. */
  private addFloor(f: FloorResult) {
    this.floors.set(f.floor, f);
    const wallPanels = new Map<number, Mount[]>();
    if (f.floor === FIRST_FLOOR && this.roots) {
      for (const r of f.rooms) {
        const key = roomKeyOf(r);
        const corner = [r.hx, r.y0, r.hz] as const;
        const mounts = [
          panelMount(key, 'north', ...corner, this.roots.variant),
          panelMount(key, 'south', ...corner, this.roots.variant),
        ];
        if (key === this.roots.start) mounts.push(photoBoardMount(...corner), pageStoneMount(...corner), chakraWallMount(...corner));
        if (r.type === 'boss' && masteryStoneShown(this.runMastery)) mounts.push(masteryStoneMount(...corner, this.runMastery));
        wallPanels.set(r.id, mounts);
      }
    }
    this.dressing?.addFloor(f.floor, f.rooms, this.dw, wallPanels, f.doors);
    this.chunks.weather(f.rooms.filter(r => r.template === 'central-temple').map(r => ({ x0: r.x0 - 1, y0: r.y0 - 4, z0: r.z0 - 1, x1: r.x0 + r.w + 1, y1: r.y0 + r.height + 1, z1: r.z0 + r.d + 1 })));
    if (f.floor === FIRST_FLOOR && this.roots) {
      if (this.roomLight) this.roomLight.rootsMood = HOME_MOOD;
      this.home = new HomeDressing(this.dungeonRoot, this.roomLight);
      for (const r of f.rooms) this.home.addRoom(roomKeyOf(r), r, this.dw, wallPanels.get(r.id) ?? [], chalkKeepouts(roomKeyOf(r)), this.homeLevel(roomKeyOf(r)), f.kitchen?.room === r.id);
      this.updateHome(true);
    }
    if (f.secret) this.showPortal(f.secret);
    if (f.laboratory) {
      const { x, y, z } = f.laboratory, lab = newAlembic();
      this.labs.set(this.world.idx(x, y, z), lab);
      this.alembicViews.add(x, y, z);
    }
    if (f.kitchen) {
      const { x, y, z } = f.kitchen;
      this.kitchens.set(this.world.idx(x, y, z), newKitchen());
      this.kitchenViews.add(x, y, z, f.kitchen.facing);
    }
    // the extra station of generation 61 and later (issue #853): registered like the guaranteed one of its type
    if (f.extra) {
      const { kind, x, y, z } = f.extra;
      if (kind === 'laboratory') { this.labs.set(this.world.idx(x, y, z), newAlembic()); this.alembicViews.add(x, y, z); }
      else { this.kitchens.set(this.world.idx(x, y, z), newKitchen()); this.kitchenViews.add(x, y, z); }
    }
    // template elements (pools, braziers) are stable sources, but a decor crate may sit next to a flame
    for (const r of f.rooms) this.elements.wakeBox(r.x0 - 1, r.y0 - 3, r.z0 - 1, r.x0 + r.w, r.y0 + r.height, r.z0 + r.d);
    for (const r of f.rooms) {
      this.rooms.set(r.id, r);
      this.roomState.set(r.id, {
        cleared: !r.enemies.length, started: false, sealed: false, shut: false,
        waves: splitWaves(r.enemies), wave: -1, queue: [], next: 0, breath: 0, armed: false, waveT: 0,
      });
    }
  }

  /**
   * The Roots' walls of this run: each room's box for the out-of-sight guard, the mounts of the run's layout, the page
   * stone and the shown page's panels. The start fade waits for the shown page's pictures (PANELS §8).
   */
  private hangRoots(keeper: RootsKeeper) {
    const floor = this.floors.get(FIRST_FLOOR);
    if (!floor) return;
    this.rootsBoxes.clear();
    for (const r of floor.rooms) {
      const key = roomKeyOf(r);
      this.tablets.mountRoom(key, r.hx, r.y0, r.hz, keeper.variant);
      this.rootsBoxes.set(key, new THREE.Box3(
        new THREE.Vector3(r.x0 - 1, r.y0 - 1, r.z0 - 1),
        new THREE.Vector3(r.x0 + r.w + 1, r.y0 + r.height + 1, r.z0 + r.d + 1),
      ));
      if (key === keeper.start) {
        this.chakraWall.place(r.hx, r.y0, r.hz);
        this.chakraBlocks = chakraWallBlocks(r.hx, r.y0, r.hz);
        this.showChakraWall();
      }
      if (key === keeper.start) {
        this.photoBoard.mount(r.hx, r.y0, r.hz);
        this.photoBoard.show(this.album.cache);
        this.photoBlocks = photoBoardBlocks(r.hx, r.y0, r.hz);
        this.photoMount = photoBoardMount(r.hx, r.y0, r.hz);
        this.pageStone.mount(r.hx, r.y0, r.hz);
        // the wall block behind the stone: the stone is its face (pageStoneMount sits 0.015 in front of z0)
        this.stoneBlock = [r.hx + 6, r.y0 + 2, r.hz - 1];
      }
      if (r.type === 'boss' && masteryStoneShown(this.runMastery)) {
        this.masteryStone.mount(r.hx, r.y0, r.hz, this.runMastery);
        this.masteryBlocks = masteryStoneBlocks(r.hx, r.y0, r.hz, this.runMastery);
      }
    }
    const token = ++this.wallsToken;
    this.wallsLoading = true;
    void keeper.preload().then(() => { if (token === this.wallsToken) this.wallsLoading = false; });
    keeper.update(this.walls);
  }

  /** Each frame: the view frustum for the out-of-sight guard, the rooms' panels and the stone where the book turns them. */
  private updateRoots() {
    const keeper = this.roots;
    if (!keeper) return;
    this.camera.updateMatrixWorld();
    this.frustumM.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.frustumM);
    keeper.update(this.walls);
    this.updateHome();
    const b = this.stoneBlock;
    if (b && !this.stoneGone && !this.solid(b[0], b[1], b[2])) {
      this.stoneGone = true;
      this.pageStone.hide();
    }
    if (this.chakraBlocks.some(([x, y, z]) => !this.solid(x, y, z))) {
      this.chakraBlocks = [];
      this.chakraWall.hide();
    }
    if (this.masteryBlocks.some(([x, y, z]) => !this.solid(x, y, z))) {
      this.masteryBlocks = [];
      this.masteryStone.hide();
    }
    if (this.photoBlocks.some(([x, y, z]) => !this.solid(x, y, z))) {
      this.photoBlocks = [];
      this.photoMount = null;
      this.photoBoard.hide();
    }
  }

  private rootsInView(room: string): boolean {
    const box = this.rootsBoxes.get(room);
    return box !== undefined && this.frustum.intersectsBox(box);
  }

  private setStone(page: number | null) {
    if (this.stoneGone) return;
    if (page === null) this.pageStone.hide();
    else this.pageStone.show(page, 'book');
  }

  /**
   * A run ends (death, R, a new run, a new seed; PAGES §1): the Roots' page advances at most once per run. When it does,
   * the record is saved at once (roots-keeper.ts) and `pageReached` is emitted on the bus, where the achievement keeper
   * tracks it (achievement-keeper.ts). A run that started on the debug page advances nothing.
   */
  private endRoots() {
    const book = this.roots;
    if (!book) return;
    const before = book.current;
    const wasUnlocked = before <= this.meta.roots.page;
    const confirmedLast = book.canConfirmLastPage;
    const page = book.endRun();
    if (page !== undefined) {
      if (wasUnlocked && page === before + 1 && bookSectionAtLastPage(page) === 'tutorial') {
        this.bus.emit('bookSectionReached', { section: 'tutorial' });
      }
      this.bus.emit('pageReached', { page, final: wasUnlocked && book.book.atBookEnd });
    }
    else if (confirmedLast) this.bus.emit('pageReached', { page: book.current, final: true });
  }

  /**
   * Debug (the console's S.roots): the page the next run starts on, in memory, or null to read the save again. It is an
   * override, not the save: the record is never changed, and a run started on it advances nothing (roots-keeper.ts).
   */
  setRootsPage(page: number | null) {
    this.markDebugCommand();
    this.debugRootsPage = debugRootsPage(page);
  }

  /**
   * Debug (the console's S.meta.reset, SAVE §4): forgets the Roots' progress in the save and in this tab. The run under way
   * advances nothing when it ends. Returns false, and changes nothing, in the sandbox and on a newer build's record.
   */
  forgetRoots(): boolean {
    if (!this.keeper.reset()) return false;
    this.roots?.forget();
    this.inventory.rebuild();
    this.showCompletion();
    return true;
  }

  /** Debug (the console's S.mastery): the mastery level the next runs start with, in memory only; the save is not written. Returns it. */
  setMastery(level: number): number {
    this.markDebugCommand();
    this.debugMastery = clampLevel(level);
    return this.debugMastery;
  }

  /** The Roots' mastery level the current run was carved with (REWARDS §6). */
  get rootsMastery(): number { return this.runMastery; }

  /** The global difficulty the current run plays at (#352): 1 at level 0, 2 at level 100. */
  get difficulty(): number { return this.runDifficulty; }

  /** The achievements listen to the events of their catalogue on this run's bus (ACHIEVEMENTS §2). */
  private listenAchievements() {
    const source = 'achievements';
    this.bus.on('bossOvercome', { priority: 300, source, fn: p => this.achieved('bossOvercome', p) });
    this.bus.on('deityWon', { priority: 300, source, fn: p => this.achieved('deityWon', p) });
    this.bus.on('meditationComplete', { priority: 300, source, fn: p => this.achieved('meditationComplete', p) });
    this.bus.on('meditationAnother', { priority: 300, source, fn: p => this.achieved('meditationAnother', p) });
    this.bus.on('brew', { priority: 300, source, fn: p => this.achieved('brew', p) });
    this.bus.on('cook', { priority: 300, source, fn: p => this.achieved('cook', p) });
    this.bus.on('bookSectionReached', { priority: 300, source, fn: p => this.achieved('bookSectionReached', p) });
    this.bus.on('pageReached', { priority: 300, source, fn: p => this.achieved('pageReached', p) });
    this.bus.on('playerDied', { priority: 300, source, fn: p => this.achieved('playerDied', p) });
    this.bus.on('surfaceEnter', { priority: 300, source, fn: p => this.achieved('surfaceEnter', p) });
    this.bus.on('hellEntered', { priority: 300, source, fn: p => this.achieved('hellEntered', p) });
    this.bus.on('blockPlaced', { priority: 300, source, fn: p => this.achieved('blockPlaced', p) });
    this.bus.on('blockPlaced', { priority: 300, source, fn: () => {
      this.builds.record();
      const child = this.homeResidents?.living.find(e => e.def === 'child'), p = this.player.body;
      if (child && Math.hypot(child.body.x - p.x, child.body.z - p.z) <= HOME_BUILD_REACH) this.homeMeetings.build();
    } });
    this.bus.on('fire', { priority: 300, source, fn: () => { if (this.polarity === 'negative') this.homeMeetings.disturb(); } });
    this.bus.on('strike', { priority: 300, source, fn: () => { if (this.polarity === 'negative') this.homeMeetings.disturb(); } });
    this.bus.on('bookBack', { priority: 300, source, fn: p => this.achieved('bookBack', p) });
    this.bus.on('outerPracticeCollected', { priority: 300, source, fn: p => this.achieved('outerPracticeCollected', p) });
    this.bus.on('secretRoomEntered', { priority: 300, source, fn: p => this.achieved('secretRoomEntered', p) });
    this.bus.on('secretBreathingAcquired', { priority: 300, source, fn: p => this.achieved('secretBreathingAcquired', p) });
    this.bus.on('journeyCloudGlide', { priority: 300, source, fn: p => this.achieved('journeyCloudGlide', p) });
    this.bus.on('bedrockTouch', { priority: 300, source, fn: p => this.achieved('bedrockTouch', p) });
    this.bus.on('treeStory', { priority: 300, source, fn: p => this.achieved('treeStory', p) });
    this.bus.on('completionPart', { priority: 300, source, fn: p => this.achieved('completionPart', p) });
    this.bus.on('projectionConverted', { priority: 310, source: 'companion', fn: p => {
      if (this.sandbox || !this.keeper.live || !this.below) return;
      const def = ENEMY_BY_ID.get(p.def);
      if (!def || p.boss || (def.kind ?? 'projection') !== 'projection') return;
      this.bus.defer(() => this.welcomeCompanion('friendship'));
    } });
    this.bus.on('synergyOn', { priority: 300, source, fn: p => {
      if (CHAKRAS.some(c => chakraSynergyId(c) === p.synergy)) this.hud.noteChakraUnlocked();
      this.achieved('synergyOn', p);
    } });
    this.bus.on('presenceMet', { priority: 300, source, fn: p => this.achieved('presenceMet', p) });
    this.bus.on('branchPracticesAll', { priority: 300, source, fn: p => this.achieved('branchPracticesAll', p) });
    this.bus.on('illumination', { priority: 300, source, fn: p => this.achieved('illumination', p) });
    this.bus.on('wormDismount', { priority: 300, source, fn: p => this.achieved('wormDismount', p) });
    this.bus.on('wormKilled', { priority: 300, source, fn: p => this.achieved('wormKilled', p) });
    this.bus.on('treeReconciled', { priority: 300, source, fn: p => this.achieved('treeReconciled', p) });
    this.bus.on('photoPanelFull', { priority: 300, source, fn: p => this.achieved('photoPanelFull', p) });
    this.bus.on('intentHit', { priority: 300, source, fn: p => this.wallIntention(p) });
    // the run's friends (ally-tally.ts): every change to the player's side, from the conversion events that exist
    this.bus.on('factionChange', { priority: 300, source: 'allies', fn: p => {
      const kind = allyKindOf(p, (ENEMY_BY_ID.get(p.def) ?? CREATURE_BY_ID.get(p.def))?.kind);
      if (kind) this.allies.record(kind, p.def);
    } });
    this.bus.on('meditationComplete', { priority: 300, source: 'allies', fn: p => { if (!this.heardThisRun.includes(p.meditation)) this.heardThisRun.push(p.meditation); } });
    this.bus.on('chakrasAll', { priority: 300, source, fn: p => this.achieved('chakrasAll', p) });
    this.bus.on('bossCurrentAscent', { priority: 300, source, fn: p => this.achieved('bossCurrentAscent', p) });
    // the first-time records of the completion percentage (COMPLETION.md): each kept once, shown on the pause card and the death screen
    const first = 'completion';
    this.bus.on('floorEnter', { priority: 300, source: first, fn: p => this.firstTime('floors', String(p.depth)) });
    this.bus.on('itemGained', { priority: 300, source: first, fn: p => this.firstTime('practices', p.id) });
    // the Mender's Thread is the Covenant's Thread once the Thread the Mender dropped is picked up (thread.ts)
    this.bus.on('itemGained', { priority: 300, source: 'covenant', fn: p => { if (gainKeepsThread(p.id, this.threadDropped)) this.keepCovenantPiece('mender'); } });
    this.bus.on('brew', { priority: 300, source: first, fn: p => this.firstTime('recipes', p.potion) });
    this.bus.on('cook', { priority: 300, source: first, fn: p => this.firstTime('recipes', p.meal) });
    this.bus.on('treeStory', { priority: 300, source: first, fn: p => this.firstTime('floors', `tree.${p.story}`) });
    // the Sun is a floor of the percentage: the run reaches it with the ending of illumination (COMPLETION §2, issue #361)
    this.bus.on('illumination', { priority: 300, source: first, fn: () => this.firstTime('floors', SUN_FLOOR) });
    this.listenEgoJournal();
  }

  private readonly achievementPlaces = new Map<string, AchievementPlace>();

  private achievementPlace(): AchievementPlace {
    const underground = this.realm === 'dungeon' && (this.world === this.egoWorld || bandOf(this.player.body.y) !== SURFACE);
    return underground ? 'roots' : 'surface';
  }

  /** One event to the tracker: an unlock is saved at once and queued as its card (achievement-keeper.ts). */
  private achieved(event: string, payload: object) {
    const fresh = this.keeper.track(event, { ...payload } as Payload, Date.now());
    if (fresh.length) { const place = this.achievementPlace(); for (const n of fresh) this.achievementPlaces.set(n.id, place); }
    // Every Way Out opens the vegan book for good (issue #379): the practice is kept as discovered, like a first time
    if (fresh.some(n => n.id === NOURISHMENT_ACHIEVEMENT)) this.firstTime('practices', NOURISHMENT_ITEM);
    if(this.journalAuthentic())for(const n of fresh)this.egoJournal.achievement(n.id);
    const openedChakras = chakrasUnlockedIn(fresh.map(n => n.id));
    this.rite.add(openedChakras);
    if (openedChakras.length) this.runSave?.request();
    this.showCompletion();
    this.showChakraWall();
  }

  /** The same unlocks reveal the chakra-wall artwork and keep the original powers in later runs. */
  get discoveredChakras() {
    return chakrasRevealed(id => this.keeper.live && this.keeper.unlocked(id));
  }

  private hasProfileChakraPower(synergyId: string): boolean {
    if (!this.keeper.live || this.isolatedEgoTest) return false;
    const c = CHAKRAS.find(chakra => chakraSynergyId(chakra) === synergyId);
    return c !== undefined && this.keeper.unlocked(chakraAchievementId(c));
  }

  private showChakraWall() {
    const hidden = this.rite.unshown(), now = this.rite.chakra, k = this.rite.drawn();
    const open = new Set([...chakrasRevealed(id => this.keeper.unlocked(id))].filter(c => !hidden.has(c) && c !== now));
    const drawing = now && !hidden.has(now) ? { chakra: now, k } : undefined;
    if (drawing && k >= 1) open.add(drawing.chakra);
    this.chakraWall?.show(chakraNames(), open, drawing && k < 1 ? drawing : undefined);
  }

  private startRoom() {
    return this.floors.get(FIRST_FLOOR)?.rooms.find(r => r.type === 'start') ?? null;
  }

  private riteMayBegin(ctx: string): boolean {
    if (ctx !== 'play' || this.rite.active || !this.rite.waiting || !this.keeper.live || !this.below) return false;
    // The frame's input context predates Tab/Escape and touch actions. Check current overlays before taking control.
    if (this.paused || !this.worldRuns() || this.hud.bannerOpen || this.gate.busy || this.restartT > 0 || this.revealT >= 0) return false;
    return !this.player.dead && !this.kairos.stopped && !this.photo && this.startRoom() !== null;
  }

  private beginRite(ctx: string) {
    if (!this.riteMayBegin(ctx)) return;
    const start = this.startRoom()!;
    const drop = this.rite.last && this.keeper.unlocked(CHAKRAS_ALL_ACHIEVEMENT) && !this.serpent && !this.inventory.has(KUNDALINI_ITEM);
    const cues = this.rite.begin({ far: this.room !== start.id, wall: this.chakraWall.standing, drop });
    document.body.classList.add('chakra-rite');
    sfx3.chakraOpen(CHAKRAS.indexOf(this.rite.chakra!));
    this.riteDrawn = -1;
    this.riteCues(cues);
    this.showChakraWall();
  }

  private riteFrame(dt: number) {
    const cues = this.rite.advance(dt, { ready: !this.chunks.busy, cardOpen: this.hud.bannerOpen });
    if (this.rite.step === 'draw') {
      const k = this.rite.drawn();
      if (k - this.riteDrawn >= 0.04) { this.riteDrawn = k; this.showChakraWall(); }
    }
    if (this.rite.dropping) this.fallSerpent(dt);
    this.riteCues(cues);
  }

  private riteCues(cues: readonly CeremonyCue[]) {
    const c = this.rite.chakra;
    for (const cue of cues) {
      switch (cue) {
        case 'fadeOut': this.hud.fadeOut(CEREMONY.fade); break;
        case 'atMap': this.chunks.setLoadedRange(this.storyRange(FIRST_FLOOR + 1)[0], this.storyRange(FIRST_FLOOR - 1)[1]); break;
        case 'fadeIn': this.hud.fadeIn(); break;
        case 'draw': if (c) sfx3.chakraLine(CHAKRAS.indexOf(c)); this.showChakraWall(); break;
        case 'card': if (c) this.hud.presenceCard(`chakra.${c}`, [() => chakraEffect(c), 'chakra.rite.permanent'], undefined, 'chakra.rite.kicker'); this.showChakraWall(); break;
        case 'drop': this.dropSerpent(); break;
        case 'atPlayer': this.story = NaN; break;
        case 'end': this.endRite(); break;
      }
    }
  }

  private endRite() {
    document.body.classList.remove('chakra-rite');
    this.runSave?.request();
    this.input.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm');
    this.showChakraWall();
  }

  private abortRite() {
    if (!this.rite.active) return;
    const far = this.rite.far;
    this.rite.abort();
    document.body.classList.remove('chakra-rite');
    if (far) { this.story = NaN; this.hud.fadeIn(); }
  }

  private ritePose(): Pose | null {
    if (this.vigil?.view) return this.vigil?.view;
    if (this.dream) return this.dreamPose();
    const start = this.startRoom();
    if (!this.rite.active || !start) return null;
    const p = this.player, e = p.eye;
    return this.rite.view({ x: e.x, y: e.y, z: e.z, yaw: p.yaw, pitch: p.pitch }, d => mapPose(start.hx, start.y0, start.hz, d));
  }

  private placeKundalini() {
    const def = this.runItemById.get(KUNDALINI_ITEM), start = this.startRoom();
    if (!def || !start || !this.keeper.live || !this.keeper.unlocked(CHAKRAS_ALL_ACHIEVEMENT)) return;
    const s = kundaliniSpot(start.hx, start.y0, start.hz);
    this.serpent = this.pickups.add('item', s.x, s.y, s.z, start.id, def);
  }

  private dropSerpent() {
    const def = this.runItemById.get(KUNDALINI_ITEM), start = this.startRoom();
    if (!def || !start || this.serpent) return;
    const s = kundaliniSpot(start.hx, start.y0, start.hz);
    this.serpent = this.pickups.add('item', s.x, start.y0 + SERPENT_DROP_HEIGHT, s.z, start.id, def);
    this.pickups.launch(this.serpent, 0, 0, 0);
    this.serpentFalling = true;
  }

  private fallSerpent(dt: number) {
    const p = this.serpent;
    if (!p || !this.serpentFalling) return;
    this.pickups.step(p, dt, (x, y, z) => this.solid(x, y, z));
    if (p.flying) return;
    this.serpentFalling = false;
    sfx3.serpentLand();
    this.particles.burst(p.x, p.y + 0.4, p.z, pal('path.milagros.glow'), 18, 1.8, 0.06);
  }

  /** A first time for the completion percentage: kept once in the save (achievement-keeper.ts), then shown (COMPLETION.md). */
  private firstTime(kind: FirstKind, id: string) {
    if (this.keeper.recordFirst(kind, id)) this.showCompletion();
  }

  /** A guardian of the sky is won (SkyRealm.onGuardianWon). The Panda's win keeps the vegan book as discovered (issue #379). */
  private guardianWon(animal: string) {
    if (animal === NOURISHMENT_GUARDIAN) this.firstTime('practices', NOURISHMENT_ITEM);
  }

  /**
   * A projection is seen in its variation (COMPLETION.md §2, issue #360): its tier, hostile or allied as it is now. A
   * hostile one is seen when it materialises (`spawnEnemy`, the spawn not cancelled, a split's halves too), an ally when it
   * turns to the player's side (`convert`) or comes back mended (`mendReleased`). A boss is kept under its own id.
   */
  private seeVariation(e: Enemy) {
    this.firstTime('bestiary', seenId(e.spec, e.tier, e.faction === 'self'));
  }

  /** The sky's guardian floor `animal` is first stood on: its floor, its deity and its herd are met (COMPLETION.md). */
  private meetSkyFloor(animal: string) {
    this.firstTime('floors', `sky.${animal}`);
    this.firstTime('bestiary', `guardian-${animal}`);
    this.firstTime('bestiary', `herd-${animal}`);
  }

  /** Gives the HUD the current completion for the pause card and the death screen (COMPLETION.md §8). */
  private showCompletion() {
    const c = this.keeper.completion;
    this.hud.setCompletion(c);
    // the four categories at 100%, each once: its achievement reads the same part the menu shows (issue #361). A category
    // unlocked by a nested emit is skipped by the check, so the list is never emitted twice.
    if (this.keeper.live) {
      for (const part of completedCategories(c, id => this.keeper.unlocked(id))) {
        if (!this.keeper.unlocked(CATEGORY_ACHIEVEMENTS[part]!)) this.bus.emit('completionPart', { part });
      }
    }
    if (this.keeper.live && !this.keeper.unlocked(CHAKRAS_ALL_ACHIEVEMENT) && chakrasComplete(id => this.keeper.unlocked(id))) this.bus.emit('chakrasAll', { chakras: CHAKRAS.length });
  }

  /**
   * Shows the next achievement card at a calm moment: playing, in no window, not in a sealed room with projections, and
   * the walls and the passage settled (ACHIEVEMENTS §4). One card at a time; the next waits for the player to confirm it.
   */
  private showAchievement(ctx: string) {
    if (this.deityVictory || this.deityVictoryQueue?.length || ctx !== 'play' || this.keeper.pending === 0 || !this.keeper.live || this.hud.achievementOpen || this.rite.active) return;
    if (this.transitioning || this.gate.busy || this.restartT > 0 || this.revealT >= 0) return;
    const rs = this.roomState.get(this.room);
    if (rs?.sealed && !rs.cleared) return;
    const n = this.keeper.peek();
    if (n) this.presentAchievement(n);
  }

  private presentAchievement(n: AchievementNotice) {
    const c = cardKeys(n);
    // the notice is not blocking: it leaves by its timer (5 s, 7 s for a long text), and only then leaves the queue;
    // a notice cut off by another window stays queued (ACHIEVEMENTS §4)
    this.hud.achievementNotice(c, n.level, noticeMillis(t(c.desc)), () => this.keeper.confirm(n));
    const b = this.player.body;
    this.particles.burst(b.x, b.y + 1.6, b.z, pal('light.gold'), 28, 2.6, 0.06);
    sfx3.achievement(this.achievementPlaces.get(n.id) ?? this.achievementPlace());
    this.achievementPlaces.delete(n.id);
  }

  /** Activates floor k: its doors, pedestals and keys appear ("the next floor loads"). */
  private activate(k: number) {
    const f = this.floors.get(k);
    if (!f || this.activated.has(k)) return;
    this.activated.add(k);
    const opening = k === FIRST_FLOOR && !this.sandbox ? this.startInputs.rootsOnboarding ? rootsRightDoor(f) : !this.hud.menu.started ? arrivalDoor(f) : undefined : undefined;
    this.doors.add(f.doors, opening?.id);
    if (k === FIRST_FLOOR && !this.sandbox && this.startInputs.rootsOnboarding)
      for (const d of this.doors.list) if (this.keeper.gateBroken(rootsGateOf(f, d))) this.doors.break(d);
    // the boss's pedestal stays bare until the boss is overcome (revealBossItem)
    for (const p of f.pedestals) if (!p.boss && !p.chest) this.placePedestalItem(p);
    for (const spec of f.chests) {
      const face = this.chestFacing(spec);
      this.chests.push({ spec, opened: false, refused: false, view: this.chestViews.add(spec, face.angle, face.tight) });
      if (!this.sandbox && spec.meditation) {
        const e = this.enemies.spawn(boundaryDef, this.actors.newId(), spec.room, spec.x + 0.5, spec.y + 1, spec.z + 0.5, birthHp(boundaryDef), boundaryDef.speed, 0, new Set(['boundary']));
        e.faction = 'neutral';
        e.spawning = 0;
        // with no body turn of its own, the Boundary looks at the start room, the way the player came in (its eye is its front, +z)
        const start = f.rooms.find(r => r.type === 'start');
        if (start) e.face = Math.atan2(start.x0 + start.w / 2 - e.body.x, start.z0 + start.d / 2 - e.body.z);
        this.actors.add(e);
        this.firstTime('bestiary', boundaryDef.id);
      }
    }
    for (const kp of f.keys) this.pickups.add('key', kp.x + 0.5, kp.y + 0.5, kp.z + 0.5, kp.room);
    for (const bp of f.bombs) this.pickups.add('bomb', bp.x + 0.5, bp.y + 0.5, bp.z + 0.5, bp.room);
    // the Roots (REWARDS §4-5): the extra practices and the altar float over their pedestals, the loose hearts lie with their kinds
    if (k === FIRST_FLOOR) this.placeRootsSpots();
    for (const h of f.hearts) this.pickups.add('heart', h.x + 0.5, h.y + 0.5, h.z + 0.5, h.room, null, 0, null, h.kind);
    if (!this.sandbox && f.kitchen?.meals) {
      for (const m of f.kitchen.meals) this.pickups.add('flask', m.x + 0.5, m.y + 0.5, m.z + 0.5, f.kitchen.room, null, 0, { potion: m.potion });
    }
    // the roots are home to peaceful creatures: they wander, they never fight (L6)
    for (const c of this.sandbox ? [] : ambientCreatures(f, this.rng.fork('floor', k, 'creatures'))) {
      const def = CREATURE_BY_ID.get(c.def)!;
      const e = this.enemies.spawn(def, this.actors.newId(), c.room, c.x, c.y, c.z, birthHp(def), def.speed, 0, new Set(['creature']));
      e.faction = 'neutral';
      e.spawning = 0;
      this.actors.add(e);
      this.firstTime('bestiary', def.id);
    }
    for (const r of this.sandbox ? [] : f.rooms) {
      if (!r.presence) continue;
      if (r.presence === 'boundary') {
        const e = this.enemies.spawn(boundaryDef, this.actors.newId(), r.id, r.x0 + 6.5, r.y0 + 1, r.z0 + 3.5, birthHp(boundaryDef), boundaryDef.speed, 0, new Set(['boundary']));
        e.faction = 'neutral';
        e.spawning = 0;
        this.actors.add(e);
        this.firstTime('bestiary', boundaryDef.id);
        const ring: [number, number, number][] = [];
        for (let dz = -SANCTUARY_RADIUS; dz <= SANCTUARY_RADIUS; dz++) for (let dx = -SANCTUARY_RADIUS; dx <= SANCTUARY_RADIUS; dx++) {
          const x = r.x0 + 6 + dx, z = r.z0 + 3 + dz;
          if (Math.max(Math.abs(dx), Math.abs(dz)) === SANCTUARY_RADIUS && this.solid(x, r.y0, z)) ring.push([x, r.y0, z]);
        }
        this.boundaryRing.set(e.id, ring);
        continue;
      }
      if (this.gone.has(r.presence)) continue;
      const def = PRESENCE_BY_ID.get(r.presence)!;
      // the Wanderer starts on the first cell of its circuit and walks the loop from there (WANDERER.md)
      const start = def.id === 'wanderer' ? this.circuitOf(r)?.[0] : undefined;
      const sx = start ? start[0] + 0.5 : r.hx + 6.5, sz = start ? start[1] + 0.5 : r.hz + 3.5;
      const e = this.enemies.spawn(def, this.actors.newId(), r.id, sx, r.y0 + 1, sz, birthHp(def), def.speed, 0, new Set(['presence']));
      e.faction = 'neutral';
      e.spawning = 0;
      this.actors.add(e);
      this.firstTime('bestiary', def.id);
    }
    if (k === FIRST_FLOOR && !this.sandbox) this.vigil.place(f);
  }

  /** Puts a pedestal's practice in the world: the reserved one, unless the player already got it
   *  some other way (then a runtime draw from the room's pool). */
  private placePedestalItem(p: { room: number; x: number; y: number; z: number; item: string | null }) {
    const def = this.pedestalDef(p);
    const pickup = this.pickups.add('item', p.x + 0.5, p.y, p.z + 0.5, p.room, def);
    // The title runs before simulation, so settle just the practice in the room on view.
    if (!this.hud.menu.started && !this.sandbox && p.room === this.floors.get(FIRST_FLOOR)?.rooms.find(r => r.type === 'boss')?.id) {
      this.pickups.showStationaryItem(pickup);
    }
    return def;
  }

  /** A practice of the catalogue that stacks (an unknown id does not). */
  private isStackableId(id: string): boolean {
    const def = this.runItemById.get(id);
    return def !== undefined && isStackable(def);
  }

  private pedestalDef(p: { room: number; item: string | null }) {
    const id = offerPedestal(p.item, id => this.pools.isTaken(id) || (this.inventory.has(id) && !this.isStackableId(id)), () => {
      const type = this.rooms.get(p.room)?.type;
      return this.pools.drawRuntime(type === 'vault' || type === 'boss' ? type : 'treasure', this.rng.stream('loot'));
    });
    return id ? this.runItemById.get(id) ?? null : null;
  }

  /** The Leaves' gift (issue #316, LEAVES.md): the jump practice floats over the ring's east stone, as a pedestal's
   *  practice floats over its pedestal, taken by touch. It belongs to no room of a floor. */
  private placeLeavesGift(): Pickup | null {
    const s = LEAVES_GIFT_SPOT, def = this.runItemById.get(s.item) ?? null;
    return def ? this.pickups.add('item', s.x, s.y, s.z, -1, def) : null;
  }

  /** The branches' gifts (issue #329, BRANCHES.md): each branch's practice floats at the centre of its ball of leaves, taken
   *  by touch, as the Leaves' gift is. A practice this build does not have (the double jump, the wall jump: their own
   *  issues) leaves its ball empty. */
  private placeBranchGifts(): Pickup[] {
    return branchGifts(this.tree.branchPlans, id => this.runItemById.has(id)).map(g => this.pickups.add('item', g.x, g.y, g.z, -1, this.runItemById.get(g.item)!));
  }

  /** The duplicate rule of the branches (owner's decision on #891, BRANCHES.md): a ball whose practice the player already
   *  holds gets one random body practice the player does not hold, from the run's `gifts` stream, taken from the pools so
   *  no room hands it out again. With no candidate left the ball empties. */
  private swapHeldBranchGifts() {
    for (let k = 0; k < this.branchGifts.length; k++) {
      const g = this.branchGifts[k];
      if (g.taken || !g.item || !this.inventory.has(g.item.id)) continue;
      this.pickups.take(g);
      const waiting = new Set(this.branchGifts.filter(o => !o.taken && o.item).map(o => o.item!.id));
      const ids = branchSwapCandidates([...this.runItemById.values()].filter(i => validateItem(i).length === 0), id => this.inventory.has(id) || waiting.has(id));
      const def = this.runItemById.get(this.pools.drawAmong(ids, this.rng.stream('gifts')) ?? '');
      if (def) this.branchGifts[k] = this.pickups.add('item', g.x, g.y, g.z, g.room, def);
    }
  }

  /** The six branch practices are held at once (issue #329): the achievement's event, once a run, and the hook of
   *  "Andar despacio" (branch-gifts.ts): Camina Despacio (#340) on a pedestal at the centre of the branch story's hall,
   *  when this build has it. */
  private branchesComplete() {
    this.branchesAll = true;
    this.bus.emit('branchPracticesAll', { practices: BRANCH_PRACTICES.length });
    const def = this.runItemById.get(WALK_SLOW_ITEM);
    if (!def || this.inventory.has(def.id)) return;
    const i = TREE_STORIES.findIndex(s => s.key === 'branches');
    const at = walkSlowSpot(this.tree.cx, this.tree.cz, this.tree.base + TREE_STORIES[i].y0 + 2);
    this.dw.set(at.x, at.y, at.z, MAT.pedestal);
    this.pickups.add('item', at.x + 0.5, at.y + 1, at.z + 0.5, -1, def);
  }

  private placePolaroid() {
    const def = this.runItemById.get(POLAROID_ITEM);
    const start = this.floors.get(FIRST_FLOOR)?.rooms.find(r => r.type === 'start');
    if (!def || !start || !polaroidGranted(this.runMastery)) return;
    const s = polaroidSpot(start.hx, start.y0, start.hz);
    this.pickups.add('item', s.x, s.y, s.z, start.id, def);
  }

  private photoFloor(): number {
    return this.below ? this.depth : -1;
  }

  private photoRule(floor = this.photoFloor()) {
    return { floor, held: this.inventory.has(POLAROID_ITEM), spent: this.photoSpent, cache: this.album.cache };
  }

  /** The place the camera's recharge compares (issue #899): the realm the body is in, and its outer zone (exteriorMapZone). */
  private photoPlace(): string {
    const realm = this.dimension ? 'dimension' : this.below ? 'dungeon' : this.egoWorld && this.world === this.egoWorld ? 'ego' : this.realm;
    return `${realm}:${this.exteriorMapZone() ?? ''}`;
  }

  /** A change of place gives the floor's photo back (issue #899): each frame, and when the dimension is entered or left. */
  private notePhotoPlace() {
    const place = this.photoPlace();
    if (this.photoZone !== undefined) {
      rechargeOnZoneChange(this.photoSpent, this.photoFloor(), this.photoZone, place);
      if (zoneChangeRecharges(this.photoZone, place)) this.bus.emit('placeChange', { from: this.photoZone, to: place });
    }
    this.photoZone = place;
  }

  get photoMode(): boolean { return this.photo !== null; }

  private enterPhoto(reason: PhotoReason, floor = this.photoFloor()) {
    this.photo = { floor, reason, zoom: 1 };
    this.input.suppress('cast');
    this.input.takePinch();   // a pinch from before the camera came out is not this photo's zoom
    this.input.cameraMode = true;
  }

  private leavePhoto() {
    this.photo = null;
    this.input.cameraMode = false;
    this.hud.viewfinder(false);
  }

  /** The field the live view uses: the player's, narrowed by the camera's zoom while the camera is out (#499). */
  private viewFov(): number {
    return this.photo ? zoomedFov(this.fovNow, this.photo.zoom) : this.fovNow;
  }

  /**
   * The camera's framing (#499): the wheel, + and -, the pad's up and down, and a pinch zoom the photo, in play while
   * the camera is out. The pinch is taken every frame the camera is out, so it never waits for the next photo.
   */
  private frameZoom(live: boolean) {
    if (!this.photo) return;
    const inp = this.input, pinch = inp.takePinch();
    if (!live) return;
    let z = this.photo.zoom * pinch;
    if (inp.hit('zoomIn')) z *= ZOOM_STEP;
    if (inp.hit('zoomOut')) z /= ZOOM_STEP;
    this.photo.zoom = clampZoom(z);
  }

  photoKey(): boolean {
    if (this.photo) { this.leavePhoto(); return false; }
    if (this.sandbox || this.player.dead) return false;
    const why = keyRefusal(this.photoRule());
    if (why === 'none') { this.enterPhoto('key'); return true; }
    if (why === 'full') this.hud.toast('toast.photo.full');
    else if (why === 'spent') this.hud.toast('toast.photo.spent');
    return false;
  }

  /**
   * The shutter (#1090): the press keeps the camera's pose (its bob, its shake and its zoom), closes photo mode, and
   * plays the shutter, the flash and the toast on this frame. The photo is rendered one frame later, in drawWorld
   * (takePendingPhoto), when the block-break effects of the press frame have gone and the hole stays.
   */
  shutter(): boolean {
    const shot = this.photo;
    if (!shot) return false;
    const at = Date.now();
    this.pendingShot = { floor: shot.floor, at, id: photoId(shot.floor, at, ++this.photoTaken), pose: this.camera.clone(), armed: false, settleAt: photoSettleAt(this.time, this.breakFxEndsAt) };
    this.photoSpent.add(shot.floor);
    this.leavePhoto();
    sfx3.shutter();
    this.hud.flash(pal('bone.paper'));
    this.hud.toast('toast.photo.taken');
    return true;
  }

  /**
   * Takes the pending photo once its break effects have settled (#1090): the press frame only arms it, and it waits for
   * the game time `settleAt` (the effects alive at the press have ended, or the 1.0 s cap). The camera is the press's
   * pose; the world is the frame drawn now. A photo that cannot be kept gives its floor's photo back.
   */
  private takePendingPhoto() {
    const shot = this.pendingShot;
    if (!shot) return;
    if (!shot.armed) { shot.armed = true; return; }
    if (!photoSettled(this.time, shot.settleAt)) return;
    this.pendingShot = null;
    const src = capturePhoto(this.renderer, this.scene, shot.pose);
    const slot = src ? this.album.add({ id: shot.id, floor: shot.floor, at: shot.at, src }) : null;
    if (slot === null) { this.photoSpent.delete(shot.floor); return; }
    if (this.album.full) this.bus.emit('photoPanelFull', { photos: this.album.count });
  }

  /** A break effect that lasts `life` seconds starts now: a photo pressed while it lives waits for it (#1090). */
  private noteBreakFx(life: number) {
    this.breakFxEndsAt = Math.max(this.breakFxEndsAt, this.time + life);
  }

  /** A pending photo belongs to the world it was made in: a floor change, a save load or a new run drops it (#1090). */
  private dropPendingPhotos() {
    this.pendingShot = null;
    this.pendingToll = null;
  }

  /** The automatic camera of a toll hole comes up once its break effects have settled, not on the frame it opens (#1090). */
  private settleTollPhoto() {
    const t = this.pendingToll;
    if (!t || !photoSettled(this.time, t.settleAt)) return;
    this.pendingToll = null;
    if (!this.sandbox && !this.photo && tollOpensPhoto(this.photoRule(t.floor))) this.enterPhoto('toll', t.floor);
  }

  private photoFrame() {
    this.player.look(this.input);
    if (this.input.hit('cast')) this.shutter();
  }

  /**
   * A positive intention that meets the photo wall from the front opens the photos tab with the nearest photo selected
   * (issue #529, PHOTOS §5): the print under the point, else the print nearest the point, so a shot on the margin counts.
   * It deletes nothing: a photo leaves the wall only from the menu (PHOTOS §6). A shot from another side, or one that
   * meets another block, does nothing.
   */
  private wallIntention(p: { kind: 'actor' | 'cube' | 'block'; x: number; y: number; z: number; nz: number; intent: IntentSpec }) {
    if (p.kind !== 'block' || p.intent.polarity !== 'positive' || p.nz >= 0 || !this.photoMount) return;
    if (this.photo || this.hud.screenOpen || this.hud.bannerOpen || this.player.dead || this.sandbox) return;
    // the hit point lies on the board's face; nudged a hair into the block (against the normal), float rounding cannot put it in the air cell (#500)
    const bx = Math.floor(p.x), by = Math.floor(p.y), bz = Math.floor(p.z - p.nz * 1e-3);
    if (!this.photoBlocks.some(([x, y, z]) => x === bx && y === by && z === bz)) return;
    const { w, h } = photoBoardPx();
    const { u, v } = boardPx(this.photoMount, p.x, p.y, w, h);
    const print = nearestPrint(this.album.cache, u, v, w, h);
    if (print) this.hud.openWallGrid(this, print.id);
  }

  /** The full-screen photo's keys and triggers (issue #529): share, download, Enter or A toggles the zoom, the zoom keys and
   *  the pad triggers step it (held keys repeat every VIEW_ZOOM_REPEAT_S). The arrows and the d-pad pan (inventory branch). */
  private photoViewerInput(inp: Input, dt: number) {
    if (inp.hit('share')) void this.sharePhotoNow();
    if (inp.hit('download')) this.downloadPhotoNow();
    if (inp.hit('pick')) this.hud.togglePhotoZoom();
    const zoomIn = inp.hit('viewZoomIn'), zoomOut = inp.hit('viewZoomOut');
    if (zoomIn || zoomOut) {
      this.hud.stepPhotoZoom(zoomIn ? 1 : -1);
      this.viewZoomT = VIEW_ZOOM_REPEAT_S;
    } else if (inp.held('viewZoomIn') || inp.held('viewZoomOut')) {
      this.viewZoomT -= dt;
      if (this.viewZoomT <= 0) { this.hud.stepPhotoZoom(inp.held('viewZoomIn') ? 1 : -1); this.viewZoomT = VIEW_ZOOM_REPEAT_S; }
    } else this.viewZoomT = 0;
  }

  private viewedPhoto() {
    const id = this.hud.photoSelected;
    return id ? this.album.find(id) : undefined;
  }

  /** Share the photo on the viewer (PHOTOS §6): the system sheet, else the clipboard, else a download. Only the player's press. */
  private async sharePhotoNow() {
    const p = this.viewedPhoto();
    if (!p) return;
    sfxUi.play('confirm');
    const out = await sharePhoto(p, { nav: navigator, ClipboardItem: globalThis.ClipboardItem, location, toPng: pngOf, download: downloadBlob });
    if (out === 'copied') this.hud.toast('photos.copied');
    else if (out === 'downloaded') this.hud.toast('photos.shareFallback');
  }

  /** The title menu's Share button (issue #907): the game's address goes to the system sheet, else the clipboard, else the toast. */
  private async shareSiteNow() {
    const out = await shareSite({ nav: navigator, location });
    const msg = siteShareToast(out, siteUrl(location));
    if (msg) this.hud.toast(msg.key, msg.params);
  }

  private downloadPhotoNow() {
    const p = this.viewedPhoto();
    if (!p) return;
    sfxUi.play('confirm');
    downloadBlob(dataUrlBlob(p.src), photoFileName(p));
    this.hud.toast('photos.downloaded');
  }

  erasePhoto(id: string | null): boolean {
    if (!id || !this.album.find(id)) return false;
    const next = photoAfterDelete(this.album.cache, id);
    this.hud.closePhoto();
    if (!this.album.remove(id)) return false;
    sfx3.photoGone();
    this.hud.selectPhoto(next);
    this.hud.toast('toast.photo.gone');
    return true;
  }

  /** Floor 0's Roots pedestals (extra practices and the altar) hold their practices from the moment floor 0 activates. */
  private placeRootsSpots() {
    for (const r of this.rootsSpots) {
      const s = r.site.spot;
      const def = r.item ? this.runItemById.get(r.item) ?? null : null;
      if (def) r.pickup = this.pickups.add('item', s.x + 0.5, rootsPracticeY(s), s.z + 0.5, s.room, def);
    }
  }

  /**
   * The player got `id` from somewhere: a Roots pedestal still showing it draws another practice, so no pedestal offers
   * an item its player already holds (REWARDS §4). The taken pedestal's own pickup is not one of these.
   */
  private reofferRoots(id: string) {
    for (const r of this.rootsSpots) {
      if (!r.pickup || r.pickup.taken || r.item !== id) continue;
      const s = r.site.spot, old = r.pickup;
      this.pickups.take(r.pickup);
      r.item = redrawRootsSite(this.pools, this.rng, r.site, ++r.again, this.rootsDrawn);
      const def = this.runItemById.get(r.item) ?? null;
      r.pickup = def ? this.pickups.add('item', s.x + 0.5, rootsPracticeY(s), s.z + 0.5, s.room, def) : null;
      this.call?.replace(old, r.pickup);
    }
  }

  private placeOuterPractices() {
    const t = this.dw.terrain;
    if (!t) return;
    for (const a of outerPracticeAnchors(t.biomes.outerLandmarks)) {
      const item = this.runItemById.get(a.item);
      if (!item) throw new Error(`Unregistered outer practice: ${a.item}`);
      const p = this.pickups.add('item', a.x + 0.5, t.surfaceY + a.d + 0.25, a.z + 0.5, SURFACE, item);
      p.outerRewardId = a.id;
      stampOuterPractice(p, a.id);
    }
  }

  /** Native station state and art, using the streamed world's disjoint signed coordinate key. */
  private registerOuterStations() {
    const t = this.dw.terrain, plans = t?.biomes.outerLandmarks;
    if (!t || !plans) return;
    for (const zone of OUTER_LANDMARK_KEYS) for (const a of plans[zone]?.stations ?? []) {
      const { x, z } = a, y = t.surfaceY + a.d, key = this.stationKey(x, y, z);
      if (a.kind === 'laboratory') {
        this.labs.set(key, newAlembic());
        this.alembicViews.add(x, y, z);
      } else {
        this.kitchens.set(key, newKitchen());
        this.kitchenViews.add(x, y, z);
      }
    }
    for (const a of this.homeStations()) this.kitchens.set(this.stationKey(a.x, t.surfaceY + a.d, a.z), newKitchen());
  }

  private homeStations(): StationAnchor[] { return presenceHomes(this.dw.terrain).flatMap(h => h.station ?? []); }

  private residentBefore(from: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, reach: number): boolean {
    return !!this.homeResidents?.living.some(({ body: b }) => {
      const t = rayBox(from, d, b);
      return t !== null && t < reach;
    });
  }

  private looksAtHomeFire(): boolean {
    const e = this.player.eye, d = this.player.forward;
    const hit = raycastVoxels((x, y, z) => this.solid(x, y, z), e.x, e.y, e.z, d.x, d.y, d.z, this.stats.get('reach'));
    return !!hit && this.homeStations().some(a => a.x === hit.x && a.z === hit.z && SURFACE_Y + a.d === hit.y) && !this.residentBefore(e, d, hit.t);
  }

  private registerOuterChests() {
    const t = this.dw.terrain;
    if (!t) return;
    for (const a of outerChestAnchors(t.biomes.outerLandmarks)) {
      const spec: ChestSpec = { room: -1, x: a.x, y: t.surfaceY + a.d, z: a.z, keys: a.keys, item: null, outerId: a.id };
      // Direction is fixed before player edits; query the formula directly, not the distant streamed chunks.
      const face = this.chestFacing(spec, (x, y, z) => t.base(x, y, z) !== AIR);
      this.chests.push({ spec, opened: false, refused: false, view: this.chestViews.add(spec, face.angle, face.tight) });
    }
  }

  private chestFacing(s: ChestSpec, solid = (x: number, y: number, z: number) => this.solid(x, y, z)) {
    const cx = s.x + .5, cz = s.z + .5;
    const r = this.rooms.get(s.room);
    let target: { x: number; z: number } | undefined;
    let best = Infinity;
    for (const d of this.doors.list) {
      if (!d.rooms.includes(s.room)) continue;
      const distance = Math.hypot(d.cx - cx, d.cz - cz);
      if (distance < best) { best = distance; target = { x: d.cx, z: d.cz }; }
    }
    if (!target && r) target = { x: r.x0 + r.w / 2, z: r.z0 + r.d / 2 };
    if (!target && s.outerId) {
      for (const key of OUTER_LANDMARK_KEYS) {
        const plan = this.dw.terrain?.biomes.outerLandmarks?.[key];
        if (plan?.chests.some(chest => chest.id === s.outerId)) {
          target = { x: plan.entrance.x + .5, z: plan.entrance.z + .5 };
          break;
        }
      }
    }
    return chestFacing(s.x, s.y, s.z, solid, target);
  }

  /** Down a floor (console shortcut): open the hole and drop the player into it. */
  nextFloor() {
    const f = this.floors.get(this.depth);
    if (!f?.hole) return;
    this.dropPendingPhotos();
    this.activate(this.depth + 1);
    const st = this.bossRooms.get(this.depth);
    if (st) { st.defeated = true; st.open = true; }
    openHole(this.dw, f.hole);
    this.player.spawnAt(f.hole.x + f.hole.size / 2, f.hole.yTop + 1, f.hole.z + f.hole.size / 2);
  }

  /** World voxels plus closed doors. */
  solid(x: number, y: number, z: number) {
    return (this.egoWorld??this.world).solid(x, y, z) || (!this.egoWorld && this.below && this.doors.solidAt(x, y, z));
  }

  roomAt(x: number, y: number, z: number): RoomInfo | null {
    if (!this.below) return null;
    const f = this.floors.get(bandOf(y));
    if (!f) return null;
    const [gx, gz] = cellOf(f.plan, x, z);
    if (gx < 0 || gz < 0 || gx >= f.plan.w || gz >= f.plan.h) return null;
    // the room whose space holds the cell (a room may spread into empty cells the map never shows)
    const i = f.space[gx + gz * f.plan.w];
    return i < 0 ? null : f.rooms[i];
  }

  // ───────────────────────── realms (docs/architecture/SKY.md §2) ─────────────────────────

  /** True in the dungeon's world, below the crown. Every dungeon-only rule is guarded by it (SKY.md §2.5a). */
  private get below() { return this.realm === 'dungeon' && !(this.egoWorld && this.world === this.egoWorld); }
  get egoActive() { return !!this.egoScene || this.egoPreparing; }

  /** Seconds left of the phase (Lucid Dream), 0 when none runs. Read by the sandbox report and the tests. */
  get phaseLeft(): number { return this.statuses.get(PHASE_STATUS) ?? 0; }
  /** Lucid Dream is running: the body flies and passes through every block of the world. */
  get phasing(): boolean { return this.phaseLeft > 0; }

  /** The swap's view of the game's fields (SKY.md §2.1). */
  private realmHost(): RealmHost {
    return {
      install: set => {
        this.realm = set.kind;
        this.world = set.world; this.chunks = set.chunks; this.elements = set.elements;
        this.debris = set.debris; this.pickups = set.pickups; this.enemies = set.enemies;
        this.actors.setRealm(set.kind);
      },
      current: (): RealmSet => ({
        kind: this.realm, root: this.below ? this.dungeonRoot : this.skyRoot,
        world: this.world, chunks: this.chunks, elements: this.elements, debris: this.debris, pickups: this.pickups, enemies: this.enemies,
      }),
      // runs before install: the fields still hold the world being left
      clearTransient: () => {
        if (this.below) { this.harbour?.clear(); for (const shark of this.harbourSharks) shark.clear(); this.portFittings?.dispose(); this.homeFittings?.dispose(); this.mountainWildlife?.clear(); this.homeResidents?.clear(); }
        this.intents.clear(); this.particles.clear(); this.blasts.clear(); this.enemies.clearHazards(); this.missiles.clear();
        // the sky's hindrances run only in the sky: they end as it is left
        if (this.realm === 'sky') this.sky?.leave();
      },
      hooks: kind => {
        this.tempWater?.clear();
        this.freezeCrystals.reset(); this.freezeCrystalView.clear();
        const creatures = this.sky?.creatures;
        if (kind === 'sky') { this.sky?.install(this.bus); if (creatures) this.router.add(creatures); }
        else { this.bus.off(null, 'sky'); if (creatures) this.router.remove(creatures); }
      },
    };
  }

  private realmGateHost(): RealmGateHost {
    return {
      fade: k => this.hud.fadeLevel(k),
      pass: t => this.passRealm(t),
      ready: () => !this.chunks.busy,
    };
  }

  /** The sky, built the first time the run reaches it (SKY.md §2.1: lazily, from its own forks). */
  private skyAirForces(): AirForces {
    if (!this.skyAir) {
      const from = this.skyRealm().plans.totality.strata[0].y0;
      this.skyWind = new Wind(n => this.rng.fork('sky-wind', n), from);
      this.skyAir = new AirForces();
      this.skyAir.add(this.skyWind);
      this.skyWindView = new WindView(this.skyRoot, from);
    }
    return this.skyAir;
  }

  private skyRealm(): SkyRealm {
    if (!this.sky) {
      this.sky = SkyRealm.create(this.makeSkyHost(), this.skyRoot, layout => this.makeSkySet(layout), true, this.cloudWins);
      this.sky.onGuardianWon = animal => this.guardianWon(animal);
      // a deity won, in any kind of run: its achievement (issue #361). A restored win (restoreWon) calls nothing.
      this.sky.onDeityWon = (animal, floor) => this.bus.emit('deityWon', { animal, floor });
      this.sky.restoreCloudWins(this.cloudWins,this.cloudGifts);
      this.sky.onCloudWin = animal => {
        if (!this.cloudWins.includes(animal)) this.cloudWins.push(animal);
        this.checkpointCloudProgress();
      };
    }
    return this.sky;
  }

  /** The sky's set on its layout: its own world, chunk renderer, elements, loose cubes, pickups and an empty projection system. */
  private makeSkySet(layout: SkyLayout): SkyRealmSet {
    const world = new SkyWorld(layout);
    return {
      kind: 'sky', root: this.skyRoot, world,
      chunks: this.litChunks(new ChunkRenderer(world, this.skyRoot, this.atlas, 48)),
      elements: this.elementSim(world, this.rng.fork('sky', 'elements').u32()),
      debris: this.newDebris(),
      pickups: new Pickups(this.skyRoot),
      enemies: new Enemies(this.skyRoot, this.enemyHost()),
    };
  }

  /** A realm's chunk renderer, its material lit by the dynamic lights (the same as below ground). */
  private litChunks(chunks: ChunkRenderer): ChunkRenderer {
    this.dynamicLights.attach(chunks.material);
    return chunks;
  }

  /** Loose cubes of a world: a bomb fuse in the sky works as it does below. */
  private newDebris(): DebrisSystem {
    const debris = new DebrisSystem(MAX_CUBES, (x, y, z) => this.solid(x, y, z), (i, x, y, z, s) => this.onDebrisImpact(i, x, y, z, s));
    debris.onClash = (a, t, speed) => this.cubeClash(a, t, speed);
    debris.onRapportBlast = i => this.detonateRapportCube(i);
    debris.onFuse = (i, x, y, z, love) => {
      const chain = this.bombCause.get(i), other = this.bombBlast.get(i);
      this.bombCause.delete(i); this.bombBlast.delete(i);
      if (other) {
        this.blasts.current = chain ?? null;
        this.explode(x, y, z, other.radius, other.blocks, other.source, other.owner, other.damage);
        this.blasts.current = null;
        return;
      }
      // a white bomb (placed at positive polarity) goes off as a love explosion (DECISIONS §7.8)
      if (love) { this.loveBlast(x, y, z, 'bomb'); return; }
      this.blasts.current = chain ?? null;
      this.detonatePlayerBomb(x, y, z);
      this.blasts.current = null;
    };
    return debris;
  }

  /** The element simulation of a world, with the game's hooks (the same rules in both worlds). */
  private elementSim(world: VoxelSpace, seed: number): ElementSim {
    const sim = this.newElementSim(world, seed);
    // The independently streamed Sky does not feed the dungeon's falling-sand queue.
    if (world !== this.dw) return sim;
    // falling sand hears every changed cell too (worm-desert/README.md): a cell that turns to air under sand starts it falling
    const wake = world.onChange;
    world.onChange = (x, y, z) => { wake?.(x, y, z); this.sandFall.changed(world, x, y, z, true); };
    return sim;
  }

  private newElementSim(world: VoxelSpace, seed: number): ElementSim {
    return new ElementSim(world, {
      seed,
      ...(world instanceof SkyWorld ? { heldWater:(x:number,y:number,z:number)=>this.sky?.holdsWater(x,y,z) ?? false } : {}),
      blocked: (x, y, z) => this.solid(x, y, z),
      ignite: (x, y, z, material, by) => this.ignite(x, y, z, material, by),
      burnOut: (x, y, z, _material, by) => this.burnOut(x, y, z, by),
      react: (x, y, z, r, result) => {
        const ev = this.bus.emit('materialReact', { x, y, z, reaction: r.id, result });
        if (ev.cancelled) return null;
        // a hook may swap the result, but only for a real material (or nothing)
        return Number.isInteger(ev.result) && ev.result >= 0 && ev.result < MATERIALS.length ? ev.result : result;
      },
      fx: (kind, x, y, z) => this.elementFx(kind, x, y, z),
    });
  }

  /** The one door from the sky into the game (SKY.md §5.2). No verb here takes health. */
  private makeSkyHost(): SkyHost {
    const p = this.player;
    const player: SkyPlayer = {
      get body() { return p.body; },
      get eye() { return p.eye; },
      get aim() { return p.forward; },
      get hand() { return p.hand; },
      push: (vx, vy, vz) => p.push(vx, vy, vz),
      // the player's own slow factor applies; the sky gives the time only (provisional)
      slow: (_f, s) => p.slow(s),
      hold: s => p.hold(s),
      carry: (to, s) => p.carry(to, s),
      spawnAt:(x,y,z)=>p.spawnAt(x,y,z),
      freeze: s => p.freeze(s),
      get held() { return p.heldT > 0; },
      get shielded() { return p.shielded; },
    };
    return {
      time: () => this.time,
      player: () => player,
      actors: () => this.actors,
      world: () => this.sky!.set.world,
      // the sky's own loose cubes, whichever world is active (the sky's nests and blocks are its own)
      debris: () => this.sky!.set.debris,
      hazards: () => this.enemies.hazardField,
      fork: (...path) => this.rng.fork(...path),
      fx: (kind, x, y, z, n) => this.skyFx(kind, x, y, z, n),
      cue: (kind, x, y, z) => playSkyCue(kind, x, y, z),
      enterUnity: () => this.sky?.enterUnity(),
      expel: () => this.expelFromSun(),
      toast: (key, params) => this.hud.toast(key, params),
      card: (name, lines) => this.hud.presenceCard(name, lines),
      victory: (actor, name, lines) => this.deityVictoryQueue.push({actor,name,lines}),
      bar: b => this.hud.deityBar(b ? { name: t('sky.allianceProgress', { name: t(b.name), hits: Math.floor(b.hits), target: b.target }), ratio: b.hits / b.target } : null),
      place: key => this.hud.placeLabel(key),
      meetFloor: animal => this.meetSkyFloor(animal),
      gift: (itemId, x, y, z, stationary) => {
        const p = this.pickups.add('item', x, y, z, this.room, this.runItemById.get(itemId) ?? null);
        this.guardianGiftPickups.add(p);
        if (!stationary) this.ejectReward(p, 1.5, 3);
      },
      travel: tr => this.gate.start(tr),
      drainSpirit: n => { this.spirit = Math.max(0, this.spirit - n); },
      spirit: () => this.spirit,
      takeRandomPractice: () => (p.shielded ? null : this.takePractice()),
      sendUnderground: (floors, rng) => this.sendUnderground(floors, rng),
    };
  }

  /** The sky's effects as the game's particles (placeholders until the sky's art rulings name them). */
  private skyFx(kind: SkyFx, x: number, y: number, z: number, n = 6) {
    switch (kind) {
      case 'puff': this.particles.burst(x, y, z, pal('sky.deck.haze'), n, 1.2, 0.08, true); break;
      case 'shimmer': this.particles.burst(x, y, z, pal('light.core'), n, 0.8, 0.06, true); break;
      case 'hit': this.particles.burst(x, y, z, pal('light.gold'), n, 2.5, 0.08); break;
      case 'gold': this.particles.burst(x, y, z, pal('light.gold'), n, 2, 0.07); break;
      case 'motes': this.particles.burst(x, y, z, pal('bone.dim'), n, 0.8, 0.05, true); break;
      case 'updraft': this.particles.burst(x, y, z, pal('sky.day'), n, 3, 0.06, true); break;
      case 'gate': this.particles.burst(x, y, z, pal('light.gold'), n, 4, 0.1); break;
      case 'pop': this.particles.burst(x, y, z, pal('bone.paper'), n, 2, 0.08); break;
      case 'ward':
        this.particles.burst(x, y, z, pal('sky.ward.hi'), n, 3, 0.07);
        this.particles.burst(x, y, z, pal('sky.ward.rim'), Math.ceil(n / 2), 2.2, 0.06);
        break;
      case 'bloom':
        this.particles.burst(x, y, z, pal('light.gold'), n, 0.9, 0.06, true);
        this.particles.burst(x, y, z, pal('light.hot'), Math.ceil(n / 3), 0.6, 0.05, true);
        break;
      case 'bounce': this.particles.burst(x, y, z, pal('bone.dim'), n, 2.5, 0.05); break;
    }
  }

  /** The sky's bounds for the passages (SKY.md §2.4): the top of the dungeon's sky, the deck, the floor, the crown. */
  private skyBounds(): SkyBounds {
    const {plans}=this.skyRealm();
    const d = this.cloudWins.length ? plans.floors.at(-1)!.route[0] : plans.tree.deck;
    return {
      top: SKY_TOP, floorOut: SKY_FLOOR_OUT,
      deck: [d.x, d.y, d.z],
      crown: [this.tree.cx, SURFACE_Y + SKY_LIMIT - 3, this.tree.cz],
      cloud: this.tree.cloud ?? { x: this.tree.cx, y: Infinity, z: this.tree.cz, r: 0 },
    };
  }

  /** A capture takes one practice the player holds, at random, for the rest of the run (SKY.md §19, provisional). */
  private takePractice(): string | null {
    // a promised piece (the Mender's Thread) and a guardian's practice (a sky gift, issue #387) are never taken, as in
    // loseHalf; the draw is over the others
    const held = this.inventory.items.filter(it => !isBoundToRun(it.def) && !isSkyGift(it.def));
    if (!held.length) return null;
    const id = held[this.rng.fork('sky', 'capture', this.captures++).int(0, held.length - 1)].def.id;
    if (!this.loseItem(id)) return null;
    this.cloudLosses.push(id);
    return id;
  }

  private sendUnderground(floors: readonly number[], rng: Rng): boolean {
    if (!floors.length || this.gate.busy || this.fallPracticeLost != null) return false;
    this.underground = floors[rng.int(0, floors.length - 1)];
    const lost = this.loseHalf(rng);
    this.fallLost = lost.total; this.fallPracticeLost = lost.practices;
    this.gate.start({ to: 'dungeon', at: this.skyBounds().crown, float: true });
    return true;
  }

  private loseHalf(rng: Rng): { total: number; practices: number } {
    const p = this.player;
    const practices: FallUnit[] = this.inventory.items.filter(i => !isBoundToRun(i.def) && !isSkyGift(i.def)).map(i => ({ kind: 'item', id: i.def.id }));
    const other: FallUnit[] = [
      ...Array.from({ length: p.keys }, (): FallUnit => ({ kind: 'key' })),
      ...Array.from({ length: p.bombs }, (): FallUnit => ({ kind: 'bomb' })),
      ...p.hand.map((_, at): FallUnit => ({ kind: 'hand', at })),
    ];
    const lostPractices = pickFallLoss(practices, rng);
    const taken = [...lostPractices, ...pickFallLoss(other, rng, fallLoss(practices.length + other.length) - lostPractices.length)];
    const hands: number[] = [];
    let actual = 0, actualPractices = 0;
    for (const u of taken) {
      if (u.kind === 'item') {
        if (this.loseItem(u.id)) {
          actual++; actualPractices++;
          if (!this.inventory.items.some(i => i.def.id === u.id)) this.pools.giveBack(u.id);
        }
      }
      else if (u.kind === 'key') { p.keys--; actual++; }
      else if (u.kind === 'bomb') { p.bombs--; actual++; }
      else hands.push(u.at);
    }
    for (const i of hands.sort((a, b) => b - a)) { p.removeAt(i); actual++; }
    return { total: actual, practices: actualPractices };
  }

  private announceSpiritFall(room: RoomInfo | null) {
    if (this.fallPracticeLost == null || !this.isInRootsRoom(room)) return;
    const other = this.fallLost - this.fallPracticeLost;
    if (this.fallPracticeLost > 0) this.hud.toast(other > 0 ? 'toast.spiritFallPracticesAndOther' : 'toast.spiritFallPractices', { n: this.fallPracticeLost, other, count: other });
    else this.hud.toast(this.fallLost > 0 ? 'toast.spiritFallOther' : 'toast.spiritFallNothing', { n: this.fallLost });
    this.fallLost = 0; this.fallPracticeLost = null;
  }

  refillSpirit() { this.spirit = SPIRIT_MAX; }

  private isInRootsRoom(room: RoomInfo | null): boolean {
    if (this.realm !== 'dungeon' || this.world !== this.dw ||
        this.sandbox || this.backdropOnly || this.dimension || this.returning || this.transitioning || this.player.dead) return false;
    const b = this.player.body, feet = b.y + 0.1;
    return room?.floor === FIRST_FLOOR && bandOf(feet) === FIRST_FLOOR &&
        feet >= room.y0 && feet < room.y0 + room.height && inRoomSpace(room, b.x, b.z);
  }

  private rechargeSpiritAtRoots(room: RoomInfo | null) {
    if (this.spirit >= SPIRIT_MAX || !this.isInRootsRoom(room)) return;
    const from = this.spirit;
    this.spirit = SPIRIT_MAX;
    this.hud.showSpiritRefill(from);
    if (!prefersReducedMotion()) {
      const eye = this.player.eye, aim = this.player.forward;
      this.particles.burst(eye.x + aim.x * 1.2, eye.y + aim.y * 1.2, eye.z + aim.z * 1.2, pal('light.gold'), 16, 0.85, 0.05, true);
    }
    const eye = this.player.eye;
    playSkyCue('core.shimmer', eye.x, eye.y, eye.z);
    this.runSave?.request();
  }

  /**
   * `?test` (debug/test-bench.ts): stands the player in floor k's start room, skipping the floors and tolls above it.
   * It takes the capture's landing path (undergroundSpawn): from the sky through the gate's fade, as a spirit fall does.
   * False when there is no such floor, in the sandbox, or while a passage is under way.
   */
  debugFloor(k: number): boolean {
    this.markDebugCommand();
    if (!Number.isInteger(k) || k < FIRST_FLOOR || k > LAST_FLOOR || this.sandbox || this.gate.busy) return false;
    if (!this.below) {
      this.underground = k;
      this.gate.start({ to: 'dungeon', at: this.skyBounds().crown, float: true });
      return true;
    }
    const at = this.undergroundSpawn(k);
    if (!at) return false;
    this.carve(k + 1);
    this.teleport(at[0], at[1], at[2]);
    // trackPlace announces a new deepest floor; a floor already reached gets its map back here
    if (k <= this.maxDepth) this.hud.setFloor(this.floors.get(k)!, k);
    return true;
  }

  /** `?sky` (main.ts): the run starts on the sky's deck, as if the built tree had been climbed. */
  debugSky() {
    this.markDebugCommand();
    if (this.below) this.gate.start({ to: 'sky', at: this.skyBounds().deck, float: true });
  }

  /** The test bench's zone buttons: stands the player on the surface of an Outer Void zone (world/outer-zones.ts),
   *  from underground or the surface. False in the sky, in the sandbox, while a fade runs, or with no surface. */
  debugZoneDirection(zone: OuterZone) {
    return this.dw?.terrain?.biomes.directionOf(OUTER_ZONE_BIOME[zone])?.cardinal;
  }

  debugZone(zone: OuterZone): boolean {
    this.markDebugCommand();
    const m = this.dw?.terrain;
    if (this.sandbox || this.gate.busy || !this.below || !m) return false;
    const [x, z] = outerZoneColumn(zone, m);
    // the column's top block is the surface plus its height (topAt is the top block's material, not its height)
    const y = zoneStandY(m.surfaceY + m.height(x, z), yy => this.dw.solid(x, yy, z));
    this.teleport(x + 0.5, y, z + 0.5);
    return true;
  }

  /** The test bench's branch floor button (issue #891): the zones' path (debugZone) to the centre of the hall where the
   *  giant tree's branches start, the pedestal's spot (walkSlowSpot). The story is grown first, so the body lands on
   *  its floor. False in the sky, in the sandbox, while a fade runs, or with no surface. */
  debugBranches(): boolean {
    this.markDebugCommand();
    if (this.sandbox || this.gate.busy || !this.below || !this.dw?.terrain) return false;
    const i = TREE_STORIES.findIndex(s => s.key === 'branches');
    if (!this.tree.isGrown(i)) this.growStory(i);
    const at = walkSlowSpot(this.tree.cx, this.tree.cz, this.tree.base + TREE_STORIES[i].y0 + 2);
    this.teleport(at.x + 0.5, at.y, at.z + 0.5);
    return true;
  }

  debugAscent(): boolean {
    if (!this.sky || !this.inSky || this.gate.busy) return false;
    this.markDebugCommand();
    this.sky.winClouds();
    if (!this.sky.fiveWon) return false;
    this.grant('triple-jump');
    return this.debugSkyFloor(6);
  }

  debugSkyFloor(k: number): boolean {
    this.markDebugCommand();
    if (!Number.isInteger(k) || k < 1 || k > 6 || this.sandbox || this.gate.busy) return false;
    const { plans } = this.skyRealm();
    if (k !== 6 && !plans.floors[k-1] || k === 6 && !this.sky?.fiveWon) return false;
    const p = k === 6 ? plans.totality.platforms[plans.totality.checkpoints[0]] : plans.floors[k - 1].route[0];
    const at: SkyCell = [Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)];
    if (this.below) this.gate.start({ to: 'sky', at, float: true });
    else this.teleport(at[0], at[1], at[2]);
    return true;
  }

  /** Falling below the deck's floor goes down to the crown (SKY.md §2.4). The sky's own update runs after this. */
  private skyGate() {
    // The Ego ending owns the last platform; it cannot lead back through the cloud realm.
    if(this.egoGodsVisual)return;
    const travel = RealmGate.check('sky', this.player.body, this.skyBounds());
    if (travel) this.gate.start(travel);
  }

  /** The gate's passage, at full black: the world is swapped, then the player is placed in the new one. */
  private passRealm(t: Travel) {
    this.cancelDeityVictory();
    if (t.to === 'sky' && this.below && this.hud.menu.started && !this.restoringCloudCheckpoint &&
        this.runSave?.saveMilestone(this, 'sky-entry')) this.cloudLosses = [];
    if (t.to === this.realm) { this.placeWithin(t); return; }
    const incoming = t.to === 'sky' ? this.skyRealm().set : this.stash!;
    this.stash = swapRealm(this.realmHost(), incoming, this.dungeonRoot, this.skyRoot);
    // only the current realm stays loaded (REALMS.md): the one left lets its meshes and GPU resources go, the one entered
    // builds them again; the gate holds the fade until its chunks are meshed (ready)
    this.releaseSet(this.stash);
    this.restoreSet(incoming);
    this.player.float = t.float;
    // a capture's landing is carved and activated only now, with the dungeon installed (never into the sky's fields)
    const fell = this.underground !== null;
    const landing = t.to === 'dungeon' && this.underground !== null ? this.undergroundSpawn(this.underground) : null;
    this.underground = null;
    const at = landing ?? t.at;
    this.teleport(at[0], at[1], at[2]);
    // the sky's deck and halls have their round map (roundMap); the HUD hides the map on Totality's platforms
    this.hud.setMinimap(true);
    // the HUD names this place again on the next frame (updateLoop writes the zone label when it differs)
    if (t.to === 'dungeon') { this.zone = 'sky'; this.runSave?.request(); }
    if (!this.waking) {
      if (t.to === 'sky') this.hud.toast('toast.skyEnter');
      else if (!fell) this.hud.toast('toast.skyLeave');
    }
    sfx3.rumble();
  }

  /**
   * A passage that stays in the same world (a travel inside the dungeon, issue #430): no system is swapped and no realm is
   * built or released; the player is placed where the passage says, and the doors that would keep them out open.
   */
  private placeWithin(t: Travel) {
    this.teleportPlayer(t.at[0], t.at[1], t.at[2]);
  }

  /** Carves and activates the floor a capture sends the player to; its spawn cell, or null when there is none. */
  private undergroundSpawn(k: number): SkyCell | null {
    this.carve(k);
    this.activate(k);
    const f = this.floors.get(k);
    if (!f) return null;
    const [x, y, z] = f.spawn;
    return [Math.floor(x), Math.floor(y), Math.floor(z)];
  }

  /** A new run starts in the dungeon: the gate stops, the sky is set aside and its set disposed (SKY.md §2.1). */
  private leaveSky() {
    this.cancelDeityVictory();
    this.gate.cancel();
    // a run from the dungeon shows its minimap (passRealm hides it in the sky); begin() comes here too
    this.hud.setMinimap(true);
    if (!this.sky) return;
    if (this.realm === 'sky') {
      const dungeon = this.stash!;
      this.stash = swapRealm(this.realmHost(), dungeon, this.dungeonRoot, this.skyRoot);
      this.restoreSet(dungeon);
    }
    this.sky.dispose();
    this.disposeSet(this.sky.set);
    this.sky = null;
    this.stash = null;
  }

  // ───────────────────────── the dimension (docs/architecture/REALMS.md) ─────────────────────────


  /** The run's world as the loader sees it: releasing it lets its chunk meshes go (its voxels and its state stay). */
  private liveWorld(): LiveRealm {
    const set = this.realmHost().current();
    return { kind: this.realm, release: () => this.releaseSet(set) };
  }

  /** The realm being left: its chunk meshes destroyed and every geometry, material and texture under its root freed. */
  private releaseSet(set: RealmSet) {
    releaseRealm(set);
    (this.released ??= new WeakSet()).add(set.chunks);
  }

  /** A realm that is current again after a release: its chunks mesh again and its root shows (three.js uploads the rest). */
  private restoreSet(set: RealmSet) {
    // a set is known by its chunk renderer: the stash and the sky's own set are different objects for the same world
    if (!this.released?.has(set.chunks)) return;
    this.released.delete(set.chunks);
    restoreRealm(set);
  }

  /** While the dimension opens or is open, the run stands still and draws nothing; on the way back its chunks mesh again
   *  behind the spinner. True when the frame is spent here. */
  private realmFrame(): boolean {
    if (this.returning) {
      // nothing else runs while the spinner is up: the meshing takes the frame (ten budgets of chunks)
      for (let i = 0; i < RETURN_MESH_BUDGETS; i++) this.chunks.update();
      if (!this.chunks.busy) { const done = this.returning; this.returning = null; done(); }
      return true;
    }
    return !!this.dimension || !!this.loader?.busy;
  }

  /** The light in the secret room's frame: it breathes slowly, and walking into it opens the dimension. */
  private showPortal(s: SecretRoom) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), new THREE.MeshBasicMaterial({
      color: pal('light.core'), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
    }));
    m.position.set(s.portal.x + 1, s.portal.y + 1.5, s.portal.z + 0.5);
    this.dungeonRoot.add(m);
    this.portalView = m;
  }

  private updatePortal() {
    if (this.portalView) (this.portalView.material as THREE.MeshBasicMaterial).opacity = 0.32 + 0.1 * Math.sin(this.time * Math.PI);
    const s = this.floors.get(this.depth)?.secret;
    const b = this.player.body;
    // The map clue is a hint, not a gate. Count actually standing inside the chamber, even without entering its portal.
    if (s && this.realm === 'dungeon' && inSecretRoom(s, b.x, b.y, b.z)) {
      if (this.journalAuthentic() && !this.keeper.unlocked('secret.room')) this.bus.emit('secretRoomEntered', { floor: s.floor });
      this.placeSecretGift(s);
    }
    const inside = !!s && inSecretPortal(s, b.x, b.y, b.z);
    if (inside && !this.inPortal) this.enterDimension(s!);
    this.inPortal = inside;
  }

  /** Into the dimension: the run's world lets its meshes go, its sound is held, and the dimension's page opens behind the
   *  spinner. If it does not start, the player is brought back. */
  private enterDimension(s: SecretRoom) {
    if (this.dimension || this.returning || this.loader.busy || this.sandbox) return;
    this.input.release();
    suspendAudio();
    this.loader.adopt(this.liveWorld());
    this.loader.enter(() => DimensionRealm.open(browserDimensionPage(), {
      complete: () => { this.keeper.recordPostit(); if(this.journalAuthentic())this.egoJournal.secret('hidden-dimension'); },
      leave: () => this.leaveDimension(s),
    })).then(realm => { this.dimension = realm as DimensionRealm; this.notePhotoPlace(); }).catch(err => {
      console.error('[dimension]', err);
      this.leaveDimension(s);
    });
  }

  /** Back from the dimension to the run it came from: the page goes, the run's chunks mesh again behind the spinner, and the
   *  player stands before the frame. A complete post-it has its practice placed when the room is found (placeSecretGift). */
  private leaveDimension(s: SecretRoom) {
    if (this.returning) return;
    this.dimension = null;
    this.loader.enter(() => new Promise<LiveRealm>(resolve => {
      this.restoreSet(this.realmHost().current());
      this.returning = () => resolve(this.liveWorld());
    })).then(() => {
      resumeAudio();
      this.teleport(s.portal.x + 1, s.portal.y, s.portal.z - 2);
      this.inPortal = false;
      this.notePhotoPlace();
    });
  }

  /** Once the dimension's post-it is complete (the save's `postit`), finding the secret room puts Remember Breathing in front
   *  of its portal (issue #595, DIMENSION §3). Once per run: nothing is placed while it lies in the world, is held, or was
   *  taken this run. The player picks it up there, by the usual touch rules. */
  private placeSecretGift(s: SecretRoom) {
    if (!this.keeper.postit || this.dimensionGiven || this.inventory.has('kiai')) return;
    if (this.pickups.list.some(q => q.item?.id === 'kiai' && !q.taken)) return;
    const def = this.runItemById.get('kiai');
    if (!def) return;
    const { x, y, z } = secretGiftSpot(s);
    this.pickups.add('item', x, y, z, -1, def);
  }

  /** Remember Breathing was taken from the secret room (issue #595): the run has its copy, and the mastery achievement
   *  counts it the first time. The only source of the practice is that room, so every taken copy comes through here. */
  private collectSecretGift() {
    this.dimensionGiven = true;
    if (this.journalAuthentic() && this.inventory.has('kiai')) this.bus.emit('secretBreathingAcquired', { floor: this.depth });
  }

  /** A new run never starts inside the dimension: its page goes at once, with nothing given. */
  private closeDimension() {
    if (!this.dimension && !this.returning) return;
    this.dimension?.release();
    this.dimension = null;
    this.returning = null;
    resumeAudio();
  }

  private disposeSet(set: RealmSet) {
    set.chunks.dispose();
    set.pickups.dispose();
    set.enemies.dispose();
  }

  // ───────────────────────── items ─────────────────────────

  private makeApi(): HostApi {
    const game = this;
    return {
      get bus() { return game.bus; },
      stats: () => this.stats.all,
      has: id => this.inventory.has(id),
      hasTag: tag => this.inventory.hasTag(tag),
      held: () => this.player.hand.filter((c): c is number => typeof c === 'number'),
      rng: () => this.rng.stream('drops'), // replaced per item copy by the inventory
      time: () => this.time,
      runTime: () => Math.max(0, this.time - this.playStart),
      projectionRoom: id => {
        const e = this.egoEnemies?.get(id) ?? this.enemies.get(id);
        if (!e || e.spec.kind === 'creature') return null;
        return `${this.egoEnemies ? 'ego' : this.realm}:${e.room}`;
      },
      memory: () => ({}), // replaced per practice by the inventory
      materialAt: (x, y, z) => (this.egoWorld??this.world).get(x, y, z),
      damageBlock: (x, y, z, a, kind, src) => this.damageBlock(x, y, z, a, kind, src),
      repairBlock: (x, y, z, a, src) => this.repairBlock(x, y, z, a, src),
      explode: (x, y, z, r, d, src, actorMultiplier = 1) => this.explode(x, y, z, r, d, src, this.player.id, BLAST_ACTOR_DAMAGE * actorMultiplier),
      symbolicBomb: (x, y, z, r, d, actorMultiplier, polarity) => {
        // Preserve the cube's hardness and Symbolic Act bonus while sharing player bomb stat modifiers.
        const radius = r * this.stats.get('bombRadius') / BASE_STATS.bombRadius;
        const damage = d * this.stats.get('bombDamage') / BASE_STATS.bombDamage;
        if (polarity === 'positive') this.loveBlast(x, y, z, 'bomb', radius, damage, BLAST_ACTOR_DAMAGE * actorMultiplier);
        else this.explode(x, y, z, radius, damage, 'bomb', this.player.id, BLAST_ACTOR_DAMAGE * actorMultiplier);
      },
      furyBlast: (x, y, z, furyPolarity) => {
        this.blasts.push({ x, y, z, radius: this.stats.get('bombRadius'), damage: 0, actorDamage: BLAST_ACTOR_DAMAGE,
          source: 'kindling', owner: this.player.id, furyPolarity });
      },
      spawnDebris: (m, x, y, z, vx, vy, vz) => { (this.egoBlocks?.debris??this.debris).spawn(m, x, y, z, vx, vy, vz); },
      message: (owner, id, params) => this.hud.effectToast(owner, id, params),
      defer: fn => this.bus.defer(fn),
      heal: (n, src = 'item') => this.heal(n * HALF_HEART, src),
      damagePlayer: (n, src = 'item') => this.damagePlayer(n, 'item', src, this.player.id),
      player: () => this.player.id,
      isPlayer: id => id === this.player.id,
      isAlliedProjection: id => {
        const e = typeof id === 'number' ? this.enemies.get(id) : undefined;
        return !!e && e.faction === 'self' && e.spec.kind !== 'creature';
      },
      collect: (kind, n) => this.collect(kind, n),
      counts: () => ({ keys: this.player.keys, bombs: this.player.bombs, hp: this.player.hp, maxHp: this.maxHp }),
      spawnPickup: (kind, x, y, z) => { this.ejectReward(this.pickups.add(kind, x, y, z, this.room, null, 0.3), 3.2, 4); },
      revisitClearedRoom: room => this.revisitClearedRoom(room),
      pulse: (x, y, z, r, d, k, c, src, wave) => this.withEgoBlocks(()=>this.pulse(x,y,z,r,d,k,c,src,wave)),
      arc: (x, y, z, to, d, src, pol, branched) => this.arc(x, y, z, to, d, src, pol, branched),
      insightFan: (x, y, z, r, polarity, branched) => this.insightFan(x, y, z, r, polarity, branched),
      nearestProjection: (x, y, z, r, except, allies) => this.withEgoBlocks(()=>this.nearestProjection(x,y,z,r,except,allies)),
      actorAt: id => { const a = this.egoEnemies?.get(id)??this.actors.get(id); return a ? { x: a.body.x, y: a.body.y + a.body.h / 2, z: a.body.z } : null; },
      shove: (id, dx, dz, s) => this.shove(id, dx, dz, s),
      freeze: (id, s) => this.freezeAt(id, s),
      frighten: id => this.frighten(id),
      igniteArea: (x, y, z, r) => this.igniteArea(x, y, z, r),
      igniteFireRing: (x, y, z, r) => igniteFireRing(this.world, (a, b, c) => this.solid(a, b, c), x, y, z, r),
      shieldFire: (x, y, z, r, s) => this.shieldFire(x, y, z, r, s),
      convertFluid: (x, y, z, from, to, cap, src) => this.convertFluid(x, y, z, from, to, cap, src),
      tempWater: (x, y, z, s) => this.placeTempWater(x, y, z, s),
      launch: (spec, x, y, z, dx, dy, dz) => {
        if(this.egoWorld&&spec.polarity==='positive')return;
        (this.egoIntents??this.intents).fire(spec,new THREE.Vector3(x,y,z),new THREE.Vector3(dx,dy,dz),new THREE.Vector3());
      },
      intentsHere: () => this.egoIntents ? this.egoIntents.within(()=>true) : this.intents.within(() => true),
      tagCube: (cube, tag) => this.egoBlocks ? this.withEgoBlocks(()=>this.tagCube(cube,tag)) : this.tagCube(cube, tag),
      placeBlock: (x, y, z, m, src) => this.placeItemBlock(x, y, z, m, src),
      consumeCopy: id => this.loseItem(id),
      playerFeet: () => ({ x: this.player.body.x, y: this.player.body.y, z: this.player.body.z }),
      checkpoint: () => this.respawn ? { ...this.respawn } : null,
      setCheckpoint: (x, y, z) => this.setRespawn({ x, y, z }),
      teleportPlayer: (x, y, z) => this.teleportPlayer(x, y, z),
      invulnerable: s => { this.player.invulnT = Math.max(this.player.invulnT, s); },
      grantStatus: (id, s, o) => this.grantStatus(id, s, o),
      burst: (x, y, z, color, n) => (this.egoFeedback?.particles??this.particles).burst(x, y, z, color, n, 2.2, 0.07),
      chime: () => sfx3.reveal(),
    };
  }

  /** Loses one copy of a practice. A checkpoint lasts while an item that carries the checkpoint tag is held. */
  loseItem(id: string): boolean {
    if (!this.inventory.lose(id)) return false;
    const def = this.runItemById.get(id);
    if (def?.maxCopies !== undefined) this.pools.syncCopyCapacity(def, this.inventory.copyCount(id));
    if (this.respawn && !this.inventory.hasTag(CHECKPOINT_TAG)) this.setRespawn(null);
    this.hud.setItems(this.inventory.items.map(i => i.def));
    return true;
  }

  /** Loses the exact chosen practice copy, retaining the others' own stacks. */
  loseItemCopy(uid: number): boolean {
    const lost = this.inventory.items.find(i => i.uid === uid)?.def;
    if (!this.inventory.loseCopy(uid)) return false;
    if (lost?.maxCopies !== undefined) this.pools.syncCopyCapacity(lost, this.inventory.copyCount(lost.id));
    if (this.respawn && !this.inventory.hasTag(CHECKPOINT_TAG)) this.setRespawn(null);
    this.hud.setItems(this.inventory.items.map(i => i.def));
    return true;
  }

  /** Sets the run's checkpoint to the free standing cell nearest the feet `at`, or clears it (null). */
  private setRespawn(at: Spot | null) {
    this.respawn = at ? standingSpot((x, y, z) => this.solid(x, y, z), at.x, at.y, at.z) ?? at : null;
    this.checkpointMark.place(this.respawn);
  }

  /**
   * Moves the player to the free cell nearest the feet (x, y, z) and opens every door that would keep them out of a
   * room they just left: a room sealed by its projections, a challenge in progress, a boss room still standing. The
   * room keeps its state, so entering it again seals it again; no door the player can't get back through stays shut.
   */
  private teleportPlayer(x: number, y: number, z: number) {
    const at = standingSpot((a, b, c) => this.solid(a, b, c), x, y, z) ?? { x, y, z };
    this.teleport(at.x, at.y, at.z);
    const here = this.below ? this.roomAt(at.x, at.y + 0.1, at.z)?.id ?? null : null;
    const live = new Set<number>();
    for (const [id, st] of this.roomState) if (st.sealed && !st.cleared) live.add(id);
    for (const [id, c] of this.challenges) if (c.active) live.add(id);
    for (const b of this.bossRooms.values()) if (b.spawned && !b.defeated) live.add(b.room);
    for (const id of releasedRooms([...live], here)) {
      this.doors.seal(id, false);
      const st = this.roomState.get(id);
      if (st) st.sealed = false;
    }
    if (here !== null && live.has(here)) this.doors.seal(here, true);
  }

  /** What weapons may do: everything through the shared damage pipeline (docs/architecture/WEAPONS.md). */
  private makeWeaponHost(): WeaponHost {
    const p = this.player;
    return {
      stats: () => this.stats.all,
      beamStats: () => this.castingStats(),
      spectralPass: (x, y, z) => this.spectralPass(x, y, z),
      spectralBoundary: (x, y, z) => this.spectralBoundary(x, y, z),
      eye: () => p.eye,
      forward: () => p.forward,
      casting: () => this.input.held('cast') && !this.hands.holding,
      // a beam is a shot first: `fire` runs as for an intention (Dual Process, Eye Contact...), and a cancel gives the charge back
      shot: () => {
        const ev = this.bus.emit('fire', { intent: intentFromStats(this.castingStats(), this.polarity) });
        if (ev.cancelled) return null;
        if (ev.intent.resonance) ev.intent.damage *= 1 + ev.intent.resonance * this.api.intentsHere();
        return ev.intent;
      },
      patienceBeam: () => this.patience?.consume(this.inventory?.has('kaizen') ?? false) ?? false,
      strike: (weapon, damage, mining, reach, shot) => {
        const ev = this.bus.emit('strike', { weapon, damage, mining, reach, color: pal('light.hot'), tags: new Set(), polarity: this.polarity });
        if (ev.cancelled) return null;
        // the stroke carries the shot's tags, volley and shape; its damage and mining are the strike's
        const base = shot ?? intentFromStats(this.stats.all, this.polarity);
        const intent = { ...base, damage: ev.damage, mining: ev.mining, tags: new Set([...base.tags, ...ev.tags]) };
        this.stroke = { polarity: this.polarity, warmed: new Set(), intent, weapon };
        this.strikeDebris = STRIKE_DEBRIS[weapon];
        return { damage: ev.damage, mining: ev.mining, reach: ev.reach, tags: ev.tags, polarity: this.stroke.polarity };
      },
      nearestBlock: (x, y, z, range) => {
        const c = this.nearestSolid(new THREE.Vector3(x, y, z), range);
        return c ? { x: c.x, y: c.y, z: c.z } : null;
      },
      solid: (x, y, z) => this.solid(x, y, z),
      // a positive stroke only reaches blocks it can mend: the damaged ones
      tier: (x, y, z) => mat(this.world.get(x, y, z)).tier,
      absorbAt: (x, y, z, radius) => this.absorbBlocksAt(x, y, z, radius),
      breakable: (x, y, z) => {
        const id = this.world.get(x, y, z);
        if (id === AIR || !isFinite(mat(id).hp)) return false;
        if (this.stroke.polarity === 'negative') return true;
        // law 3.2: a positive stroke that takes a placed block removes it, as a positive shot does
        if (this.skyPositiveBlock(x, y, z, this.stroke.weapon)) return true;
        return this.world.damaged.has(this.damageKey(x, y, z));
      },
      // a clean cut: far more than any block's HP, so armor never saves it (hooks still may)
      cut: (x, y, z, source) => {
        if (this.stroke.polarity === 'positive') { if (!this.skyPositiveBlock(x, y, z, this.stroke.weapon)) this.repairBlock(x, y, z, 1e6, 'cut'); }
        else this.damageBlock(x, y, z, 1e6, 'cut', source, this.strikeDebris-- > 0);
      },
      burn: (x, y, z, amount, source, face) => {
        if (this.stroke.polarity === 'positive') {
          if (this.skyPositiveBlock(x, y, z, this.stroke.weapon)) return true;
          this.repairBlock(x, y, z, amount, 'burn');
          return false;
        }
        return this.damageBlock(x, y, z, amount, 'beam', source, true, face);
      },
      affirmBeam: hit => this.inventory.has('affirmation') &&
        this.placeItemBlock(hit.x + hit.nx, hit.y + hit.ny, hit.z + hit.nz,
          this.world.get(hit.x, hit.y, hit.z), 'affirmation'),
      // a stroke that reaches the alembic brews at it, exactly as a shot does (intentHitsBlock)
      answer: (x, y, z) => { if (this.world.get(x, y, z) === MAT.alembic) this.hitLab(x, y, z, this.stroke.polarity); },
      bounced: event => { this.bus.emit('intentBounce', event); },
      beamBlockHit: (hit, point, dir, intent) => {
        this.intentHit('block', -1, point, new THREE.Vector3(hit.nx, hit.ny, hit.nz),
          dir.clone().multiplyScalar(intent.speed), intent, { x: hit.x, y: hit.y, z: hit.z });
      },
      targets: () => [
        ...this.router.targets(this.stroke.polarity),
        ...this.enemies.list
          .filter(e => e.alive && e.spawning <= 0 && this.meets(e, this.stroke.polarity))
          .map(e => ({ id: e.id, x: e.body.x, y: e.body.y, z: e.body.z, hw: e.body.hw, h: e.body.h })),
      ],
      shield: (from, to) => {
        const met = this.router.shieldCross(from, to);
        return met ? { id: met.id, at: from.clone().lerp(to, met.t) } : null;
      },
      hit: (id, damage, kx, kz, source, beamIntent, at) => {
        const warm = !this.stroke.warmed.has(id);
        this.stroke.warmed.add(id);
        this.intentTouch(id, damage, kx, kz, source === 'beam' ? 'beam' : 'cut', source, this.stroke.polarity, warm, undefined, at ?? this.player.eye);
        // a routed actor takes the stroke through the router alone: no projection effects reach it
        if (warm && source !== 'blade' && this.stroke.intent && !this.router.owns(id)) this.strokeHit(id, kx, kz, beamIntent ?? this.stroke.intent);
      },
      clearProjectiles: inside => { this.enemies.clearProjectiles(p.faction, inside); for (const c of this.clones?.values() ?? []) c.intents.sweep(inside); },
      sweep: (points, damage) => this.wormBreath(points, damage),
      clearCubes: (inside, seen) => this.clearCubesIn(inside, undefined, seen),
      touchCubes: (reach, knock, seen) => this.touchCubesIn(reach, knock, seen),
      sliceCubes: (inside, along, across) => this.clearCubesIn(inside, { along, across }),
      particles: (x, y, z, c, n, s, size) => this.particles.burst(x, y, z, c, n, s, size),
      shake: s => this.hud.shake(s),
      // a weapon that replaces the shot does not take the turn: it swings from the hand that is next
      swingHands: () => this.hands.fire(this.castHand()),
      chargeHands: k => this.hands.charge(k),
      sound: name => sfx2[name](),
    };
  }

  /**
   * Destroys the loose cubes for which `inside` is true (bombs in reach go off). With a `slash`, the
   * first few are shown cut in two along it, Beat Saber style; the rest turn to dust.
   */
  private clearCubesIn(inside: (x: number, y: number, z: number) => boolean, slash?: { along: THREE.Vector3; across: THREE.Vector3 }, chargedThisBreath?: Set<number>) {
    const d = this.debris;
    let fxLeft = 6, slices = SLICED_CUBES_PER_STRIKE;
    for (let i = 0; i < d.max; i++) {
      if (!d.isAlive(i)) continue;
      const i3 = i * 3, x = d.pos[i3], y = d.pos[i3 + 1], z = d.pos[i3 + 2];
      if (!inside(x, y, z)) continue;
      if (d.isBomb(i)) { d.fuse[i] = Math.min(d.fuse[i], 0.05); continue; }
      if (chargedThisBreath && this.inventory?.has('rapport') && this.tryChargeCube(i, 'negative', chargedThisBreath)) continue;
      if (slash && slices-- > 0) {
        this.cutHalves.cut(d.material[i], new THREE.Vector3(x, y, z), slash.along, slash.across, this.player.forward, 3.2 + fx.range(0, 1.2));
        this.noteBreakFx(CUT_HALF_LIFE);
        if (fxLeft-- > 0) this.noteBreakFx(this.particles.burst(x, y, z, pal('light.hot'), 4, 2, 0.05));
      } else if (fxLeft-- > 0) this.noteBreakFx(this.particles.burst(x, y, z, mat(d.material[i]).colors[0], 8, 3, 0.08));
      d.remove(i);
    }
  }

  /** The inventory decides the weapon; swapping drops any charge or strike in progress. */
  private syncWeapon() {
    const id = this.inventory.weapon;
    if (id === this.weaponId) return;
    this.weapon?.dispose();
    this.weaponId = id;
    this.weapon = createWeapon(id, this.scene, this.weaponHost);
  }

  private welcomeCompanion(id: string) {
    const gain = this.inventory.gain(id);
    if (!gain) return;
    this.showGain(id, gain, false);
    this.runSave?.request();
  }

  /** Gives an item (pedestal or console) with the full pickup feedback. */
  give(id: string) {
    if (this.runItemById.get(id)?.harmful) { this.grant(id); return; }
    const r = this.inventory.gain(id);
    if (!r) { console.warn('Unknown item:', id, '· available:', ITEMS.map(i => i.id)); return; }
    this.showGain(id, r);
  }

  /** The feedback of a practice just gained: the pools and the Roots' reoffer, the event, the banner and the cues. Shared by a
   *  pedestal or console gift and a reroll's new practice (issue #345). */
  private showGain(id: string, r: GainResult, poolMoves = true) {
    // a copy that leaves no pool (a duplicate of a held practice, a reflection of one lying in the room) does not move the pools
    if (poolMoves) this.pools.gained(r.instance.def, r.instance.def.maxCopies === undefined ? undefined : this.inventory.copyCount(id));
    else if (r.instance.def.maxCopies !== undefined) this.pools.syncCopyCapacity(r.instance.def, this.inventory.copyCount(id));
    this.reofferRoots(id);
    const def = r.instance.def;
    this.bus.emit('itemGained', { id, uid: r.instance.uid });
    for (const s of r.newSynergies) this.bus.emit('synergyOn', { synergy: s.id });
    this.clampHealth();
    this.hud.setItems(this.inventory.items.map(i => i.def));
    if (this.pickupPreview !== false) this.hud.itemBanner(def, r.changes, r.newSynergies, this);
    this.hud.flash(def.color);
    if (this.pickupPreview !== false) this.hands.holdUp(def);
    const b = this.player.body;
    this.particles.burst(b.x, b.y + 1.6, b.z, def.color, 30, 4, 0.08);
    this.particles.burst(b.x, b.y + 1.6, b.z, pal('light.core'), 16, 3, 0.06);
    if (def.quality === TIER_FOUR_QUALITY) sfx2.rareItem(); else sfx2.item(def.quality);
    sfxStat.changes(r.changes);
    if (r.newSynergies.length) sfxStat.synergy();
  }

  // ───────────────────────── health ─────────────────────────

  private clampHealth() {
    this.player.hp = Math.min(this.player.hp, this.maxHp);
  }

  /** The player's health now in points: the hearts and every layer over them. */
  private playerHealth() { return this.player.hp + this.player.layers.reduce((a, l) => a + l.hp, 0); }

  /**
   * Discovered variations and exterior creatures that left a part in this run.
   */
  get recipeDiscoveries(): readonly string[] {
    return [...(this.meta.firsts?.bestiary ?? []), ...this.exteriorPartClaims];
  }

  get bestiarySightings(): readonly string[] {
    return [...(this.meta.seen ?? []), ...this.exteriorPartClaims];
  }

  private *sightCandidates(): Generator<SightCandidate> {
    if (!this.below) {
      for (const a of this.sky?.creatures.all() ?? []) if (a.alive && a.spawning <= 0) yield { id: `${a.role === 'deity' ? 'guardian' : 'herd'}-${a.animal}`, body: a.body, range: 96 };
      return;
    }
    for (const e of this.enemies.list) if (e.alive && e.spawning <= 0 && !e.hidden) yield { id: seenId(e.spec, e.tier, e.faction === 'self'), body: e.body };
    for (const g of this.iceGuards?.active ? this.iceGuards.guards : []) yield { id: 'ice-giant', body: { x: g.x, y: g.y, z: g.z, hw: g.coreHalf, h: g.height }, range: 96 };
    if (this.worm && !['hidden', 'telegraph', 'gone'].includes(this.worm.state)) yield { id: 'worm', body: { ...this.worm.head, hw: 2, h: 4 }, range: 96 };
  }

  private lookAround(dt: number) {
    this.sightT -= dt;
    if (this.sightT > 0) return;
    this.sightT = SIGHT_EVERY_S;
    if (!this.keeper.live || this.keeper.debugRun) return;
    const { x, y, z } = this.camera.position;
    this.sightFrustum.setFromProjectionMatrix(this.frustumM.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    const eyes: SightEyes = {
      x, y, z,
      inFrame: b => this.sightFrustum.intersectsBox(this.sightBox.set(this.sightBox.min.set(b.x - b.hw, b.y, b.z - b.hw), this.sightBox.max.set(b.x + b.hw, b.y + b.h, b.z + b.hw))),
      clear: (tx, ty, tz) => {
        const d = Math.hypot(tx - x, ty - y, tz - z);
        return d < 0.01 || !raycastVoxels((a, b, c) => this.world.solid(a, b, c), x, y, z, (tx - x) / d, (ty - y) / d, (tz - z) / d, d);
      },
    };
    this.keeper.recordSeen(trulySeen(eyes, this.sightCandidates(), new Set(this.meta.seen ?? [])));
  }

  /**
   * The two recipe books. The original opens while its practice is held, and stays open once it was held in any run
   * (issue #379). Nourishment opens while held, once discovered (its first acquisition, Every Way Out or the Panda won),
   * and on the Every Way Out unlock of an older save, which is read here and never written.
   */
  get recipeAccess(): RecipeAccess {
    return {
      recipes: this.stats.get('recipes') >= 1 || this.keeper.discoveredPractice(SECRETS_ITEM),
      nourishment: this.inventory.has(NOURISHMENT_ITEM) || this.keeper.discoveredPractice(NOURISHMENT_ITEM) || this.keeper.unlocked(NOURISHMENT_ACHIEVEMENT),
    };
  }

  /** A sandbox, lab or newer read-only profile can acknowledge the notice only for this session. */
  get sessionOnlyRecipeVisits(): boolean { return !this.keeper.live || !!this.meta.readOnly; }

  openedRecipeBook(tab: RecipeTab): void {
    if (this.recipeAccess[tab]) this.keeper.openedRecipeBook(tab);
  }

  /** The player's maximum health in points (heart containers × HEART). */
  get maxHp() { return Math.floor(this.stats.get('maxHearts')) * HEART; }

  /** Hurts the player by half-hearts (console, items): `damageActor` in points. */
  damagePlayer(halfHearts: number, kind: DamageKind, source: string, owner: Owner): boolean {
    return this.damageActor(this.player, halfHearts * HALF_HEART, kind, source, owner);
  }

  /**
   * The one damage pipeline for every actor (docs/architecture/ACTORS.md §3): `amount` in damage
   * points through `actorDamage`. Projections lose HP and are knocked back along (kx, kz); the
   * player loses exactly those points (shown as quarter hearts) and gets invulnerability.
   * Returns true if the hit landed.
   */
  damageActor(t: Actor, amount: number, kind: DamageKind, source: string, owner: Owner, kx = 0, kz = 0, intent?: IntentTouch, from: HurtFrom | null = null): boolean {
    const p = this.player;
    // a sky actor has no health the dungeon can take, and no Enemies entry to hurt (SKY.md §5.2)
    if (t.kind === 'sky') return false;
    if (!t.alive || t.spawning > 0 || amount <= 0 || (t !== p && isResident(t))) return false;
    if (t.kind === 'projection' && this.awayFromPlayer(t as Enemy)) return false;
    if (t === p && p.invulnT > 0) return false;
    if (t === p && p.starT > 0 && kind !== 'toll') return false;
    if (t === p && p.shielded && kind !== 'toll') return false;
    const clone = t !== p ? this.clones?.get(t.id) : undefined;
    if (clone && !clone.open(kind, kind === 'beam' && intent?.warm === false)) return false;
    if (t.kind === 'projection' && kind === 'explosion' && owner !== p.id && (t as Enemy).spec.kind === 'creature') { t.body.vx += kx; t.body.vz += kz; return false; }
    const ally = t !== p && !intent && t.faction === 'projection' && this.allyOwns(owner);
    const ev = this.bus.emit('actorDamage', {
      target: t.id, targetKind: t.kind, def: t.def, amount, kind, source, owner,
      knockback: t === p ? 1 : 3, cause: this.blasts.current ?? undefined, polarity: intent?.polarity ?? null, ally, befriend: false,
    });
    if (ev.cancelled) return false;
    if (clone) return this.hurtClone(t as Enemy, clone, ev.amount, kind, source, owner, kx * ev.knockback, kz * ev.knockback, intent);
    if (t !== p && ally && ev.befriend) return this.intentTouch(t.id, ev.amount, kx, kz, kind, source, 'positive', true, true);
    if(t!==p&&this.egoEnemies&&this.egoEnemies.get(t.id)===t){
      return this.egoFeedback?.hit(this.egoEnemies,t as Enemy,ev.amount,kx,kz,ev.knockback)??false;
    }
    if (t !== p) {
      const e = t as Enemy, eb = e.body, pb = p.body;
      // Only the player's own harmful actor hit with both bodies submerged; keep knockback, mending,
      // block damage and the order/cancellation of existing actorDamage hooks unchanged.
      const wetStrike = owner === p.id && e.faction !== 'self' && intent?.polarity !== 'positive'
        && ev.amount > 0 && wuWeiAttackKind(kind) && this.inventory?.has(FREEDIVING_ID)
        && this.elementAt(pb.x, pb.y + p.eyeHeight, pb.z)?.key === 'water'
        && this.elementAt(eb.x, eb.y + eb.h * .8, eb.z)?.key === 'water';
      const hit = this.hurtEnemy(e, wetStrike ? wuWeiDamage(ev.amount) : ev.amount,
        kx * ev.knockback, kz * ev.knockback, intent, this.hostileIntent(kind, owner), owner === p.id);
      // only the player's own harm counts toward the genocide route: lava, fire and projections never do
      if (owner === p.id && (!e.alive || e.hidden) && e.tags.has('habitat') && !e.tags.has(SLAIN)) this.slay(e);
      return hit;
    }
    if (ev.amount <= 0) return false;
    // Only a genuinely damaging impact enters the final player-specific gate. Stone hearts can
    // round a tiny hit down to zero: preserve their usual response without spending a dodge roll.
    const effectiveDamage = kind !== 'toll' && p.layers.at(-1)?.kind === 'stone' ? stoneHalve(ev.amount) : ev.amount;
    if (effectiveDamage > 0 && this.bus.emit('playerDamage', { amount: effectiveDamage, kind, source, owner }).cancelled) return false;
    if (p.blood) { p.blood = null; sfxHeart.bloodEnd(); this.hud.toast('heart.bloodBroken'); }
    const hit = landHit(p.layers, ev.amount, kind !== 'toll');
    if (hit.halved) { sfxHeart.stoneHit(); this.particles.burst(p.body.x, p.body.y + 1.2, p.body.z, pal(HEART_FX.stone), 10, 2.5, 0.07); }
    for (const k of hit.lost) this.heartLost(k);
    const lostHp = Math.min(p.hp, hit.rest);
    p.hp = Math.max(0, p.hp - hit.rest);
    const actualLoss = hit.dealt - hit.rest + lostHp;
    if (actualLoss > 0) {
      const b = p.body;
      this.bus.emit('playerHeartLoss', { amount: actualLoss, x: b.x, y: b.y + b.h / 2, z: b.z, polarity: this.polarity });
    }
    p.invulnT = this.stats.get('invuln');
    this.hurtFeedback(from, ev.knockback, ev.amount, source !== 'ego-charge');
    if (p.hp <= 0) {
      const d = this.bus.emit('death', { source });
      if (d.cancelled) { p.hp = Math.max(1, p.hp); return true; }
      this.finishDeath(source, owner);
    }
    return true;
  }

  private hurtClone(e: Enemy, clone: Clone, amount: number, kind: DamageKind, source: string, owner: Owner, kx: number, kz: number, intent?: IntentTouch): boolean {
    const dealt = clone.take(amount, kind, source, owner);
    if (dealt <= 0) return false;
    const harm = intent?.polarity !== 'positive', before = e.hp;
    if (!this.hurtEnemy(e, dealt, 0, 0, intent, this.hostileIntent(kind, owner), owner === this.player.id)) return false;
    if (!e.alive || e.faction !== 'projection') return true;
    clone.player.push(kx, 0, kz);
    clone.struck(Math.abs(before - e.hp), harm, kind === 'beam');
    return true;
  }

  private finishDeath(source: string, owner: Owner) {
    const p = this.player;
    this.noteHellArrival(); // A fatal landing into the sea still reached it.
    p.hp = 0;
    p.dead = true;
    if(this.journalAuthentic()){this.egoJournal.finish('ended');this.egoJournal.flush();}
    this.clearOuterEpic();
    // death ends the run and its save, before the death screen shows (RUN-SAVE §10): Continue never offers it
    void this.runSave?.discard();
    this.bus.emit('playerDied', { floor: this.egoPhase ? 10 : bandOf(p.body.y), source });
    this.bus.emit('actorDeath', { target: p.id, targetKind: 'player', def: 'player', x: p.body.x, y: p.body.y, z: p.body.z, drops: [] });
    sfx3.death();
    this.hud.showDeath(this.maxDepth, this.inventory.items.map(i => i.def), source, typeof owner === 'number' ? this.projectionTier.get(owner) : undefined,
      this.journalAuthentic() && !this.runDebug ? { ask: this.dreamAnswers.next(source), lived: this.egoJournal.summary() } : undefined);
    this.dreamT = 0;
    this.endRoots();
    // the Echo remembers where this run faded (ECHO.md): the deepest floor reached, and one thing the death kept (drawn from
    // the run's 'echo' stream only, so no other draw moves)
    const kept = keepForEcho({ bombs: p.bombs, keys: p.keys, practices: this.inventory.items.map(i => i.def) }, this.rng.stream('echo'));
    this.keeper.recordFade(this.maxDepth, kept);
  }

  /** Breaking the last block of the Outer Void's crust exposes its natural cavern. */
  private digFall(x: number, y: number, z: number) {
    const t = this.dw?.terrain, b = this.player.body;
    if (!t || this.player.dead || this.world.inside(x, y, z)) return;
    if (Math.floor(b.x) !== x || Math.floor(b.z) !== z || Math.floor(b.y) - 1 !== y) return;
    if (!t.trapped(x, y - 1, z)) return;
    this.falling = true;
    this.burningDue = BURNING_LANDING_S;
  }

  // ───────────────────────── the deep desert's worm (issue #354, worm-desert/WORM.md) ─────────────────────────

  /** The run's worm: in every run with the Outer Void, never in the sandbox. Its moves draw from the run's `worm` fork. */
  private newWorm(sandbox: boolean): SandWorm | null {
    const t = this.dw.terrain;
    if (!t || sandbox) return null;
    const rng = this.rng.fork('worm');
    this.wormRng = rng;
    const [cx, cz] = wormDesertCentre(t.cx, t.cz);
    const solid = (x: number, y: number, z: number) => this.solid(x, y, z);
    this.wormView ??= new WormView(this.dungeonRoot);
    return new SandWorm({
      ground: (x, z) => SURFACE_Y + t.height(Math.floor(x), Math.floor(z)) + 1,
      random: () => rng.next(),
      crack: (x, z) => this.wormCrack(x, z),
      // the ambush is heard before it is seen: a loud tremor and a long shake with the first crack (owner)
      rumble: () => { sfx3.tremor(); this.hud.shake(0.9); },
      // the worm burrows only in its deep desert, never into a cell the player's body is in (worm-desert/README.md)
      excavatesLandmarks: t.biomes.outerLandmarks?.desert !== undefined,
      footing: (x, y, z) => {
        const m = this.world.get(x, y, z);
        return m === MAT.diamond ? 'diamond' : m === MAT.sand ? 'sand' : 'other';
      },
      returnDraw: appearance => this.rng.fork('worm-return', appearance).next(),
      firstCallDraw: () => this.rng.fork('worm-first-call').next(),
      habitat: (x, z) => t.biomes.desertInterior(x, z, Math.hypot(WORM.radius, WORM.plate / 2)),
      guardianRipple: (x, y, z) => {
        this.particles.burstRamp(x, y + .05, z, mat(MAT.sand).colors, 7, .8, .05);
        sfxWorld.sandSettle(x, y, z);
      },
      isSand: (x, y, z) => this.world.get(x, y, z) === MAT.sand,
      solidTerrain: solid,
      dismountHazard: (x, y, z) => {
        const element = elemDef(this.world.elemAt(x, y, z));
        return !!element && (!!element.fluid || element.harm > 0);
      },
      burrow: (x, y, z) => {
        if (!t.deepAt(x, z) || this.bodyIn(x, y, z)) return;
        if (!t.biomes.outerLandmarks?.desert) { this.sandFall.remove(x, y, z); return; }
        const material = this.world.get(x, y, z);
        if (material !== AIR && !this.outerChestSupportAt(x, y, z) &&
            !sheltersDesertChest(this.world, SURFACE_Y, x, y, z, material) &&
            !this.desertStationFoundation(x, y, z)) this.sandFall.remove(x, y, z);
      },
    }, cx, cz);
  }

  /** A v50/v51 biome has no ice landmark: do not retrofit defenders or terrain edits into those runs. */
  private newIceGuards(sandbox: boolean): IceGiants | null {
    const t = this.dw.terrain;
    const castle = t?.biomes.outerLandmarks?.ice?.structure;
    if (!t || sandbox || !castle) return null;
    const protectedGround = (x: number, z: number) => x >= castle.x0 && x <= castle.x1 && z >= castle.z0 && z <= castle.z1;
    // Cache the small set of repeated stance/line columns, but never across changes to the terrain.
    let revision = -1;
    const solids = new Map<number, boolean>(), floors = new Map<number, number>();
    const columnKey = (x: number, z: number) => this.dw.damageKey(x, 0, z);
    const refresh = () => {
      if (revision !== this.dw.version || solids.size > 32768 || floors.size > 4096) {
        solids.clear();
        floors.clear();
        revision = this.dw.version;
      }
    };
    const solid = (x: number, y: number, z: number) => {
      refresh();
      const key = this.dw.damageKey(x, y, z), known = solids.get(key);
      if (known !== undefined) return known;
      const value = this.dw.solid(x, y, z);
      solids.set(key, value);
      return value;
    };
    const ground = (x: number, z: number) => {
      x = Math.floor(x); z = Math.floor(z);
      refresh();
      const key = columnKey(x, z), known = floors.get(key);
      if (known !== undefined) return known;
      const natural = SURFACE_Y + t.height(x, z);
      let value = -Infinity;
      for (let y = natural + 1; y >= natural - 6; y--) if (solid(x, y, z)) {
        // A thin ledge or ice pad is ground. A growing spire/wall is not a staircase the giants walk up.
        if (y === natural + 1 && solid(x, y + 1, z) && solid(x, y - 1, z)) continue;
        value = y + 1;
        break;
      }
      floors.set(key, value);
      return value;
    };
    const writeFoot = (x: number, y: number, z: number, value: number) => {
      refresh();
      const before = this.dw.version;
      this.dw.set(x, y, z, value);
      // A single local edit changes only one solid and one ground column. If a
      // callback changed anything else, let the ordinary revision guard clear all.
      if (this.dw.version === before + 1) {
        solids.delete(this.dw.damageKey(x, y, z));
        floors.delete(columnKey(x, z));
        revision = this.dw.version;
      }
    };
    const canCrushIce = (x: number, y: number, z: number) => !protectedGround(x, z)
      && y > SURFACE_Y + t.height(x, z) && !t.hasEdit(x, y, z) && this.dw.get(x, y, z) === MAT.ice && t.base(x, y, z) === MAT.ice;
    const squad: IceGiants = new IceGiants(t.cx, t.cz, { ground, solid, protectedGround, canCrushIce,
      crushIce: (x, y, z) => {
        if (!squad.legal(x, z) || !canCrushIce(x, y, z) || this.bodyIn(x, y, z)) return false;
        writeFoot(x, y, z, AIR);
        // Chunk work and particle work remain finite even if every guard tries the same obstacle.
        this.particles.burst(x + .5, y + .5, z + .5, pal('cold.body'), 4, 1.65, .075);
        if (this.breakSfx++ < 2) spatial.cue('bolt', x + .5, y + .5, z + .5);
        return true;
      },
      step: (x, y, z, dx, dz) => {
        const sx = Math.abs(dx) >= Math.abs(dz) ? Math.sign(dx) : 0, sz = sx ? 0 : Math.sign(dz);
        // The trailing footprint chips a bounded swath of unedited natural ice. Check
        // each column separately: never undermine a sole, the castle, or player edits.
        for (const side of [0, -1, 1]) {
          const bx = x - sx + side * sz, bz = z - sz + side * sx, by = ground(bx, bz) - 1;
          if (Number.isFinite(by) && squad.legal(bx, bz) && !t.hasEdit(bx, by, bz) &&
              this.dw.get(bx, by, bz) === MAT.ice && t.base(bx, by, bz) === MAT.ice && !this.bodyIn(bx, by, bz) &&
              squad.canStampGround(bx, bz, solid(bx, by - 1, bz) ? by : -Infinity)) {
            writeFoot(bx, by, bz, AIR);
            this.particles.burst(bx + .5, by + .5, bz + .5, pal('cold.body'), 4, 1.65, .075);
          }
        }
        const distance = Math.hypot(this.player.body.x - x, this.player.body.z - z);
        if (distance < 22) {
          const shake = wardenFootstepShake(distance, prefersReducedMotion());
          if (shake > 0) this.hud.shake(shake);
          spatial.cue('quake', x + .5, y + 1, z + .5);
        }
        // Add at most one layer over original grade, never replace stone, player props, or the player's body.
        const gy = Math.min(y + 1, SURFACE_Y + t.height(x,z) + 1);
        if (squad.legal(x,z) && this.dw.get(x, gy, z) === AIR && !this.bodyIn(x, gy, z) &&
            squad.canStampGround(x, z, gy + 1)) writeFoot(x, gy, z, MAT.ice);
      },
      strike: n => { this.damageActor(this.player, n, 'contact', 'ice-giant', 'world'); },
      freeze: seconds => this.player.freeze(seconds),
      cue: (kind, { x, y, z }) => {
        if (kind === 'beam-charge') spatial.cue('field', x, y, z);
        else if (kind === 'beam-lock') spatial.cue('line', x, y, z);
        else if (kind === 'beam-fire') spatial.cue('sweep', x, y, z);
        else if (kind === 'beam-hit') spatial.cue('phase', x, y, z);
        else if (kind === 'stomp-windup') spatial.cue('wardenStompWindup', x, y, z);
        else if (kind === 'maul-windup') spatial.cue('wardenMaulWindup', x, y, z);
        else if (kind === 'stomp') spatial.cue('quake', x, y, z);
        else if (kind === 'hand') spatial.cue('sweep', x, y, z);
        if (kind === 'stomp' || kind === 'hand' || kind === 'beam-hit' || kind === 'beam-track' || kind === 'beam-charge')
          this.particles.burst(x, y + .14, z, pal('cold.body'), kind === 'beam-track' ? 4 : kind === 'beam-charge' ? 6 : 10,
            kind === 'beam-track' ? 1.4 : 2.5, .075);
      },
      isBeamIce: (x, y, z) => this.dw.get(x, y, z) === MAT.ice,
      placeBeamIce: (x, y, z) => {
        if (!squad.legal(x, z) || this.dw.get(x, y, z) !== AIR || !solid(x, y - 1, z) || this.bodyIn(x, y, z) ||
          this.enemies.list.some(e => e.alive && x + 1 > e.body.x - e.body.hw && x < e.body.x + e.body.hw &&
            y + 1 > e.body.y && y < e.body.y + e.body.h && z + 1 > e.body.z - e.body.hw && z < e.body.z + e.body.hw)) return false;
        writeFoot(x, y, z, MAT.ice);
        this.particles.burst(x + .5, y + .5, z + .5, mat(MAT.ice).colors[2], 9, 2.5, .08);
        spatial.cue('bolt', x + .5, y + .5, z + .5);
        return true;
      },
      shatter: (x,y,z,id) => { this.particles.burst(x, y, z, mat(MAT.ice).colors[2], 32, 6, 0.28); sfx.break(1); this.dropExteriorPart('ice-giant', `guard:${id}`, x, y, z); },
    }, this.seed);
    return squad;
  }

  /** One cell of the crack line: the top block of the column breaks if it is sand (one block, never a body's cell). */
  private wormCrack(x: number, z: number) {
    const t = this.dw.terrain;
    if (!t) return;
    const y = SURFACE_Y + t.height(x, z);
    if (this.world.get(x, y, z) !== MAT.sand || this.bodyIn(x, y, z) || this.outerChestSupportAt(x, y, z)) return;
    if (t.biomes.outerLandmarks?.desert || !t.deepAt(x, z)) {
      // A warning is dust, not an invisible dig ahead of the actual mouth.
      this.particles.burstRamp(x + .5, y + 1, z + .5, mat(MAT.sand).colors, 7, 1.6, .055);
      return;
    }
    this.world.set(x, y, z, AIR);
    this.particles.burst(x + 0.5, y + 0.9, z + 0.5, mat(MAT.sand).colors[0], 14, 3.5, 0.1);
    sfx.break(0);
  }

  private outerChestSupportAt(x: number, y: number, z: number): boolean {
    if (!this.dw.terrain?.biomes.outerLandmarks) return false;
    return this.chests.some(c => c.spec.outerId && c.spec.x === x && c.spec.z === z && c.spec.y - 1 === y);
  }

  /** The worm keeps the new station footprint and its one solid support course; other diamond is still diggable. */
  private desertStationFoundation(x: number, y: number, z: number): boolean {
    const terrain = this.dw.terrain;
    const stations = [...terrain?.biomes.outerLandmarks?.desert?.stations ?? [], ...this.homeStations()];
    return !!(terrain && stations.some(a => (y === terrain.surfaceY + a.d || y === terrain.surfaceY + a.d - 1) &&
      z === a.z && x >= a.x && x < a.x + stationWidth(a.kind)));
  }

  /** Whether the cell holds the player; never excavate a voxel through them. */
  private bodyIn(x: number, y: number, z: number): boolean {
    const b = this.player.body;
    return x + 1 > b.x - b.hw && x < b.x + b.hw && z + 1 > b.z - b.hw && z < b.z + b.hw && y + 1 > b.y && y < b.y + b.h;
  }

  private updateSand(dt: number) {
    if (!this.sandFall.pending) return;
    const excavates = this.dw.terrain?.biomes.outerLandmarks?.desert !== undefined;
    const blocked = (x: number, y: number, z: number) => this.bodyIn(x, y, z);

    const b = this.player.body;
    type Impact = { x: number; y: number; z: number; m: number; distance: number };
    const close = (x: number, y: number, z: number, m: number, radius: number, best?: Impact) => {
      const dd = (x + .5 - b.x) ** 2 + (y + .5 - b.y - this.player.eyeHeight) ** 2 + (z + .5 - b.z) ** 2;
      if (dd >= (best?.distance ?? radius * radius)) return best;
      return { x: x + .5, y: y + .5, z: z + .5, m, distance: dd };
    };
    let cut: Impact | undefined, rest: Impact | undefined;
    const hearCut = this.time >= this.wormCutFxAt, hearRest = this.time >= this.sandSettleFxAt;
    this.sandFall.step(this.world, undefined, blocked, excavates, {
      dt, keepPlayerGap: this.worm?.protectsSandFootprint(b),
      excavated: (x, y, z, m) => { if (hearCut) cut = close(x, y, z, m, 30, cut); },
      settled: (x, y, z) => { if (hearRest) rest = close(x, y, z, MAT.sand, 18, rest); },
    });
    if (cut) {
      this.wormCutFxAt = this.time + .22;
      this.particles.burstRamp(cut.x, cut.y + .3, cut.z, mat(cut.m).colors, 10, 4.2, .095);
      sfxWorld.wormCut(cut.x, cut.y, cut.z);
    }
    if (rest) {
      this.sandSettleFxAt = this.time + .27;
      this.particles.burstRamp(rest.x, rest.y + .46, rest.z, mat(MAT.sand).colors, 7, 1.1, .05);
      sfxWorld.sandSettle(rest.x, rest.y, rest.z);
    }
  }

  /** Like a projection, a player whose head is inside an actual solid takes regular ticks.
   * Edge/foot contact, fluids, and intentionally phased players are not entombed. */
  private playerHeadBuried(): boolean {
    const p = this.player, b = p.body;
    return !p.dead && !p.ghost && !this.phasing &&
      this.world.solid(Math.floor(b.x), Math.floor(b.y + p.eyeHeight), Math.floor(b.z));
  }

  private playerSolidBreath(dt: number) {
    const p = this.player;
    if (!this.solidBreath.step(dt, this.playerHeadBuried(), SUFFOCATION_INTERVAL)) return;
    if (p.invulnT < 1e-8) p.invulnT = 0; // the preceding one-second tick's floating-point remainder
    if (this.damageActor(p, SUFFOCATION_TICK, 'suffocate', 'suffocate', 'world')) sfx3.buried();
  }

  /** Desert encounters happen in the open, not in chambers or under the lava sea at the same x/z. */
  private wormSurface(x: number, y: number, z: number): boolean {
    const t = this.dw?.terrain;
    return !!(t && t.biomeAt(x, z) === BIOME.desert && y >= t.surfaceY - 5);
  }

  /** Before the body moves: the worm moves, its leap may hit, and a body on its back is carried with it. */
  private wormBefore(dt: number) {
    const w = this.worm, t = this.dw?.terrain;
    if (!w || !t) return;
    const b = this.player.body, was = w.state;
    if (w.seated) {
      // seated on a tame head, the move control steers (the walk's own direction, relative to the view)
      const { x: s, y: f } = this.input.move, sin = Math.sin(this.player.yaw), cos = Math.cos(this.player.yaw);
      w.steer(-sin * f + cos * s, -cos * f - sin * s);
    }
    const desert = this.wormSurface(b.x, b.y, b.z);
    const canCall = desert && (w.state === 'hidden' || w.state === 'dead') && t.biomes.desertInterior(b.x, b.z, WORM_CALL_MARGIN);
    const walking = !this.player.flying && !this.player.ghost && Math.hypot(this.input.move.x, this.input.move.y) > .05;
    w.update(dt, this.player.dead ? null : b, desert, walking, canCall);
    // the opening (#648): the head bursts out of the sand, to rear as the cobra or to leap
    if (was === 'telegraph' && (w.state === 'rear' || w.state === 'breach')) {
      sfx2.boom();
      this.hud.shake(0.6);
      const [ex, ez] = w.emerge, gy = SURFACE_Y + t.height(Math.floor(ex), Math.floor(ez)) + 1;
      this.particles.burstRamp(ex, gy + .3, ez, mat(MAT.sand).colors, 48, 7, .14);
    }
    // the bite (one heart on the snap; the invulnerability gates the rest), the leap's strike and the cobra's crush
    // (three hearts, never the last)
    for (const hit of w.hits) {
      const dx = b.x - hit.x, dz = b.z - hit.z, l = Math.hypot(dx, dz) || 1;
      if (hit.kind === 'strike') {
        if (this.damageActor(this.player, hit.points, 'contact', 'worm', 'world')) this.player.push(dx / l * WORM.strikePush[0], WORM.strikePush[1], dz / l * WORM.strikePush[0]);
      } else if (hit.kind === 'bite') {
        // Even an invulnerable player (including Irimi) can leave the mouth without being captured by a plate.
        w.releasePlayer();
        sfx.kick();
        if (this.damageActor(this.player, hit.points, 'contact', 'worm', 'world')) this.wormReleasePush(hit.impulse);
      } else {
        sfx2.boom();
        this.hud.shake(1);
        this.particles.burst(hit.x, b.y + 0.5, hit.z, pal('mat.palestone.hi'), 40, 7, 0.14);
        const points = crushDamage(this.player.hp);
        if (points > 0 && this.damageActor(this.player, points, 'contact', 'worm', 'world')) this.player.push(dx / l * 6, 6, dz / l * 6);
      }
    }
    if (was !== 'crush' && w.state === 'crush') sfx3.launch(false);
    // a loose bomb in its mouth is swallowed and counted: the third explosion in the mouth kills it (the owner's rule)
    if (w.visible) {
      const d = this.debris, n = d.pos.length / 3;
      for (let i = 0; i < n; i++) {
        if (!d.isAlive(i) || !d.isBomb(i)) continue;
        const x = d.pos[i * 3], y = d.pos[i * 3 + 1], z = d.pos[i * 3 + 2];
        const hit = w.explosive(x, y, z);
        if (hit === 'killed') { d.remove(i); this.wormKilled(x, y, z); break; }
        if (hit === 'swallowed') { d.remove(i); this.wormSwallowed(x, y, z); }
      }
    }
    w.carry(b, dt);
  }

  /** A blast of any kind (a bomb, a missile, an explosive crate) whose centre is in the worm's mouth counts once, while the
   *  worm is out of the sand. A missile counted in the air is spliced before it blows up, so it is not counted twice. */
  private wormBlast(x: number, y: number, z: number) {
    const w = this.worm;
    if (!w?.visible) return;
    const hit = w.explosive(x, y, z);
    if (hit === 'killed') this.wormKilled(x, y, z);
    else if (hit === 'swallowed') this.wormSwallowed(x, y, z);
  }

  /** An explosion in the worm's mouth that does not kill it yet: a muffled blast, and the count (MOUTH_BLASTS kill it). */
  private wormSwallowed(x: number, y: number, z: number) {
    this.particles.burst(x, y, z, pal('el.smoke'), 24, 4, 0.12);
    sfx2.boom();
    this.hud.shake(0.4);
  }

  /** The worm swallowed its last explosive and dies: a muffled blast inside it, its corpse stays lying in the sand, and
   *  the kill's practice rises on a pedestal by its mouth (worm-rewards.ts). */
  private wormKilled(x: number, y: number, z: number) {
    this.particles.burst(x, y, z, pal('el.smoke'), 40, 6, 0.14);
    this.particles.burst(x, y, z, pal('el.fire.base'), 24, 5, 0.1);
    sfx2.boom();
    this.hud.shake(0.8);
    this.wormView?.update(this.worm);
    // the owner's rule: the kill gives its own achievement and the tooth knife on a pedestal by the mouth (not Prescience)
    const r = wormReward('slain', id => this.inventory.has(id), this.wormKnifeLaid);
    this.bus.emit('wormKilled', { blasts: this.worm?.mouthBlasts ?? 0 });
    const at = this.worm?.pedestalSpot(), def = r.pedestal ? this.runItemById.get(r.pedestal) : undefined;
    if (at && def) {
      this.wormKnifeLaid = true;
      this.dw.set(at.x, at.y, at.z, MAT.pedestal);
      this.pickups.add('item', at.x + 0.5, at.y + 1, at.z + 0.5, -1, def);
      this.particles.burst(at.x + 0.5, at.y + 1.6, at.z + 0.5, def.color, 28, 3, 0.08);
      this.particles.burst(at.x + 0.5, at.y + 1.6, at.z + 0.5, pal('light.core'), 14, 2, 0.06);
      sfx3.reveal();
    }
  }

  private wormReleasePush(force: WormImpulse): void {
    const p = this.player;
    if (p.dead || p.dashT > 0) return; // don't interrupt active Irimi or lock the controls
    const b = p.body, length = Math.hypot(force.x, force.z) || 1;
    const dx = force.x / length, dz = force.z / length;
    // The bite defeats opposing momentum and downward speed, not independent steering.
    const inward = Math.min(0, b.vx * dx + b.vz * dz);
    p.push(force.x - dx * inward, Math.max(0, force.y - b.vy), force.z - dz * inward);
  }

  /**
   * After the body moved: the back holds it up; the dismount gives Prescience and the achievement. On a tame head the
   * jump control is the worm's (#648): a press lifts its head a step, held it steps off (the dismount), and so does the crouch.
   */
  private wormAfter(dt: number, pressed: boolean, held: boolean) {
    const w = this.worm;
    if (!w) return;
    const wasSeated = w.seated;
    // the crouch steps off too (#648): held, or its switch pressed this frame (C, R3, the touch body button)
    const crouch = wasSeated && (this.input.held('crouch') || this.input.crouchSwitchPressed());
    const seat = w.seatJump(dt, pressed, held, crouch);
    // a crouch spent on stepping off leaves the rider standing: the latch goes off and this frame's switch is spent
    if (seat === 'stepOff' && crouch) { this.input.releaseCrouch(); this.wormCrouchSpent = true; }
    if (seat === 'rise') {
      const h = w.segments[0];
      sfx3.wormRise(w.lift / WORM.raise.step);
      if (h) this.particles.burstRamp(h.x, h.top - WORM.radius, h.z, mat(MAT.sand).colors, 14, 3, .1);
    }
    const ride = w.support(this.player.body, seat === 'stepOff');
    const rescue = w.takeRescue();
    if (rescue) this.wormReleasePush(rescue);
    // the tame card speaks for the moment it is tamed: no piloting toast over it (#648)
    const notice = wormRideNotice(wasSeated, w.seated, ride, this.wormTameCard);
    if (w.seated || !w.tamed) this.wormTameCard = false;
    if (notice) this.hud.toast(notice);
    if (ride === 'dismounted') {
      // the owner's rule: the practice and the achievement come with stepping off, not with the taming
      const r = wormReward('ridden', id => this.inventory.has(id), this.wormKnifeLaid);
      this.bus.emit('wormDismount', { warmth: w.warmth });
      if (r.give) this.give(r.give);
    }
    this.wormView?.update(w);
  }

  /**
   * An intention at a point: true when it met the worm's body (it ends there). Only a positive intention on the head,
   * from a rider on the head, calms it; a negative one does nothing at all, anywhere (the worm cannot be hurt).
   */
  private wormIntention(x: number, y: number, z: number, polarity: Polarity, damage: number): boolean {
    const w = this.worm;
    if (!w || !this.below) return false;
    const r = w.intention(x, y, z, polarity === 'positive', damage);
    if (r === 'miss') return false;
    this.wormAnswer(r, x, y, z, polarity);
    return true;
  }

  /** Remember Breathing's beam along its path (#648): it calms the worm only where it meets the head from above. */
  private wormBreath(points: readonly THREE.Vector3[], damage: number) {
    const w = this.worm;
    if (!w || !this.below) return;
    const hit = w.breath(points, this.stroke.polarity === 'positive', damage);
    if (hit) this.wormAnswer(hit.answer, hit.x, hit.y, hit.z, this.stroke.polarity);
  }

  /** What the player sees and hears when an intention or a breath meets the worm. */
  private wormAnswer(r: 'nothing' | 'calm' | 'tame', x: number, y: number, z: number, polarity: Polarity) {
    const w = this.worm;
    if (!w) return;
    const h = w.segments[0];
    if (r === 'calm' || r === 'tame') {
      this.particles.burst(x, y, z, pal('light.gold'), 12, 3, 0.07);
      sfx.mend();
    }
    if (r === 'tame') {
      // the owner's rule (#648): a clear message that it now obeys, read once (the presence card, with a kicker)
      this.hud.presenceCard('worm.name', ['worm.tamed.obeys', 'worm.tamed.controls'], undefined, 'worm.tamed.kicker');
      this.wormTameCard = true;
      this.hud.flash(pal('light.gold'));
      sfx3.converted();
      if (h) this.particles.burst(h.x, h.top + 1, h.z, pal('light.core'), 40, 5, 0.1);
    } else if (polarity === 'negative' && this.time - this.wormDeafAt > 3) {
      this.wormDeafAt = this.time;
      sfx.denied();
    }
  }

  /** The trap's projections: five, neutral, round the body where it lands in the lava, so they burn beside it. */
  private spawnBurning(x: number, y: number, z: number) {
    const r = this.rooms.get(this.floors.get(this.depth)?.rooms[0]?.id ?? -1);
    if (!r) return;
    for (let k = 0; k < 5; k++) {
      const def = ENEMIES[Math.floor(fx.range(0, ENEMIES.length))];
      const seq = this.spawnSeq.get(r.id) ?? 0;
      this.spawnSeq.set(r.id, seq + 1);
      const e = this.spawnEnemy(def.id, r, seq, x + fx.range(-2, 2), y + 0.4, z + fx.range(-2, 2));
      if (e) { e.spawning = 0; this.setFaction(e, 'neutral', 'void'); }
    }
  }

  private hurtFeedback(from: HurtFrom | null, scale: number, amount: number, genericPush = true) {
    const p = this.player, b = p.body;
    // The Ego charge owns its calibrated launch; don't stack the dungeon recoil on it.
    if(genericPush){
      const k = hurtKnock(b, from, p.wishX, p.wishZ, scale, p.swimming);
      const l = Math.hypot(k.vx, k.vz);
      const blocked = l > 0 && !this.harmfulAt(b.x, b.y, b.z) && [0.4, 0.8, 1.2, 1.6].some(d => this.harmfulAt(b.x + k.vx / l * d, b.y, b.z + k.vz / l * d));
      p.push(blocked ? 0 : k.vx, k.vy, blocked ? 0 : k.vz);
    }
    const angle = hurtAngle(b, p.yaw, from);
    this.hud.hurt(angle);
    sfx3.hurt(hurtPan(angle), amount);
  }

  private harmfulAt(x: number, y: number, z: number): boolean {
    const fx = Math.floor(x), fz = Math.floor(z), fy = Math.floor(y);
    for (let cy = fy - 1; cy <= fy + 1; cy++) if ((elemDef((this.egoWorld??this.world).elemAt(fx,cy,fz))?.harm??0)>0) return true;
    return false;
  }

  /** Heals the player by `amount` damage points (HALF_HEART = half a heart) through `heal`. */
  heal(amount: number, source: string, sound: 'default' | 'redHeart' | 'none' = 'default') {
    const ev = this.bus.emit('heal', { amount, source });
    if (ev.cancelled || ev.amount <= 0) return;
    const before = this.player.hp;
    this.player.hp = Math.min(this.maxHp, before + ev.amount);
    if (sound === 'redHeart') {
      if (this.player.hp > before) sfx3.heartPickup();
    } else if (sound === 'default') sfx3.heal();
  }

  /** Whether the touch would take a heart of this kind now: the magnet only pulls the hearts it would take (issue #555). */
  private heartFitsNow(kind: HeartKind): boolean {
    const p = this.player;
    return heartFits(kind, p.hp, this.maxHp, this.stats.get('maxHearts'), p.layers, p.blood !== null);
  }

  /** The star state (the star heart's rules, issue #398): 30 seconds untouchable. A second star resets the time, never adds to it. */
  startStar(): void {
    this.player.starT = STAR_SECONDS;
    sfxHeart.star();
  }

  /**
   * The Fresh Eyes Tincture (issue #343): every practice lying uncollected in the room the player stands in is drawn
   * again, once, from that room's pool, on the runtime loot stream. Unopened chests are not touched (their contents are
   * not laid yet), held practices and other rooms do not change. Refused (the flask kept) outside a room, or when no
   * lying practice can be drawn again; nothing is changed then.
   */
  redrawRoomPractices(): PotionOutcome {
    const room = this.room;
    if (!this.below || room < 0) return { acted: false, toast: 'potion.fresh-eyes-tincture.outside' };
    const lying = this.lyingInRoom(room).filter(q => this.redrawable(q));
    const pool = this.roomPracticePool(room), rng = this.rng.stream('loot');
    let moved = 0;
    for (const q of lying) {
      const from = q.item!.id;
      const to = this.pools.drawAgain(pool, rng, from);
      if (!to) continue;
      this.pools.replaceLaid(from, to);
      this.pickups.take(q);
      this.pickups.add('item', q.x, q.y, q.z, q.room, this.runItemById.get(to)!);
      moved++;
    }
    return moved ? { acted: true } : { acted: false, toast: 'potion.fresh-eyes-tincture.none' };
  }

  /**
   * The practices a potion may act on in `room`: uncollected and at rest, lying on a pedestal or on the floor (the room's
   * practices finder, issue #343, shared with the duplication potions, #311). Not an outer reward, a guardian's gift or a
   * Roots' spot, which keep their own rules. A practice given at a price is never a floor pickup, so it is never here.
   */
  private lyingInRoom(room: number): Pickup[] {
    return this.pickups.list.filter(q => q.type === 'item' && !q.taken && !q.flying && !q.homing && q.room === room && !!q.item
      && !q.outerRewardId && !this.guardianGiftPickups.has(q) && !this.rootsSpots.some(r => r.pickup === q));
  }

  /** A practice the Fresh Eyes Tincture may draw again (of `lyingInRoom`): drawn from a pool (a pedestal's or a chest's
   *  practice), never a practice no pool draws (`isHandedOut`) or one with a rarity. */
  private redrawable(q: Pickup): boolean {
    const item = q.item;
    return !!item && !isHandedOut(item) && !item.rarity && ((item.pools.treasure ?? 0) > 0 || (item.pools.boss ?? 0) > 0);
  }

  /** The pool a room's lying practices are drawn from: the boss pool where the room's boss practice lies (its pedestal),
   *  else the treasure pool (chests, and the treasure pedestals; a tutorial room's pedestals draw from treasure). */
  private roomPracticePool(room: number): PoolName {
    return [...this.floors.values()].some(f => f.pedestals.some(p => p.room === room && p.boss)) ? 'boss' : 'treasure';
  }

  /**
   * The Reconsidering Tincture asks first (issue #345, PotionHost): the card names the most recent held practice that can be
   * rerolled and asks whether it may go; "Not yet" keeps the flask (`resolveLetGo`). Refused, with the flask kept, when no held
   * practice can be rerolled from the treasure pool.
   */
  reconsider(): PotionOutcome {
    const copy = lastRerollable(this.inventory, this.pools, 'treasure');
    if (!copy) return { acted: false, toast: 'potion.reconsidering-tincture.refused' };
    this.pendingLetGo = true;
    this.hud.presenceOfferCard(POTIONS['reconsidering-tincture'].name, undefined, 'potion.reconsidering-tincture.question', false, undefined,
      { accept: 'potion.reconsidering-tincture.accept', decline: 'potion.reconsidering-tincture.decline', controls: 'potion.reconsidering-tincture.controls' },
      { practice: itemText(copy.def).name });
    this.input.modal = true;
    this.input.unlockFor();
    return { acted: false, asked: true };
  }

  /**
   * The Shedding Draught asks first (issue #344, PotionHost): one card asks whether every held practice that can be let go
   * is replaced by a new draw from the treasure pool. "Not yet" keeps the flask (`resolveShed`). Refused, with the flask
   * kept, when no held practice can be rerolled.
   */
  shedAll(): PotionOutcome {
    if (!canRerollAny(this.inventory, this.pools, 'treasure')) return { acted: false, toast: 'potion.shedding-draught.refused' };
    this.pendingShed = true;
    this.hud.presenceOfferCard(POTIONS['shedding-draught'].name, undefined, 'potion.shedding-draught.question', false, undefined,
      { accept: 'potion.shedding-draught.accept', decline: 'potion.shedding-draught.decline', controls: 'potion.shedding-draught.controls' });
    this.input.modal = true;
    this.input.unlockFor();
    return { acted: false, asked: true };
  }

  /**
   * The Discernment Elixir asks first (issue #346, PotionHost): the held-practice chooser lists every held practice that can
   * be rerolled, the most recent first and selected. The pick replaces it (`resolveDiscern`); closing the card keeps the
   * flask. Refused, flask kept, in the sandbox, during a transition, or when nothing held can be let go. A fight does not hold the player: the chooser opens during one.
   */
  rerollChosen(): PotionOutcome {
    if (this.sandbox) return { acted: false, toast: 'potion.discernment-elixir.sandbox' };
    if (this.transitioning || !!this.dimension) return { acted: false, toast: 'potion.discernment-elixir.transition' };
    const ids = rerollChoices(this.inventory, this.pools, 'treasure');
    if (!ids.length) return { acted: false, toast: 'potion.discernment-elixir.refused' };
    return this.askHeldPractice('discernment-elixir', 'potion.discernment-elixir.question', ids,
      (id, flask) => this.resolveDiscern(id, flask));
  }

  /**
   * The Elixir of Choice asks first (issue #347, PotionHost): the chooser lists every practice of the treasure pool up to
   * quality 3 that `choiceOffers` allows, the first one selected. The pick is gained (`resolveChoice`); closing the card keeps
   * the flask. Refused, flask kept, in the sandbox, during a transition, or when no practice can be chosen.
   */
  chooseAnyPractice(): PotionOutcome {
    if (this.sandbox) return { acted: false, toast: 'potion.elixir-of-choice.sandbox' };
    if (this.transitioning || !!this.dimension) return { acted: false, toast: 'potion.elixir-of-choice.transition' };
    const ids = choiceOffers([...this.runItemById.values()], this.inventory, this.pools, CHOICE_MAX_QUALITY);
    if (!ids.length) return { acted: false, toast: 'potion.elixir-of-choice.refused' };
    return this.askHeldPractice('elixir-of-choice', 'potion.elixir-of-choice.question', ids,
      (id, flask) => this.resolveChoice(id, flask));
  }

  /**
   * The Twinning Draught asks first (issue #311, PotionHost): the held-practice chooser lists every held practice that can be
   * duplicated, the last one taken first and selected. The pick gives one more copy (`resolveTwin`); closing the card keeps the
   * flask. Refused, flask kept, in the sandbox, during a transition, and when no held practice can be duplicated.
   */
  twinChosen(): PotionOutcome {
    if (this.sandbox) return { acted: false, toast: 'potion.twinning-draught.sandbox' };
    if (this.transitioning || !!this.dimension) return { acted: false, toast: 'potion.twinning-draught.transition' };
    const ids = duplicateChoices(this.inventory);
    if (!ids.length) return { acted: false, toast: 'potion.twinning-draught.refused' };
    return this.askHeldPractice('twinning-draught', 'potion.twinning-draught.question', ids,
      (id, flask) => this.resolveTwin(id, flask));
  }

  /** The Twinning Draught's pick (issue #311): one more copy of the chosen practice; the flask is drunk. The pools do not move. */
  private resolveTwin(id: string, flask: Flask) {
    const r = duplicatePractice(this.inventory, id);
    if (!r) { sfx.denied(); this.hud.toast('potion.twinning-draught.refused'); return; }
    this.spend(flask);
    if (this.player.dead) return;
    this.showGain(id, r, false);
  }

  /**
   * The Reflecting Draught (issue #311, PotionHost): one more copy of a practice lying uncollected in this room is taken into the
   * hand, and the original stays where it lies. The practice the player looks at is copied, else the nearest. It asks nothing.
   * Refused, flask kept, in the sandbox, during a transition, outside a room and when no practice lying in the room can be duplicated.
   */
  reflectInRoom(): PotionOutcome {
    if (this.sandbox) return { acted: false, toast: 'potion.reflecting-draught.sandbox' };
    if (this.transitioning || !!this.dimension) return { acted: false, toast: 'potion.reflecting-draught.transition' };
    const room = this.room;
    if (!this.below || room < 0) return { acted: false, toast: 'potion.reflecting-draught.outside' };
    const target = this.reflectTarget(room);
    if (!target?.item) return { acted: false, toast: 'potion.reflecting-draught.none' };
    const id = target.item.id;
    const r = this.inventory.gain(id);
    if (!r) return { acted: false, toast: 'potion.reflecting-draught.none' };
    this.showGain(id, r, false);
    return { acted: true };
  }

  /** The practice a reflection copies in `room`: the nearest of those in view, else the nearest of all (undefined when none
   *  qualifies, `isDuplicable`). */
  private reflectTarget(room: number): Pickup | undefined {
    const eye = this.player.eye, fwd = this.player.forward;
    let best: Pickup | undefined, bestScore = Infinity;
    for (const q of this.lyingInRoom(room)) {
      if (!q.item || !isDuplicable(q.item) || (q.item.maxCopies !== undefined && !this.inventory.canGainCopy(q.item))) continue;
      const dx = q.x - eye.x, dy = q.y + 0.5 - eye.y, dz = q.z - eye.z;
      const d = Math.hypot(dx, dy, dz) || 1e-6;
      const inView = (dx * fwd.x + dy * fwd.y + dz * fwd.z) / d >= REFLECT_VIEW_COS;
      const score = (inView ? 0 : REFLECT_OUT_OF_VIEW) + d;
      if (score < bestScore) { best = q; bestScore = score; }
    }
    return best;
  }

  /**
   * The held-practice chooser (issue #346; the Twinning and Reflecting potions reuse it, #311, and the Elixir of Choice, #347):
   * the Presence choice card lists the practices `ids` by their names, the first one selected. A pick runs `onPick` with its id and the flask in hand; closing
   * the card without a choice keeps the flask. Opens the card and returns `asked`.
   */
  private askHeldPractice(potion: PotionId, question: MessageKey, ids: readonly string[], onPick: (id: string, flask: Flask) => void): PotionOutcome {
    this.pendingHeldChoice = { potion, ids, onPick };
    this.choiceGuard.open();
    this.hud.presenceChoiceCard(POTIONS[potion].name, question, ids.map(id => () => itemText(this.runItemById.get(id)!).name), undefined, true);
    this.input.modal = true;
    this.input.unlockFor();
    return { acted: false, asked: true };
  }

  collectHeart(kind: HeartKind): boolean {
    const p = this.player;
    if (!this.heartFitsNow(kind)) return false;
    if (kind === 'red') return this.collect('heart', 2);
    const ev = this.bus.emit('pickupCollect', { kind: 'heart', amount: 2, heart: kind });
    if (ev.cancelled) return false;
    const pts = Math.max(0, ev.amount) * HALF_HEART;
    if (isLayer(kind)) {
      p.layers.push({ kind, hp: Math.min(HEART, pts) });
    } else if (kind === 'blood') {
      // a provisional container: it fills in BLOOD_CHARGE_SECONDS without a hit, then becomes a heart container (#498)
      p.blood = { t: 0 };
    } else {
      this.heal(pts, 'pickup', 'none');
      p.starT = STAR_SECONDS;
    }
    sfxHeart.collected(kind);
    this.hud.toast(`heart.${kind}`);
    const b = p.body;
    this.particles.burst(b.x, b.y + 1.2, b.z, pal(HEART_FX[kind]), 24, 3, 0.07);
    return true;
  }

  /** The late-game test bench simulates earned hearts, not three simultaneous blood charges. */
  debugGrantLateGameHeart(kind: 'blood' | 'stone' | 'blue'): boolean {
    const p = this.player;
    if (!hasHeartRoom(this.stats.get('maxHearts'), p.layers, p.blood !== null)) return false;
    if (kind === 'blood') this.addBloodContainer();
    else p.layers.push({ kind, hp: HEART });
    return true;
  }

  private addBloodContainer() {
    this.stats.add({ stat: 'maxHearts', layer: 'add', value: 1, source: BLOOD_SLOT_SOURCE });
  }

  /**
   * A blood charge that ran its full time without a hit (#498): the provisional container becomes a normal extra
   * heart container. It heals nothing.
   */
  private completeBloodCharge() {
    const p = this.player, b = p.body;
    p.blood = null;
    this.addBloodContainer();
    sfxHeart.blood();
    this.particles.burst(b.x, b.y + 1.2, b.z, pal(HEART_FX.blood), 30, 3, 0.07);
    this.hud.toast('heart.bloodSlot');
  }

  private heartLost(kind: LayerKind) {
    const b = this.player.body;
    this.bus.emit('heartLost', { heart: kind });
    this.particles.burst(b.x, b.y + 1.3, b.z, pal(HEART_FX[kind]), 30, 4, 0.08);
    sfxHeart.layerLost();
    this.hud.toast(`heart.${kind}Lost`);
  }

  private berserkOn = false;
  /** The level the berserk stats were last built for (`berserkLevel`); 0 means none are applied (#554). */
  private appliedBerserkLevel = 0;

  /** Rebuilds the berserk stats for `level` hearts (one source; `berserkStats`). Called every heart tick, so a heart won or lost re-stacks. */
  private setBerserkLevel(level: number) {
    if (level === this.appliedBerserkLevel) return;
    this.appliedBerserkLevel = level;
    this.stats.removeSource('berserk');
    for (const { stat, value } of berserkStats(level)) this.stats.add({ stat, layer: 'mul', value, source: 'berserk' });
  }

  private setBerserk(on: boolean, quiet = false) {
    if (on === this.berserkOn) return;
    this.berserkOn = on;
    setEcho(on);
    this.hud.setBerserk(on);
    this.bus.emit('berserkChange', { on });
    const b = this.player.body;
    if (on) {
      sfxHeart.berserk();
      this.hud.shake(0.35);
      this.particles.burst(b.x, b.y + 1, b.z, pal(HEART_FX.berserker), 60, 6, 0.1);
    } else if (!this.player.dead && !quiet) {
      sfxHeart.berserkEnd();
      this.hud.toast('berserk.off');
    }
  }

  get berserk() { return this.berserkOn; }

  private updateHearts(dt: number) {
    const p = this.player;
    if (p.starT > 0) {
      p.starT = Math.max(0, p.starT - dt);
      if (p.starT === 0) { sfxHeart.starEnd(); this.hud.toast('heart.starEnd'); }
    }
    starTheme(p.starT > 0 && !p.dead);
    if (p.blood && !p.dead && tickBloodCharge(p.blood, dt)) this.completeBloodCharge();
    const level = p.dead ? 0 : berserkLevel(p.layers, this.potions.active.some(a => POTIONS[a.potion].berserk));
    const on = level > 0;
    if (on !== this.berserkOn) this.setBerserk(on);
    this.setBerserkLevel(level);
    if (on) this.berserkTread();
    this.toxicAura(dt);
  }

  /** Seconds into the black heart's current pulse, and until its next soot motes. */
  private toxicT = 0;
  private toxicMoteT = 0;
  private toxicMotes = 0;

  /**
   * The black heart's toxic aura (#178, docs/design/built/player/hearts/BLACK.md): while a black
   * heart is held, soot motes rise on a ring of TOXIC_RADIUS at the player's feet, and once every
   * TOXIC_PERIOD every hostile projection inside it takes TOXIC_DAMAGE, with no knockback. Blocks,
   * allies, creatures and presences are never touched (`toxicHits`). Looks: DECISIONS §10.6.
   */
  private toxicAura(dt: number) {
    const p = this.player, b = p.body;
    if (p.dead || (!toxic(p.layers) && !this.inventory?.has('toxicity'))) { this.toxicT = 0; this.toxicMoteT = 0; return; }
    const cx = b.x, cy = b.y + b.h / 2, cz = b.z;
    this.toxicMoteT -= dt;
    if (this.toxicMoteT <= 0) {
      this.toxicMoteT = TOXIC_MOTE_EVERY;
      for (let k = 0; k < 2; k++) {
        const a = fx.random() * Math.PI * 2;
        // three soot motes to one paper glint: the heart's own look, and the glint reads on dark floors
        const tone = this.toxicMotes++ % 4 === 3 ? 'bone.paper' : 'heart.black.base';
        this.particles.burst(cx + Math.cos(a) * TOXIC_RADIUS, cy, cz + Math.sin(a) * TOXIC_RADIUS, pal(tone), 1, 0.5, 0.09, true);
      }
    }
    this.toxicT += dt;
    if (this.toxicT < TOXIC_PERIOD) return;
    this.toxicT = Math.min(this.toxicT - TOXIC_PERIOD, TOXIC_PERIOD);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      this.particles.burst(cx + Math.cos(a) * TOXIC_RADIUS, cy, cz + Math.sin(a) * TOXIC_RADIUS, pal(k % 4 === 0 ? 'bone.paper' : 'heart.black.base'), 1, 1.2, 0.08, true);
    }
    let hit = 0;
    for (const a of [...this.actors.all()]) {
      if (!toxicHits(a as unknown as ToxicCandidate, cx, cy, cz)) continue;
      if (!this.damageActor(a, TOXIC_DAMAGE, 'item', 'blackHeart', p.id)) continue;
      hit++;
      const ab = a.body;
      this.particles.burst(ab.x, ab.y + ab.h / 2, ab.z, pal('heart.black.base'), 6, 1.2, 0.07, true);
      this.particles.burst(ab.x, ab.y + ab.h / 2, ab.z, pal('bone.paper'), 2, 1.2, 0.05, true);
    }
    if (hit > 0) sfxHeart.blackAura();
  }

  private berserkTread() {
    const p = this.player, b = p.body, cells: [number, number, number][] = [];
    if (b.onGround) for (const dx of [-b.hw, b.hw]) for (const dz of [-b.hw, b.hw]) cells.push([Math.floor(b.x + dx), Math.floor(b.y - 0.05), Math.floor(b.z + dz)]);
    const l = Math.hypot(p.wishX, p.wishZ);
    if (l > 0.1) {
      const fx = Math.floor(b.x + p.wishX / l * (b.hw + 0.25)), fz = Math.floor(b.z + p.wishZ / l * (b.hw + 0.25));
      cells.push([fx, Math.floor(b.y + 0.1), fz], [fx, Math.floor(b.y + 1.1), fz]);
    }
    for (const [x, y, z] of cells) if (this.looseBlock(x, y, z)) {
      this.damageBlock(x, y, z, 999, 'crush', 'berserker');
      this.particles.burst(x + 0.5, y + 0.5, z + 0.5, pal(HEART_FX.berserker), 8, 3, 0.07);
    }
  }

  looseBlock(x: number, y: number, z: number): boolean {
    const id = this.world.get(x, y, z);
    if (id === AIR || !Number.isFinite(mat(id).hp)) return false;
    let n = 0;
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (this.world.get(x + dx, y + dy, z + dz) !== AIR) n++;
    return n >= 1 && n <= 2;
  }

  /** Adds keys, bombs or hearts through `pickupCollect`. Returns false if refused. */
  collect(kind: PickupKind, amount: number): boolean {
    const ev = this.bus.emit('pickupCollect', { kind, amount });
    if (ev.cancelled) return false;
    const p = this.player;
    if (kind === 'key') {
      const before = p.keys;
      p.keys = Math.min(COUNTER_CAP, p.keys + ev.amount);
      sfx2.key();
      if (p.keys > before) {
        const copies = this.inventory?.copyCount(LUCID_DREAM_ID) ?? 0;
        if (copies > 0) {
          if (!this.phasing) this.phaseLinks = 0;
          this.grantStatus(PHASE_STATUS, lucidExtension(copies, this.phaseLinks++), { add: true });
        }
      }
    }
    else if (kind === 'bomb') { p.bombs = Math.min(COUNTER_CAP, p.bombs + ev.amount); sfx3.bombPickup(); }
    else this.heal(ev.amount * HALF_HEART, 'pickup', 'redHeart'); // hearts are counted in half-hearts
    return true;
  }

  // ───────────────────────── enemies ─────────────────────────

  /** A room whose floor's boss is overcome, or whose floor is open: its allies stop following and stand still (owner, #327). */
  private floorSettled(room: number) {
    const r = this.rooms.get(room);
    const st = r ? this.bossRooms.get(r.floor) : undefined;
    return !!st && (st.defeated || st.open);
  }

  private onOtherFloor(floor: number): boolean {
    return this.below && bandOf(this.player.body.y) !== floor;
  }

  private awayFromPlayer(e: Enemy): boolean {
    const floor = this.below ? this.rooms.get(e.room)?.floor : undefined;
    return floor !== undefined && this.onOtherFloor(floor) && this.onOtherFloor(bandOf(e.body.y));
  }

  /** The flocks of a grown story of the giant tree (HABITATS.md), planned on its cells from its own fork. */
  private planStoryLife(i: number) {
    const probe = storyProbe(this.tree, i, (x, y, z) => this.solid(x, y, z));
    this.habitats.add(`t${i}`, planStory(TREE_HABITATS[TREE_STORIES[i].key], probe, this.rng.fork('tree', i, 'life').u32()));
  }

  /** The Outer Void's ground as the biome flocks need it (world/habitats.ts), built once a run. */
  private biomeTerrain(): BiomeTerrain | null {
    const m = this.dw?.terrain;
    if (!m) return null;
    return this.habitatTerrain ??= biomeTerrainOf(m);
  }

  /** Dry rooms, the Sky and the sandbox have no reef. */
  private newHarbour(sandbox: boolean): HarbourReefs | null {
    const t = this.dw.terrain;
    if (!t || sandbox || !t.biomes.outerLandmarks?.port) { return null; }
    const v = t.biomes.village;
    this.portFittings = new PortFittings(this.dungeonRoot, v.x, t.surfaceY, v.z, (x, y, z) => t.block(x, y, z), t.biomes.coastAxis);
    const wet = (x: number,y: number,z: number) => !this.solid(x,y,z) && elemKind(this.world.elemAt(x,y,z)) === EL_WATER;
    return new HarbourReefs(v.x, v.z, t.surfaceY, {
      wet: (x,y,z) => saltwater(t, wet, x,y,z),
      spawn: (pos, slot) => {
        const e = this.enemies.spawn(HARBOUR_RAY, this.actors.newId(), -1, pos.x, pos.y, pos.z, HARBOUR_RAY.hp!,
          HARBOUR_RAY.speed, HARBOUR_RAY.contactDamage, new Set(['creature', `reef:${slot}`]));
        this.initMarine(e);
        this.actors.add(e);
        return e;
      },
      remove: e => this.removeHabitatMember(e),
      touch: e => this.contact(e, this.player),
      warn: e => {
        const b = e.body;
        spatial.cue('windup', b.x, b.y, b.z);
        this.particles.burst(b.x,b.y+b.h,b.z,pal('el.water.foam'),6,0.8,0.05);
      },
    }, t.biomes.coastAxis);
  }

  private initMarine(e: Enemy) {
    const slot = marineSlot(e.tags);
    e.faction = this.marinePeace || (slot && this.marineAllies.has(slot)) ? 'self' : 'neutral';
    e.spawning = 0;
    if (e.faction === 'self') e.hp = convertedHp(e.maxHp);
  }

  private newHarbourShark(sandbox: boolean, offshore: number, offsetZ: number, slot: number): HarbourShark | null {
    const t = this.dw.terrain;
    if (!t || sandbox || !t.biomes.outerLandmarks?.port) return null;
    const v = t.biomes.village;
    const wet = (x: number, y: number, z: number) => !this.solid(x, y, z) && elemKind(this.world.elemAt(x, y, z)) === EL_WATER;
    const foam = (e: Enemy, n: number) => {
      const b = e.body;
      this.particles.burst(b.x, b.y + b.h * .65, b.z, pal('el.water.foam'), n, .85, .06);
    };
    return new HarbourShark(v.x + t.biomes.coastAxis * offshore, v.z + offsetZ, t.surfaceY, t.biomes.coastAxis, {
      wet: (x, y, z) => saltwater(t, wet, x, y, z) && (Number.isInteger(y) || this.elementAt(x, y, z)?.key === 'water'),
      spawn: pos => {
        const def = HARBOUR_SHARK;
        // Unlike the reef's shy rays, this hunter doesn't grow or dispense a growth gift.
        const e = this.enemies.spawn(def, this.actors.newId(), -1, pos.x, pos.y, pos.z, def.hp!, def.speed, def.contactDamage, new Set(['marine', `shark:${slot}`]));
        this.initMarine(e);
        this.actors.add(e);
        return e;
      },
      remove: e => this.removeHabitatMember(e),
      touch: e => this.contact(e, this.player),
      wake: e => {
        const b = e.body, f = e.face ?? 0;
        this.particles.burst(b.x - Math.sin(f) * 1.65, t.surfaceY + .96, b.z - Math.cos(f) * 1.65, pal('el.water.foam'), 3, .4, .055);
      },
      announce: e => { const b = e.body; spatial.omenHum(b.x, b.y, b.z, 'wall'); foam(e, 7); },
      warn: e => { const b = e.body; spatial.cue('ring', b.x, b.y, b.z); foam(e, 12); },
      surge: e => { const b = e.body; spatial.cue('sweep', b.x, b.y, b.z); foam(e, 7); },
    });
  }

  /** Mountain wildlife occupies native projection slots, without changing the terrain or dungeon rosters. */
  private newMountainWildlife(sandbox: boolean): MountainWildlife | null {
    const t=this.dw.terrain, plan=t?.biomes.outerLandmarks?.mountain?.structure;
    if (!t || sandbox || this.backdropOnly) return null;
    const {x,z}=t.biomes.temple, p=t.surfaceY;
    return new MountainWildlife(x,z,t.cx,{
      solid: (xx,y,zz)=>this.solid(xx,y,zz),
      ground: (xx,zz)=>p+t.height(xx,zz)+1,
      legal: (xx,zz)=>{
        xx=Math.floor(xx); zz=Math.floor(zz);
        return (!plan || xx<plan.x0-3 || xx>plan.x1+3 || zz<plan.z0-3 || zz>plan.z1+3)
          && t.biomeAt(xx,zz)===BIOME.mountains;
      },
      spawn: (species, at, allied, slot)=>{
        const def=MOUNTAIN_WILDLIFE[species];
        const e=this.enemies.spawn(def,this.actors.newId(),-1,at.x,at.y,at.z,def.hp!,def.speed,0,new Set(['mountain-wildlife']));
        e.tags.add(`mountain:${slot}`);
        if (allied) { e.faction='self'; e.hp=convertedHp(e.maxHp); }
        this.actors.add(e);
        return e;
      },
      remove: e=>this.removeHabitatMember(e),
      tame: e=>{ e.hp=convertedHp(e.maxHp); this.setFaction(e, 'self', 'polarity'); },
      pose: (e, frame)=>{
        const v=this.enemies.viewOf(e.id);
        if (v) poseMountainWildlife(v, frame);
      },
      cue: (cue,at)=>{
        spatial.cue(cue,at.x,at.y,at.z);
        if (cue==='goat-hoof') this.particles.burstRamp(at.x,at.y+.12,at.z,mat(MAT.stone).colors,5,1.4,.08);
        else if (cue==='goat-impact') this.particles.burstRamp(at.x,at.y-.45,at.z,mat(MAT.stone).colors,12,2.4,.076);
        else if (cue==='eagle-windup' || cue==='eagle-dive-tell') this.particles.burst(at.x,at.y,at.z,pal('cold.white'),6,.5,.04);
      },
      gustPolarity: ()=>this.rng.stream('ai').chance(.5) ? 1 : -1,
      wind: (at,d,reach,sign)=>{
        const flank=Math.min(1.7,.34+reach*.12), b=this.player.body;
        const eye=b.y+this.player.eyeHeight;
        // Tight cold strokes follow the actual attack, not the mountains' harmless ambient stream.
        for (let i=-2;i<=2;i++) {
          const s=i*flank/2,j=fx.range(-.17,.17);
          const x=at.x-d.z*s, y=at.y+j+Math.cos(i)*flank*.35, z=at.z+d.x*s;
          const distance=Math.hypot(x-b.x,y-eye,z-b.z);
          const taper=Math.max(.31, Math.min(1, distance/3.5));
          if (distance>.65 && !this.solid(Math.floor(x),Math.floor(y),Math.floor(z))) this.particles.mote({
            x,y,z,vx:d.x*4.8*sign,vy:d.y*4.8*sign,vz:d.z*4.8*sign,color:pal(i%2===0?'cold.white':sign===1?'outer.mountain.cloud':'mountain.eagle.beak'),
            size:(.036+Math.abs(i)*.003)*taper,life:.25+fx.range(0,.1),len:(.76+Math.abs(i)*.16)*taper,dir:d,
          });
        }
      },
      gust: (d,edge,dt)=>{
        const push=MOUNTAIN_LIFE.eagleAcceleration*dt*(edge ? .27 : 1);
        this.player.push(d.x*push,MOUNTAIN_LIFE.eagleLift*dt,d.z*push);
      },
      dive: (e,d,edge)=>{
        const push=MOUNTAIN_LIFE.divePush*(edge ? .45 : 1);
        return this.damageActor(this.player,HALF_HEART,'contact',e.def,e.id,0,0,undefined,{
          x:e.body.x,z:e.body.z,launch:{ vx:d.x*push,vy:MOUNTAIN_LIFE.diveLift,vz:d.z*push },
        });
      },
      ram: (e,d,edge)=>{
        const power=edge ? 7.25 : MOUNTAIN_LIFE.goatPush;
        return this.damageActor(this.player,HALF_HEART,'contact',e.def,e.id,0,0,undefined,{
          x:e.body.x,z:e.body.z,launch:{ vx:d.x*power,vy:MOUNTAIN_LIFE.goatLift,vz:d.z*power },
        });
      },
    });
  }

  private newHomeResidents(sandbox: boolean): PresenceResidents | null {
    const t = this.dw.terrain;
    if (!t || sandbox || this.backdropOnly) return null;
    return new PresenceResidents(residentPlaces(homeSites(t), t.biomes.outerLandmarks), {
      ground: {
        solid: (x, y, z) => this.solid(x, y, z),
        floor: (x, y, z) => this.solid(x, y, z) && !RESIDENT_AVOIDS.has(this.world.get(x, y, z)),
        dry: (x, y, z) => !this.elementAt(x, y, z),
      },
      random: id => this.rng.fork('presence', 'home', id, 'habit'),
      spawn: (home, x, y, z) => {
        const def = home.id === 'boundary' ? boundaryDef : PRESENCE_BY_ID.get(home.id)!;
        const e = this.enemies.spawn(def, this.actors.newId(), -1, x, y, z, birthHp(def), def.speed, 0, new Set(this.homeMeetings.met.has(home.id) ? [RESIDENT, 'met'] : [RESIDENT]));
        e.faction = 'neutral';
        e.spawning = 0;
        this.actors.add(e);
        return e;
      },
      remove: e => this.removeHabitatMember(e),
      sees: e => {
        const p = this.player.body, b = e.body, y = p.y + this.player.eyeHeight;
        const dx = b.x - p.x, dy = b.y + b.h * 0.8 - y, dz = b.z - p.z;
        return !raycastVoxels((x, yy, z) => this.solid(x, yy, z), p.x, y, p.z, dx, dy, dz, Math.hypot(dx, dy, dz));
      },
      visit: (e, home, visit, dt) => this.visitHome(e, home, visit, dt),
      joy: e => this.enemies.presenceIntention(e, true),
    });
  }

  private updateHabitats(dt: number) {
    const b = this.player.body, t = this.biomeTerrain();
    if (t && this.dw.terrain?.voidAt(Math.floor(b.x), Math.floor(b.z)) && !this.dw.terrain.beyondEdge(b.x, b.z)) this.habitats.watchBiomes(dt, t, this.habitatSeed, b.x, b.z);
    this.habitats.update(dt, b.x, b.y, b.z);
    this.harbour?.update(dt, b, b.h);
    for (const shark of this.harbourSharks) shark.update(dt, b, b.h, this.player.eyeHeight);
    this.mountainWildlife?.setFaith(this.inventory.has('selfefficacy'));
    this.mountainWildlife?.update(dt,b,b.y>=SURFACE_Y,this.player.alive&&!this.player.ghost&&!this.player.flying&&!this.player.carried);
    this.updateEntered();
    this.homeResidents?.update(dt, b);
    this.homeFittings?.update(dt, b.x, b.y, b.z, prefersReducedMotion());
    if (this.portFittings) { this.portFittings.update(b.x, b.z, this.dw.terrain!.editVersion); }
  }

  /** Member `k` of a habitat's flock: its kind's body and polarity, the flock's way of living, its remembered growth. */
  private spawnHabitatMember(flock: Flock, k: number, area: number, x: number, y: number, z: number, scale: number, tags: Set<string>): Enemy {
    const def = CREATURE_BY_ID.get(flock.def)!;
    const e = this.enemies.spawn({ ...def, behaviour: life(flock, k) }, this.actors.newId(), area, x, y, z, birthHp(def), def.speed, 0, tags);
    e.faction = 'neutral';
    e.spawning = 0;
    e.timer = flock.ch.song * (k + 1) / (flock.members.length + 1);
    if (scale !== 1) setScale(e, scale);
    this.actors.add(e);
    this.firstTime('bestiary', def.id);
    return e;
  }

  /** A habitat's member leaves the world quietly (the player walked away, a new run): no release, no drops. */
  private removeHabitatMember(e: Enemy) {
    this.enemies.dissolve(e);
    this.forgetBeing(e);
  }

  private forgetBeing(e: Enemy) {
    this.bus.off(null, `actor:${e.id}`);
    this.actors.remove(e.id);
    this.contacts.forget(e.id);
    this.projectionSeq.delete(e.id);
  }

  /** Allies never change floor (owner, #327): every ally of another floor than `floor` leaves the world. */
  private dismissAllies(floor: number) {
    for (const e of [...this.enemies.list]) {
      if (!e.alive || e.faction !== 'self' || this.rooms.get(e.room)?.floor === floor) continue;
      this.particles.burst(e.body.x, e.body.y + e.body.h * 0.6, e.body.z, pal('light.ember'), 10, 1.2, 0.05);
      this.enemies.dissolve(e);
      this.bus.off(null, `actor:${e.id}`);
      this.actors.remove(e.id);
      this.contacts.forget(e.id);
      this.projectionSeq.delete(e.id);
    }
  }

  /** The player as the dungeon's allies see it (enemies/escort.ts), or null while it is not about. */
  private escortee() {
    const p = this.player;
    if (!p.alive) return null;
    const f = p.forward;
    return { id: p.id, room: p.room, body: p.body, eye: p.eyeHeight, aim: [f.x, f.y, f.z] as [number, number, number] };
  }

  private spiderReaction: { left: number; side: ReturnType<typeof lateralSign>; shot: ThreatShot; room: number; scale: number } | null = null;

  private spiderCooldown = new SpiderCooldown();

  private senseShot(shot: ThreatShot & { faction: Actor['faction']; room?: number; damage: number }) {
    const p = this.player;
    if (this.spiderReaction || this.spiderCooldown?.ready(performance.now()) === false || !this.spiderSenseActive() || !p.alive || this.paused || this.kairos.stopped || !hostile(shot.faction, p.faction)
      || shot.damage <= 0 || (shot.room !== undefined && shot.room !== p.room)) return;
    const toSource = new THREE.Vector3(shot.x, shot.y, shot.z).sub(p.eye);
    const length = toSource.length();
    if (length < 0.1) return;
    const direction = toSource.multiplyScalar(1 / length);
    const impact = impactTime(shot, p.body, (a, b, c) => this.solid(a, b, c));
    if (impact === undefined || impact < .025) return;
    const forward = p.forward;
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();
    const x = direction.dot(right), y = direction.dot(up), z = direction.dot(forward);
    const fov = Math.tan(THREE.MathUtils.degToRad(this.camera.getEffectiveFOV()) / 2);
    const inView = z > 0 && Math.abs(y) <= z * fov && Math.abs(x) <= z * fov * this.camera.aspect;
    if (inView && !raycastVoxels((a, b, c) => this.solid(a, b, c), p.eye.x, p.eye.y, p.eye.z,
      direction.x, direction.y, direction.z, Math.max(0, length - 0.3))) return;
    this.spiderReaction = { left: SPIDER_WINDOW, room: p.room, shot, side: lateralSign(this.input.move.x),
      scale: Math.min(SPIDER_SCALE, impact * .75 / SPIDER_WINDOW) };
    const edge = globalThis.document?.getElementById('spider-sense');
    if (!edge) return;
    const point = spiderSenseEdge(x, y, z);
    edge.style.setProperty('--sense-x', point.x + '%');
    edge.style.setProperty('--sense-y', point.y + '%');
    edge.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: SPIDER_WINDOW * 1000, easing: 'ease-out' });
  }

  private reflectsShot(t: Actor, x: number, y: number, z: number): boolean {
    if (t !== this.player || !this.berserkOn) return false;
    sfxHeart.reflect();
    this.particles.burst(x, y, z, pal(HEART_FX.berserker), 10, 3, 0.06);
    return true;
  }


  private clearSpiderReaction() {
    if (this.spiderReaction) (this.spiderCooldown ??= new SpiderCooldown()).start(performance.now());
    this.spiderReaction = null;
    globalThis.document?.getElementById('spider-sense')?.getAnimations?.().forEach(a => a.cancel());
  }

  private tickSpiderReaction(realDt: number): boolean {
    const reaction = this.spiderReaction;
    if (!reaction) return false;
    const p = this.player;
    if (!this.spiderSenseActive() || !p.alive || this.photo || this.kairos.stopped ||
        p.room !== reaction.room || (reaction.left -= realDt) <= 0) {
      this.clearSpiderReaction();
      return false;
    }
    const side = lateralSign(this.input.move.x);
    const fresh = side !== 0 && side !== reaction.side;
    reaction.side = side;
    if (!fresh) return true;
    const dest = dodgeStep(p.body, reaction.shot, Math.cos(p.yaw) * side, -Math.sin(p.yaw) * side,
      (x, y, z) => this.solid(x, y, z));
    if (!dest) return true;
    p.body.x = dest.x; p.body.y = dest.y; p.body.z = dest.z;
    this.clearSpiderReaction();
    sfx3.dash();
    return false;
  }

  private spiderSenseActive() {
    return this.inventory?.synergiesActive?.some(s => s.id === 'spider_sense') ?? false;
  }

  private enemyHost() {
    return {
      solid: (x: number, y: number, z: number) => this.solid(x, y, z),
      worldVersion: () => this.world.version,
      actors: () => this.actors.all(),
      actor: (id: number) => this.actors.get(id),
      away: (e: Enemy) => this.awayFromPlayer(e),
      room: (id: number) => this.rooms.get(id) ?? this.habitats.area(id)!,
      circuit: (id: number) => this.circuitOf(this.rooms.get(id)),
      elemVersion: () => this.world.elemVersion,
      lava: (x: number, y: number, z: number) => elemKind(this.world.elemAt(x, y, z)) === EL_LAVA,
      hazard: (e: Enemy, x: number, y: number, z: number) => {
        const d = elemDef(this.world.elemAt(x, y, z)) ?? elemDef(this.world.elemAt(x, y + 1, z));
        return d ? this.affinity(e, d.key).path : null;
      },
      contact: (e: Enemy, t: Actor) => this.contact(e, t),
      practices: () => this.inventory.items.map(i => i.def.id),
      health: () => this.playerHealth(),
      placeBomb: (e: Enemy, blast: { radius: number; blocks: number; damage: number }) => this.enemyBomb(e, blast),
      bombs: () => this.player.bombs,
      draw: () => this.rng.stream('ai').next(),
      positiveAllyShot: (thrower: number) => this.allyOwns(thrower) && this.inventory.has('kinship'),
      projectileHit: (t: Actor, dmg: number, thrower: number, from?: HurtFrom, positive?: boolean) => {
        if (positive) this.intentTouch(t.id, dmg, 0, 0, 'projectile', 'judgement', 'positive', true, true);
        else this.damageActor(t, dmg, 'projectile', 'judgement', thrower, 0, 0, undefined, from ?? null);
      },
      clone: (e: Enemy) => this.cloneOf(e),
      projectileFired: (shot: ThreatShot & { faction: Actor['faction']; room?: number; damage: number }) => this.senseShot(shot),
      reflects: (t: Actor, x: number, y: number, z: number) => this.reflectsShot(t, x, y, z),
      projectileBlock: (x: number, y: number, z: number) => {
        const id = this.world.get(x, y, z);
        return id !== AIR && mat(id).tier === 0 && this.damageBlock(x, y, z, 999, 'crush', 'judgement');
      },
      smash: (e: Enemy, x: number, y: number, z: number, tier: number, damage: number) => {
        const id = this.world.get(x, y, z);
        if (e.dash && !isPlaceable(id)) return false;
        if (id === AIR || !isFinite(mat(id).tier) || mat(id).tier > tier) return false;
        this.damageBlock(x, y, z, damage, 'crush', `enemy:${e.def}`);
        return true;
      },
      burst: (e: Enemy, r: number) => this.explode(e.body.x, e.body.y + 0.5, e.body.z, r, 30, `enemy:${e.def}`, e.id, BLAST_ACTOR_DAMAGE * (e.power ?? 1)),
      died: (e: Enemy) => this.onEnemyDeath(e),
      suffocate: (e: Enemy, amount: number) => this.suffocate(e, amount),
      drawLoot: (room: number, x: number, y: number, z: number, radius: number, dt: number) => {
        for (const p of this.pickups.list) {
          if (p.room !== room || p.taken || p.homing || p.delay > 0 || (p.type !== 'part' && p.type !== 'heart')) continue;
          const dx = x - p.x, dy = y + 0.4 - p.y, dz = z - p.z, d = Math.hypot(dx, dy, dz);
          if (d >= radius || d < 0.01) continue;
          const k = Math.min(1, dt * (4 - 3 * d / radius) / d);
          const nx = p.x + k * dx, ny = p.y + k * dy, nz = p.z + k * dz;
          // A phasing owner must never strand a collectible inside stone.
          if (this.world.get(Math.floor(nx), Math.floor(ny), Math.floor(nz)) !== AIR) continue;
          p.x = nx; p.y = ny; p.z = nz;
          p.flying = false; p.vx = p.vy = p.vz = 0;
        }
      },
      takeVoxel: (e: Enemy, x: number, y: number, z: number) => {
        const r = this.rooms.get(e.room);
        if (!r || y < r.y0 || y >= r.y0 + 2 || !inRoomSpace(r, x + 0.5, z + 0.5)) return;
        const id = this.world.get(x, y, z);
        if (!isPlaceable(id) || !Number.isFinite(mat(id).tier)) return;
        if (this.breakBlock(x, y, z, 'crush', 'enemy:backlog', false)) return mat(id).colors[0];
      },
      pickupsIn: (room: number) => this.pickups.list.flatMap(p =>
        p.taken || p.room !== room || p.type === 'item' || p.homing || p.outerRewardId || this.guardianGiftPickups.has(p) ? [] :
          [{ kind: p.type, x: p.x, y: p.y, z: p.z, pickup: p, take: () => this.pickups.take(p) }]),
      particles: (x: number, y: number, z: number, c: number, n: number, s: number, size: number) => this.particles.burst(x, y, z, c, n, s, size),
      mote: (m: MoteSpec) => { if (!prefersReducedMotion()) this.particles.mote(m); },
      cosmeticMote: (owner: number, m: MoteSpec) => { if (!prefersReducedMotion()) this.particles.cosmetics.mote(owner, m); },
      cosmeticParticles: this.particles.cosmetics,
      hurtActor: (t: Actor, amount: number, cause: string, owner: number, from?: HurtFrom) => { this.damageActor(t, amount, 'projectile', cause, owner, 0, 0, undefined, from ?? null); },
      affectActor: (t: Actor, effect: FieldEffect, seconds: number) => this.affectActor(t, effect, seconds),
      arena: (e: Enemy, what: string) => this.bossArena(e, what),
      summon: (e: Enemy, ids: string[]) => this.summonFor(e, ids),
      allies: () => summonPool(this.allies, ENEMY_BY_ID),
      summonNear: (e: Enemy, id: string) => this.summonNear(e, id),
      summoned: (e: Enemy) => this.summonedBy(e),
      cue: (kind: string, x: number, y: number, z: number, who?: string) => spatial.cue(kind, x, y, z, who),
      quake: (x: number, y: number, z: number, power: number) => this.quake(x, y, z, power),
      drop: (e: Enemy, x: number, y: number, z: number) => {
        const r = this.rooms.get(e.room);
        if (r) this.shed(this.debris.spawn(MAT[level(r.floor).palette.wall], x, y, z, 0, -2, 0));
      },
    };
  }

  /**
   * A heavy impact (a boss lands, hits a wall): the screen shakes by how close you are and the floor
   * at the point spits chips of its own material (DECISIONS §7.3: never more than 60 per event).
   */
  private quake(x: number, y: number, z: number, power: number) {
    const p = this.player.body, d = Math.hypot(p.x - x, p.z - z);
    this.hud.shake(power * Math.max(0.2, Math.min(1, 1 - d / 16)));
    const under = this.world.get(Math.floor(x), Math.floor(y) - 1, Math.floor(z));
    if (under !== AIR) this.particles.burstRamp(x, y + 0.1, z, mat(under).colors, Math.min(40, Math.round(10 + power * 40)), 3.5, 0.1);
    spatial.cue('quake', x, y, z);
  }

  /**
   * The near beings sing (issue #217): the nearest hostile projection or boss in reach plays its motif, and the nearest
   * friendly creature its idle call, each under its own scheduler (audio/cues.ts MOTIF_RULE, CREATURE_RULE): at most one
   * new voice of each kind every few seconds, so a full room never turns into a choir.
   */
  private singNear() {
    const p = this.player.body;
    const hostile: { id: number; d: number; def: string; x: number; y: number; z: number }[] = [];
    const calm: typeof hostile = [];
    for (const e of this.enemies.list) {
      if (!e.alive || e.hidden || e.spawning > 0 || this.awayFromPlayer(e)) continue;
      const kind = e.spec.kind;
      const isCreature = kind === 'creature';
      if (!isCreature && e.faction !== 'projection') continue;
      const b = e.body, d = Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z);
      if (d > Math.max(MOTIF_RULE.range, CREATURE_RULE.range)) continue;
      (isCreature ? calm : hostile).push({ id: e.id, d, def: e.def, x: b.x, y: b.y + b.h * 0.6, z: b.z });
    }
    const m = hostile.length ? pickVoice(hostile, this.time, this.motifVoices, MOTIF_RULE) : null;
    if (m) spatial.motif(m.def, m.x, m.y, m.z);
    const c = calm.length ? pickVoice(calm, this.time, this.creatureVoices, CREATURE_RULE) : null;
    if (c) spatial.creature(c.def, c.x, c.y, c.z);
  }

  /** Stones come loose all over the arena (a boss phase): every shadow marked, a beat apart. */
  private rockfallRoom(e: Enemy, r: RoomInfo) {
    for (let k = 0; k < 12; k++) {
      const x = r.x0 + 1 + hash3(e.id, k, 1, 0x51) * (r.w - 2), z = r.z0 + 1 + hash3(e.id, k, 2, 0x51) * (r.d - 2);
      if (!inRoomSpace(r, x, z) || this.solid(Math.floor(x), r.y0, Math.floor(z))) continue;
      this.enemies.rockfall(e, x, r.y0, z, 1.3 + k * 0.12, 8);
    }
  }

  private affectActor(t: Actor, effect: FieldEffect, seconds: number) {
    if (t !== this.player || effect === 'sting') return;
    if (effect === 'hold') { this.player.hold(seconds); return; }
    if (effect === 'slow') this.player.slowT = Math.max(this.player.slowT, seconds);
    else {
      if (this.player.muteT <= 0) this.hud.toast('toast.muted');
      this.player.muteT = Math.max(this.player.muteT, seconds);
    }
  }

  private bossArena(e: Enemy, what: string) {
    const r = this.rooms.get(e.room);
    if (!r) return;
    if (what === 'ice') { this.raiseIce(e, r); return; }
    this.hud.toast(`boss.${e.def}.phase.${e.stage}` as MessageKey);
    switch (what) {
      case 'walls': this.raiseWalls(r); break;
      case 'flood': this.roomElement(r, EL_WATER, 3); break;
      case 'drain': this.roomElement(r, EL_WATER, 0); break;
      case 'fire': this.roomElement(r, EL_FIRE, 8); break;
      case 'spill': this.spillCubes(e, r); break;
      case 'drop': this.dropOnPlayer(r); break;
      case 'rockfall': this.rockfallRoom(e, r); break;
      case 'puddle': this.roomElement(r, EL_WATER, 1); break;
    }
  }

  private roomElement(r: RoomInfo, kind: number, level: number) {
    const p = this.player.body;
    for (let z = r.z0; z < r.z0 + r.d; z++) for (let x = r.x0; x < r.x0 + r.w; x++) {
      if (!inRoomSpace(r, x + 0.5, z + 0.5)) continue;
      const y = r.y0;
      const here = this.world.elemAt(x, y, z);
      if (level === 0) { if (elemKind(here) === kind) this.world.setElemByte(x, y, z, 0); continue; }
      if (this.solid(x, y, z) || !this.solid(x, y - 1, z) || Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) < 3) continue;
      this.world.setElem(x, y, z, kind, level);
    }
    this.elements.wakeBox(r.x0 - 1, r.y0 - 2, r.z0 - 1, r.x0 + r.w, r.y0 + r.height, r.z0 + r.d);
  }

  private spillCubes(e: Enemy, r: RoomInfo) {
    const id = MAT[level(r.floor).palette.floor];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + e.id, s = 2 + (k % 3);
      this.shed(this.debris.spawn(id, e.body.x, e.body.y + 1.5, e.body.z, Math.cos(a) * s, 3 + (k % 4), Math.sin(a) * s));
    }
  }

  private dropOnPlayer(r: RoomInfo) {
    const p = this.player.body;
    this.debris.spawn(MAT[level(r.floor).palette.wall], p.x, r.y0 + r.height - 1, p.z, 0, -2, 0);
  }

  private raiseIce(e: Enemy, r: RoomInfo) {
    const x = r.x0 + Math.floor(r.w / 2), p = this.player.body;
    const cells: [number, number, number][] = [];
    for (let z = r.z0; z < r.z0 + r.d; z++) for (let y = r.y0; y < r.y0 + 2; y++) {
      if (!inRoomSpace(r, x + 0.5, z + 0.5) || this.world.get(x, y, z) !== AIR || (Math.floor(p.x) === x && Math.floor(p.z) === z)) continue;
      if (Math.abs(p.x - x - 0.5) < p.hw + 0.5 && Math.abs(p.z - z - 0.5) < p.hw + 0.5) continue;
      if (this.enemies.list.some(a => a.alive && a.room === e.room && Math.abs(a.body.x - x - 0.5) < a.body.hw + 0.5
        && Math.abs(a.body.z - z - 0.5) < a.body.hw + 0.5)) continue;
      this.world.set(x, y, z, MAT.ice);
      cells.push([x, y, z]);
    }
    this.iceWalls.set(e.id, [...(this.iceWalls.get(e.id) ?? []), ...cells]);
    this.particles.burst(x + 0.5, r.y0 + 1, r.z0 + r.d / 2, pal('cold.white'), 14, 2, 0.05);
  }

  private raiseWalls(r: RoomInfo) {
    const id = MAT[level(r.floor).palette.wall];
    const x = r.x0 + Math.floor(r.w / 2), p = this.player.body;
    for (let z = r.z0; z < r.z0 + r.d; z++) {
      if (z < r.z0 + 3 || !inRoomSpace(r, x + 0.5, z + 0.5)) continue;
      for (let y = r.y0; y < r.y0 + 2; y++) {
        if (this.world.get(x, y, z) !== AIR || (Math.floor(p.x) === x && Math.floor(p.z) === z)) continue;
        this.world.set(x, y, z, id);
      }
    }
  }

  private summonFor(e: Enemy, ids: string[]) {
    const r = this.rooms.get(e.room);
    if (r) for (const id of ids) this.announce(id, r);
  }

  /**
   * A projection touches an actor: one exchange per pair every 0.5 s (`ContactGate`), and none
   * while the player is invulnerable, so contact effects (and their random rolls) never run per frame.
   */
  private contact(a: Enemy, t: Actor) {
    if (!a.alive || a.spawning > 0 || !t.alive || t.spawning > 0) return;
    if (t === this.player && this.player.invulnT > 0) return;
    if (!this.contacts.ready(a.id, t.id, this.time)) return;
    const starred = t === this.player && this.player.starT > 0;
    const ev = this.bus.emit('contact', {
      attacker: a.id, attackerDef: a.def, target: t.id, targetKind: t.kind, toTarget: a.contactDamage,
      toAttacker: starred ? this.stats.get('damage') : 0,
    });
    if (ev.cancelled) return;
    // Child's Pose: a crouched body takes half the contact, after the items have had their say (RUN-AND-CROUCH.md)
    const hurt = t === this.player && this.player.crouching ? crouchedContact(ev.toTarget) : ev.toTarget;
    if (hurt > 0) this.damageActor(t, hurt, 'contact', a.def, a.id, 0, 0, undefined, a.body);
    if (ev.toAttacker > 0) this.damageActor(a, ev.toAttacker, 'contact', 'contact', t.id);
    // Keep normal damage, and separate only contact projections (not allies, inhabitants or bosses).
    if (t === this.player && t.alive && t.body.onGround && a.alive && a.faction === 'projection' &&
        (a.spec.kind ?? 'projection') === 'projection' && this.inventory?.has(GROUNDING_ID)) {
      repelGroundingContact(a.body, t.body.x, t.body.z, (x, y, z) => this.solid(x, y, z));
    }
  }

  /** The polarity of a hostile intention this hit is, or null: a bolt or a strike (both arrive as 'projectile') of a
   *  hostile being whose attacks are intentions (`EnemyDef.intends`, the Shadow). Its touch and its bombs are not. */
  private hostileIntent(kind: DamageKind, owner: Owner): Polarity | null {
    if (kind !== 'projectile' || typeof owner !== 'number') return null;
    const o = this.enemies.get(owner);
    return o && o.faction === 'projection' ? o.spec.intends ?? null : null;
  }

  private allyOwns(owner: Owner): boolean {
    return typeof owner === 'number' && owner !== this.player.id && this.enemies.get(owner)?.faction === 'self';
  }

  /** Moves an actor to another side (e.g. a projection that becomes part of the self). */
  setFaction(a: Actor, faction: Faction, source: string, friendRewardRoom?: number) {
    if (a.faction === faction || (a.faction === 'neutral' && !isMarine(a.def))) return;
    const from = a.faction;
    a.faction = faction;
    if (a.kind === 'projection') {
      const e = a as Enemy;
      if (e.def === 'scarcity' && faction !== 'projection') this.returnPrizes(e);
      e.targetId = -1;
      const floor = this.rooms?.get(e.room)?.floor;
      if (faction === 'self' && floor !== undefined && floor > 5 && e.spec.kind === 'boss') e.tags.add('shadow-visit');
    }
    this.bus.emit('factionChange', { target: a.id, targetKind: a.kind, def: a.def, from, to: faction, source, ...(friendRewardRoom !== undefined ? { friendRewardRoom } : {}) });
  }

  /** Marine fauna keep neutral targeting/ecology; only intention resolution shares the projection scale. */
  private intentFaction(e: Enemy) {
    return e.faction === 'neutral' && isMarine(e.def) ? 'projection' : e.faction;
  }

  /** Whether an intention of this polarity meets an actor (docs/reviews/polarity.md, ruling 6):
   *  hostile projections always; allies when it is negative (it harms them) or when they are hurt
   *  (a positive one heals them). A healthy ally lets positive intentions pass. */
  private meets(e: Enemy, polarity: Polarity) {
    if (this.awayFromPlayer(e)) return false;
    if (growsUnder(e)) return true;
    // A friendly boss inherited from an older run may have been fully healed before this feature:
    // a positive touch must still reach it once to reaffirm the alliance in this run.
    if (polarity === 'positive' && e.faction === 'self' && e.spec.kind === 'boss') {
      const floor = this.rooms.get(e.room)?.floor;
      const state = floor === undefined ? undefined : this.bossRooms.get(floor);
      const authored = floor === undefined ? undefined : this.floors.get(floor);
      if (state?.room === e.room && authored?.boss === e.def && this.room === e.room &&
          (!state.allyThisRun || (floor === 5 && this.yinYangReady()))) return true;
    }
    return meetsIntention(this.intentFaction(e), e.hp, e.maxHp, polarity, e.spec.responds);
  }

  /**
   * An intention (a shot, or a stroke of a held weapon) touches an actor. A positive one heals an
   * ally and fills a hostile projection's bar by its whole damage; a negative one drains the bar, or
   * hits an ally, by its whole damage. The rules are in combat/polarity.ts. `warm` is false for the
   * repeat ticks of a beam (only a creature's growth reads it).
   */
  private intentTouch(id: number, damage: number, kx: number, kz: number, kind: DamageKind, source: string, polarity: Polarity, warm: boolean, fromAlly?: true, from?: { x: number; y: number; z: number }): boolean {
    if (this.router.owns(id)) { this.router.touchBody(id, polarity, warm, kind, from, damage); return true; }
    const e = this.enemies.get(id);
    if (!e || this.awayFromPlayer(e)) return false;
    // One sustained negative beam stroke counts as one impact on a being, never three frame ticks.
    if (kind === 'beam' && polarity === 'negative' && !warm && isImaginationBeing(e)) return false;
    if (this.intentFaction(e) !== 'projection' && polarity === 'positive') {
      this.healFriendlyIntention(e, damage, warm);
      return true;
    }
    // a warm negative shot takes a grown friendly creature one step back down (#102); it still harms it as before
    if (warm && e.faction !== 'projection' && growsUnder(e) && e.scale > 1 && this.meets(e, polarity)) {
      this.enemies.shrink(e);
      const b = e.body;
      this.particles.burst(b.x, b.y + b.h * 0.6, b.z, pal('mat.dirt.base'), 4, 1, 0.05);
    }
    return this.damageActor(e, damage, kind, source, this.player.id, kx, kz, { polarity, warm, fromAlly });
  }

  /** The shared friendly healing route. A warm hit can also grow a creature or reaffirm a boss. */
  private healFriendlyIntention(e: Enemy, damage: number, warm: boolean): void {
    // a warm love shot grows a friendly creature (issue #51, #102); a beam's repeat ticks do not
    const oldScale = e.scale;
    if (warm && growsUnder(e)) {
      this.enemies.grow(e); e.flashWarm = true; e.flash = 0.15;
      if (CREATURE_BY_ID.has(e.def)) this.enemies.creatureIntention(e, true, oldScale < GROWTH_MAX && e.scale >= GROWTH_MAX);
    }
    const heal = allyHeal(damage, e.hp, e.maxHp);
    this.enemies.revealBar(e);
    const b = e.body;
    e.hp += heal;
    // A boss already allied in an earlier run must be reaffirmed in this run.
    // It starts at half health; fill its ally bar with player intentions, not a saved achievement.
    if (warm && e.spec.kind === 'boss' && e.faction === 'self' && e.hp >= e.maxHp) {
      const floor = this.rooms.get(e.room)?.floor;
      const state = floor === undefined ? undefined : this.bossRooms.get(floor);
      const authored = floor === undefined ? undefined : this.floors.get(floor);
      if (state?.room === e.room && authored?.boss === e.def && this.room === e.room) this.creditBossAlly(floor!);
    }
    this.particles.burst(b.x, b.y + b.h * 0.6, b.z, pal('light.gold'), 4, 1, 0.05);
    if (warm && growsUnder(e) && oldScale < GROWTH_MAX && e.scale >= GROWTH_MAX && claimCreatureGrowthGift(e.tags)) this.dropCreatureGrowthGift(e);
    if (warm && growsUnder(e) && isImaginationBeing(e) && oldScale >= GROWTH_MAX) this.transcendBeing(e);
  }

  private transcendBeing(e: Enemy) {
    this.enemies.ascend(e);
    this.habitats.release(e);
    this.forgetBeing(e);
  }

  private dropCreatureGrowthGift(e: Enemy) {
    const belongsToRoots = this.rooms.get(e.room)?.floor === 0;
    const belongsToTree = this.habitats.isTreeMember(e);
    if ((belongsToRoots || belongsToTree) && e.def in IMAGINATION_GIFTS) {
      this.dropImaginationGrowthGifts(e, belongsToTree);
      return;
    }
    const heart = rollCreatureGrowthHeart(this.rng.stream('gifts'));
    if (!heart) return;
    const b = e.body;
    this.particles.burst(b.x, b.y + b.h * 0.6, b.z, pal('light.gold'), 18, 2, 0.07);
    sfx3.reveal();
    this.launchGiftPickups(e, [{ type: 'heart', heart }]);
  }

  /** Separate gift and part draws; both share the existing one-time growth claim. */
  private dropImaginationGrowthGifts(e: Enemy, habitat: boolean) {
    const rng = this.rng.stream('gifts'), reward = IMAGINATION_GIFTS[e.def as ImaginationSpecies];
    const gift = rng.chance(imaginationGiftRate(this.seed));
    const hasPart = rng.chance(0.1);
    const part = hasPart ? PART_BY_ID.get(`${e.def}.${rng.pick(['flesh', 'mind', 'heart', 'essence'] as const)}`) : undefined;
    if (!gift && !part) return;
    const b = e.body, room = habitat ? -1 : e.room;
    const drop = gift ? reward === 'bomb'
      ? this.pickups.add('bomb', b.x, b.y + 0.6, b.z, room, null, 0.3)
      : this.pickups.add('flask', b.x, b.y + 0.6, b.z, room, null, 0.3, { potion: reward })
      : null;
    if (drop) this.ejectReward(drop, 1.5, 3);
    if (part) this.ejectReward(this.pickups.add('part', b.x, b.y + 0.6, b.z, room, null, 0.3, part), 1.5, 3, 0.6);
    this.particles.burst(b.x, b.y + b.h * 0.6, b.z, pal('light.gold'), 18, 2, 0.07);
    sfx3.reveal();
  }

  /**
   * The Echo, touched (ECHO.md): it gives back what the death kept, then leaves, and the record forgets the place. No consent
   * is asked. With nothing kept it says its hint once and gives nothing (it does not spawn without a record).
   */
  private touchEcho(e: Enemy) {
    const talk = PRESENCE_TALK.echo;
    const kept = this.keeper.fadeKept;
    if (!kept) {
      if (!e.tags.has('hinted')) { e.tags.add('hinted'); this.hud.presenceCard(talk.name, [talk.hint]); }
      return;
    }
    this.keeper.clearFade();
    this.meet(e);
    const rewards = echoReleases(kept, id => this.echoItem(id), id => this.inventory.has(id));
    if (rewards.length) this.launchGiftPickups(e, rewards, Math.min(0.6, ECHO_RELEASE_ARC / Math.max(1, rewards.length - 1)));
    sfx3.reveal();
    this.particles.burst(e.body.x, e.body.y + 1.2, e.body.z, pal('light.gold'), 12, 1.6, 0.05);
    this.releasePresence(e);
    this.hud.presenceCard(talk.name, this.exchangeLines(talk.lines));
  }

  private launchGiftPickups(e: Enemy, rewards: GiftReward[], spread = 0.6) {
    const b = e.body, player = this.player.body;
    const base = Math.atan2(b.z - player.z, b.x - player.x);
    rewards.forEach((reward, i) => {
      const angle = base + (i - (rewards.length - 1) / 2) * spread;
      const x = b.x + Math.cos(angle) * 0.45, z = b.z + Math.sin(angle) * 0.45;
      const pickup = reward.type === 'item'
        ? this.pickups.add('item', x, b.y + 1.02, z, e.room, reward.item, 0.3)
        : reward.type === 'heart'
          ? this.pickups.add('heart', x, b.y + 1.02, z, e.room, null, 0.3, null, reward.heart)
          : this.pickups.add(reward.type, x, b.y + 1.02, z, e.room, null, 0.3);
      this.ejectReward(pickup, 1.5, 3);
    });
  }

  /**
   * Dispenses a reward away from the player (issue #156). Every reward source calls this (or `ejectRewards`)
   * after it adds its pickup: the reward is launched straight away from the player, turned by `offset` (a spread
   * for several rewards from one source), onto the nearest throw whose whole flight is clear and that lands on ground with no element in
   * it (`ejectAngle`). Its delay keeps it from being collected where it appears. `speed` and `lift` set the throw.
   */
  private ejectReward(p: Pickup, speed: number, lift: number, offset = 0) {
    // what the world holds at a cell, for the throw's whole path (eject.ts decides what a clear throw is)
    const ground: Ground = {
      solid: (x, y, z) => this.solid(x, y, z),
      element: (x, y, z) => this.elementAt(x + 0.5, y + 0.5, z + 0.5) !== null,
    };
    const reach = throwReach(speed, lift, PICKUP_GRAVITY);
    const a = ejectAngle(p, this.player.body, ground, Math.floor(p.y), reach, offset);
    this.pickups.launch(p, Math.cos(a) * speed, lift, Math.sin(a) * speed);
  }

  /** `ejectReward` for a batch from one source: the batch fans out so the rewards do not land on one spot. */
  private ejectRewards(ps: Pickup[], speed: number, lift: number) {
    ps.forEach((p, i) => this.ejectReward(p, speed, lift, ps.length > 1 ? (i / (ps.length - 1) - 0.5) * 1.1 : 0));
  }

  /**
   * An enemy takes `amount` after the `actorDamage` hooks. Without an intention it is plain harm. With
   * one, the rules of combat/polarity.ts decide (`resolveHit`): harm drains a hostile's bar (at zero it
   * is released), love fills it (at the top it converts), and an ally a negative hit brings to zero
   * relapses. A boss runs on the same bar.
   */
  /** A habitat creature the player's harm sent into the blocks: it counts as killed for the rest of the run. Only when
   *  every creature of every story of the tree has been killed does the genocide route's curse fall (no achievement: a
   *  debuff); the biomes' creatures never count. */
  private slay(e: Enemy) {
    e.tags.add(SLAIN);
    if (this.guilt || !this.habitats.treeSlain(TREE_STORIES.length)) return;
    this.guilt = true;
    for (const stat of ['damage', 'moveSpeed', 'jump'] as const) this.stats.add({ stat, layer: 'mul', value: GUILT_FACTOR, source: GUILT_SOURCE });
    this.hud.flash(pal('heart.black.base'));
    this.hud.shake(0.4);
    sfx3.death();
    this.hud.presenceCard('guilt.name', ['guilt.line.slain', 'guilt.line.curse'], undefined, 'guilt.kicker');
  }

  /** A suffocation tick on a projection (issue #480, `Enemies.smother`): through `actorDamage` as kind 'suffocate', owned by
   *  the world, so an item can see or cancel it. It is plain harm (Enemies.suffocate), never a hit. */
  private suffocate(e: Enemy, amount: number) {
    const ev = this.bus.emit('actorDamage', {
      target: e.id, targetKind: 'projection', def: e.def, amount, kind: 'suffocate', source: 'suffocate', owner: 'world',
      knockback: 0, polarity: null, ally: false, befriend: false,
    });
    if (!ev.cancelled && ev.amount > 0) this.enemies.suffocate(e, ev.amount);
  }

  private hurtEnemy(e: Enemy, amount: number, kx: number, kz: number, intent?: IntentTouch, hostile?: Polarity | null, playerCaused = false): boolean {
    if (!intent && e.faction !== 'self') {
      if (amount <= 0) return false;
      this.enemies.hurt(e, amount, kx, kz, playerCaused);
      if (e.alive) this.splitOnHit(e);
      return true;
    }
    // friendly fire (issue #372, POLARITY.md): every hit reaches an ally. A hostile intention (the Shadow's bolts and
    // strokes) turns it at once and harms it; any other harm (a touch, a shot, a bomb, lava) is a negative hit that
    // relapses it at zero instead of releasing it
    if (!intent && amount <= 0) return false;
    const polarity = intent?.polarity ?? hostile ?? 'negative';
    const r = resolveHit({ polarity, faction: this.intentFaction(e), hp: e.hp, hostile: !intent && !!hostile }, amount);
    if (r.relapse) {
      this.relapse(e, kx, kz);
      if (r.harm <= 0) return true;
      this.enemies.hurt(e, r.harm, 0, 0);
      if (e.alive) this.splitOnHit(e);
      return true;
    }
    if (r.love > 0) {
      this.enemies.mend(e, r.love, kx, kz);
      if (isConverted(e.hp, e.maxHp)) this.convert(e, playerCaused && !intent?.fromAlly);
      return true;
    }
    if (r.harm > 0) {
      if (intent?.polarity === 'negative' && CREATURE_BY_ID.has(e.def)) this.enemies.creatureIntention(e, false);
      this.enemies.hurt(e, r.harm, kx, kz, playerCaused); // at zero it dissolves: a release
      if (e.alive) this.splitOnHit(e);
    }
    return true;
  }

  private splitOnHit(e: Enemy) {
    const r = this.rooms.get(e.room);
    if (!r || !e.spec.splitOnHit || !e.spec.split || e.hp <= 0) return;
    const b = e.body, seq = this.projectionSeq.get(e.id) ?? 0;
    const share = Math.max(1, Math.round(e.hp / e.spec.split.length));
    this.particles.burst(b.x, b.y + b.h * 0.6, b.z, pal('cold.body'), 6, 1.2, 0.05);
    this.enemies.dissolve(e);
    this.bus.off(null, `actor:${e.id}`);
    this.actors.remove(e.id);
    this.contacts.forget(e.id);
    this.projectionSeq.delete(e.id);
    e.spec.split.forEach((id, i) => {
      const child = this.spawnEnemy(id, r, seq, b.x + (i ? 0.7 : -0.7), b.y, b.z);
      if (child) { child.hp = share; child.maxHp = share; }
    });
  }

  private returnPrizes(e: Enemy, bonus = false) {
    const prizes = this.enemies.takeCarried(e.id);
    // Keep the old bonus for ordinary drops; never duplicate a flask or a creature part.
    const plain = prizes.filter(p => p.kind === 'key' || p.kind === 'bomb' || p.kind === 'heart');
    if (bonus && plain.length) prizes.push(this.rng.stream('drops').pick(plain));
    return prizes.map(p => this.pickups.add(p.kind, e.body.x, e.body.y + 0.6, e.body.z, e.room,
      null, 0.3, p.pickup?.carried, p.pickup?.heart));
  }

  /** A projection's bar is full: it turns to your side (not destroyed), with half its health as an ally. */
  private convert(e: Enemy, playerCaused = false) {
    e.hp = convertedHp(e.maxHp);
    const firstConversion = !e.tags.has('friend-converted');
    e.tags.add('friend-converted');
    const room = this.player.room;
    const friendRewardRoom = firstConversion && playerCaused && this.inventory?.has('kinship') && this.rooms.has(room) ? room : undefined;
    this.setFaction(e, 'self', 'polarity', friendRewardRoom);
    if (friendRewardRoom !== undefined) this.runSave?.request();
    if (this.canGiveAllyGifts(e)) {
      if (e.allyGifts) rejoinForGifts(e.allyGifts, this.allyGiftClock());
      else e.allyGifts = newAllyGiftMemory(this.nextAllyGiftSlot++, this.allyGiftClock());
      this.runSave?.request();
    }
    if (e.tags.has('mountain-wildlife')) this.runSave?.request();
    this.seeVariation(e);
    if (isMarine(e.def)) {
      const slot = marineSlot(e.tags);
      if (slot) this.marineAllies.add(slot);
      this.runSave?.request();
    } else this.bus.emit('projectionConverted', { def: e.def, boss: e.spec.kind === 'boss' });
    const floor = this.rooms.get(e.room)?.floor;
    if (e.spec.kind === 'boss' && floor !== undefined) {
      // a boss persuaded stays on the player's side in every later run (issue #537), saved at once
      if (treeFloor(floor)) this.keeper?.recordBoss(e.def, true);
      this.bossDown(floor, 'converted');
    }
    const b = e.body;
    this.particles.burst(b.x, b.y + b.h * 0.6, b.z, pal('light.gold'), 16, 2.2, 0.06);
    sfx3.converted();
    this.hud.toast('toast.converted');
  }

  private canGiveAllyGifts(e: Enemy): boolean {
    return this.rooms.has(e.room) && (e.spec.kind ?? 'projection') === 'projection'
      && !e.tags.has('presence') && !e.tags.has(MENDED_TAG);
  }

  private allyGiftClock(): number {
    return Math.max(0, Math.round((this.time - this.playStart) * 1000));
  }

  /** Only allies actually in the room when it clears get credit. Room identity alone is not a physical presence. */
  private creditAllyRoom(r: RoomInfo): void {
    if (this.player.room !== r.id) return;
    const now = this.allyGiftClock();
    for (const e of this.enemies.list) {
      const b = e.body;
      if (!e.allyGifts || !e.alive || e.hidden || e.faction !== 'self' || e.room !== r.id
        || b.y <= r.y0 - 3 || b.y >= r.y0 + r.height || !inRoomSpace(r, b.x, b.z)) continue;
      countAllyRoom(e.allyGifts, r.id, now);
    }
  }

  /** Same-room companions within throwing reach, in stable order even if actor ids changed on Continue. */
  private nearbyGiftAllies(): (Enemy & { allyGifts: NonNullable<Enemy['allyGifts']> })[] {
    const b = this.player.body;
    if (this.player.room < 0 || !this.player.alive) return [];
    return this.enemies.list.filter((e): e is Enemy & { allyGifts: NonNullable<Enemy['allyGifts']> } =>
      !!e.allyGifts && e.allyGifts.rooms.length >= ALLY_GIFT_ROOMS && e.alive && !e.hidden && e.spawning <= 0
      && e.faction === 'self' && e.room === this.player.room
      && Math.hypot(e.body.x - b.x, e.body.y - b.y, e.body.z - b.z) <= ALLY_GIFT_REACH,
    ).sort((a, b) => a.allyGifts.slot - b.allyGifts.slot);
  }

  private tossAllyGift(e: Enemy, part: PartDef): Pickup {
    const b = e.body, p = this.player.body;
    const gift = this.pickups.add('part', b.x, b.y + b.h * 0.6, b.z, e.room, null, 0.38, part);
    const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1;
    const speed = Math.min(4.5, d * 1.7);
    this.pickups.launch(gift, dx / d * speed, 3.2, dz / d * speed);
    this.particles.burst(gift.x, gift.y, gift.z, pal('light.gold'), 10, 1.6, 0.06);
    sfx3.reveal();
    this.hud.toast('toast.allyGift', { item: partText(part).name });
    return gift;
  }

  private allyStationHit(shot: object | undefined): void {
    if (!shot || this.allyGiftShots.has(shot)) return;
    this.allyGiftShots.add(shot);
    let spent = false;
    for (const e of this.nearbyGiftAllies()) {
      const roll = rollAllyStation(e.allyGifts, e.def, this.rng);
      spent ||= roll.changed;
      if (roll.part) this.tossAllyGift(e, roll.part);
    }
    if (spent) this.runSave?.request();
  }

  /** The presence still requires a normal offer/confirmation; we only put its missing ingredient on the floor. */
  private helpPresenceExchange(e: Enemy, id: PresenceId): void {
    const needs: AllyExchangeNeed[] = [];
    const met = e.tags.has('met');
    if (id === 'listener' && !met) needs.push('heart');
    else if (id === 'mender' && !met) needs.push('mender');
    else if (id === 'cartographer') {
      if (!this.secretRevealed && this.secretOf(e)) needs.push('silk', 'shell');
      if (!met && !e.tags.has('mind-declined')) needs.push('mind');
    }
    // A Gardener needs blocks; a Trickster needs a permanent heart container. Neither is a projection part.
    if (!needs.length) return;
    const allies = this.nearbyGiftAllies();
    if (!allies.length) return;
    const b = this.player.body;
    const available = [...this.player.hand];
    for (const p of this.pickups.list) {
      if (p.taken || p.room !== e.room || p.type !== 'part' || !p.carried || isFlask(p.carried)
        || Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z) > ALLY_GIFT_REACH) continue;
      available.push(p.carried);
    }
    let spent = false;
    for (const need of needs) {
      const key = `${e.room}:${id}:${need}`;
      // One heart per demand (#903): a companion that already answered it, even if its gift was lost since, ends the ask.
      if (this.enemies.list.some(o => o.allyGifts?.exchanges.includes(key))) continue;
      // Only the first eligible companion in slot order gives; the others do not offer for this demand.
      for (const ally of allies) {
        const matches = missingAllyExchangeParts(need, available, this.secretGiven);
        if (!matches) break;
        const roll = rollAllyExchange(ally.allyGifts, ally.def, this.rng, key, matches);
        spent ||= roll.changed;
        if (roll.part) { this.tossAllyGift(ally, roll.part); available.push(roll.part); break; }
      }
    }
    if (spent) this.runSave?.request();
  }

  /**
   * An ally at zero under a negative intention turns hostile again, its bar back in the middle. Not
   * resealed: a room that is cleared stays cleared (docs/reviews/polarity.md, ruling 5).
   */
  private relapse(e: Enemy, kx: number, kz: number) {
    this.enemies.revealBar(e);
    e.hp = relapseHp(e.maxHp);
    e.flash = 0.15;
    e.flashWarm = false;
    e.body.vx += kx; e.body.vz += kz;
    this.setFaction(e, isMarine(e.def) ? 'neutral' : 'projection', 'polarity');
    if (isMarine(e.def)) {
      const slot = marineSlot(e.tags);
      if (slot) this.marineAllies.delete(slot);
      this.runSave?.request();
    }
    if (e.tags.has('mountain-wildlife')) this.runSave?.request();
    if (e.spec.kind === 'boss') this.bossTurned(e);
    const b = e.body;
    this.particles.burst(b.x, b.y + b.h * 0.6, b.z, pal('cold.body'), 12, 2, 0.06);
    sfx3.relapsed();
    this.hud.toast('toast.relapsed');
  }

  /** F: the loaded intention switches between positive (it mends) and negative (it harms). */
  private togglePolarity() {
    const from = this.polarity;
    this.polarityHint.learned();
    this.polarity = from === 'positive' ? 'negative' : 'positive';
    this.peaceful &&= this.polarity === 'positive';
    this.hud.setPolarity(this.polarity);
    this.bus.emit('polarityChange', { from, to: this.polarity });
    this.hud.toast(this.polarity === 'positive' ? 'toast.polarityPositive' : 'toast.polarityNegative');
    sfx3.polarity(this.polarity === 'negative');
  }

  private dropExteriorPart(source: string, home: string, x: number, y: number, z: number): Pickup | null {
    const claim = `${source}:${home}`;
    if (this.exteriorPartClaims.has(claim)) return null;
    const part = exteriorPart(this.rng.fork('exterior-parts', claim), source);
    if (!part) return null;
    this.exteriorPartClaims.add(claim);
    const pickup = this.pickups.add('part', x, y + .6, z, -1, null, .3, part);
    this.runSave?.request();
    return pickup;
  }

  private onEnemyDeath(e: Enemy) {
    if (e.tags.has('mountain-wildlife')) this.runSave?.request();
    const ice = this.iceWalls.get(e.id);
    if (ice) {
      for (const [x, y, z] of ice) if (this.world.get(x, y, z) === MAT.ice) this.world.set(x, y, z, AIR);
      this.iceWalls.delete(e.id);
    }
    this.endClone(e.id, e);
    this.bus.off(null, `actor:${e.id}`); // reserved for actor-owned hooks
    this.actors.remove(e.id);
    this.contacts.forget(e.id);
    const rng = this.rng.stream('drops');
    const drops = (Object.entries(e.spec.drops ?? {}) as [PickupKind, number][]).filter(([, p]) => rng.chance(p)).map(([k]) => k);
    const b = e.body;
    const ev = this.bus.emit('actorDeath', { target: e.id, targetKind: 'projection', def: e.def, x: b.x, y: b.y, z: b.z, drops });
    const dropped: Pickup[] = ev.drops.map(k => this.pickups.add(k, b.x, b.y + 0.6, b.z, e.room, null, 0.3));
    if (e.def === 'scarcity') dropped.push(...this.returnPrizes(e, true));
    const floor = this.rooms.get(e.room)?.floor;
    const seq = this.projectionSeq.get(e.id) ?? 0;
    this.projectionSeq.delete(e.id);
    // a release the Mender may bring back on this floor (mended.ts)
    if (floor !== undefined && countsAsRelease(e.spec.kind, e.tags)) this.releases.record(floor, e.def, e.tier ?? 'black');
    // a hostile projection destroyed by harm: its health is at zero (a self-ending, an alarm's blast or a fall, keeps health above zero)
    if (e.faction === 'projection' && e.hp <= 0) {
      this.bus.emit('projectionDestroyed', { def: e.def, boss: e.spec.kind === 'boss' });
      // optional, off by default (FALTER_ENABLED): the strongest form let go, the rest of its room falters (DEEPER-BEHAVIOUR)
      this.enemies.falter(e);
    }
    // the Shadow's stillness ending is a turning to your side, not a destruction (ACHIEVEMENTS §1)
    if (floor !== undefined && e.spec.kind === 'boss') this.bossDown(floor, e.tags.has(STILLNESS_TAG) ? 'stillness' : 'destroyed');
    if (e.spec.split && !e.spec.splitOnHit) { const r = this.rooms.get(e.room); if (r) for (const id of e.spec.split) this.announce(id, r); }
    if (floor !== undefined) {
      const parts = rollParts(this.rng.fork('floor', floor, 'room', e.room % ROOM_ID_STRIDE, 'part', seq), e.def);
      if (e.tags.has('rooted')) parts.push(...rollParts(this.rng.fork('floor', floor, 'room', e.room % ROOM_ID_STRIDE, 'part', seq, 'rooted'), e.def));
      for (const part of parts) dropped.push(this.pickups.add('part', b.x, b.y + 0.6, b.z, e.room, null, 0.3, part));
    }
    if (e.room === -1 && e.hp <= 0) {
      const home = [...e.tags].find(t => /^(?:shark|reef|mountain):[0-9]+$/.test(t));
      if (home) {
        const part = this.dropExteriorPart(e.def, home, b.x, b.y, b.z);
        if (part) dropped.push(part);
      }
    }
    this.ejectRewards(dropped, 3.2, 4);
    sfx3.dissolve();
  }

  private treeRoster(r: RoomInfo): string[] {
    if (r.type !== 'challenge') return r.enemies;
    return Array.from({ length: CHALLENGE_WAVES }, (_, i) => this.challengeRoster(r, i + 1, 1)).flat();
  }

  private rememberFriendlyRoom(r: RoomInfo) {
    if (!treeFloor(r.floor)) return;
    const tag = rosterTag(r);
    const residents = this.enemies.list.filter(e => e.alive && e.tags.has(tag));
    const roster = this.treeRoster(r);
    if (!roster.length || residents.length !== roster.length || residents.some(e => e.faction !== 'self')) return;
    this.keeper.recordRoom(treeRoomKey(r));
    this.checkTreeFloors();
  }

  private checkTreeFloors() {
    let count = 0;
    for (let k = 1; k <= 5; k++) {
      const f = this.floors.get(k);
      if (!f?.boss || !this.keeper.bossAllied(f.boss)) continue;
      const fights = f.rooms.filter(r => r.enemies.length || r.type === 'challenge');
      if (fights.length && fights.every(r => this.keeper.roomAllied(treeRoomKey(r)))) count++;
    }
    if (count && !this.keeper.unlocked('tree.one-voice')) this.bus.emit('treeReconciled', { kind: 'floor' });
  }

  /** Previous runs' allies do not complete the fifth Tree floor. */
  private yinYangReady(): boolean {
    if (!this.keeper?.live || this.keeper.debugRun || this.runDebug || this.sandbox ||
        this.meta?.readOnly || this.keeper.unlocked('tree.yin-yang')) return false;
    for (let floor = 1; floor < 5; floor++) {
      if (!this.bossRooms.get(floor)?.allyThisRun) return false;
    }
    return true;
  }

  /** Materialise the current seed's residents when returning to their home. Reuse living escorts. */
  private visitTreeRoom(r: RoomInfo) {
    if (!treeFloor(r.floor) || !this.keeper?.roomAllied(treeRoomKey(r))) return;
    const tag = rosterTag(r);
    const residents = this.enemies.list.filter(e => e.alive && e.tags.has(tag));
    this.treeRoster(r).forEach((def, seq) => {
      const index = residents.findIndex(e => e.def === def);
      const at = this.spawnSpot(r, seq);
      const e = index < 0 ? this.spawnEnemy(def, r, seq, at.x, at.y, at.z) : residents.splice(index, 1)[0];
      if (!e) return;
      if (e.room !== r.id) {
        e.room = r.id;
        Object.assign(e.body, at, { vx: 0, vy: 0, vz: 0 });
      }
      if (e.faction !== 'self') {
        e.hp = convertedHp(e.maxHp);
        this.setFaction(e, 'self', 'room');
        this.seeVariation(e);
      }
      e.spawning = 0;
      e.tags.add(tag);
    });
    this.roomState.get(r.id)!.cleared = true;
    if (r.type === 'challenge') this.challenges.set(r.id, {
      entries: 1, wave: CHALLENGE_WAVES, active: false, shut: false, done: true, queue: [], next: 0, wasInside: true,
    });
  }

  /** Room combat: seal when the player is fully inside, announce the roster wave by wave at spawn
   *  points, open the doors when every projection of the room is gone (docs/design/built/encounters/SPAWNS-AND-WAVES.md). */
  private updateCombat(dt: number) {
    this.recountRooms = this.roomWatch.tick(dt);
    for (const [id, st] of this.roomState) {
      if (st.cleared) continue;
      const r = this.rooms.get(id)!;
      if (this.onOtherFloor(r.floor)) { st.sealed = false; continue; }
      // inside its open space (a tunnel dug through the rock of an irregular room is not the room)
      const inside = this.insideRoom(r);
      if (inside && !st.sealed) {
        st.sealed = true;
        if (this.doors.seal(id, true) > 0) st.shut = true;
        this.enemies.hideRoom(id, true);
        if (!st.started) { st.started = true; st.breath = 0.5; st.armed = true; this.slamDoors(id); music.combat(); }
      }
      if (!st.started) continue;
      let remaining = this.enemies.blockingIn(id);
      const lastWave = st.wave + 1 >= st.waves.length;
      // the next wave opens once the last one is nearly down, after a breath (a swell says more are coming)
      if (st.wave >= 0) st.waveT += dt;
      if (!lastWave && st.queue.length === 0 && this.omensIn(id) === 0 && waveDue(st.wave, remaining, st.waveT)) {
        if (!st.armed) { st.armed = true; st.breath = BREATH; spatial.swell(); }
        st.breath -= dt;
        if (st.breath <= 0) { st.armed = false; st.wave++; st.waveT = 0; st.queue = [...st.waves[st.wave]]; st.next = 0; }
      }
      if (st.queue.length) {
        st.next -= dt;
        if (st.next <= 0) { st.next = SPAWN_GAP; this.announce(st.queue.shift()!, r); }
        continue;
      }
      // the watchdog: on the last wave, projections nobody can reach are released, and the room clears below as always
      if (this.recountRooms && lastWave && remaining > 0 && this.omensIn(id) === 0) remaining -= this.releaseStranded(r);
      // a room only clears once its last wave is down and queued blasts (e.g. a last Panic's burst) have gone off
      if (lastWave && remaining === 0 && this.omensIn(id) === 0 && this.blasts.pending === 0) {
        st.cleared = true;
        this.rememberFriendlyRoom(r);
        st.sealed = false;
        this.doors.seal(id, false);
        this.enemies.hideRoom(id, false);
        const reward = this.rollCombatReward(r, 'clear');
        const ev = this.bus.emit('roomClear', { room: id, drops: reward.pickup ? [reward.pickup] : [],
          ...(reward.potion ? { potion: reward.potion } : {}) });
        this.dropCombatReward(r, ev.drops, ev.potion);
        this.hud.toast('toast.roomClear');
        music.fightEnd();
        // a room-dependent potion counts only a fight whose doors actually shut (issue #616): a room whose doorways
        // were all bombed open stays open, and walking through it never uses up a potion
        if (st.shut) {
          if (inside) this.creditAllyRoom(r);
          this.potionsEnded(this.potions.endRooms());
        }
        if (this.room >= 0) this.hud.setRoom(this.floors.get(r.floor)!, this.room, this.visited, this.clearedRooms());
        sfx3.clear();
        this.runSave?.request();
      } else if (!inside && st.sealed) {
        // the player dug their way out: keep the doors shut until it's cleared, reseal on return
        st.sealed = false;
      }
    }
  }

  /** Both visits use the same loot pool and luck. The second independent fork cannot replay or advance the first. */
  private rollCombatReward(r: RoomInfo, visit: 'clear' | 'revisit') {
    const path = ['floor', r.floor, 'room', r.id % ROOM_ID_STRIDE, visit] as const;
    return rollRoomClearReward(this.rng.fork(...path), this.rng.fork(...path, 'potion'), { floor: r.floor, luck: this.stats.get('luck') });
  }

  private dropCombatReward(r: RoomInfo, drops: readonly PickupKind[], potion?: PotionId, at?: { x: number; y: number; z: number }) {
    const { x, y, z } = at ?? { x: r.hx + 6.5, y: r.y0 + 1, z: r.hz + 3.5 };
    const pickups = drops.map(kind => this.pickups.add(kind, x, y, z, r.id, null, 0.3));
    if (potion) pickups.push(this.pickups.add('flask', x, y, z, r.id, null, 0.3, { potion }));
    this.ejectRewards(pickups, 3.2, 4);
  }

  /** This is a return, not another fight: no roomClear, no counter, no potion expiration and no combat events. */
  private revisitClearedRoom(id: number) {
    if (!this.below || this.world !== this.dw || this.dimension || this.egoBlocks || id !== this.room) return;
    const r = this.rooms.get(id), st = this.roomState.get(id);
    // 'cleared' alone also marks empty rooms and friendly encounters that did not have a normal reward this run.
    if (!r || r.type === 'boss' || r.type === 'challenge' || !st?.started || !st.cleared || st.revisited) return;
    st.revisited = true;
    this.repairReturnedRoom(r);
    const { pickup, potion } = this.rollCombatReward(r, 'revisit');
    if (pickup || potion) {
      // The repairs may have occupied the usual drop point; reuse the standard standable-cell search.
      const centre = { x: r.hx + 6.5, y: r.y0 + 1, z: r.hz + 3.5 };
      const at = this.solid(Math.floor(centre.x), centre.y, Math.floor(centre.z))
        ? this.spawnSpot(r, 0) : centre;
      this.dropCombatReward(r, pickup ? [pickup] : [], potion ?? undefined, at);
    }
    // trackPlace requests the normal room-entry checkpoint after the hook returns.
  }

  /**
   * Challenge rooms: walking in seals the doors and starts three waves, each harder than the last;
   * each wave cleared drops a reward rolled on the room's own fork (wave in the path). The waves run
   * once: after the third is cleared the room stays open and never starts again.
   */
  private updateChallenges(dt: number) {
    for (const r of this.rooms.values()) {
      if (r.type !== 'challenge' || this.onOtherFloor(r.floor)) continue;
      let st = this.challenges.get(r.id);
      if (!st) this.challenges.set(r.id, st = { entries: 0, wave: 0, active: false, shut: false, done: false, queue: [], next: 0, wasInside: false });
      // inside its open space (a tunnel dug through the rock of an irregular room is not the room)
      const inside = this.insideRoom(r);
      if (!st.active && !st.done && inside && !st.wasInside) {
        st.entries++; st.wave = 0; st.active = true; st.next = 0.8;
        st.shut = this.doors.seal(r.id, true) > 0;
        sfx3.seal();
        music.combat();
        this.nextWave(r, st);
      }
      st.wasInside = inside;
      if (!st.active) continue;
      if (st.queue.length) {
        st.next -= dt;
        if (st.next <= 0) { st.next = SPAWN_GAP; this.announce(st.queue.shift()!, r); }
        continue;
      }
      if (this.recountRooms && this.omensIn(r.id) === 0) this.releaseStranded(r);
      if (this.enemies.blockingIn(r.id) > 0 || this.omensIn(r.id) > 0 || this.blasts.pending > 0) continue;
      // a wave is down: its reward, then the next wave or the end
      const u = this.rng.fork('floor', r.floor, 'room', r.id % ROOM_ID_STRIDE, 'challenge', st.entries, st.wave).next();
      const reward = ROOM_CLEAR.pickU(u, { floor: r.floor, luck: this.stats.get('luck') + st.wave });
      const ev = this.bus.emit('roomClear', { room: r.id, drops: reward ? [reward] : [] });
      this.ejectRewards(ev.drops.map(k => this.pickups.add(k, r.hx + 6.5, r.y0 + 1, r.hz + 3.5, r.id, null, 0.3)), 3.2, 4);
      if (st.wave < CHALLENGE_WAVES) { this.nextWave(r, st); st.next = WAVE_GAP; sfx3.clear(); continue; }
      st.active = false;
      st.done = true;
      if (st.shut && inside) this.creditAllyRoom(r);
      this.rememberFriendlyRoom(r);
      this.doors.seal(r.id, false);
      this.roomState.get(r.id)!.cleared = true;
      this.hud.toast('toast.challengeDone');
      music.fightEnd();
      if (this.room >= 0) this.hud.setRoom(this.floors.get(r.floor)!, this.room, this.visited, this.clearedRooms());
      sfx3.reveal();
      this.runSave?.request();
    }
  }

  private insideRoom(r: RoomInfo): boolean {
    const b = this.player.body;
    return b.x - b.hw > r.x0 && b.x + b.hw < r.x0 + r.w && b.z - b.hw > r.z0 && b.z + b.hw < r.z0 + r.d
      && inRoomSpace(r, b.x, b.z) && b.y > r.y0 - 3 && b.y < r.y0 + r.height;
  }

  private settleDoors() {
    const r = this.rooms.get(this.room);
    if (!r || !this.insideRoom(r)) return;
    const doors = this.doors.list.filter(d => !d.broken && d.rooms.includes(r.id));
    const boss = r.type === 'boss' ? this.bossRooms.get(r.floor) : undefined;
    if (this.challenges.get(r.id)?.active || (boss?.spawned && !boss.defeated)) {
      if (doors.some(d => !d.sealed)) this.doors.seal(r.id, true);
      if (this.recountRooms) this.recallStrays(r);
      return;
    }
    if (boss && !boss.defeated) return;
    if (!this.roomState.get(r.id)?.cleared) {
      if (this.recountRooms) this.recallStrays(r);
      return;
    }
    if (!doors.some(d => d.sealed)) return;
    this.doors.seal(r.id, false);
    for (const id of new Set(doors.flatMap(d => d.rooms))) {
      const st = this.roomState.get(id);
      if (st) st.sealed = false;
    }
  }

  private recallStrays(r: RoomInfo) {
    for (const e of this.enemies.blockers(r.id)) {
      const b = e.body;
      if (e.ghost || (b.x > r.x0 - 0.5 && b.x < r.x0 + r.w + 0.5 && b.z > r.z0 - 0.5 && b.z < r.z0 + r.d + 0.5)) continue;
      Object.assign(b, this.spawnSpot(r, e.id), { vx: 0, vy: 0, vz: 0 });
    }
  }

  private challengeRoster(r: RoomInfo, wave: number, entry: number) {
    const rng = this.rng.fork('floor', r.floor, 'room', r.id % ROOM_ID_STRIDE, 'wave', entry, wave);
    return pickWave(rng, r.floor, waveBudget(r.floor, wave, entry - 1), this.runDifficulty);
  }

  private nextWave(r: RoomInfo, st: ChallengeState) {
    st.wave++;
    st.queue = this.challengeRoster(r, st.wave, st.entries);
    this.hud.toast('toast.challengeWave', { n: st.wave });
  }

  /** Opens an omen for one projection at a spawn point of the room (docs/design/built/encounters/SPAWNS-AND-WAVES.md). */
  private announce(defId: string, r: RoomInfo) {
    const def = ENEMY_BY_ID.get(defId);
    if (!def) return;
    const seq = this.spawnSeq.get(r.id) ?? 0;
    this.spawnSeq.set(r.id, seq + 1);
    const spot = this.spawnSpot(r, seq);
    this.omens.push({ def: defId, room: r.id, seq, x: spot.x, y: spot.y, z: spot.z, t: 0, breached: false, emitted: 0 });
    spatial.omenHum(spot.x, spot.y + 0.5, spot.z, 'floor');
  }

  /** A seeded spawn point among the room's standable floor cells (never by a door, away from the player). */
  private spawnSpot(r: RoomInfo, seq: number, far = false): { x: number; y: number; z: number } {
    const { cells, doors } = this.spawnCells(r);
    const b = this.player.body;
    const rng = this.rng.fork('floor', r.floor, 'room', r.id % ROOM_ID_STRIDE, 'spawn', seq);
    const cell = (far ? farthestCell(cells, doors, { x: b.x, z: b.z }) : pickSpawnCell(cells, doors, { x: b.x, z: b.z }, rng)) ?? { x: r.hx + 6.5, z: r.hz + 3.5 };
    return this.standOn(r, cell);
  }

  /** The room's standable floor cells (no element), and its doors. */
  private spawnCells(r: RoomInfo): { cells: Cell[]; doors: Cell[] } {
    const cells: Cell[] = [];
    for (let row = 0; row < r.d; row++) for (let col = 0; col < r.w; col++) {
      const cx = r.x0 + col, cz = r.z0 + row;
      if (!this.solid(cx, r.y0 - 1, cz) || this.solid(cx, r.y0, cz) || this.solid(cx, r.y0 + 1, cz)) continue;
      if (this.world.elemAt(cx, r.y0, cz) || this.world.elemAt(cx, r.y0 - 1, cz)) continue;
      cells.push({ x: cx + 0.5, z: cz + 0.5 });
    }
    return { cells, doors: this.doors.list.filter(d => d.rooms.includes(r.id)).map(d => ({ x: d.cx, z: d.cz })) };
  }

  private standOn(r: RoomInfo, cell: Cell): { x: number; y: number; z: number } {
    let y = r.y0;
    while (y < r.y0 + 3 && this.solid(Math.floor(cell.x), y, Math.floor(cell.z))) y++;
    return { x: cell.x, y, z: cell.z };
  }

  /**
   * The Shadow's summon (issue #372, SHADOW.md "Its summons"): one being of `defId`, announced by an omen on a seeded
   * cell near `e`, then spawned hostile through `spawnEnemy` like any other (its own tier roll, `enemySpawn`). Only a
   * projection of the catalogue comes. The seed path is the room's spawn count, as for every omen.
   */
  private summonNear(e: Enemy, defId: string): boolean {
    const r = this.rooms.get(e.room), def = ENEMY_BY_ID.get(defId);
    if (!r || !def || (def.kind ?? 'projection') !== 'projection') return false;
    const seq = this.spawnSeq.get(r.id) ?? 0;
    const { cells, doors } = this.spawnCells(r);
    const b = this.player.body;
    const cell = nearCell(cells, doors, { x: e.body.x, z: e.body.z }, { x: b.x, z: b.z }, this.rng.fork('floor', r.floor, 'room', r.id % ROOM_ID_STRIDE, 'summon', seq));
    if (!cell) return false;
    this.spawnSeq.set(r.id, seq + 1);
    const spot = this.standOn(r, cell);
    this.omens.push({ def: defId, room: r.id, seq, x: spot.x, y: spot.y, z: spot.z, t: 0, breached: false, emitted: 0, by: e.id });
    spatial.omenHum(spot.x, spot.y + 0.5, spot.z, 'floor');
    return true;
  }

  /** How many of `e`'s summons are alive and hostile, or still in their omen (the cap, SUMMON_CAP). */
  private summonedBy(e: Enemy): number {
    let n = 0;
    for (const o of this.omens) if (o.by === e.id) n++;
    for (const [child, by] of this.summoner) if (by === e.id && this.enemies.get(child)?.alive && this.enemies.get(child)!.faction === 'projection') n++;
    return n;
  }

  /** How many omens of a room are still open (its projections are not out yet). */
  private omensIn(room: number): number {
    let n = 0;
    for (const o of this.omens) if (o.room === room) n++;
    return n;
  }

  /**
   * The sealed-room watchdog (room-watchdog.ts): when every projection still keeping room `r` shut is
   * out of reach (buried in blocks it could not be freed from, or fallen out of the room), each is
   * released in the middle of the room, its drops with it, so the room clears by its normal path.
   * Returns how many were released; none while any of them can still be reached.
   */
  private releaseStranded(r: RoomInfo): number {
    const stranded = strandedIn(this.enemies.blockers(r.id), r.y0, (x, y, z) => this.solid(x, y, z));
    for (const { e, why } of stranded) {
      devlog.line(`room watchdog: released ${e.def} (actor ${e.id}, ${why}) at ${cell(e.body.x, e.body.y, e.body.z)} so room ${r.id} can clear`);
      e.body.x = r.hx + 6.5; e.body.y = r.y0 + 1; e.body.z = r.hz + 3.5;
      this.enemies.kill(e);
    }
    return stranded.length;
  }

  /** Advances the open omens: motes gather, the crack opens, and the projection breaches out. */
  private updateOmens(dt: number) {
    for (let i = this.omens.length - 1; i >= 0; i--) {
      const o = this.omens[i], floor = this.rooms.get(o.room)?.floor;
      if (floor !== undefined && this.onOtherFloor(floor)) continue;
      o.t += dt;
      if (o.t < OMEN_GATHER) {
        // 72 motes accelerate through the gather, none born in its last 0.3 s (DECISIONS §7.3)
        const n = gatherMotesDue(o);
        if (n > 0) this.particles.gather(o.x, o.y + 0.8, o.z, pal(gatherMoteColor(o.t)), n, 3, OMEN_GATHER - o.t, 0.08, o.y);
        continue;
      }
      if (!o.breached && this.spawnHeld(o)) { o.t = OMEN_GATHER; continue; }
      if (!o.breached) {
        o.breached = true;
        spatial.breach(o.x, o.y + 0.5, o.z);
        this.particles.burst(o.x, o.y + 0.5, o.z, pal(OMEN_BREACH_COLOR), 10, 1.5, 0.05, true);
      }
      if (o.t < OMEN_GATHER + OMEN_BREACH) continue;
      if (this.spawnHeld(o)) { o.t = OMEN_GATHER + OMEN_BREACH; continue; }
      this.omens.splice(i, 1);
      const r = this.rooms.get(o.room);
      const child = r ? this.spawnEnemy(o.def, r, o.seq, o.x, o.y, o.z) : null;
      if (child && r && treeFloor(r.floor) && o.by === undefined && r.type !== 'boss') child.tags.add(rosterTag(r));
      if (child && o.by !== undefined) this.summoner.set(child.id, o.by);
    }
  }

  /**
   * The doors of a sealed room slam shut, each with its own sound, dust and a gentle nudge. The dust is
   * chipped from the door's own frame ramp at its threshold (DECISIONS §7.3: ≤ 12 per door, ≤ 60 per event).
   */
  private slamDoors(room: number) {
    const doors = this.doors.list.filter(d => d.rooms.includes(room));
    const motes = slamMotesPerDoor(doors.length);
    for (const d of doors) {
      spatial.slam(d.cx, d.cy, d.cz);
      const threshold = d.cy - (d.y1 - d.y0 + 1) / 2 + 0.2;
      this.particles.burstRamp(d.cx, threshold, d.cz, mat(DOOR_FRAME[d.kind]).colors, motes, 2.5, 0.12);
    }
    this.hud.shake(SLAM_SHAKE);
  }

  private spawnHeld(o: Omen): boolean {
    return spawnBlocked({ x: o.x, z: o.z }, { x: this.player.body.x, z: this.player.body.z });
  }

  /** Materialise one projection where its omen breached. */
  private spawnEnemy(defId: string, r: RoomInfo, seq: number, x: number, y: number, z: number) {
    const def = ENEMY_BY_ID.get(defId);
    if (!def) return null;
    const id = this.actors.newId();
    const rooted = def.kind !== 'boss' && this.rng.fork('floor', r.floor, 'room', r.id % ROOM_ID_STRIDE, 'rooted', seq).chance(rootedChance(r.floor));
    // the colour tier: projections and bosses (health only), never the Shadow, on its own fork so no other roll moves (TIERS.md)
    // the global difficulty (#352) only raises the chances: the roll on its fork is the same, so a tier is never lost
    const tier = spawnTier(this.rng, r.floor, r.id % ROOM_ID_STRIDE, seq, def, this.runDifficulty);
    // a boss's life comes from its floor and the run's seed (#315); the tier multiplies it
    const base = def.kind === 'boss' ? bossSpawnLife(def, r.floor, this.rng, this.playerHealth()) : rooted ? Math.round(birthHp(def) * ROOTED_HP) : birthHp(def);
    const stats = tier === 'black' ? { hp: base, speed: def.speed, contactDamage: def.contactDamage } : tierStats(def, tier, base);
    const tags = new Set(def.asleep ? ['asleep'] : []);
    if (rooted) tags.add('rooted');
    const ev = this.bus.emit('enemySpawn', { id, def: defId, hp: stats.hp, speed: stats.speed, contactDamage: stats.contactDamage, tags, x, y, z });
    if (ev.cancelled) return null;
    this.projectionSeq.set(id, seq);
    if (tier !== 'black') this.projectionTier.set(id, tier);
    // a boss with its own life (the Shadow: your health at entry) keeps it: no practice changes it at spawn
    const e = this.enemies.spawn(def, id, r.id, ev.x, ev.y, ev.z, def.life ? stats.hp : ev.hp, ev.speed, ev.contactDamage, ev.tags, tier);
    this.actors.add(e);
    this.seeVariation(e);
    return e;
  }

  // ───────────────────────── blocks ─────────────────────────

  /** Damages a block through the shared pipeline (`amount` is block damage, before armor). Returns true if it breaks. */
  damageBlock(x: number, y: number, z: number, amount: number, kind: DamageKind, source: string, debris = true, face?: { x: number; y: number; z: number }, crateOpening = false): boolean {
    if(this.egoBlocks)return this.damageEgoBlock(x,y,z,amount,kind,source,debris,face);
    if (this.startInputs?.rootsOnboarding && this.rootsHoleHeld(x, y, z)) return false;
    const id = this.world.get(x, y, z);
    // the mountains outside the array are a formula with exceptions: every block of the surface's soil breaks (issues #10, #330)
    if (id === AIR || !(this.world.inside(x, y, z) || this.world.breakable?.(x, y, z))) return false;
    const m = mat(id);
    const ev = this.bus.emit('blockDamage', { x, y, z, material: id, amount: blockDamage(amount, m), kind, source });
    if (ev.cancelled || ev.amount <= 0) return false;
    const currentHp = this.world.hp(x, y, z);
    // Discharge can crack an intact floor, but the first landing never removes its support.
    const firstDischarge = source === 'discharge' && kind === 'item' && Number.isFinite(m.hp) && currentHp >= m.hp;
    const hp = firstDischarge ? Math.max(Math.min(1, currentHp), currentHp - ev.amount) : currentHp - ev.amount;
    if (hp > 1e-6) {
      const key = this.damageKey(x, y, z);
      this.world.damaged.set(key, hp);
      holeMarksOf(this.world).playerWrote(key);
      return false;
    }
    return this.breakBlock(x, y, z, kind, source, debris, face, crateOpening);
  }

  /** `debris = false` starts the event with no loose cube (hooks may still ask for one). */
  private damageKey(x: number, y: number, z: number): number {
    return this.world.damageKey?.(x, y, z) ?? this.world.idx(x, y, z);
  }

  breakBlock(x: number, y: number, z: number, kind: DamageKind, source: string, debris = true, face?: { x: number; y: number; z: number }, crateOpening = false): boolean {
    if(this.egoBlocks)return this.breakEgoBlock(x,y,z,kind,source,debris,face);
    if (this.startInputs?.rootsOnboarding && this.rootsHoleHeld(x, y, z)) return false;
    if (!this.world.inside(x, y, z) && !this.world.breakable?.(x, y, z)) return false;
    const id = this.world.get(x, y, z);
    if (id === AIR) return false;
    const crate = sameMaterial(id, MAT.crate);
    const opening = crate && crateOpening && kind === 'intent';
    const ev = this.bus.emit('blockBreak', { x, y, z, material: id, kind, source, spawnDebris: debris && !crate, face, ...(opening ? { opening: true } : {}) });
    if (ev.cancelled) return false;
    if (opening) this.noteBreakFx(this.particles.crateOpen(this.world, x, y, z, id, this.chunks.material, face));
    this.world.set(x, y, z, AIR);
    this.chunks.remeshNow(this.world.keysAround?.(x, y, z) ?? []);
    this.debris.wake(x, y, z);
    if (!opening && this.breakFx++ < BREAK_FX_PER_FRAME) this.noteBreakFx(crate && kind !== 'fire'
      ? this.particles.crateShatter(x + 0.5, y + 0.5, z + 0.5, mat(id).colors)
      : this.particles.burst(x + 0.5, y + 0.5, z + 0.5, mat(id).colors[0], 10, 3.5, 0.09));
    if (ev.spawnDebris && !crate) {
      // launch direction is cosmetic (variable dt means debris never replays anyway)
      const i = this.debris.spawn(id, x + 0.5, y + 0.5, z + 0.5, fx.spread(1.6), fx.range(1, 2.8), fx.spread(1.6));
      if (this.below && this.world === this.dw && isPlaceable(id)) this.debris.dislodgedFrom.set(i, [x, y, z]);
      // rubble a projection breaks loose does not hurt it (a charging boss must not beat itself)
      if (source.startsWith('enemy:')) this.shed(i);
    }
    if (this.breakSfx++ < BREAK_SFX_PER_FRAME) {
      if (opening) sfx.mend(); else sfx.break(Math.min(3, mat(id).tier));
    }
    // dungeon only: no loot and no floor activation in the sky (SKY.md §2.5a)
    if (this.below) {
      this.digFall(x, y, z);
      this.tunnels.dig(x, y, z);
      // what burns away leaves nothing, not even loot an item would add (no burning loot farms)
      if (kind !== 'fire' && id !== MAT.affirmedcrate) this.rollLoot(x, y, z, id, source, opening);
      // digging into the next floor's band activates it
      if (depthOf(y) > this.maxDepth) this.activate(depthOf(y));
    }
    return true;
  }

  /**
   * Broken blocks give nothing but the block itself (owner decision: keys, items and other
   * rewards live in chests, Minecraft-style), with one exception: a crate sometimes gives a key,
   * a heart or a small bomb (issue #6, `rollCrate`; its chance is the floor's, issue #48). The `blockLoot` event fires with those drops,
   * so an item can add more.
   */
  private rollLoot(x: number, y: number, z: number, material: number, source: string, opening = false) {
    const drops: PickupKind[] = [];
    let potion: PotionId | null = null;
    if (material === MAT.crate) {
      const floor = depthOf(y);
      // only a crate inside floor 0's band reads the Roots' factor (REWARDS §3); the surface and every other floor keep their chance
      const chance = crateChanceInBand(floorCrateChance(this.rng, floor), bandOf(y), rootsRewards(this.runMastery, rootsCurveOf(this.startInputs.rootsCurve)).crateFactor, CRATE_CHANCE_CAP);
      // a crate on floor 0 takes its own fork by cell: the Roots' factor changes how many draws it makes, and the drops
      // stream is the floors' (REWARDS §3, RNG.md)
      const ordinary = bandOf(y) === FIRST_FLOOR ? rootsFork(this.rng, 'crate', x, y, z) : this.rng.stream('drops');
      const reward = rollCrateReward(ordinary, this.rng.fork('crate', 'flask', x, y, z), chance, { floor, luck: this.stats.get('luck') });
      if (reward.pickup) { drops.push(reward.pickup); }
      potion = reward.potion;
    }
    const ev = this.bus.emit('blockLoot', { x, y, z, material, source, drops });
    if (opening) {
      const low = this.world.solid(x, y + 1, z);
      const mouth = y + (low ? 0.35 : 0.6);
      const rewards = ev.drops.map(k => this.pickups.add(k, x + 0.5, mouth, z + 0.5, this.room, null, 0.6));
      if (potion) rewards.push(this.pickups.add('flask', x + 0.5, mouth, z + 0.5, this.room, null, 0.6, { potion }));
      this.ejectRewards(rewards, 1.5 / 0.68, low ? 3.2 : 6.5);
      if (rewards.length) {
        this.particles.burst(x + 0.5, mouth, z + 0.5, pal('light.gold'), 10, 2.5, 0.07);
        sfx3.spit();
      }
    } else {
      this.ejectRewards(ev.drops.map(k => this.pickups.add(k, x + 0.5, y + 0.1, z + 0.5, this.room, null, 0.4)), 2.6, 3.5);
      for (const k of ev.drops) this.particles.burst(x + 0.5, y + 0.5, z + 0.5, PICKUP_FX[k], 14, 2.5, 0.07);
      if (potion) {
        this.ejectReward(this.pickups.add('flask', x + 0.5, y + 0.1, z + 0.5, this.room, null, 0.4, { potion }), 2.6, 3.5);
        this.particles.burst(x + 0.5, y + 0.5, z + 0.5, pal('light.gold'), 14, 2.5, 0.07);
      }
    }
  }

  /**
   * Queues an explosion. It runs from `runBlasts()` (a few per frame, outside any other event),
   * so chains never recurse. A blast queued while another runs joins its chain (`gen + 1`).
   */
  explode(x: number, y: number, z: number, radius: number, damage: number, source: string, owner: Owner = 'world', actorDamage = BLAST_ACTOR_DAMAGE) {
    if(this.egoBlocks){
      if(this.egoEncounter?.phase!=='approach'||this.egoBlasts.length>=18)return;
      const r=Math.min(8,Math.max(0,radius));
      if(Number.isFinite(r)&&r>0&&[x,y,z,damage,actorDamage].every(Number.isFinite))this.egoBlasts.push({x,y,z,r,damage,actorDamage,source});
      return;
    }
    this.blasts.push({ x, y, z, radius, damage, actorDamage, source, owner });
  }

  /** Equipped bomb power relative to its baseline; both polarities use it once. */
  private playerBombPower() {
    const power = this.stats?.get('bombDamage') / BASE_STATS.bombDamage;
    return Number.isFinite(power) && power > 0 ? power : 1;
  }

  /** One explosion: damages blocks in a sphere, hurts actors and throws cubes. Items can resize it via `explosion`. */
  private blast({ x, y, z, radius, damage, actorDamage, source, owner, cause, furyPolarity }: Blast) {
    if (furyPolarity === 'positive') {
      this.loveBlast(x, y, z, 'bomb', radius, 0, actorDamage, true);
      return;
    }
    const ev = this.bus.emit('explosion', { x, y, z, radius, damage, actorDamage, source, owner, cause });
    if (ev.cancelled) return;
    const r = ev.radius, ri = Math.ceil(r);
    if (!furyPolarity) {
      this.wormBlast(x, y, z);
      for (let dz = -ri; dz <= ri; dz++) for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) {
        const bx = Math.floor(x) + dx, by = Math.floor(y) + dy, bz = Math.floor(z) + dz;
        const d = Math.hypot(bx + 0.5 - x, by + 0.5 - y, bz + 0.5 - z);
        if (d > r) continue;
        this.damageBlock(bx, by, bz, ev.damage * (1 - 0.5 * d / r), 'explosion', `explosion:${source}`);
      }
      if (this.below) this.blastDoors(x, y, z, r, source);
      for (let i = 0; i < this.debris.max; i++) {
        if (!this.debris.isAlive(i)) continue;
        const i3 = i * 3;
        const ox = this.debris.pos[i3] - x, oy = this.debris.pos[i3 + 1] - y, oz = this.debris.pos[i3 + 2] - z;
        const d = Math.hypot(ox, oy, oz);
        if (d > r * 1.8 || d < 1e-3) continue;
        const k = 9 * (1 - d / (r * 1.8)) / d;
        this.debris.push(i, ox * k, oy * k + 3, oz * k);
        // bombs caught in a blast go off almost at once
        if (this.debris.isBomb(i) && d < r) {
          this.debris.fuse[i] = Math.min(this.debris.fuse[i], 0.12);
          this.bombCause.set(i, cause);
        }
      }
    }
    // a routed creature in range takes one puff (law 3.3); projections and the rest are below
    this.router.blast({ x, y, z }, r, 'negative', true, 'explosion');
    // The bomb's equipped power applies to projections/other actors, never increasing the existing self-damage.
    const clone = typeof owner === 'number' ? this.clones?.get(owner) : undefined;
    const actorPower = clone ? clone.bombPower : owner === this.player.id && !furyPolarity && (source === 'bomb' || source === 'missile') ? this.playerBombPower() : 1;
    // every actor in range, whatever its side (friendly fire, like bombs on the player)
    for (const a of [...this.actors.all()]) {
      if (a.kind === 'sky' || (furyPolarity && a === this.player)) continue;
      const ab = a.body, ox = ab.x - x, oz = ab.z - z, d = Math.hypot(ox, ab.y + ab.h / 2 - y, oz);
      if (d < r + 0.4) this.damageActor(a, ev.actorDamage * (a.id === owner || (a.kind === 'player' && !clone) ? 1 : actorPower), 'explosion', source, owner, ox / (d || 1) * 2, oz / (d || 1) * 2, undefined, { x, z });
    }
    // one of the player's own bombs or missiles (not a volatile cube, an enemy's burst or an item's blast)
    if (owner === this.player.id && (source === 'bomb' || source === 'missile')) this.bus.emit('bombBlast', { x, y, z, radius: r, polarity: 'negative', source, acted: new Set() });
    clone?.blasted(x, y, z, r);
    // a bomb: white-hot core, ember sparks, ash (docs/art/DECISIONS.md §7.4)
    this.particles.burst(x, y, z, pal('light.ember'), 40, 8, 0.15);
    this.particles.burst(x, y, z, pal('light.core'), 20, 5, 0.1);
    this.particles.burst(x, y, z, pal('ink.ash'), 24, 4, 0.22);
    this.hud.shake(0.35);
    sfx2.boom();
  }

  /**
   * Law 3.2 (seam 13): a positive hit, from a shot or a weapon stroke, on a block the player placed in
   * the sky removes it for good. True when it did. The dungeon and an unplaced block take no part.
   */
  private skyPositiveBlock(x: number, y: number, z: number, weapon: WeaponId): boolean {
    return this.realm === 'sky' && !!this.sky?.positiveHitsBlock({ x, y, z, cell: this.world.idx(x, y, z), actor: -1, weapon, warm: true });
  }

  private readWallPanel(canvas: HTMLCanvasElement) {
    this.input.suppress('jump');
    this.input.modal = true;
    this.input.unlockFor();
    this.hud.bookPanel(canvas, () => {
      this.hud.dismissBanner();
      this.input.modal = false;
      this.input.suppressPressedInputs();
      this.input.resume();
    });
  }

  private intentHitsBlock(hit: VoxelHit, mining: number, polarity: Polarity, shot?: object) {
    const id = this.world.get(hit.x, hit.y, hit.z);
    if (id === AIR) return false; // a door
    // a chest stops the intention and is unbreakable: a positive hit on a closed one opens it (issue #1087); a negative hit,
    // and any hit on an open chest, does nothing (no sound, no change)
    if (id === MAT.chest || id === MAT.chestopen) {
      if (polarity === 'positive' && id === MAT.chest) this.intentOpensChest(hit.x, hit.y, hit.z, shot);
      return false;
    }
    if (id === MAT.alembic) {
      if (polarity === 'positive' && this.labAt(hit.x, hit.y, hit.z)) this.allyStationHit(shot);
      this.hitLab(hit.x, hit.y, hit.z, polarity);
      return false;
    }
    if (id === MAT.kitchen) {
      if (polarity === 'positive' && this.kitchens.has(this.stationKey(hit.x, hit.y, hit.z))) this.allyStationHit(shot);
      return false; // still unbreakable; cooking is a separate interaction
    }
    // a negative intention never damages the photo wall's board: it does nothing to it, as to the kitchen (PHOTOS §5)
    if (polarity === 'negative' && this.photoBlocks.some(([x, y, z]) => x === hit.x && y === hit.y && z === hit.z)) return false;
    if (polarity === 'positive') {
      if (this.skyPositiveBlock(hit.x, hit.y, hit.z, 'intent')) return true;
      if (sameMaterial(id, MAT.crate)) {
        const opened = this.damageBlock(hit.x, hit.y, hit.z, mining, 'intent', 'intent', false, { x: hit.nx, y: hit.ny, z: hit.nz }, true);
        if (!opened && this.breakSfx++ < BREAK_SFX_PER_FRAME) sfx.mend();
        return opened;
      }
      const block = this.world.idx(hit.x, hit.y, hit.z);
      const device = activeDevice();
      if (this.repairBlock(hit.x, hit.y, hit.z, mining)) this.polarityHint.mended();
      else if (this.polarityHint.idle(block, device, this.inSky || bandOf(hit.y) === SURFACE)) this.hud.polarityHint(controlParams(device), device === 'touch');
      return false;
    }
    const broke = this.damageBlock(hit.x, hit.y, hit.z, mining, 'intent', 'intent', true, { x: hit.nx, y: hit.ny, z: hit.nz });
    if (!broke) sfx.hit(Math.min(3, isFinite(mat(id).tier) ? mat(id).tier : 3));
    return broke;
  }

  /** The Transcendent aura (IntentSpec.absorb): removes every destructible block with a cell within `r` of (x, y, z),
   *  without debris, and returns the sum of their armor. Unbreakable blocks, frames, pedestals and the lab and kitchen stay. */
  private absorbBlocksAt(x: number, y: number, z: number, r: number): number {
    const keep = new Set<number>([MAT.kitchen, MAT.alembic, MAT.pedestal, MAT.frame, MAT.goldframe, MAT.bossframe]);
    let armor = 0;
    for (let a = Math.floor(x - r); a <= Math.floor(x + r); a++)
      for (let b = Math.floor(y - r); b <= Math.floor(y + r); b++)
        for (let c = Math.floor(z - r); c <= Math.floor(z + r); c++) {
          const id = this.world.get(a, b, c);
          if (id === AIR || keep.has(id) || !Number.isFinite(mat(id).hp)) continue;
          // the nearest point of the cell to the aura's centre must be inside the aura
          const dx = x - Math.min(Math.max(x, a), a + 1), dy = y - Math.min(Math.max(y, b), b + 1), dz = z - Math.min(Math.max(z, c), c + 1);
          if (dx * dx + dy * dy + dz * dz > r * r) continue;
          const a0 = mat(id).armor;
          if (this.damageBlock(a, b, c, 1e6, 'intent', 'transcendent', false)) armor += a0;
        }
    return armor;
  }

  private strokeHit(id: number, kx: number, kz: number, intent: IntentSpec) {
    const e = this.enemies.get(id);
    if (!e) return;
    const b = e.body;
    this.bus.emit('intentHit', { kind: 'actor', target: id, x: b.x, y: b.y + b.h / 2, z: b.z, nx: 0, ny: 0, nz: 0, vx: kx, vy: 0, vz: kz, intent });
  }

  private intentHit(kind: 'actor' | 'cube' | 'block', target: number, p: THREE.Vector3, n: THREE.Vector3, v: THREE.Vector3, intent: IntentSpec, block?: { x: number; y: number; z: number }) {
    // a routed creature (a sky deity) was touched through the router; no listener knows its id (SKY.md §5.7)
    if (kind === 'actor' && this.router.owns(target)) return;
    this.bus.emit('intentHit', { kind, target, x: p.x, y: p.y, z: p.z, nx: n.x, ny: n.y, nz: n.z, vx: v.x, vy: v.y, vz: v.z, intent, block });
  }

  /** An item places one copy of a block (Affirmation) into an empty cell of the player's room. Only interior
   *  room space (never a wall, a door or a doorway), no body in the cell, no element on it, and only materials
   *  isPlaceable allows. It writes the world as the player's placement does, but emits no blockPlace or blockPlaced. */
  private placeItemBlock(x: number, y: number, z: number, m: number, source: string): boolean {
    const affirmation = source === 'affirmation';
    if (affirmation && this.time + 1e-9 < this.affirmationNextAt) return false;
    const placed = this.tryPlaceItemBlock(x, y, z, m, source);
    if (placed && affirmation) this.affirmationNextAt = this.time + 1;
    return placed;
  }

  private affirmationCooldownPart(): { affirmationCooldownMs?: number } {
    const ms = Math.min(1000, Math.ceil((this.affirmationNextAt - this.time) * 1000 - 1e-6));
    return ms > 0 ? { affirmationCooldownMs: ms } : {};
  }

  private tryPlaceItemBlock(x: number, y: number, z: number, m: number, _source: string): boolean {
    // Preserve copied crates as an explicit material through world edits, debris and saves.
    if (_source === 'affirmation' && m === MAT.crate) m = MAT.affirmedcrate;
    if(this.egoBlocks){
      if(this.egoEncounter?.phase!=='approach')return false;
      const w=this.egoBlocks.world;
      if(!isPlaceable(m)||!w.inside(x,y,z)||w.get(x,y,z)!==AIR||w.elemAt(x,y,z))return false;
      if(cellTaken([this.player,...(this.egoEnemies?.list??[])],x,y,z))return false;
      if(!w.set(x,y,z,m))return false;
      this.egoBlocks.debris.clearCell(x,y,z);return true;
    }
    if (!this.below || !isPlaceable(m) || !this.world.inside(x, y, z)) return false;
    if (this.world.get(x, y, z) !== AIR || this.solid(x, y, z) || this.elementAt(x, y, z)) return false;
    const r = this.roomAt(x, y, z);
    if (!r || r.id !== this.room || !inRoomSpace(r, x, z) || y < r.y0 || y >= r.y0 + r.height) return false;
    if (this.doors.inDoorway(x, y, z)) return false;
    for (const a of this.actors.all()) if (a.body && cellOverlap(a.body, x, y, z)) return false;
    const clear = this.planPickupClear(x, y, z);
    if (!clear) return false;
    this.pickups.applyClear(clear);
    this.world.set(x, y, z, m);
    this.debris.clearCell(x, y, z);
    return true;
  }

  /** The nearest projection a negative or positive intention meets within r: hostile ones only for a negative
   *  one, the same rule enemyAt uses. Null when none is in range. */
  private nearestMeetable(p: THREE.Vector3, r: number, polarity: Polarity): THREE.Vector3 | null {
    let best: THREE.Vector3 | null = null, bd = r * r;
    for (const e of this.enemies.list) {
      if (!e.alive || e.spawning > 0 || e.hidden || e.tags.has('shut') || !this.meets(e, polarity)) continue;
      if (polarity === 'negative' && e.faction !== 'projection') continue;
      const c = new THREE.Vector3(e.body.x, e.body.y + e.body.h / 2, e.body.z);
      const d = c.distanceToSquared(p);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  private nearestSolid(p: THREE.Vector3, r: number): THREE.Vector3 | null {
    let best: THREE.Vector3 | null = null, bd = Infinity;
    for (let x = Math.floor(p.x - r); x <= Math.floor(p.x + r); x++)
      for (let y = Math.floor(p.y - r); y <= Math.floor(p.y + r); y++)
        for (let z = Math.floor(p.z - r); z <= Math.floor(p.z + r); z++) {
          if (!this.solid(x, y, z)) continue;
          const c = new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5);
          const d = c.distanceToSquared(p);
          if (d < bd) { bd = d; best = c; }
        }
    return best;
  }

  private pulse(x: number, y: number, z: number, radius: number, damage: number, knock: number, color: number, source: string, wave = false) {
    this.hitProjections(x, y, z, radius, damage, knock, source);
    if (wave) this.startWave(x, y, z, radius, color);
    else {
      this.particles.burst(x, y, z, color, 24, radius * 2, 0.07);
      spatial.cue('ring', x, y, z);
      this.hud.shake(0.1);
    }
    this.bus.emit('burst', { x, y, z, radius, damage, source });
  }

  /** Every projection within `radius` of the point takes `damage` once and is shoved away from it. */
  private hitProjections(x: number, y: number, z: number, radius: number, damage: number, knock: number, source: string, exposedOnly = false) {
    const p = this.player;
    for (const a of this.egoEnemies?.list??[...this.actors.all()]) {
      if (a.kind !== 'projection' || a.faction !== 'projection' || !a.alive || a.spawning > 0) continue;
      if (exposedOnly && (('hidden' in a && a.hidden) || a.tags.has('shut'))) continue;
      const b = a.body;
      const dx = b.x - x, dy = b.y + b.h / 2 - y, dz = b.z - z;
      const distance = Math.hypot(dx, dy, dz);
      if (distance > radius) continue;
      const l = Math.hypot(dx, dz) || 1;
      if (source === 'rapport') this.insightBolt(x, y, z, b, 'negative');
      // Only Attitude's landing wave weakens towards its edge; all other pulses keep their existing push.
      const strength = source === 'discharge' && radius > 0 ? Math.max(0, 1 - distance / radius) : 1;
      this.damageActor(a, damage, 'item', source, p.id, dx / l * knock * strength / 3, dz / l * knock * strength / 3);
    }
  }

  /** Discharge's landing: the ring is born now and reaches its full radius over WAVE_TIME. Vibration stays with reduced
   *  motion; the camera shake does not. */
  private startWave(x: number, y: number, z: number, radius: number, color: number) {
    this.waves.push({ x, y, z, radius, color, age: 0 });
    spatial.cue('ring', x, y, z);
    if (prefersReducedMotion()) this.hud.rumble?.(0.5, 150);
    else this.hud.shake(WAVE_SHAKE);
  }

  /** Draws each live ring as motes along its circle. With reduced motion the ring is drawn whole and only fades. */
  private updateWaves(dt: number) {
    if (this.waves.length === 0) return;
    const still = prefersReducedMotion();
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.age += dt;
      if (w.age >= WAVE_TIME) { this.waves.splice(i, 1); continue; }
      const r = w.radius * (still ? 1 : 1 - (1 - w.age / WAVE_TIME) ** 2);
      const n = Math.max(8, Math.round(r * 3)), drift = still ? 0 : 0.6;
      for (let k = 0; k < n; k++) {
        const a = (k + fx.random()) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        this.particles.mote({ x: w.x + c * r, y: w.y + 0.12, z: w.z + s * r, vx: c * drift, vy: 0.2, vz: s * drift, color: w.color, size: 0.09, life: 0.25, calm: true });
      }
    }
  }

  private insightFan(x: number, y: number, z: number, radius: number, polarity: Polarity, branched = false) {
    // A love blast already queued its own light. Only add the red, practice-specific
    // counterpart, under the same eight-entry cap and graphics toggle.
    if (polarity === 'negative' && this.lightBursts.length < 8) {
      this.lightBursts.push({ x, y, z, r: radius + BURST_SPILL, at: this.time, color: insightColor(polarity) });
    }
    const reach = Math.min(radius + 3, 5), rays = branched ? 6 : 4;
    for (let i = 0; i < rays; i++) {
      const angle = Math.PI * (0.125 + i * 2 / rays);
      insightRay(this.particles, x, y, z, x + Math.cos(angle) * reach, y + 1.1, z + Math.sin(angle) * reach, polarity, branched);
    }
    spatial.cue('bolt', x, y, z);
  }

  private arc(x: number, y: number, z: number, to: number, damage: number, source: string, polarity: Polarity, branched = false) {
    const t = this.enemies.get(to);
    if (!t) return;
    if (source === 'boltfromtheblue' || source === 'rapport') this.insightBolt(x, y, z, t.body, polarity, branched);
    else this.bolt(x, y, z, t.body);
    const dx = t.body.x - x, dz = t.body.z - z, l = Math.hypot(dx, dz) || 1;
    this.intentTouch(to, damage, dx / l, dz / l, 'item', source, polarity, false);
  }

  private insightBolt(x: number, y: number, z: number, b: Body, polarity: Polarity, branched = false) {
    insightRay(this.particles, x, y, z, b.x, b.y + b.h / 2, b.z, polarity, branched);
    spatial.cue('bolt', b.x, b.y + b.h / 2, b.z);
  }

  private bolt(ax: number, ay: number, az: number, b: Body) {
    const bx = b.x, by = b.y + b.h / 2, bz = b.z;
    for (let k = 1; k < 6; k++) {
      const t = k / 6, j = () => (fx.random() - 0.5) * 0.4;
      this.particles.burst(ax + (bx - ax) * t + j(), ay + (by - ay) * t + j(), az + (bz - az) * t + j(), pal('light.core'), 2, 0.6, 0.06);
    }
    spatial.cue('bolt', bx, by, bz);
  }

  private nearestProjection(x: number, y: number, z: number, radius: number, except: readonly number[], includeWoundedAllies = false) {
    let best: { id: number; x: number; y: number; z: number } | null = null, bd = radius;
    for (const a of this.actors.all()) {
      if (a.kind !== 'projection' || !a.alive || a.spawning > 0 || except.includes(a.id)) continue;
      if (a.faction !== 'projection') {
        if (!includeWoundedAllies || a.faction !== 'self') continue;
        const ally = this.enemies.get(a.id);
        if (!ally || ally.spec.kind === 'creature' || ally.hp >= ally.maxHp) continue;
      }
      const cx = a.body.x, cy = a.body.y + a.body.h / 2, cz = a.body.z;
      const d = Math.hypot(cx - x, cy - y, cz - z);
      if (d < bd) { bd = d; best = { id: a.id, x: cx, y: cy, z: cz }; }
    }
    return best;
  }

  private shove(id: number, dx: number, dz: number, speed: number) {
    const e = this.enemies.get(id);
    const l = Math.hypot(dx, dz);
    if (!e || e.faction !== 'projection' || !l) return;
    const clone = this.clones?.get(id);
    if (clone) { clone.player.push(dx / l * speed, 0, dz / l * speed); return; }
    e.body.vx += dx / l * speed;
    e.body.vz += dz / l * speed;
  }

  private placeTempWater(x: number, y: number, z: number, seconds: number): boolean {
    const cx = Math.floor(x), cy = Math.floor(y), cz = Math.floor(z);
    const fresh = !this.tempWater.has(this.world, cx, cy, cz);
    if (!this.tempWater.place(this.world, cx, cy, cz, this.time, seconds)) return false;
    if (fresh) this.particles.burst(cx + 0.5, cy + 0.5, cz + 0.5, pal('el.water.foam'), 8, 1.6, 0.06);
    return true;
  }

  private canFreezeWithCrystal(e: Enemy): boolean {
    return e.alive && e.id !== this.player.id && !e.hidden && e.spawning <= 0 && e.frozen <= 0 && e.thaw <= 0 &&
      !PRESENCE_BY_ID.has(e.def) && (e.faction === 'projection' || e.spec.kind === 'creature');
  }

  private crystalTargets(): CrystalTarget[] {
    if (this.inSky) {
      return (this.sky?.creatures.targets() ?? []).filter(t => this.sky?.creatures.canFreeze(t.id))
        .map(t => ({ ...t, y: t.y + t.h / 2 }));
    }
    const targets: CrystalTarget[] = [];
    for (const e of this.enemies.list) {
      if (!this.canFreezeWithCrystal(e)) continue;
      const b = e.body;
      targets.push({ id: e.id, x: b.x, y: b.y + b.h / 2, z: b.z, hw: b.hw, h: b.h });
    }
    return targets;
  }

  private freezeByCrystal(id: number) {
    if (id === this.player.id) return;
    if (this.inSky) { this.sky?.creatures.freeze(id, CRYSTAL_FREEZE); return; }
    const e = this.enemies.get(id);
    if (!e || !this.canFreezeWithCrystal(e) || !this.applyFreeze(e, CRYSTAL_FREEZE)) return;
    e.dash = undefined;
    e.body.vx = 0;
    e.body.vz = 0;
  }

  private updateFreezeCrystals(dt: number) {
    const b = this.player.body;
    const from = { x: b.x, y: b.y + b.h * 0.83, z: b.z };
    const on = this.stats.get('freezeSphere') >= 1 && !this.player.dead;
    const blocked = (p: CrystalPoint, q: CrystalPoint) => {
      const solid = (x: number, y: number, z: number) => this.solid(x, y, z);
      const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z;
      const len = Math.hypot(dx, dy, dz);
      return len ? !!raycastVoxels(solid, p.x, p.y, p.z, dx, dy, dz, len)
        : solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
    };
    const born = this.freezeCrystals.update(dt, on, this.world, from, on ? this.crystalTargets() : [],
      blocked, id => this.freezeByCrystal(id));
    if (born) spatial.cue('field', born.x, born.y, born.z);
    this.freezeCrystalView.update(this.freezeCrystals.poses(from), this.time);
  }

  private freezeAt(id: number, seconds: number) {
    const e = this.enemies.get(id);
    if (e?.faction === 'projection') this.applyFreeze(e, seconds);
  }

  private applyFreeze(e: Enemy, seconds: number) {
    const clone = this.clones?.get(e.id);
    if (clone ? !clone.freeze(seconds) : !freezeProjection(e, seconds)) return false;
    const b = e.body;
    this.particles.burst(b.x, b.y + b.h * 0.6, b.z, pal('cold.body'), 10, 1.4, 0.06);
    spatial.cue('field', b.x, b.y, b.z);
    return true;
  }

  private frighten(id: number) {
    const e = this.enemies.get(id);
    if (!e || e.faction !== 'projection' || this.clones?.has(id)) return;
    if (!frightenProjection(e, () => this.rng.stream('ai').next())) return;
    const b = e.body;
    this.particles.burst(b.x, b.y + b.h * 0.6, b.z, pal('cold.body'), 10, 1.4, 0.06);
    spatial.cue('chirp', b.x, b.y, b.z);
  }

  /** Sets alight every flammable block whose cell lies within `r` blocks of (x, y, z). Offsets are whole cells, so a
   *  fractional radius (1.5) reaches the cells inside it, not fractions of them. The blocks burn in place for a while
   *  (ElementSim.kindle); kindle skips cells that are not flammable or already burning. */
  private igniteArea(x: number, y: number, z: number, r: number) {
    const ri = Math.ceil(r);
    for (let dz = -ri; dz <= ri; dz++) for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) {
      if (dx * dx + dy * dy + dz * dz > r * r) continue;
      this.elements.kindle(x + dx, y + dy, z + dz, 'fire');
    }
  }

  /** Fire never hurts the player within `r` of (x, y, z) for `seconds` (Controlled Burn: the fire of a blast of yours).
   *  Only the last eight shields are kept; they end by time, and a new run clears them. */
  private shieldFire(x: number, y: number, z: number, r: number, seconds: number) {
    if (![x, y, z, r, seconds].every(Number.isFinite)) return;
    this.fireShields.push({ x, y, z, r: Math.min(20, Math.max(0, r)), until: this.time + Math.min(30, Math.max(0, seconds)) });
    if (this.fireShields.length > 8) this.fireShields.shift();
  }

  /** Whether a point is inside a live fire shield. */
  private fireShielded(x: number, y: number, z: number): boolean {
    return this.fireShields.some(s => this.time < s.until && Math.hypot(x - s.x, y - s.y, z - s.z) <= s.r);
  }

  private tagCube(cube: number, tag: string) {
    const tags = this.debris.tags[cube] ?? new Set<string>();
    tags.add(tag);
    this.debris.tags[cube] = tags;
  }

  /** Restores `amount` of a damaged block's HP (a positive intention's touch); false if there was nothing to mend. */
  private repairBlock(x: number, y: number, z: number, amount: number, source = 'intent'): boolean {
    const id = this.world.get(x, y, z);
    if (id === AIR) return false;
    const full = mat(id).hp, i = this.damageKey(x, y, z), hp = this.world.damaged.get(i);
    if (hp === undefined || !isFinite(full)) return false;
    const next = Math.min(full, hp + amount);
    if (next >= full - 1e-6) this.world.damaged.delete(i); else this.world.damaged.set(i, next);
    holeMarksOf(this.world).playerWrote(i);
    if (this.breakFx++ < BREAK_FX_PER_FRAME) this.particles.burst(x + 0.5, y + 0.5, z + 0.5, pal('light.gold'), 4, 1.2, 0.06);
    if (this.breakSfx++ < BREAK_SFX_PER_FRAME) sfx.mend();
    this.bus.emit('blockRepair', { x, y, z, material: id, amount, source });
    return true;
  }

  // ───────────────────────── loose cubes and bombs ─────────────────────────

  private debrisAt(x: number, y: number, z: number, r: number): number {
    const reach = DEBRIS_SIZE / 2 + r;
    const d = this.debris;
    for (let i = 0; i < d.max; i++) {
      if (!d.isAlive(i)) continue;
      const i3 = i * 3;
      if (Math.abs(d.pos[i3] - x) < reach && Math.abs(d.pos[i3 + 1] - y) < reach && Math.abs(d.pos[i3 + 2] - z) < reach) return i;
    }
    return -1;
  }

  /**
   * An intention hits a loose block. A negative one shatters it (`DebrisSystem.hit`). A positive one never breaks
   * it: a loose cube touched next to a solid block is placed back into its cell (`mendCube`), any other is pushed.
   * A practice can intercept either polarity's ordinary hit to charge the cube instead.
   * A bomb is only pushed, whatever the polarity (`DebrisSystem.hit`).
   */
  private hitCube(i: number, vx: number, vy: number, vz: number, polarity: Polarity, seen?: Set<number>) {
    const d = this.debris;
    if (!d.isAlive(i)) return;
    if ((polarity === 'negative' || this.inventory?.has('rapport') || d.rapportLevel(i) === RAPPORT_MAX_LEVEL) && this.tryChargeCube(i, polarity, seen)) return;
    if (polarity === 'positive' && !d.isBomb(i)) { this.mendCube(i, vx, vy, vz); return; }
    if (d.hit(i, vx, vy, vz)) this.shatterCube(i);
  }

  private shatterCube(i: number) {
    const d = this.debris, i3 = i * 3;
    const x = d.pos[i3], y = d.pos[i3 + 1], z = d.pos[i3 + 2], m = d.material[i];
    d.remove(i);
    if (sameMaterial(m, MAT.crate)) this.particles.crateShatter(x, y, z, mat(m).colors);
    else this.particles.burst(x, y, z, mat(m).colors[0], 14, 3.5, 0.1);
    sfx.break(Math.min(3, mat(m).tier));
  }

  /** A stroke's touch of a loose cube: its direction scaled by the intention's knock, with a small lift. The one
   *  conversion every intention and the breath share (`hitCube` decides what happens). */
  private knockCube(i: number, v: THREE.Vector3, knock: number, polarity: Polarity, seen?: Set<number>) {
    const k = knock * 6 / Math.max(1, v.length());
    this.hitCube(i, v.x * k, v.y * k + 1, v.z * k, polarity, seen);
  }

  /**
   * The positive breath's loose cubes (issue #641): every cube `reach` gives a push direction gets the positive rule
   * through `knockCube`, so it is mended or pushed exactly as a positive intention leaves it, and none is destroyed.
   */
  private touchCubesIn(reach: (x: number, y: number, z: number, index: number) => THREE.Vector3 | null, knock: number, seen?: Set<number>) {
    const d = this.debris;
    for (let i = 0; i < d.max; i++) {
      if (!d.isAlive(i)) continue;
      const i3 = i * 3;
      const dir = reach(d.pos[i3], d.pos[i3 + 1], d.pos[i3 + 2], i);
      if (dir) this.knockCube(i, dir, knock, 'positive', seen);
    }
  }

  /**
   * A positive intention touches a loose cube (not a bomb). If one of the six face neighbours of the cell the cube
   * is in is solid, and the cell is free, the cube is placed back into that cell: a mend counts as a placed block,
   * so it emits the same blockPlace and blockPlaced events tryPlace emits (once per mend), and plays the place sound.
   * Otherwise it is pushed with physics (the ground-bounce sound) and keeps flying.
   */
  private mendCube(i: number, vx: number, vy: number, vz: number) {
    const d = this.debris, i3 = i * 3;
    const x = Math.floor(d.pos[i3]), y = Math.floor(d.pos[i3 + 1]), z = Math.floor(d.pos[i3 + 2]);
    if (!this.cubeCanMend(i, x, y, z)) { this.pushCube(i, vx, vy, vz); return; }
    // a pickup lying in the cell moves out first; with nowhere for it to go the mend is refused and the cube is pushed (issue #615)
    const clear = this.planPickupClear(x, y, z);
    if (!clear) { this.pushCube(i, vx, vy, vz); return; }
    // the same emission as tryPlace, in the same order: blockPlace first (a hook may swap the material or cancel it,
    // and a cancelled mend leaves the cube flying), then the write, then blockPlaced
    const ev = this.bus.emit('blockPlace', { x, y, z, material: d.material[i] });
    if (ev.cancelled) { this.pushCube(i, vx, vy, vz); return; }
    this.pickups.applyClear(clear);
    this.setMendedCube(i, x, y, z, ev.material);
    d.clearCell(x, y, z);
    this.bus.emit('blockPlaced', { afterPact: this.keeper?.pact === true });
    this.particles.burst(x + 0.5, y + 0.5, z + 0.5, mat(ev.material).colors[0], 8, 2.5, 0.08);
    sfx.place();
  }

  private cubeCanMend(i: number, x: number, y: number, z: number, strict = false) {
    return FACES.some(([dx, dy, dz]) => this.solid(x + dx, y + dy, z + dz)) && this.cubeCellFree(i, x, y, z, strict);
  }

  /** A repaired cube is scenery, not a hand placement (the sky's Placed flag stays off). Each write consumes one cube. */
  private setMendedCube(i: number, x: number, y: number, z: number, material: number) {
    this.debris.remove(i);
    this.world.set(x, y, z, material);
  }

  /** Reuse normal mending collision/support checks. An automatic repair never moves or consumes a reward, live
   *  bomb or charged cube, never places into a doorway, and never starts the player's placement hooks. */
  private repairReturnedRoom(r: RoomInfo) {
    const d = this.debris;
    const inRoom = (x: number, y: number, z: number) => y >= r.y0 - 1 && y <= r.y0 + r.height &&
      inRoomSpace(r, x, z) && this.roomAt(x + 0.5, y + 0.5, z + 0.5)?.id === r.id;
    const allowed = (i: number, x: number, y: number, z: number) =>
      this.cubeCanMend(i, x, y, z, true) &&
      !this.pickups.list.some(p => !p.taken && Math.floor(p.x) === x && Math.floor(p.y + 0.05) === y && Math.floor(p.z) === z);
    let repaired = 0;
    for (let i = 0; i < d.max; i++) {
      if (!d.isAlive(i) || d.isBomb(i) || d.rapport.has(i) || d.scale(i) < 1 || !isPlaceable(d.material[i])) continue;
      const j = i * 3;
      const here = [Math.floor(d.pos[j]), Math.floor(d.pos[j + 1]), Math.floor(d.pos[j + 2])] as const;
      if (!inRoom(...here)) continue;
      const origin = d.dislodgedFrom.get(i);
      // Prefer filling the hole it came from. A moved or thrown loose block can still settle where it is.
      const target = origin && inRoom(...origin) && allowed(i, ...origin) ? origin
        : allowed(i, ...here) ? here : null;
      if (!target) continue;
      // The first break already rolled any crate contents. A reconstructed crate is empty.
      this.setMendedCube(i, ...target, d.material[i] === MAT.crate ? MAT.affirmedcrate : d.material[i]);
      repaired++;
    }
    if (repaired > 0) sfx.place();
  }

  private tryChargeCube(i: number, polarity: Polarity, seen?: Set<number>): boolean {
    const d = this.debris;
    if (d.isBomb(i) || !isPlaceable(d.material[i])) return false;
    if (seen?.has(i)) return true;
    if (d.rapportLevel(i) === RAPPORT_MAX_LEVEL) {
      seen?.add(i);
      d.rapport.delete(i);
      return false;
    }
    if (d.tags[i]?.size) return false;
    if (!this.bus.emit('looseCubeHit', { cube: i, material: d.material[i], chargeInstead: false }).chargeInstead) return false;
    seen?.add(i);
    this.chargeRapportCube(i, polarity);
    return true;
  }

  private chargeRapportCube(i: number, polarity: Polarity) {
    const d = this.debris, i3 = i * 3;
    const x = d.pos[i3], y = d.pos[i3 + 1], z = d.pos[i3 + 2];
    const level = d.rapportLevel(i);
    const next = Math.min(RAPPORT_MAX_LEVEL, level + 1) as ChargeLevel;
    d.setRapportCharge(i, next, polarity);
    d.owner.delete(i);
    this.rapportSparks(x, y, z, next, polarity);
  }

  private detonateRapportCube(i: number): boolean {
    const d = this.debris, i3 = i * 3, charge = d.rapport.get(i), owner = d.owner.get(i), clone = owner === undefined ? undefined : this.clones?.get(owner);
    if (!charge || (this.egoBlocks && charge.polarity === 'positive')) return false;
    const x = d.pos[i3], y = d.pos[i3 + 1], z = d.pos[i3 + 2], { polarity } = charge;
    d.remove(i);
    if (clone) this.explode(x, y, z, clone.stats.get('bombRadius'), clone.stats.get('bombDamage'), 'enemy:shadow', owner!);
    else if (polarity === 'positive') this.loveBlast(x, y, z, 'bomb');
    else this.detonatePlayerBomb(x, y, z);
    return true;
  }

  private rapportSparks(x: number, y: number, z: number, level: ChargeLevel, polarity: Polarity) {
    this.particles.burst(x, y, z, pal(rapportSparkColor(polarity)), [5, 11, 14, 17][level - 1], [1.9, 3.2, 3.6, 4][level - 1], [0.06, 0.075, 0.08, 0.085][level - 1]);
    if (level > 1) this.particles.burst(x, y, z, pal(polarity === 'positive' ? 'outer.hint.highlight' : 'light.gold'), 4, 2.2, 0.06);
  }

  private tickRapportCubes(dt: number) {
    const d = this.debris;
    for (const [i, charge] of d.rapport) {
      if (charge.flying && d.isResting(i)) { d.rapport.delete(i); continue; }
      const i3 = i * 3, x = d.pos[i3], y = d.pos[i3 + 1], z = d.pos[i3 + 2];
      if ((charge.nextSpark -= dt) <= 0) {
        this.rapportSparks(x, y, z, charge.level, charge.polarity);
        charge.nextSpark = [0.30, 0.18, 0.15, 0.12][charge.level - 1];
      }
      if (!charge.flying) continue;
      charge.nextPulse -= dt;
      const speed = Math.hypot(d.vel[i3], d.vel[i3 + 1], d.vel[i3 + 2]);
      if (speed < RAPPORT_MIN_SPEED || charge.nextPulse > 0) continue;
      charge.nextPulse = RAPPORT_PULSE_PERIOD;
      const { radius, damage, knock } = rapportFlight(charge.level, d.material[i], speed);
      if (charge.polarity === 'negative') {
        this.hitProjections(x, y, z, radius, damage, knock, 'rapport', true);
      } else if (!this.egoEnemies) {
        // The Ego realm has no positive intentions. Never apply a light pulse to the dungeon behind it.
        for (const a of this.actors.all()) {
          if (a.kind !== 'projection' || !a.alive || a.spawning > 0 || ('hidden' in a && a.hidden) || a.tags.has('shut')) continue;
          const enemy = this.enemies.get(a.id);
          if (!enemy || !this.meets(enemy, 'positive') || (a.faction !== 'projection' && !(a.faction === 'self' && a.hp < enemy.maxHp))) continue;
          const b = a.body;
          if (Math.hypot(b.x - x, b.y + b.h / 2 - y, b.z - z) > radius) continue;
          this.arc(x, y, z, a.id, damage, 'rapport', 'positive');
        }
      }
    }
  }

  /** A positive intention pushes a loose cube it does not mend: the same push, with the ground-bounce sound. */
  private pushCube(i: number, vx: number, vy: number, vz: number) {
    this.debris.push(i, vx, vy, vz);
    this.debris.owner.delete(i);
    sfx.bounce();
  }

  /** The pickups lying in the cell (x, y, z) move out before a block is written there, to any free cell of the world
   *  (Pickups.planClear, issue #615); null when none has room, and the placement is then refused. */
  private planPickupClear(x: number, y: number, z: number) {
    return this.pickups.planClear(x, y, z, this.blockedBy(x, y, z), Math.max(this.world.sx, this.world.sz));
  }

  /** The cells a pickup can not rest in while a block is written at (x, y, z): that cell, every solid cell and every cell
   *  outside the world. Pickups move out of the cell with it (Pickups.planClear, issue #615). */
  private blockedBy(x: number, y: number, z: number): (a: number, b: number, c: number) => boolean {
    return (a, b, c) => (a === x && b === y && c === z) || !this.world.inside(a, b, c) || this.solid(a, b, c);
  }

  /** A cell a mended cube can go back into: inside the world, empty, no element on it (water, lava, fire), not a doorway,
   *  with no body and no other cube in it, and only a material isPlaceable allows (the same rule as Game.placeItemBlock). */
  private cubeCellFree(i: number, x: number, y: number, z: number, strict = false): boolean {
    if (!isPlaceable(this.debris.material[i])) return false;
    if (!this.world.inside(x, y, z) || this.world.get(x, y, z) !== AIR || this.solid(x, y, z) || this.elementAt(x, y, z)) return false;
    if (this.below && this.doors.inDoorway(x, y, z)) return false;
    if (cellOverlap(this.player.body, x, y, z)) return false;
    if (cellTaken([...this.actors.all()].filter(a => a.body), x, y, z)) return false;
    return strict ? !this.debris.overlapsCell(x, y, z, i) : !this.debris.holds(x, y, z, i);
  }

  /**
   * A loose cube flying into a projection hurts it, harder the harder the material (a thrown
   * obsidian hits like two intentions; dirt barely bruises) and the faster it flies. The cube
   * bounces back, so it never hits twice in one pass. Bombs don't: they have their own blast.
   */
  /** A cube a boss sheds (its spill, its stones) flies harmless to projections until it first lands
   *  or you send it on: otherwise a boss would be beaten by its own rubble. */
  private shed(i: number) {
    this.debris.tags[i] = new Set(['shed']);
  }

  private cubeStrikes() {
    const d = this.debris;
    for (const e of this.enemies.list) {
      if (!e.alive || e.spawning > 0 || !hostile(this.player.faction, e.faction)) continue;
      const b = e.body;
      for (let i = 0; i < d.max; i++) {
        if (!d.isAlive(i) || d.isResting(i) || d.isBomb(i) || d.tags[i]?.has('shed') || (d.owner.has(i) && d.owner.get(i) === e.id)) continue;
        const i3 = i * 3, vx = d.vel[i3], vy = d.vel[i3 + 1], vz = d.vel[i3 + 2];
        const speed = Math.hypot(vx, vy, vz);
        if (speed < CUBE_HIT_SPEED) continue;
        const cx = d.pos[i3], cy = d.pos[i3 + 1], cz = d.pos[i3 + 2], r = DEBRIS_SIZE / 2;
        if (Math.abs(cx - b.x) > b.hw + r || Math.abs(cz - b.z) > b.hw + r || cy + r < b.y || cy - r > b.y + b.h) continue;
        // only a cube coming at the body hits it: one the projection itself shoves or runs through
        // flies away from it, however fast (a charging boss must not be beaten by its own rubble)
        const nx = b.x - cx, ny = b.y + b.h / 2 - cy, nz = b.z - cz, nl = Math.hypot(nx, ny, nz) || 1;
        const impact = (vx * nx + vy * ny + vz * nz) / nl;
        if (impact < CUBE_HIT_SPEED) continue;
        const dmg = cubeDamage(d.material[i], speed);
        const l = Math.hypot(vx, vz) || 1;
        const thrown = d.thrown[i] === 1;
        const hit = this.damageActor(e, dmg, 'kick', 'cube', this.player.id, vx / l, vz / l);
        if (thrown && hit && e.alive) this.throwKnock(e, cx, cz, vx, vz, speed);
        if (d.rapportCanDetonate(i, speed, impact) && this.detonateRapportCube(i)) continue;
        d.launch(i, -vx * 0.25 + fx.spread(1), Math.abs(vy) * 0.3 + 1.5, -vz * 0.25 + fx.spread(1));
        this.particles.burst(cx, cy, cz, mat(d.material[i]).colors[0], 8, 2.5, 0.07);
        sfx.kick();
      }
    }
  }

  /** A flying cube (thrown or kicked) hit loose cube `t` at `speed` (DebrisSystem.clash, already at CUBE_HIT_SPEED or
   *  faster). It deals the damage a flying cube of its material deals an actor at that speed (cubeDamage, as cubeStrikes):
   *  `t` loses that much health, and shatters when none is left, as a negative hit shatters it. Shed rubble does not hit. */
  private cubeClash(a: number, t: number, speed: number) {
    const d = this.debris;
    if (!d.isAlive(a) || !d.isAlive(t) || d.tags[a]?.has('shed')) return;
    const t3 = t * 3, x = d.pos[t3], y = d.pos[t3 + 1], z = d.pos[t3 + 2], m = d.material[t];
    if (!d.harm(t, cubeDamage(d.material[a], speed))) {
      this.particles.burst(x, y, z, mat(m).colors[0], 6, 2.5, 0.07);
      sfx.bounce(speed);
      return;
    }
    d.remove(t);
    if (sameMaterial(m, MAT.crate)) this.particles.crateShatter(x, y, z, mat(m).colors);
    else this.particles.burst(x, y, z, mat(m).colors[0], 14, 3.5, 0.1);
    sfx.break(Math.min(3, mat(m).tier));
  }

  /** A thrown block that hit `e` shoves it along the impact: its flight's horizontal direction, or from the cube toward
   *  the body when the cube came down on it. Adds to the body's velocity like every knockback, so walls stop it. */
  private throwKnock(e: Enemy, cx: number, cz: number, vx: number, vz: number, speed: number) {
    let ux = vx, uz = vz, l = Math.hypot(ux, uz);
    if (l < 0.5) { ux = e.body.x - cx; uz = e.body.z - cz; l = Math.hypot(ux, uz); }
    if (l < 1e-3) return;
    const k = THROW_KNOCK * Math.min(1.5, Math.max(0.5, speed / THROW_BASE_SPEED)) / l;
    const clone = this.clones?.get(e.id);
    if (clone) { clone.player.push(ux * k, 0, uz * k); return; }
    e.body.vx += ux * k;
    e.body.vz += uz * k;
  }

  /** Enemies shove the loose blocks they walk into. Bombs are only ever moved by your own shots. */
  private shoveCubes() {
    const d = this.debris;
    for (const e of this.enemies.list) {
      if (this.clones?.has(e.id)) continue;
      const b = e.body;
      for (let i = 0; i < d.max; i++) {
        if (!d.isAlive(i) || d.isBomb(i)) continue;
        const i3 = i * 3, dx = d.pos[i3] - b.x, dz = d.pos[i3 + 2] - b.z, cy = d.pos[i3 + 1];
        const horiz = Math.hypot(dx, dz);
        if (horiz > b.hw + DEBRIS_SIZE / 2 + 0.1 || cy < b.y - 0.5 || cy > b.y + b.h) continue;
        const nx = horiz > 0.01 ? dx / horiz : 1, nz = horiz > 0.01 ? dz / horiz : 0;
        // a steady shove, not an impulse every frame: only speed up to walking pace away from the enemy
        const along = d.vel[i3] * nx + d.vel[i3 + 2] * nz;
        if (along < 3.5) d.push(i, nx * (3.5 - along), d.isResting(i) ? 1.5 : 0, nz * (3.5 - along));
      }
    }
  }

  private onDebrisImpact(i: number, x: number, y: number, z: number, speed: number) {
    if (speed > 1.5) sfx.bounce(speed);
    const tags = this.debris.tags[i];
    if (!tags) return;
    // a boss's shed rubble just lands: its mark goes, and nothing (no item) hears about it
    if (tags.size === 1 && tags.has('shed')) { this.debris.tags[i] = null; return; }
    const ev = this.bus.emit('debrisImpact', { cube: i, handThrown: this.debris.handThrown[i] === 1, x, y, z, material: this.debris.material[i], speed, tags, keepTags: false, destroy: false });
    this.debris.handThrown[i] = 0;
    if (ev.destroy) { this.debris.remove(i); return; }
    if (!ev.keepTags) this.debris.tags[i] = null;
  }

  /** Walking into a cube: the core suggests pickup (room in hand) or kick; items may change it. */
  private touchDebris() {
    const p = this.player, b = p.body, d = this.debris;
    const carry = Math.floor(this.stats.get('carry'));
    for (let i = 0; i < d.max; i++) {
      if (!d.isAlive(i) || d.cooldown[i] > 0) continue;
      const i3 = i * 3;
      const dx = d.pos[i3] - b.x, dz = d.pos[i3 + 2] - b.z, cy = d.pos[i3 + 1];
      const horiz = Math.hypot(dx, dz);
      if (horiz > b.hw + DEBRIS_SIZE / 2 + 0.35 || cy < b.y - 0.6 || cy > b.y + b.h) continue;
      if (d.owner.has(i) && !d.isResting(i) && Math.hypot(d.vel[i3], d.vel[i3 + 1], d.vel[i3 + 2]) >= CUBE_HIT_SPEED) continue;
      const bomb = d.isBomb(i);
      const ev = this.bus.emit('touchCube', {
        cube: i, material: d.material[i], held: p.hand.length, carry, bomb,
        action: !bomb && p.hand.length < carry ? 'pickup' : 'kick',
      });
      if (ev.cancelled || ev.action === 'ignore') continue;
      if (ev.action === 'pickup' && !bomb) {
        p.gain(d.material[i], d.carriedCharge(i));
        d.remove(i);
        sfx.pickup();
        continue;
      }
      const speed = Math.hypot(b.vx, b.vz);
      let kx = horiz > 0.01 ? dx / horiz : -Math.sin(p.yaw), kz = horiz > 0.01 ? dz / horiz : -Math.cos(p.yaw);
      // blend with your running direction so the kick goes "forward"
      if (speed > 0.5) { kx = kx * 0.5 + (b.vx / speed) * 0.5; kz = kz * 0.5 + (b.vz / speed) * 0.5; }
      const kl = Math.hypot(kx, kz) || 1;
      const kick = this.bus.emit('kick', {
        cube: i, material: d.material[i], speed: (4.5 + speed * 1.3) * this.stats.get('kick'), lift: 3.2,
        tags: new Set(d.tags[i] ?? []), polarity: this.polarity,
      });
      if (kick.cancelled) continue;
      d.launch(i, (kx / kl) * kick.speed, kick.lift, (kz / kl) * kick.speed);
      d.owner.delete(i);
      d.thrown[i] = 0;
      d.handThrown[i] = 0;
      d.kicked[i] = 1;
      d.armRapport(i);
      d.tags[i] = kick.tags.size ? kick.tags : null;
      d.cooldown[i] = 0.45;
      sfx.kick();
    }
  }

  /** Shared ordinary negative-bomb entry point, used by a spent fuse or a fully charged Rapport cube. */
  private detonatePlayerBomb(x: number, y: number, z: number) {
    this.explode(x, y, z, this.stats.get('bombRadius'), this.stats.get('bombDamage'), 'bomb', this.player.id);
  }

  /** E: drop a bomb at your feet. */
  private placeBomb() {
    const p = this.player;
    if (p.bombs <= 0) { sfx.denied(); this.hud.toast('toast.noBombs'); return; }
    if (this.egoBlocks && !this.egoRuntime?.allowsBomb(this.polarity)) { sfx.denied(); return; }
    const ev = this.bus.emit('bombPlace', { fuse: BOMB_FUSE });
    if (ev.cancelled) return;
    p.bombs--;
    const f = p.forward;
    const l = Math.hypot(f.x, f.z) || 1;
    const b = p.body;
    // a bomb placed while the polarity is positive is white: its fuse ends in a love explosion (DECISIONS §7.8)
    const cube = lightBomb(this.debris, b.x + (f.x / l) * 0.6, b.y + 0.5, b.z + (f.z / l) * 0.6, b.vx * 0.5, b.vz * 0.5, ev.fuse, this.polarity === 'positive');
    // the slot may have held an old bomb that despawned unlit
    this.bombCause.delete(cube); this.bombBlast.delete(cube);
    sfx3.fuse();
  }

  private clones = new Map<number, Clone>();

  private cloneOf(e: Enemy): Clone | null {
    if (!this.below || e.def !== 'shadow' || e.faction !== 'projection' || !e.alive) return null;
    let clone = this.clones?.get(e.id);
    if (!clone) {
      const p = this.player;
      clone = new Clone(e, this.cloneHost(e), {
        catalog: this.runItemById,
        items: this.inventory.serialize(),
        memory: this.inventory.memoryState(),
        mods: this.stats.modsWhere(source => !source.startsWith('item:') && !source.startsWith('syn:')),
        hand: p.hand,
        bombs: p.bombs,
        profile: id => this.hasProfileChakraPower(id),
      });
      this.clones.set(e.id, clone);
    }
    return clone;
  }

  private endClone(id: number, fallen?: Enemy) {
    const clone = this.clones?.get(id);
    if (!clone) return;
    this.clones.delete(id);
    clone.dispose();
    for (const [cube, owner] of [...this.debris.owner]) if (owner === id) this.debris.owner.delete(cube);
    if (!fallen) return;
    const b = fallen.body;
    for (const kind of ['bomb', 'key'] as const) {
      const left = Math.min(clone.picked[kind], kind === 'bomb' ? clone.player.bombs : clone.player.keys);
      for (let k = 0; k < left; k++) this.pickups.add(kind, b.x, b.y + 0.6, b.z, fallen.room, null, 0.3);
    }
  }

  private pruneClones() {
    for (const id of [...this.clones.keys()]) {
      const e = this.enemies.get(id);
      if (!e || !e.alive || e.faction !== 'projection') this.endClone(id);
    }
  }

  private cloneHost(e: Enemy): CloneHost {
    const seq = this.projectionSeq.get(e.id) ?? 0, b = e.body, source = `enemy:${e.def}`;
    const cues: Record<string, string> = { shoot: 'bolt', swish: 'sweep', beam: 'line', greatcut: 'ring', dash: 'leap', jump: 'leap', launch: 'bolt', charged: 'windup' };
    return {
      scene: this.scene,
      rng: this.rng.fork('clone', seq),
      itemRng: (id, copy) => this.rng.fork('clone-item', seq, id, copy),
      debris: () => this.debris,
      solid: (x, y, z) => this.solid(x, y, z),
      spectralPass: (x, y, z) => this.spectralPass(x, y, z),
      spectralBoundary: (x, y, z) => this.spectralBoundary(x, y, z),
      harm: (x, y, z) => (elemDef(this.world.elemAt(Math.floor(x), Math.floor(y), Math.floor(z)))?.harm ?? 0) > 0,
      material: (x, y, z) => this.world.get(x, y, z),
      element: (x, y, z) => this.elementAt(x, y, z)?.key ?? null,
      medium: (body, eye) => this.bodyMedium(body, eye),
      foes: () => [...this.actors.all()].filter(a => a !== e && a.kind !== 'sky' && a.alive && a.spawning <= 0 && a.room === e.room &&
        hostile(e.faction, a.faction) && !(a as Partial<Enemy>).hidden),
      hurt: (target, amount, kind, cause, kx, kz) => this.damageActor(target, amount,
        kind === 'intent' || kind === 'beam' || kind === 'cut' ? 'projectile' : kind, cause, e.id, kx, kz, undefined, b),
      reflects: (target, x, y, z) => this.reflectsShot(target, x, y, z),
      hurtSelf: (amount, cause) => { this.damageActor(e, amount, 'item', cause, e.id); },
      damageBlock: (x, y, z, amount, debris) => this.damageBlock(x, y, z, amount, 'crush', source, debris),
      placeBlock: (x, y, z, material) => this.tryPlaceItemBlock(x, y, z, material, source),
      explode: (x, y, z, radius, blocks, damage) => this.explode(x, y, z, radius, blocks, source, e.id, damage),
      lightBomb: (x, y, z, vx, vz, fuse, blast) => {
        const cube = lightBomb(this.debris, x, y, z, vx, vz, fuse, false);
        this.bombCause.delete(cube);
        this.bombBlast.set(cube, { ...blast, owner: e.id, source });
        spatial.cue('windup', x, y, z);
      },
      hitCube: (i, vx, vy, vz, charge) => {
        const d = this.debris;
        if (!d.isAlive(i)) return;
        if (!d.isBomb(i) && isPlaceable(d.material[i]) && !d.tags[i]?.size && d.rapportLevel(i) < RAPPORT_MAX_LEVEL && charge()) {
          this.chargeRapportCube(i, 'negative');
          d.owner.set(i, e.id);
        } else if (d.hit(i, vx, vy, vz)) this.shatterCube(i);
      },
      freeze: (id, seconds) => { if (id === this.player.id) this.player.freeze(seconds); else { const a = this.enemies.get(id); if (a) this.applyFreeze(a, seconds); } },
      shove: (id, dx, dz, speed) => {
        const l = Math.hypot(dx, dz), a = this.actors.get(id);
        if (!l || !a) return;
        if (a === this.player) { this.player.push(dx / l * speed, 0, dz / l * speed); return; }
        a.body.vx += dx / l * speed;
        a.body.vz += dz / l * speed;
      },
      ignite: (x, y, z, radius, ring) => {
        if (ring) igniteFireRing(this.world, (i, j, k) => this.solid(i, j, k), x, y, z, radius);
        else this.igniteArea(x, y, z, radius);
      },
      loot: () => this.pickups.list.flatMap(p => p.taken || p.room !== e.room || p.delay > 0 || p.homing || p.outerRewardId || this.guardianGiftPickups.has(p) ||
        !(p.type === 'bomb' || p.type === 'key' || (p.type === 'heart' && (p.heart ?? 'red') === 'red')) ? [] :
        [{ kind: p.type as 'heart' | 'bomb' | 'key', x: p.x, y: p.y, z: p.z, take: () => this.pickups.take(p) }]),
      threats: () => {
        const out: Threat[] = [], d = this.debris;
        this.intents.each((key, pos, vel, spec, age) => {
          out.push({ key, x: pos.x, y: pos.y, z: pos.z, vx: vel.x, vy: vel.y, vz: vel.z, gravity: age > spec.flight ? spec.gravity : 0 });
        });
        for (const m of this.missiles.list) out.push({ key: m, x: m.x, y: m.y, z: m.z, vx: m.dx * m.speed, vy: m.dy * m.speed, vz: m.dz * m.speed, gravity: 0 });
        for (let i = 0; i < d.max; i++) {
          const k = i * 3;
          if (!d.isAlive(i) || d.isResting(i)) { delete this.cubeKeys[i]; continue; }
          if (d.isBomb(i) || d.owner.get(i) === e.id || d.tags[i]?.has('shed')) continue;
          if (Math.hypot(d.vel[k], d.vel[k + 1], d.vel[k + 2]) < CUBE_HIT_SPEED) continue;
          out.push({ key: this.cubeKey(i), x: d.pos[k], y: d.pos[k + 1], z: d.pos[k + 2], vx: d.vel[k], vy: d.vel[k + 1], vz: d.vel[k + 2], gravity: 22 });
        }
        return out;
      },
      bombRadius: i => this.bombBlast.get(i)?.radius ?? this.stats.get('bombRadius'),
      notice: shot => this.senseShot({ ...shot, faction: e.faction, room: e.room }),
      clearShots: inside => this.intents.sweep(inside),
      astray: () => this.cloneAstray(e),
      comeBack: () => this.cloneComesBack(e),
      path: to => this.enemies.toward(e, { id: -1, ...to }),
      time: () => this.time,
      fx: (x, y, z, color, n, speed, size) => this.particles.burst(x, y, z, color, n, speed, size),
      ray: (cause, x, y, z, tx, ty, tz, polarity) => {
        const body = { x: tx, y: ty - 0.9, z: tz, h: 1.8, hw: 0.3, vx: 0, vy: 0, vz: 0, onGround: false };
        if (cause === 'boltfromtheblue' || cause === 'rapport') this.insightBolt(x, y, z, body, polarity);
        else this.bolt(x, y, z, body);
      },
      cue: (kind, x, y, z) => spatial.cue(kind, x, y, z),
      sound: name => {
        if (name === 'fuse') sfx3.fuse();
        else if (name === 'kick') sfx.kick();
        else if (name === 'pickup' || name === 'heal') sfx.pickup();
        else if (name === 'place') sfx.place();
        else spatial.cue(cues[name], b.x, b.y + 1, b.z);
      },
    };
  }

  private cloneAstray(e: Enemy): boolean {
    const r = this.rooms.get(e.room), b = e.body;
    if (!r) return false;
    const foe = this.player.body;
    return (b.y < r.y0 - 1.5 && foe.y > r.y0 - 1) || !inRoomSpace(r, b.x, b.z);
  }

  private cloneComesBack(e: Enemy) {
    const r = this.rooms.get(e.room), b = e.body, foe = this.player.body;
    if (!r) return;
    let best: { x: number; z: number } | null = null, near = Infinity;
    for (let z = r.z0; z < r.z0 + r.d; z++) for (let x = r.x0; x < r.x0 + r.w; x++) {
      if (!inRoomSpace(r, x + 0.5, z + 0.5) || !this.solid(x, r.y0 - 1, z) || this.solid(x, r.y0, z) || this.solid(x, r.y0 + 1, z)) continue;
      if (this.elementAt(x + 0.5, r.y0 + 0.1, z + 0.5) || Math.hypot(x + 0.5 - foe.x, z + 0.5 - foe.z) < 4) continue;
      const d = Math.hypot(x + 0.5 - b.x, z + 0.5 - b.z);
      if (d < near) { near = d; best = { x: x + 0.5, z: z + 0.5 }; }
    }
    if (!best) return;
    this.particles.burst(b.x, b.y + 1, b.z, pal('cold.body'), 14, 2, 0.06);
    b.x = best.x; b.y = r.y0 + 0.01; b.z = best.z;
    b.vx = b.vy = b.vz = 0;
    this.particles.burst(b.x, b.y + 1, b.z, pal('cold.body'), 18, 2, 0.06);
    spatial.cue('phase', b.x, b.y + 1, b.z);
  }

  private *cubesHeldByClones() { for (const c of this.clones?.values() ?? []) yield* c.carried(); }

  private cubeKeys: object[] = [];

  private cubeKey(i: number): object { return this.cubeKeys[i] ??= { cube: i }; }

  /** A projection drops a bomb at its feet (the Shadow): the player's bomb, cold, with the projection's own blast. */
  private enemyBomb(e: Enemy, blast: { radius: number; blocks: number; damage: number }) {
    const b = e.body;
    const cube = lightBomb(this.debris, b.x, b.y + 0.5, b.z, b.vx * 0.5, b.vz * 0.5, BOMB_FUSE, false);
    this.bombCause.delete(cube);
    this.bombBlast.set(cube, { ...blast, owner: e.id, source: `enemy:${e.def}` });
    spatial.cue('windup', b.x, b.y, b.z);
    sfx3.fuse();
  }

  /**
   * The double tap of the fire control (every device: a double click, a double RT, a double tap on
   * the bead). The first press fires its intention as usual; with the `missile` stat a second press
   * within DOUBLE_TAP_MS launches a bomb instead (docs/design/built/practices/milagros/DR-LAUNCHER.md).
   */
  private tapMissile() {
    const on = this.stats.get('missile') >= 1;
    if (on && !this.missileHinted) {
      this.missileHinted = true;
      this.hud.toast('toast.missileHint', controlParams(activeDevice()));
    }
    if (!this.input.hit('cast') || this.hands.holding || this.player.muteT > 0) return;
    const double = this.time - this.lastCastTap <= DOUBLE_TAP_MS / 1000;
    this.lastCastTap = this.time;
    if (!double || !on) return;
    this.lastCastTap = -Infinity; // a third press starts a new pair
    this.launchMissile();
  }

  /** One bomb leaves the counter as a missile, unless there is none or a block stands at the muzzle. */
  private launchMissile() {
    const p = this.player;
    if (p.bombs <= 0) { sfx.denied(); this.hud.toast('toast.noBombs'); return; }
    const eye = p.eye, dir = p.forward;
    // the arming rule: a missile needs room to arm, so a shot into a wall at the muzzle is refused
    if (muzzleBlocked((x, y, z) => this.solid(x, y, z), eye.x, eye.y, eye.z, dir.x, dir.y, dir.z)) { sfx.denied(); return; }
    const ev = this.bus.emit('missileLaunch', { speed: MISSILE_SPEED, range: MISSILE_RANGE, polarity: this.polarity });
    if (ev.cancelled) { sfx.denied(); return; }
    p.bombs--;
    // the press that launched does not also cast while it is held
    this.input.suppress('cast');
    const from = eye.addScaledVector(dir, 0.4).add(new THREE.Vector3(0, -0.15, 0));
    this.missiles.launch(from.x, from.y, from.z, dir.x, dir.y, dir.z, ev.polarity, ev.speed, ev.range);
    this.hands.fire();
    this.hud.shake(0.08);
    sfx3.launch(ev.polarity === 'negative');
  }

  /** Irimi's dash starts: a whoosh and a burst of the practice's light at the feet (DASH.md §4). */
  private dashFx() {
    const b = this.player.body;
    sfx3.dash();
    this.particles.burst(b.x, b.y + 0.9, b.z, pal('path.body.glow'), 14, 2.4, 0.06);
  }

  /** The afterimage of a dash: a few motes left behind along the path, each frame it runs. */
  private dashTrail(from: { x: number; y: number; z: number }) {
    const b = this.player.body;
    const n = Math.max(1, Math.min(4, Math.ceil(Math.hypot(b.x - from.x, b.y - from.y, b.z - from.z) / 0.15)));
    for (let i = 1; i <= n; i++) {
      const k = i / n, x = from.x + (b.x - from.x) * k, y = from.y + (b.y - from.y) * k, z = from.z + (b.z - from.z) * k;
      this.dashAfterimage(x, y, z, b.h);
    }
  }

  private dashAfterimage(x: number, y: number, z: number, height: number, quiet = false, tint?: readonly number[]) {
    this.particles.burst(x, y + height * 0.25, z, tint?.[0] ?? pal('path.body.base'), 1, 0.4, 0.05, true);
    if (quiet) return;
    this.particles.burst(x, y + height * 0.55, z, tint?.[2] ?? pal('path.body.glow'), 1, 0.3, 0.06, true);
    this.particles.burst(x, y + height * 0.85, z, tint?.[1] ?? pal('path.body.dark'), 1, 0.4, 0.04, true);
  }

  /** The familiar foot-level afterimage and a small wake matching the surface. The time cap is independent of FPS. */
  private duneTrail(from: { x: number; z: number }, cloud: boolean) {
    const b = this.player.body;
    if (!b.onGround || this.worm?.rider || this.time < this.duneFxAt || Math.hypot(b.x - from.x, b.z - from.z) < 1e-4) return;
    const reduced = prefersReducedMotion();
    this.duneFxAt = this.time + (reduced ? 0.18 : 0.075);
    const ramp = cloud ? CLOUD_JOURNEY_RAMP : mat(MAT.sand).colors;
    this.dashAfterimage(b.x, b.y + 0.035, b.z, 0.20, reduced, cloud ? ramp : undefined);
    this.particles.burstRamp(b.x, b.y + 0.055, b.z, ramp, reduced ? 1 : 3, 0.7, 0.045);
  }

  private skyDune(solid: (x: number, y: number, z: number) => boolean): DuneFooting | undefined {
    const sky = this.sky;
    if (!sky || this.realm !== 'sky' || this.world !== sky.set.world || this.sandbox || !(this.stats.get('sandTravel') >= 1)) return;
    const limit = sky.plans.totality.strata[0].y0;
    if (!this.player.body.onGround || this.player.body.y >= limit) return;
    return cloudDuneFooting(sky.set.world, limit, (x, y, z) => solid(x, y, z) ||
      !!this.elementAt(x + 0.5, y + 0.5, z + 0.5)?.fluid);
  }

  private desertDune(solid: (x: number, y: number, z: number) => boolean): DuneFooting | undefined {
    const t = this.dw?.terrain;
    if (!t || this.sandbox || this.worm?.rider || !(this.stats.get('sandTravel') >= 1)) return;
    const desert = (x: number, z: number) => t.voidAt(x, z) && t.biomeAt(x, z) === BIOME.desert;
    const b = this.player.body;
    if (!desert(Math.floor(b.x), Math.floor(b.z))) return;
    const sand = (x: number, y: number, z: number) => desert(x, z) && this.world.get(x, y, z) === MAT.sand;
    return {
      sand,
      dune: (x, y, z) => sand(x, y, z) && !t.hasEdit(x, y, z) && t.base(x, y, z) === MAT.sand,
      blocked: (x, y, z) => solid(x, y, z) || !!this.elementAt(x + 0.5, y + 0.5, z + 0.5)?.fluid,
    };
  }

  /**
   * The aura of a dash (issue #306, DASH.md §4): a ring of the practice's light round the body, in every
   * direction, as wide as what the dash touches, pushed outwards. Left where it is born, it trails to the
   * sides and behind as the body runs.
   */
  private dashAura() {
    const b = this.player.body;
    const glow = pal('path.body.glow'), base = pal('path.body.base');
    auraMotes(b, fx.random).forEach((m, i) => this.particles.mote({
      x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz,
      color: i % 2 ? base : glow, size: AURA_SIZE, life: AURA_LIFE,
    }));
  }

  /** The speed streaks of a forward dash (issue #306): thin lines of air ahead of the eye that the body runs past. */
  private dashSpeedStreaks() {
    const p = this.player, b = p.body;
    const eye = { x: b.x, y: b.y + p.eyeHeight, z: b.z };
    const white = pal('cold.white');
    for (const s of streakSpawns(p.dashDir, eye, p.dashVelocity, fx.random, prefersReducedMotion())) {
      this.particles.mote({ x: s.x, y: s.y, z: s.z, vx: s.vx, vy: s.vy, vz: s.vz, color: white, size: STREAK_THICK, life: STREAK_LIFE, len: s.len, dir: s.dir });
    }
  }

  private dashStrike(from: { x: number; y: number; z: number }) {
    const p = this.player, b = p.body;
    for (const e of this.enemies.list) {
      if (!e.alive || e.spawning > 0 || p.dashHits.has(e.id) || !hostile(p.faction, e.faction)) continue;
      if (!dashTouches(from, b, e.body)) continue;
      p.dashHits.add(e.id);
      const dx = e.body.x - b.x, dz = e.body.z - b.z, l = Math.hypot(dx, dz) || 1;
      if (!this.damageActor(e, DASH_DAMAGE, 'melee', 'irimi', p.id, dx / l, dz / l)) continue;
      this.particles.burst(e.body.x, e.body.y + e.body.h / 2, e.body.z, pal('cold.body'), 10, 2.5, 0.06);
    }
  }

  private dashBreak(x: number, y: number, z: number): boolean {
    // the same reach as damageBlock: the block array and the exterior blocks the world can break (a forest tree, the surface's soil)
    if (!this.solid(x, y, z) || !(this.world.inside(x, y, z) || this.world.breakable?.(x, y, z))) return false;
    if (blockDamage(DASH_MINING, mat(this.world.get(x, y, z))) < this.world.hp(x, y, z) - 1e-6) return false;
    return this.damageBlock(x, y, z, DASH_MINING, 'melee', 'irimi');
  }

  /** The Ego cave's dash: the same rule as the open world's, against the cave's own blocks. `damageEgoBlock` keeps the approach phase and the editable blocks. */
  private egoDashBreak(x: number, y: number, z: number): boolean {
    const cave = this.egoBlocks;
    if (!cave || !cave.world.solid(x, y, z)) return false;
    const w = cave.world;
    if (blockDamage(DASH_MINING, mat(w.get(x, y, z))) < w.hp(x, y, z) - 1e-6) return false;
    return this.damageEgoBlock(x, y, z, DASH_MINING, 'melee', 'irimi');
  }

  /** The world runs: the player plays (or the sandbox simulates unlocked), alive, with no screen over the world. */
  private worldRuns(playing = this.input.playing || this.simulateUnlocked) {
    return playing && !this.player.dead && !this.hud.screenOpen && !this.hud.tollOpen && !this.hud.sanctuaryOpen && !this.transitioning;
  }

  /**
   * The camera's push through a dash (issue #306, DASH.md §4): the field of view widens as the dash runs and
   * settles back just after it (`dashFovKick`), never with reduced motion. Back at its own value after it, and at
   * once when a pause, a death or a screen stops the world mid-dash.
   * The base is the live view's field (`viewFov`), so a camera zoom (#499) is kept under the push.
   */
  private kickFov(running: boolean) {
    const p = this.player;
    // a pause, a death or any screen that holds the world ends the push at once: the dash's clock stops with the
    // world, so the view would stay widened; the dash itself (its way, its invulnerability) is untouched
    if (!running) p.endDashFeel(this.input);
    const want = this.viewFov() + dashFovKick(p.dashAge, p.dashDir, prefersReducedMotion()) + (running ? this.tierFour.fov : 0);
    if (Math.abs(this.camera.fov - want) < 1e-3) return;
    this.camera.fov = want;
    this.camera.updateProjectionMatrix();
  }

  /** Missiles fly; each one that meets something explodes there (a bomb blast, or love if positive). */
  private updateMissiles(dt: number) {
    if (!this.missiles.list.length) return;
    // a missile that enters the worm's mouth counts toward its death; one on its body bursts there
    const w = this.below ? this.worm : null;
    if (w?.visible) for (let k = this.missiles.list.length - 1; k >= 0; k--) {
      const m = this.missiles.list[k], hit = w.explosive(m.x, m.y, m.z);
      if (hit === 'miss') continue;
      this.missiles.list.splice(k, 1);
      if (hit === 'killed') this.wormKilled(m.x, m.y, m.z);
      else if (hit === 'swallowed') this.wormSwallowed(m.x, m.y, m.z);
      else { this.particles.burst(m.x, m.y, m.z, pal('el.smoke'), 20, 4, 0.1); sfx2.boom(); }
    }
    if (!this.missiles.list.length) return;
    const ends = this.missiles.update(dt, {
      solid: (x, y, z) => this.solid(x, y, z),
      meets: (x, y, z, polarity) => this.missileMeets(x, y, z, polarity),
    });
    for (const m of this.missiles.list) {
      const trail = MISSILE_TRAIL[m.polarity];
      this.particles.burst(m.x - m.dx * 0.3, m.y - m.dy * 0.3, m.z - m.dz * 0.3, pal(trail[Math.floor(m.age * 20) % trail.length]), 2, 0.6, 0.06);
    }
    for (const e of ends) {
      if (e.missile.polarity === 'positive') this.loveBlast(e.x, e.y, e.z, 'missile');
      else this.explode(e.x, e.y, e.z, this.stats.get('bombRadius'), this.stats.get('bombDamage'), 'missile', this.player.id);
    }
  }

  /** What a missile meets besides blocks: any actor but you (allies too), and loose bombs. */
  private missileMeets(x: number, y: number, z: number, polarity: Polarity) {
    if (this.router.at(x, y, z, 0.2, polarity) >= 0) return true;
    for (const a of this.actors.all()) {
      if (a.kind === 'player' || a.kind === 'sky' || !a.alive || a.spawning > 0) continue;
      const b = a.body;
      if (Math.abs(x - b.x) < b.hw + 0.2 && Math.abs(z - b.z) < b.hw + 0.2 && y > b.y - 0.2 && y < b.y + b.h + 0.2) return true;
    }
    const i = this.debrisAt(x, y, z, 0.2);
    return i >= 0 && this.debris.isBomb(i);
  }

  /**
   * The love explosion (a positive missile): the bomb's sphere, but every block and actor in it is
   * touched as a positive intention touches it, with the blast's own damage as the amount. It mends
   * blocks and never breaks one, heals allies, fills hostile projections' bars by the blast's damage,
   * grows creatures, and never hurts you. It does not set bombs off or throw loose cubes.
   */
  private loveBlast(x: number, y: number, z: number, source: 'bomb' | 'missile', r = this.stats.get('bombRadius'), damage = this.stats.get('bombDamage'), actorDamage = BLAST_ACTOR_DAMAGE, beingsOnly = false) {
    if (this.egoBlocks) return;
    const ri = Math.ceil(r);
    const power = beingsOnly ? 1 : this.playerBombPower();
    actorDamage *= power;
    // an explosion of light: it lights the blocks round it for a moment (the Intention light switch)
    const bursts = (this.lightBursts ??= []);
    if (bursts.length < 8) bursts.push({ x, y, z, r: r + BURST_SPILL, at: this.time });
    if (!beingsOnly) {
      for (let dz = -ri; dz <= ri; dz++) for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) {
        const bx = Math.floor(x) + dx, by = Math.floor(y) + dy, bz = Math.floor(z) + dz;
        const d = Math.hypot(bx + 0.5 - x, by + 0.5 - y, bz + 0.5 - z);
        if (d <= r) { this.repairBlock(bx, by, bz, damage * (1 - 0.5 * d / r), source); this.loveLava(bx, by, bz); }
      }
    }
    if (!beingsOnly && this.below) this.blastDoors(x, y, z, r, source, true);
    // Gather Around the Fire extends only healing, not terrain effects, conversion, growth or other blast hooks.
    const healRadius = r + (this.inventory?.has('controlledburn') ? BOMB_FIRE_RING_WIDTH : 0);
    // Route one blast per target; the deity, not the radius or damage, sets its alliance worth (SKY.md §5.7).
    this.router.blast({ x, y, z }, r, 'positive', true, 'explosion');
    for (const a of [...this.actors.all()]) {
      if (a.kind === 'player' || a.kind === 'sky' || !a.alive || a.spawning > 0) continue;
      const ab = a.body, ox = ab.x - x, oz = ab.z - z, d = Math.hypot(ox, ab.y + ab.h / 2 - y, oz);
      if (d < r + 0.4) {
        this.intentTouch(a.id, actorDamage, ox / (d || 1), oz / (d || 1), 'item', 'missile', 'positive', true);
      } else if (d <= healRadius && !this.router.owns(a.id)) {
        const e = this.enemies.get(a.id);
        if (e && this.intentFaction(e) !== 'projection' && e.hp < e.maxHp) this.healFriendlyIntention(e, actorDamage, false);
      }
    }
    if (!beingsOnly) {
      this.hearPresences(x, y, z, 'positive');
      this.bus.emit('bombBlast', { x, y, z, radius: r, polarity: 'positive', source, acted: new Set() });
      const LOVE_HEAL_HALF_HEARTS = 2;
      const body = this.player.body;
      if (Math.hypot(body.x - x, body.y + body.h / 2 - y, body.z - z) <= healRadius) {
        this.heal(LOVE_HEAL_HALF_HEARTS * HALF_HEART * power, 'bomb');
        this.particles.hearts(body.x, body.y + 0.9, body.z, pal(HEART_FX.red), 8, 0.7, 0.18);
      }
    }
    this.particles.hearts(x, y, z, pal(HEART_FX.red), 10, 0.6, 0.24);
    LOVE_BLAST.forEach((t, k) => this.particles.burst(x, y, z, pal(t), 24 - k * 6, 4 + k, 0.1 + k * 0.03));
    this.hud.shake(0.15);
    sfx3.loveBoom();
  }

  /** Love turns lava into water, at the same level: the sphere of a love explosion cools the lava in it. */
  private loveLava(x: number, y: number, z: number) {
    const b = this.world.elemAt(x, y, z);
    if (elemKind(b) !== EL_LAVA) return;
    this.world.setElem(x, y, z, EL_WATER, elemLevel(b));
    this.elements.wakeAround(x, y, z);
    this.elementFx('steam', x, y, z);
  }

  // ───────────────────────── elements ─────────────────────────

  /** Fire or lava may set a flammable block alight: the `ignite` event lets an item stop it. The block then burns
   *  in place (ElementSim.kindle) until `burnOut` removes it. */
  private ignite(x: number, y: number, z: number, material: number, by: 'fire' | 'lava'): boolean {
    const ev = this.bus.emit('ignite', { x, y, z, material, by });
    return !ev.cancelled;
  }

  /** A burning block's wood is used up: it is removed through the break path (kind 'fire', no debris, no loot). */
  private burnOut(x: number, y: number, z: number, by: 'fire' | 'lava'): boolean {
    return this.breakBlock(x, y, z, 'fire', by, false);
  }

  /** Particles and sounds of the elements, budgeted per frame. */
  private elementFx(kind: 'steam' | 'hiss' | 'catch' | 'out' | 'burn', x: number, y: number, z: number) {
    if (this.elemFx++ >= ELEMENT_FX_PER_FRAME) return;
    const cx = x + 0.5, cy = y + 0.6, cz = z + 0.5, sound = this.elemSfx++ < ELEMENT_SFX_PER_FRAME;
    if (kind === 'steam' || kind === 'hiss') {
      this.particles.burst(cx, cy, cz, pal('el.water.foam'), kind === 'steam' ? 14 : 6, 2.2, 0.12);
      if (sound) sfx3.hiss(kind === 'steam');
    } else if (kind === 'catch') {
      this.particles.burst(cx, cy, cz, pal('el.fire.hi'), 10, 2.5, 0.07);
      this.particles.burst(cx, cy, cz, pal('el.ember.hot'), 6, 3.5, 0.05);
      if (sound) sfx3.catch();
    } else if (kind === 'burn') {
      // a burn tick of a block that is still standing: a few embers and a little smoke, no sound (the catch sounded)
      this.particles.burst(cx, cy, cz, pal('el.ember.hot'), 3, 1.6, 0.05);
      this.particles.burst(cx, cy + 0.2, cz, pal('el.smoke'), 2, 0.8, 0.12);
    } else {
      this.particles.burst(cx, y + 0.3, cz, pal('el.smoke'), 6, 1.2, 0.14);
    }
  }

  /** How a projection treats an element: its definition's senses over the defaults. */
  private affinity(e: Enemy, key: ElementKey) {
    return { ...DEFAULT_AFFINITY[key], ...e.spec.elements?.[key] };
  }

  /** The element at a point, counting a fluid only below its surface. */
  elementAt(x: number, y: number, z: number): ElementDef | null {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const w=this.egoWorld??this.world;
    const b = w.elemAt(ix, iy, iz), d = elemDef(b);
    if (!d) return null;
    if (d.fluid && !isFalling(b) && elemKind(w.elemAt(ix, iy + 1, iz)) !== elemKind(b) && y - iy > fluidHeight(b)) return null;
    return d;
  }

  /** The elements touching an actor's body: at its feet, its middle and its head (or eyes). */
  private bodyMedium(b: { x: number; y: number; z: number; h: number }, eye: number): PlayerMedium & { mid: ElementDef | null } {
    return { feet: this.elementAt(b.x, b.y + 0.1, b.z), mid: this.elementAt(b.x, b.y + b.h * 0.5, b.z), head: this.elementAt(b.x, b.y + eye, b.z) };
  }

  /** lavaWalk (posttraumatic): the seconds of lava walking left. The stat is the time the copies give (2 each, at most 4);
   *  it runs down while the body stands in lava (`lavaSpent`), and is whole again once the body is out of it. */
  private lavaWalkLeft(): number {
    return Math.max(0, this.stats.get('lavaWalk') - this.lavaSpent);
  }

  /** lavaWalk (posttraumatic): while walking time is left, a lava cell with air above it is ground for a body whose feet
   *  were above its surface at the start of the frame. Gravity and walking then stop on it, and a body already in the lava
   *  is not held by it. Once the time is up the surface is lava again (the body sinks in, as in any lava). */
  private lavaSurface(x: number, y: number, z: number, feet: number): boolean {
    const c = this.world.elemAt(x, y, z);
    if (elemKind(c) !== EL_LAVA || elemKind(this.world.elemAt(x, y + 1, z)) === EL_LAVA) return false;
    return feet >= y + fluidHeight(c) - 1e-6;
  }

  /** Does the player's body touch one of these cells (the cell under its feet included)? */
  private bodyTouches(cells: readonly (readonly [number, number, number])[]): boolean {
    const b = this.player.body;
    const hit = new Set(cells.map(([x, y, z]) => `${x},${y},${z}`));
    const x0 = Math.floor(b.x - b.hw), x1 = Math.floor(b.x + b.hw);
    const z0 = Math.floor(b.z - b.hw), z1 = Math.floor(b.z + b.hw);
    const y0 = Math.floor(b.y - 0.05), y1 = Math.floor(b.y + b.h - 1e-6);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) if (hit.has(`${x},${y},${z}`)) return true;
    return false;
  }

  /** solvecoagula (`ItemApi.convertFluid`): the face-connected cells of `from` in the room of (x, y, z), breadth-first from
   *  the touched cell (nearest first), up to `cap`. Each keeps its level and falling bit; a source stays a source. Once per
   *  frame. A negative conversion into lava is refused (-1) when the player's body touches the section and no lavaWalk time is left. */
  private convertFluid(fx: number, fy: number, fz: number, from: 'water' | 'lava', to: 'water' | 'lava', cap: number, _source: string): number {
    if (this.fluidFrame === this.simFrame) return 0;
    const x = Math.floor(fx), y = Math.floor(fy), z = Math.floor(fz);
    const kindFrom = from === 'water' ? EL_WATER : EL_LAVA, kindTo = to === 'water' ? EL_WATER : EL_LAVA;
    const w = this.world;
    if (elemKind(w.elemAt(x, y, z)) !== kindFrom) return 0;
    const room = this.roomAt(x, y, z);
    if (!room) return 0;
    const section: [number, number, number][] = [[x, y, z]];
    const seen = new Set<number>([w.idx(x, y, z)]);
    for (let i = 0; i < section.length && section.length < cap; i++) {
      const [cx, cy, cz] = section[i];
      for (const [dx, dy, dz] of FACES) {
        if (section.length >= cap) break;
        const nx = cx + dx, ny = cy + dy, nz = cz + dz;
        if (!w.inside(nx, ny, nz) || seen.has(w.idx(nx, ny, nz))) continue;
        seen.add(w.idx(nx, ny, nz));
        if (elemKind(w.elemAt(nx, ny, nz)) !== kindFrom || this.roomAt(nx, ny, nz)?.id !== room.id) continue;
        section.push([nx, ny, nz]);
      }
    }
    if (kindTo === EL_LAVA && this.lavaWalkLeft() <= 0 && this.bodyTouches(section)) return -1;
    for (const [cx, cy, cz] of section) {
      const b = w.elemAt(cx, cy, cz);
      w.setElemByte(cx, cy, cz, elemByte(kindTo, elemLevel(b), isFalling(b)));
      this.elements.wakeAround(cx, cy, cz);
    }
    this.elementFx(kindTo === EL_LAVA ? 'catch' : 'steam', x, y, z);
    this.fluidFrame = this.simFrame;
    return section.length;
  }

  private hotSource(b: { x: number; y: number; z: number; h: number }, key: ElementKey): HurtFrom | null {
    const y0 = Math.floor(b.y), y1 = Math.floor(b.y + b.h);
    return hotFrom(b.x, b.z, (cx, cz) => {
      for (let y = y0; y <= y1; y++) if (elemDef(this.world.elemAt(cx, y, cz))?.key === key) return true;
      return false;
    });
  }

  /** Hell is the generated sea's geographic volume: changing its liquid does not move its shores. */
  private noteHellArrival() {
    if (this.hellReached || !this.keeper?.live || this.keeper.debugRun || this.runDebug ||
        this.meta?.readOnly || this.sandbox || this.dimension || !this.below || this.world !== this.dw) return;
    const terrain = this.dw?.terrain;
    if (!terrain) return;
    const { x, y, z } = this.player.body;
    if (y < terrain.surfaceY + LAVA_FLOOR - 0.05 || y > terrain.surfaceY + LAVA_TOP + 1.05) return;
    const fx = Math.floor(x), fz = Math.floor(z);
    if (!terrain.voidAt(fx, fz) || terrain.deepAt(fx, fz) || this.keeper.unlocked('outer.hell')) return;
    this.hellReached = true;
    this.bus.emit('hellEntered', {});
  }

  /** The player in the elements: wading, swimming, breath, burns; enter/leave events. */
  private playerElements(dt: number) {
    const p = this.player, b = p.body;
    this.noteHellArrival(); // Reaching the region counts before its first (possibly fatal) effect.
    const m = this.bodyMedium(b, p.eyeHeight);
    // lavaWalk (posttraumatic): while walking time is left, lava does not hurt you, and you wade through it at full speed
    // (the 0.4 wade becomes 1). The time runs down while the body stands in lava: its feet, middle or head in it, or the
    // lava it stands on. Out of lava it is whole again; with no copy of the practice it is never counted.
    const walk = this.lavaWalkLeft() > 0;
    const feet = walk && m.feet?.key === 'lava' ? { ...m.feet, wade: 1 } : m.feet;
    const onLava = [m.feet, m.mid, m.head].some(d => d?.key === 'lava') || this.elementAt(b.x, b.y - 0.05, b.z)?.key === 'lava';
    this.lavaSpent = onLava && this.stats.get('lavaWalk') > 0 ? this.lavaSpent + dt : 0;
    // the trap's projections rise where the body lands in the lava; the window runs out if it never does
    if (this.burningDue > 0) {
      if (onLava) { this.burningDue = 0; this.elementFx('catch', b.x, b.y, b.z); this.spawnBurning(b.x, b.y, b.z); }
      else this.burningDue = Math.max(0, this.burningDue - dt);
    }
    const slowWater = feet?.key === 'water' && (this.inSky || this.tempWater.near(this.world, Math.floor(b.x), Math.floor(b.y + 0.1), Math.floor(b.z)));
    const wuWei = this.inventory?.has(FREEDIVING_ID);
    let waterSurface: number | undefined;
    if (wuWei && m.feet?.key === 'water') {
      const w = this.egoWorld ?? this.world;
      const x = Math.floor(b.x), y = Math.floor(b.y + 0.1), z = Math.floor(b.z);
      const cell = w.elemAt(x, y, z);
      if (!isFalling(cell) && !elemKind(w.elemAt(x, y + 1, z))) waterSurface = y + fluidHeight(cell);
    }
    this.playerMedium = {
      ...m, feet: slowWater && feet ? { ...feet, wade: WATER_PACE } : feet,
      slippery: !!mat(this.world.get(Math.floor(b.x), Math.floor(b.y - 0.05), Math.floor(b.z))).slippery,
      wuWei, waterSurface,
    };
    this.actorEnterLeave(p.id, 'player', 'player', this.playerIn, m);
    // the hottest thing touching you hurts (the invulnerability window paces it)
    // fire that a blast of yours set alight does not hurt you inside its shield (Controlled Burn)
    const shielded = this.fireShielded(b.x, b.y + b.h / 2, b.z);
    const hot = [m.feet, m.mid, m.head].filter((d): d is ElementDef => !!d && d.harm > 0 && !(shielded && d.key === 'fire') && !(walk && d.key === 'lava')).sort((a, c) => c.harm - a.harm)[0];
    if (hot) this.damageActor(p, hot.harm, 'fire', hot.key, 'world', 0, 0, undefined, p.invulnT > 0 ? null : this.hotSource(b, hot.key));
    // Solid displaces the water byte; a buried head still has no air. Keep the
    // aquatic clock and reserve unchanged until the head is free again.
    if (this.playerHeadBuried()) return;
    // breath: drains with your head under water, refills fast at the surface
    const max = this.stats.get('breath');
    if (m.head?.breath) {
      p.breath = Math.max(0, p.breath - dt);
      if (p.breath <= 0) {
        this.drownT -= dt;
        if (this.drownT <= 0) {
          this.drownT = DROWN_GAP;
          sfx3.gulp();
          this.particles.burst(b.x, b.y + p.eyeHeight, b.z, pal('el.water.foam'), 8, 1.5, 0.05);
          this.damageActor(p, HALF_HEART, 'drown', 'drown', 'world');
        }
      }
    } else {
      p.breath = Math.min(max, p.breath + dt * BREATH_REFILL * (this.inventory?.has(FREEDIVING_ID) ? 2 : 1));
      this.drownT = 0;
    }
  }

  /** Emits elementEnter / elementLeave as the player's body goes in and out of elements. */
  private actorEnterLeave(id: number, kind: 'player' | 'projection', def: string, inside: Set<ElementKey>, m: PlayerMedium & { mid: ElementDef | null }) {
    const now = new Set<ElementKey>();
    for (const d of [m.feet, m.mid, m.head]) if (d) now.add(d.key);
    for (const key of now) if (!inside.has(key)) {
      inside.add(key);
      this.bus.emit('elementEnter', { target: id, targetKind: kind, def, element: key, depth: m.head?.key === key ? 'head' : 'feet' });
      if (kind === 'player' && key === 'water') {
        const b = this.player.body;
        this.particles.burst(b.x, b.y + 0.4, b.z, pal('el.water.foam'), 16, 3, 0.08);
        // the speed it meets the water at: this frame's or the last one's, whichever falls faster (a landing on a
        // shallow floor has already stopped the body by now)
        sfx3.splash(Math.max(0, -Math.min(b.vy, this.playerLastVy)));
      }
    }
    for (const key of [...inside]) if (!now.has(key)) {
      inside.delete(key);
      this.bus.emit('elementLeave', { target: id, targetKind: kind, def, element: key });
      if (kind === 'player' && key === 'water') sfx3.emerge(Math.max(0, this.player.body.vy));
    }
    if (kind === 'player') this.playerLastVy = this.player.body.vy;
  }

  /** Projections in the elements: their senses set their speed, element hits (paced), and reactions on entering. */
  private enemyElements(dt: number) {
    for (const e of this.enemies.list) {
      if (!e.alive || e.spawning > 0 || this.awayFromPlayer(e)) continue;
      if (e.dash && e.faction === 'projection' && e.frozen <= 0 && e.fear <= 0 && e.hold <= 0) {
        e.elemSpeed = 1; continue;
      }
      const m = this.bodyMedium(e.body, e.body.h * 0.8);
      const d = m.mid ?? m.feet ?? m.head;
      e.elemT = Math.max(0, e.elemT - dt);
      const was = e.inElement;
      e.inElement = d?.key ?? null;
      if (!d) {
        e.elemSpeed = 1;
        if (was) this.bus.emit('elementLeave', { target: e.id, targetKind: 'projection', def: e.def, element: was });
        continue;
      }
      const a = this.affinity(e, d.key);
      e.elemSpeed = a.speed;
      if (was !== d.key) {
        if (was) this.bus.emit('elementLeave', { target: e.id, targetKind: 'projection', def: e.def, element: was });
        this.bus.emit('elementEnter', { target: e.id, targetKind: 'projection', def: e.def, element: d.key, depth: m.head ? 'head' : 'feet' });
        e.spec.elements?.[d.key]?.enter?.(e);
        if (d.key === 'water') this.particles.burst(e.body.x, e.body.y + 0.3, e.body.z, pal('el.water.foam'), 8, 2, 0.06);
      }
      if (d.harm > 0 && a.harm > 0 && e.elemT <= 0) {
        e.elemT = ELEMENT_HIT_GAP;
        this.damageActor(e, d.harm * a.harm, 'fire', d.key, 'world');
      }
    }
  }

  /** Loose cubes in the elements: lava consumes them, fire burns the flammable ones, water drags
   *  them and floats the ones that float (wood). */
  private debrisElements(dt: number) {
    const d = this.debris;
    const drag = Math.exp(-3 * dt);
    for (let i = 0; i < d.max; i++) {
      if (!d.isAlive(i)) continue;
      const i3 = i * 3, x = d.pos[i3], y = d.pos[i3 + 1], z = d.pos[i3 + 2];
      const b = this.world.elemAt(Math.floor(x), Math.floor(y), Math.floor(z));
      if (!b) continue;
      const k = ELEMENTS[elemKind(b)]!.key, m = d.material[i];
      if (k === 'lava' || (k === 'fire' && mat(m).flammable)) {
        // a bomb in the fire goes off at once
        if (d.isBomb(i)) { d.fuse[i] = Math.min(d.fuse[i], 0.05); continue; }
        // old pain can't melt a core belief
        if (k === 'lava' && m === MAT.obsidian) continue;
        d.remove(i);
        this.elementFx('catch', Math.floor(x), Math.floor(y), Math.floor(z));
        continue;
      }
      if (k === 'water') {
        d.vel[i3] *= drag; d.vel[i3 + 2] *= drag;
        // wood rises to the surface; everything else sinks slowly
        if (mat(m).flammable) d.push(i, 0, (3.2 - d.vel[i3 + 1]) * (1 - drag), 0);
        else if (d.vel[i3 + 1] < -2) d.vel[i3 + 1] *= drag;
      }
    }
  }

  // ───────────────────────── player actions ─────────────────────────

  // Kairos (#123): the practice that stops time. Its rules are in game/kairos.ts; the stop is one branch in
  // simulate (stopTime). Docs: docs/design/built/practices/MIRACLES.md (Kairos).
  private readonly patience = new Patience();
  private readonly patienceMeter = document.querySelector?.<HTMLElement>('#patience-charge');
  private kairos = new Kairos();
  private kairosBeatT = 0;
  /** The world's speed in the last simulated frame: 0.5 while walking slowly (Walk Slowly), else 1 (game/time-scale.ts). */
  timeScale = 1;

  /** The charge of the held Kairos (0 when it is not held). */
  kairosCharge(): number { return this.inventory.memoryFor('kairos').charge ?? 0; }

  /** A full charge stops time; a short one says how much is charged. Returns true when the press was used. */
  private startKairos(): boolean {
    if (!this.inventory.has('kairos')) return false;
    const charge = this.kairosCharge();
    if (charge < KAIROS_CHARGES) {
      sfx.denied();
      this.inventory.say('kairos', 'notReady', { n: charge, max: KAIROS_CHARGES });
      return true;
    }
    this.kairos.start();
    document.body.classList.add('kairos-stop');
    sfxKairos.start();
    this.kairosBeatT = 0;
    this.inventory.say('kairos', 'started', controlParams(activeDevice()));
    return true;
  }

  /** The stopped frame: the view turns, a cast press marks, the miracle press or the countdown releases. */
  private stopTime(dt: number) {
    const inp = this.input;
    this.player.look(inp);
    if (inp.hit('cast')) this.markKairos();
    this.kairosBeatT -= dt;
    if (this.kairosBeatT <= 0) { sfxKairos.beat(); this.kairosBeatT = 1; }
    if (this.kairos.readyToRelease || inp.hit('miracle')) {
      // Do not carry the same marking press into ordinary fire when the world resumes.
      inp.suppress('cast', 'miracle');
      this.releaseKairos();
    }
  }

  /** Marks the point under the crosshair: a projection the ray meets first, else the block, else the far end of the ray. */
  private markKairos() {
    const p = this.player, e = p.eye, d = p.forward;
    const hit = raycastVoxels((x, y, z) => this.solid(x, y, z), e.x, e.y, e.z, d.x, d.y, d.z, KAIROS_REACH);
    const limit = hit ? hit.t : KAIROS_REACH;
    let pick: { id: number; x: number; y: number; z: number; t: number } | null = null;
    for (const en of this.enemies.list) {
      if (!en.alive || en.spawning > 0) continue;
      const b = en.body, cy = b.y + b.h / 2;
      const vx = b.x - e.x, vy = cy - e.y, vz = b.z - e.z;
      const t = vx * d.x + vy * d.y + vz * d.z;
      if (t < 0 || t > limit) continue;
      const r = b.hw + 0.35;
      if (vx * vx + vy * vy + vz * vz - t * t > r * r) continue;
      if (!pick || t < pick.t) pick = { id: en.id, x: b.x, y: cy, z: b.z, t };
    }
    let mark: KairosMark;
    if (pick) mark = { kind: 'projection', x: pick.x, y: pick.y, z: pick.z, actor: pick.id };
    else if (hit) mark = { kind: 'block', x: hit.x + 0.5, y: hit.y + 0.5, z: hit.z + 0.5 };
    else mark = { kind: 'block', x: e.x + d.x * KAIROS_REACH, y: e.y + d.y * KAIROS_REACH, z: e.z + d.z * KAIROS_REACH };
    const r = this.kairos.mark(mark);
    if (r === 'added') sfxKairos.mark();
  }

  /** Where a mark is now: a projection mark follows its projection (it stood still while time was stopped). */
  private kairosPoint(m: KairosMark): { x: number; y: number; z: number } {
    const en = m.actor !== undefined ? this.enemies.get(m.actor) : undefined;
    return en ? { x: en.body.x, y: en.body.y + en.body.h / 2, z: en.body.z } : m;
  }

  /** Ends the stop and releases one enlarged piercing intention per mark. */
  private releaseKairos() {
    const marks = this.kairos.end();
    document.body.classList.remove('kairos-stop');
    const p = this.player, fwd = p.forward;
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const from = p.eye.clone().addScaledVector(right, 0.18).add(new THREE.Vector3(0, -0.12, 0)).addScaledVector(fwd, 0.3);
    for (const m of marks) {
      const spec = intentFromStats(this.stats.all, this.polarity);
      spec.pierce += 1;
      if (m.kind === 'projection') { spec.homingTarget = 'projection'; spec.homing = Math.max(spec.homing, KAIROS_HOMING); }
      const ev = this.bus.emit('fire', { intent: spec });
      if (ev.cancelled) continue;
      const to = this.kairosPoint(m);
      const dir = new THREE.Vector3(to.x - from.x, to.y - from.y, to.z - from.z);
      const shot = { ...ev.intent, damage: ev.intent.damage * 2, mining: ev.intent.mining * 2, radius: ev.intent.radius * 2, volley: 1, leadVolleyShare: undefined, formation: undefined };
      if (dir.lengthSq() < 1e-6) dir.copy(fwd);
      this.intents.fire(shot, from, dir.normalize(), new THREE.Vector3());
    }
    this.inventory.memoryFor('kairos').charge = 0;
    if (marks.length) this.hands.fire();
    sfxKairos.release();
    this.inventory.say('kairos', 'released');
  }

  /** Ends a stop that cannot go on (a death, a room change, a screen): the intentions are not fired and the charge stays. */
  private cancelKairos() {
    if (!this.kairos.stopped) return;
    this.kairos.end();
    document.body.classList.remove('kairos-stop');
  }

  /** The Kairos HUD: the charge pips while the practice is held, the marks while time is stopped. */
  private kairosHud() {
    const marks: { x: number; y: number; n: number; on: boolean }[] = [];
    if (this.kairos.stopped) {
      const r = this.renderer.domElement.getBoundingClientRect();
      this.kairos.marks.forEach((m, i) => {
        const v = new THREE.Vector3(m.x, m.y, m.z).project(this.camera);
        const on = v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1;
        marks.push({ x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height, n: i + 1, on });
      });
    }
    this.hud.kairos({ held: this.inventory.has('kairos'), charge: this.kairosCharge(), max: KAIROS_CHARGES, stopped: this.kairos.stopped, marks });
    this.hud.cameraLed(cameraLedState(this.photoRule()));
  }

  private lifeHelixActive() {
    return this.inventory?.synergiesActive?.some(s => s.id === 'doublehelix') ?? false;
  }

  private spectralBoundary(x: number, y: number, z: number): boolean {
    const world = this.egoWorld ?? this.world;
    return y < 0 || y >= world.sy || ((this.below || !!this.egoWorld) && !world.inside(x, y, z));
  }

  private spectralPass(x: number, y: number, z: number): boolean {
    const world = this.egoWorld ?? this.world;
    if (this.spectralBoundary(x, y, z) || !(world.inside(x, y, z) || world.breakable?.(x, y, z)) || (!this.egoWorld && this.below && this.doors.solidAt(x, y, z))) return false;
    const id = world.get(x, y, z);
    return id !== AIR && Number.isFinite(mat(id).hp) &&
      id !== MAT.frame && id !== MAT.goldframe && id !== MAT.bossframe && id !== MAT.pedestal;
  }

  private castingStats() {
    const stats = this.stats.all;
    if (!this.inventory?.synergiesActive?.some(s => s.id === HEARTH)) return stats;
    const b = this.player.body;
    const head = b.y + b.h;
    const inFire = [b.y - 0.05, b.y + 0.1, b.y + b.h / 2, head - 0.05]
      .some(y => this.elementAt(b.x, y, b.z)?.key === 'fire');
    return hearthCastingStats(stats, true, inFire);
  }

  private *aimBoxes(): Generator<AimBox> {
    if (this.egoWorld) {
      if (this.polarity === 'negative') for (const e of this.egoEnemies?.list ?? [])
        if (e.alive && e.spawning <= 0 && !e.hidden && e.faction === 'projection') yield e.body;
      const ego = this.egoEncounter?.contact;
      if (ego) yield { x: ego.x, y: ego.y - 1.3, z: ego.z, hw: 1.8, h: 4.6 };
      return;
    }
    yield* this.router.targets(this.polarity);
    for (const e of this.enemies.list) {
      if (!e.alive || e.spawning > 0 || e.hidden || e.tags.has('shut') || !this.meets(e, this.polarity)) continue;
      if (this.polarity === 'negative' && e.faction !== 'projection') continue;
      yield e.body;
    }
  }

  private aimPick(): AimPick | null {
    if (this.input.device === 'keyboard') return null;
    const eye = this.player.eye;
    const solid = this.egoWorld ? (x: number, y: number, z: number) => this.egoWorld!.solid(x, y, z) : (x: number, y: number, z: number) => this.solid(x, y, z);
    return pickAim(eye, this.player.forward, this.aimBoxes(), to => {
      const dx = to.x - eye.x, dy = to.y - eye.y, dz = to.z - eye.z;
      return !raycastVoxels(solid, eye.x, eye.y, eye.z, dx, dy, dz, Math.hypot(dx, dy, dz));
    });
  }

  private easeAim(dt: number) {
    const inp = this.input, turn = Math.hypot(inp.lookDX, inp.lookDY) * inp.sensitivity;
    if (inp.device === 'keyboard' || turn === 0 || dt <= 0) return;
    const ease = lookEase(this.aimPick(), turn / dt);
    inp.lookDX *= ease; inp.lookDY *= ease;
  }

  private castDirection(): THREE.Vector3 {
    const { x, y, z } = assistedDirection(this.player.eye, this.player.forward, this.aimPick());
    return new THREE.Vector3(x, y, z);
  }

  private fire() {
    const p = this.player;
    if (!this.input.held('cast') || p.fireCooldown > 0 || this.hands.holding || p.muteT > 0) return;
    const cast = this.castingStats();
    const ev = this.bus.emit('fire', { intent: intentFromStats(cast, this.polarity) });
    if (ev.cancelled) return;
    p.fireCooldown = 1 / cast.fireRate;
    const dir = this.castDirection();
    const side = this.castHand();
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    const from = castOrigin(p.eye, right, side, dir);
    const inherit = new THREE.Vector3(p.body.vx, 0, p.body.vz);
    if (this.patience?.consume(this.inventory?.has('kaizen') ?? false)) {
      const burst = patienceBurst(ev.intent, cast.fireRate);
      const rng = this.rng.fork('patience', this.simFrame);
      const up = new THREE.Vector3(0, 1, 0);
      for (let k = 0; k < burst.total; k++) {
        const aim = k === 0 ? dir : dir.clone().applyAxisAngle(up, rng.range(-0.09, 0.09)).applyAxisAngle(right, rng.range(-0.035, 0.035));
        this.intents.fire({ ...burst.spec, tags: new Set(burst.spec.tags) }, from, aim, inherit);
      }
    } else {
      this.intents.fire(ev.intent, from, dir, inherit);
    }
    if (this.lifeHelixActive()) this.intents.fireLifeHelix(ev.intent, castOrigin(p.eye, right, 0, dir), dir, inherit, p.fireCooldown, p.eye);
    fireCompanion(this.inventory?.companion, this.intents, ev.intent, p.eye, dir, right, this.escortOrigin());
    this.enemies.mirror(p.body.x, p.body.z, 16, dir.x, dir.y, dir.z);
    this.hands.fire(side);
    if (this.stats.all.twinCast >= 1) p.castSide = nextCastSide(side);
    sfx.shoot(this.polarity);
  }

  /** The hand that casts now: with `twinCast` the hands take turns; otherwise the right hand always casts. */
  private castHand(): 1 | -1 {
    return this.stats.all.twinCast >= 1 ? this.player.castSide : 1;
  }

  /** Underground indices stay unchanged; exterior coordinates cannot alias them or each other. */
  private stationKey(x: number, y: number, z: number): number {
    return this.world.damageKey?.(x, y, z) ?? this.world.idx(x, y, z);
  }

  /** Both solid halves address one bulb, one cooldown and one saved record at the hearth. */
  private labAnchorX(x: number, y: number, z: number) {
    return this.labs.has(this.stationKey(x, y, z)) ? x : x - 1;
  }

  private labAt(x: number, y: number, z: number) {
    return this.labs.get(this.stationKey(this.labAnchorX(x, y, z), y, z));
  }

  /** Right click on the alembic: the top of the hand goes into its bulb (game/alembic.ts). */
  private feedLab(x: number, y: number, z: number) {
    const a = this.labAt(x, y, z);
    const p = this.player;
    if (!a) { sfx.denied(); return; }
    const top = p.active!;
    if (isFlask(top)) {
      sfx.denied(); this.hud.toast('lab.refused');
      devlog.line(`alembic ${cell(x, y, z)}: feed ${carriedName(top)} -> refused`);
      return;
    }
    const r = labFeed(a, top);
    devlog.line(`alembic ${cell(x, y, z)}: feed ${carriedName(top)} -> ${r}`);
    if (r !== 'fed') {
      sfx.denied();
      this.hud.toast(r === 'cold' ? 'lab.cold' : 'lab.full');
      return;
    }
    p.takeActive();
    this.hands.placed();
    sfx.place();
    this.hud.toast('lab.fed', { n: a.bulb.length, total: BULB });
  }

  /** Right click on the kitchen: the part on top of the hand is cooked into a meal (game/kitchen.ts). */
  private cookAt(x: number, y: number, z: number) {
    const k = this.kitchens.get(this.stationKey(x, y, z));
    const p = this.player, top = p.active;
    if (!k || top === undefined) { sfx.denied(); return; }
    if (typeof top === 'number' || isFlask(top)) {
      sfx.denied(); this.hud.toast('kitchen.refused');
      devlog.line(`kitchen ${cell(x, y, z)}: cook ${carriedName(top)} -> refused`);
      return;
    }
    if (!kitchenCook(k)) {
      sfx.denied(); this.hud.toast('kitchen.out');
      devlog.line(`kitchen ${cell(x, y, z)}: cook ${carriedName(top)} -> out`);
      return;
    }
    devlog.line(`kitchen ${cell(x, y, z)}: cook ${carriedName(top)} -> cooked (${COOKS - k.cooks}/${COOKS} used)`);
    p.takeActive();   // the part leaves the hand first, so the meal always has its place
    const meal: Flask = { potion: mealOf(top.kind) };
    p.gain(meal);
    this.bus.emit('cook', { meal: meal.potion, part: top.kind });
    this.hands.placed();
    // the crafted meal is held up in both hands, as a monster's drop is when taken (hands.holdUp), with its name in the toast
    if (this.pickupPreview !== false) this.hands.holdUp(flaskDef(meal));
    this.particles.burst(x + 0.5, y + 1, z + 0.5, pal('light.gold'), 16, 2, 0.06);
    sfx.pickup();
    this.hud.toastDrinkHint('kitchen.cooked', { name: flaskName(meal), left: COOKS - k.cooks, total: COOKS });
  }

  /** An intention on the alembic: a brew, a polarity hint, or nothing (game/alembic.ts). */
  private hitLab(x: number, y: number, z: number, polarity: Polarity) {
    // Canonicalise both hits: the event belongs to the hearth and the finished flask to its stand.
    x = this.labAnchorX(x, y, z);
    const a = this.labs.get(this.stationKey(x, y, z));
    if (!a) return;
    const wantsBrew=!isCold(a) && a.cool<=0 && a.bulb.length>0 && brewPolarity(a.bulb)===polarity;
    const output=wantsBrew?alembicOutput(x,y,z,this.player.body,{
      solid:(px,py,pz)=>this.solid(px,py,pz),
      element:(px,py,pz)=>this.elementAt(px+.5,py+.01,pz+.5)!==null,
    }):null;
    if (wantsBrew && !output) {
      a.cool=LAB_HIT_GAP;
      sfx.denied();
      this.hud.toast('lab.blockedOutput');
      return;
    }
    const { result: r, flask } = labBrew(a, polarity, this.bus, x, y, z);
    devlog.line(`alembic ${cell(x, y, z)}: intention ${polarity} -> ${r}${flask ? ` (${flask.potion}${flask.echo ? ` ${flask.echo}` : ''})` : ''}`);
    if (r === 'brew' && flask && output) {
      this.particles.burst(x + 0.5, y + 1, z + 0.5, pal('light.gold'), 30, 3, 0.07);
      sfx3.reveal();
      const pickup=this.pickups.add('flask',output.x,output.y,output.z,this.room,null,PART_DROP_DELAY,flask);
      this.pickups.launch(pickup,output.vx,2.1,output.vz);
      if (a.unlimited) this.hud.toastDrinkHint('lab.brewedUnlimited', { name: flaskName(flask) });
      else this.hud.toastDrinkHint('lab.brewed', { name: flaskName(flask), left: BREWS - a.brews, total: BREWS });
    } else if (r === 'needs-positive' || r === 'needs-negative') {
      sfx.denied();
      this.hud.toast(r === 'needs-positive' ? 'lab.needsPositive' : 'lab.needsNegative');
    } else if (r === 'cold') this.hud.toast('lab.cold');
  }

  /**
   * Drink: the top of the hand, when it is a flask, is drunk at once and its potion heals (content/potions.ts). A potion's
   * own action is read first, before the flask leaves the hand: a refusal keeps the flask in hand, plays the denied
   * sound and shows its toast, and emits no `drink` (issue #398).
   */
  private drink() {
    const top = this.player.active;
    if (!top || !isFlask(top)) { sfx.denied(); return; }
    if (POTIONS[top.potion].rebirth) { this.askRebirth(); return; }
    const def = POTIONS[top.potion];
    if (def.action) {
      const out = def.action(this);
      if (!out.acted) {
        // an asked outcome (issue #345): its own card is open, and the flask waits in hand for the answer
        // an offer card is open (issue #430): the flask waits in hand, and its answer decides
        if ('asked' in out) return;
        sfx.denied(); this.hud.toast(out.toast); return;
      }
    }
    this.spend(top);
  }

  /** The flask leaves the hand and its drink lands: the heal, the timed effects, the `drink` event, the burst and the line. */
  private spend(top: Flask) {
    const p = this.player, def = POTIONS[top.potion];
    const burden = this.inventory?.has('toxicity');
    const rooms = flaskRooms(top);
    p.takeActive();
    this.hands.placed();
    // the practices this drink reaches (a stack, a heal) raise their notices inside the gather: they
    // are shown with the drink's own line, not overwritten by it (Hud.toastWithNotices)
    const { lines } = practiceNotices.gather(() => {
      if (def.heal && !(burden && def.meal)) this.heal(def.heal, `potion.${top.potion}`);
      this.potions.drink(top);
      this.bus.emit('drink', { potion: top.potion, rooms });
    });
    this.particles.burst(p.body.x, p.body.y + 1.2, p.body.z, pal(def.liquid), 16, 1.2, 0.05);
    sfx.pickup();
    // Apply the drink first. As with other item damage, shields, immunity and death hooks still work.
    if (burden && !p.dead) {
      this.damageActor(p, def.meal ? (def.heal ?? HALF_HEART) : HALF_HEART, 'item', 'toxicity', p.id);
      if (p.dead) return;
      if (def.meal) { this.hud.toastWithNotices('inv.toxicMeal', lines); return; }
    }
    this.hud.toastPotionDrink(top, lines);
  }

  /**
   * The travel seam's ask (issue #430, `PotionHost.askTravel`): a refusal says why and keeps the flask; otherwise the offer
   * card opens, the flask stays in hand, and the answer (resolveTravel) decides.
   */
  askTravel(potion: PotionId, target: TravelTarget): PotionOutcome {
    const why = this.travelBlocked(target);
    if (why) return { acted: false, toast: `potion.${potion}.${why}` as MessageKey };
    this.pendingTravel = { potion, target };
    this.hud.presenceOfferCard(POTIONS[potion].name, undefined, `potion.${potion}.question` as MessageKey, false, undefined,
      { accept: `potion.${potion}.go` as MessageKey, decline: `potion.${potion}.stay` as MessageKey, controls: `potion.${potion}.controls` as MessageKey });
    this.input.modal = true;
    this.input.unlockFor();
    return { acted: false, asked: true };
  }

  /** Why a travel cannot act now (issue #430), or null. Refused: the sandbox, a realm transition, the Ego ending (which never
   *  leads back through the cloud realm: skyGate), the place itself. A fight does not hold the player: the potion takes them out. */
  private travelBlocked(target: TravelTarget): TravelRefusal | null {
    return travelRefusal({
      sandbox: !!this.sandbox,
      transition: this.transitioning || !!this.dimension,
      ego: !!this.egoWorld || this.egoGodsVisual,
      here: this.travelHere(target),
    });
  }

  /** The player already stands in the target's place: a dungeon floor's band, or near the sky's arrival deck (issue #785). */
  private travelHere(target: TravelTarget): boolean {
    if ('sky' in target) {
      if (this.realm !== 'sky') return false;
      const [x, y, z] = this.skyArrival(), b = this.player.body;
      return Math.hypot(b.x - x, b.y - y, b.z - z) <= SKY_ARRIVAL_NEAR;
    }
    return this.below && bandOf(this.player.body.y) === target.floor;
  }


  /**
   * The travel seam (issue #430): takes the player to the target's place through the realm gate. Between the sky and the
   * dungeon the gate's passage swaps the two worlds (passRealm); inside the dungeon it fades and places the player, and
   * the gate holds the fade until the chunks around the new place are meshed.
   */
  private travelTo(target: TravelTarget) {
    if ('sky' in target) {
      // the sky's passage: the gate's fade swaps the worlds (passRealm) and places the player on the arrival deck
      this.gate.start({ to: 'sky', at: this.skyArrival(), float: true });
      return;
    }
    if (target.arrival === 'surface') {
      const [x, y, z] = SURFACE_ARRIVAL;
      this.gate.start({ to: 'dungeon', at: [x, y, z], float: false });
      return;
    }
    const floor = this.floors.get(target.floor);
    if (!floor) return;
    const [x, y, z] = floor.spawn;
    this.gate.start({ to: 'dungeon', at: [Math.floor(x), Math.floor(y), Math.floor(z)], float: false });
  }

  /** The sky's first floor, the arrival deck (storey 0, `ARRIVAL` in src/sky/floors/tree.ts): the cell the Skyward Draught
   *  takes the player to (issue #785). Unlike the gate's own arrival (skyBounds().deck), it never moves to the last route the
   *  player reached once cloud wins exist: the first floor is always the deck. */
  private skyArrival(): SkyCell {
    const d = this.skyRealm().plans.tree.deck;
    return [Math.floor(d.x), Math.floor(d.y), Math.floor(d.z)];
  }

  /** The answer to a travel potion's card: yes spends the flask and takes the player there; no keeps everything. */
  private resolveTravel(accept: boolean) {
    const pending = this.pendingTravel;
    this.pendingTravel = null;
    this.hud.closePresenceOffer();
    this.input.modal = false;
    this.input.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm', 'back');
    this.input.resume();
    if (!pending) return;
    const top = this.player.active;
    if (!accept) { sfx.denied(); return; }
    if (!top || !isFlask(top) || top.potion !== pending.potion) return;
    const why = this.travelBlocked(pending.target);
    if (why) { sfx.denied(); this.hud.toast(`potion.${pending.potion}.${why}` as MessageKey); return; }
    this.spend(top);
    if (this.player.dead) return;
    this.travelTo(pending.target);
  }

  private potionsEnded(ended: readonly Flask[]) {
    for (const f of ended) this.hud.toast('potion.ended', { name: flaskName(f) });
  }

  /** A lower effective capacity releases the newest carried items, irrespective of active slot.
   * Uses ordinary world drops, preserving the block's charge or the carried part/flask object. */
  private releaseHandOverflow() {
    const p = this.player, b = p.body;
    p.releaseOverflow(this.stats.get('carry'), (item, charge) => {
      const x = b.x, y = b.y + 0.6, z = b.z;
      if (typeof item !== 'number') {
        this.pickups.add(isFlask(item) ? 'flask' : 'part', x, y, z, this.room, null, PART_DROP_DELAY, item);
        return true;
      }
      // Do not recycle an existing loose cube to make room: retry on a subsequent frame instead.
      if (this.debris.count >= this.debris.max) return false;
      const cube = this.debris.spawn(item, x, y, z);
      if (charge) {
        const { level, polarity } = unpackCharge(charge);
        this.debris.setRapportCharge(cube, level, polarity);
      }
      this.debris.cooldown[cube] = 0.6;
      return true;
    });
  }

  /** Right click: place the top block on the face you look at; with nowhere to place it, throw it. */
  /**
   * The right button (the `place` action; on touch also the use button in its hook state): placement, or the hook of
   * Tender la mano (#1076, LEND-A-HAND.md). The rule is one function, `rightButtonVerb` (src/input/context-button.ts): an
   * attached rope always receives its button; otherwise a block in the placement zone places as before. A press
   * that was the hook's keeps the hook until its release (swing, or a tap's cut), whatever the hand does meanwhile.
   */
  private rightButton() {
    const p = this.player, g = p.grapple, inp = this.input;
    if (this.stats.get('grapple') < 1) {
      if (g.rope || g.held || g.miss) g.cut();
      this.hookPress = false;
      this.tryPlace();
      return;
    }
    if (this.hookPress && !inp.hookHeld()) {
      this.hookPress = false;
      if (g.release(this.time) === 'cut') sfx.select();
    }
    // the tap on the world (touch) always places: the hook on touch is the use button (TOUCH.md §1.1)
    if (inp.hit('place') && inp.hitBy('place') === 'touch') { this.tryPlace(); return; }
    if (!inp.hookHit()) return;
    const verb = inp.hookTouch.hit ? 'hook' : rightButtonVerb({ hook: true, roped: !!g.rope, holding: p.hand.length > 0, placeZone: this.inPlaceZone() });
    if (verb === 'place') { this.tryPlace(); return; }
    if (p.ropeReleasedByMove) return; // a jump/dash wins over firing a hook on the same frame
    this.hookPress = true;
    const result = g.press(this.time, () => this.fireHook());
    if (result === 'fired') sfx.place();
    else if (result === 'missed' && g.miss) sfx2.swish();
  }

  /** Casts from the eye, with a visual-only preview if nothing is in range. */
  private fireHook() {
    const p = this.player, e = this.camera.position, d = p.forward, b = p.body;
    const solid = (x: number, y: number, z: number) => this.solid(x, y, z);
    const rope = castHook(solid, (x, y, z) => this.world.get(x, y, z), e.x, e.y, e.z, d.x, d.y, d.z,
      { x: b.x, y: b.y + TIE_Y, z: b.z });
    if (!rope) p.grapple.miss = hookMiss(solid, e, d, this.time);
    return rope;
  }

  /** The rope ends when its anchor block is broken or changed (#1076): checked before the body moves on it. */
  private checkRope() {
    const g = this.player.grapple;
    if (g.rope && !ropeHolds(g.rope, (x, y, z) => this.solid(x, y, z), (x, y, z) => this.world.get(x, y, z))) { g.cut(); sfx2.ropeSnap(); }
  }

  /** The aim meets a block within the placing reach: the placement zone of the right button's rule (rightButtonVerb). */
  inPlaceZone(): boolean {
    const p = this.player, e = this.camera.position, d = p.forward;
    return !!raycastVoxels((x, y, z) => this.solid(x, y, z), e.x, e.y, e.z, d.x, d.y, d.z, this.stats.get('reach'));
  }

  /** A block the hook could bite lies along the aim within HOOK_RANGE (the touch use button shows the hook then). */
  hookTarget(): boolean {
    const p = this.player, e = this.camera.position, d = p.forward;
    const hit = raycastVoxels((x, y, z) => this.solid(x, y, z), e.x, e.y, e.z, d.x, d.y, d.z, HOOK_RANGE);
    return !!hit && hit.t > 0;
  }

  /** Where the rope leaves the body on screen: the right hand, a little ahead of and below the eye. */
  private ropeHand() {
    const p = this.player, e = this.camera.position, f = p.forward;
    const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    return { x: e.x + rx * 0.3 + f.x * 0.35, y: e.y - 0.3 + f.y * 0.35, z: e.z + rz * 0.3 + f.z * 0.35 };
  }

  private autoStep(x: number, y: number, z: number): boolean {
    const id = (this.egoWorld ?? this.world).get(x, y, z);
    if (id === AIR || mat(id).model || this.elementAt(x + 0.5, y + 1.1, z + 0.5)?.harm) return false;
    if (this.stats.get('crush') > 0) return !Number.isFinite(mat(id).hp);
    return !(this.player.starT > 0 && this.looseBlock(x, y, z));
  }

  private tryPlace() {
    const p = this.player;
    if (!this.input.hit('place')) return;
    if (!p.hand.length) { sfx.denied(); return; }
    // a touch tap places on the block under the finger; a tap that finds nothing is refused, never thrown
    const tap = this.input.hitBy('place') === 'touch' ? this.input.touchTap : null;
    const e = this.camera.position, d = tap ? this.tapDirection(tap) : p.forward;
    const hit = raycastVoxels((x, y, z) => this.solid(x, y, z), e.x, e.y, e.z, d.x, d.y, d.z, this.stats.get('reach'));
    if (hit && this.world.get(hit.x, hit.y, hit.z) === MAT.alembic) { this.feedLab(hit.x, hit.y, hit.z); return; }
    if (hit && this.world.get(hit.x, hit.y, hit.z) === MAT.kitchen) {
      if (this.residentBefore(e, d, hit.t)) sfx.denied();
      else this.cookAt(hit.x, hit.y, hit.z);
      return;
    }
    const x = hit ? hit.x + hit.nx : 0, y = hit ? hit.y + hit.ny : 0, z = hit ? hit.z + hit.nz : 0;
    // a cell the world stores: inside its array, or outside it where the world can dig (the Outer Void's formula ground)
    const stores = this.world.inside(x, y, z) || !!this.world.breakable?.(x, y, z);
    const ok = hit && (hit.nx || hit.ny || hit.nz) && stores && !this.solid(x, y, z)
      && !(this.below && this.doors.inDoorway(x, y, z));
    // a face in reach whose cell cannot take a block (a doorway, the world's edge) is refused like a
    // blocked placement, never thrown: only aiming at nothing throws the block
    if (!ok) { if (tap || hit) sfx.denied(); else this.throwTop(); return; }
    // a cell another body stands in is refused like a doorway: the block would bury it (issue #301)
    if (cellTaken(this.egoEnemies?.list??[...this.actors.all()].filter(a => a.kind !== 'player'), x, y, z)) { sfx.denied(); return; }
    const back = p.forward.negate();
    const shift = placementShift((xx, yy, zz) => this.solid(xx, yy, zz), (xx, yy, zz) => !this.elementAt(xx, yy + 0.1, zz)?.harm,
      p.body, x, y, z, back, typeof p.active === 'number' && !this.worm?.rider);
    if (!shift) { sfx.denied(); return; }
    const top = p.active!;
    if (typeof top !== 'number') {
      this.pickups.add(isFlask(top) ? 'flask' : 'part', x + 0.5, y, z + 0.5, this.room, null, PART_DROP_DELAY, top);
      p.shift(shift.x, shift.y, shift.z, shift.eased);
      p.takeActive();
      this.hands.placed();
      sfx.place();
      return;
    }
    // a pickup lying in the cell moves out first; with nowhere for it to go the block is refused like a blocked placement (issue #615)
    const clear = this.planPickupClear(x, y, z);
    if (!clear) { sfx.denied(); return; }
    const ev = this.bus.emit('blockPlace', { x, y, z, material: p.top });
    if (ev.cancelled) return;
    this.pickups.applyClear(clear);
    // the sky marks the player's block Placed only while it is being set (law 3.2, SKY.md §3.4)
    const sky = this.realm === 'sky' ? this.world as SkyWorldApi : null;
    if (sky) sky.placing = true;
    try {
      if(this.egoWorld){
        if(!isPlaceable(ev.material)||!this.egoWorld.set(x,y,z,ev.material))return;
      }else this.world.set(x,y,z,ev.material);
    } finally { if (sky) sky.placing = false; }
    this.debris.clearCell(x, y, z);
    p.shift(shift.x, shift.y, shift.z, shift.eased);
    p.takeActive();
    this.bus.emit('drop', { material: top, how: 'place' });
    this.bus.emit('blockPlaced', { afterPact: this.keeper?.pact === true });
    this.hands.placed();
    sfx.place();
  }

  /** The ray through a tapped pixel, as the camera sees it. */
  private tapDirection(tap: { x: number; y: number }) {
    const ndc = new THREE.Vector3(tap.x / innerWidth * 2 - 1, 1 - tap.y / innerHeight * 2, 0.5).unproject(this.camera);
    return ndc.sub(this.camera.position).normalize();
  }

  /** Throws the top block of your hand (Q, or right click with nowhere to place). */
  private throwTop() {
    const p = this.player;
    if (!p.hand.length) { sfx.denied(); return; }
    const e = p.eye.addScaledVector(p.forward, 0.7), dir = p.forward;
    if (this.solid(Math.floor(e.x), Math.floor(e.y), Math.floor(e.z))) { sfx.denied(); return; }
    const top = p.active!;
    if (typeof top !== 'number') {
      const part = this.pickups.add(isFlask(top) ? 'flask' : 'part', e.x, e.y, e.z, this.room, null, PART_DROP_DELAY, top);
      const speed = 9 * this.stats.get('throw');
      this.pickups.launch(part, dir.x * speed + p.body.vx, dir.y * speed + 2, dir.z * speed + p.body.vz);
      p.takeActive();
      this.hands.placed();
      sfx.kick();
      return;
    }
    const m = p.top;
    const cube = this.debris.spawn(m, e.x, e.y, e.z);
    const ev = this.bus.emit('throw', { cube, material: m, speed: 9 * this.stats.get('throw'), lift: 2, tags: new Set(), polarity: this.polarity });
    if (ev.cancelled) { this.debris.remove(cube); return; }
    this.debris.launch(cube, dir.x * ev.speed + p.body.vx, dir.y * ev.speed + ev.lift, dir.z * ev.speed + p.body.vz);
    this.debris.thrown[cube] = 1;
    this.debris.handThrown[cube] = 1;
    const charge = p.chargeAt(p.activeIndex);
    if (charge) {
      const { level, polarity } = unpackCharge(charge);
      this.debris.setRapportCharge(cube, level, polarity);
      this.debris.armRapport(cube);
    }
    this.debris.tags[cube] = ev.tags.size ? ev.tags : null;
    this.debris.cooldown[cube] = 0.6;
    p.takeActive();
    this.bus.emit('drop', { material: m, how: 'throw' });
    this.hands.placed();
    sfx.kick();
  }

  /**
   * Walking into solid blocks wears them down (the `crush` stat is the block damage per second of
   * contact; armor still counts). Every block around you that you press against takes it, at feet,
   * waist and head height, never the ones below. Each tick `touchBlock` can still veto or add.
   */
  private touchBlocks(dt: number) {
    const p = this.player, b = p.body;
    const crush = this.stats.get('crush');
    // a phased body is inside blocks it passes through: it does not wear them down by pressing (Lucid Dream)
    if ((crush <= 0 && p.starT <= 0) || this.phasing || Math.hypot(p.wishX, p.wishZ) < 0.1) { this.contactT = 0; return; }
    this.contactT += dt;
    if (this.contactT < CONTACT_TICK) return;
    this.contactT -= CONTACT_TICK;
    const reach = b.hw + 0.12, sx = Math.sign(p.wishX), sz = Math.sign(p.wishZ);
    const spots: [number, number][] = [[b.x + p.wishX * reach, b.z + p.wishZ * reach]];
    if (sx) spots.push([b.x + sx * reach, b.z]);
    if (sz) spots.push([b.x, b.z + sz * reach]);
    const seen = new Set<number>();
    for (const [fx, fz] of spots) for (const oy of [0.1, 1.0, 1.7]) {
      const x = Math.floor(fx), y = Math.floor(b.y + oy), z = Math.floor(fz);
      const id = this.world.get(x, y, z);
      if (id === AIR) continue;
      const k = this.world.idx(x, y, z);
      if (seen.has(k)) continue;
      seen.add(k);
      // Do not emit a crushing contact for a firm block unless a practice actually wears it.
      // The star's rule (#183) gives way to the touch practice: when crush is held, the practice alone decides.
      const starBreak = p.starT > 0 && crush <= 0 && this.looseBlock(x, y, z);
      if (!starBreak && crush <= 0) continue;
      const ev = this.bus.emit('touchBlock', { x, y, z, material: id, crush: true });
      if (ev.cancelled || !ev.crush) continue;
      const dx = x - Math.floor(b.x), dz = z - Math.floor(b.z);
      const face = Math.abs(dx) + Math.abs(dz) === 1 ? { x: dx === 0 ? 0 : -dx, y: 0, z: dz === 0 ? 0 : -dz } : undefined;
      if (!this.damageBlock(x, y, z, starBreak ? 1e6 : crush * CONTACT_TICK, 'crush', 'contact', true, face)) {
        if (this.breakFx++ < BREAK_FX_PER_FRAME) this.noteBreakFx(this.particles.burst(x + 0.5, y + 0.5, z + 0.5, mat(id).colors[0], 3, 1.5, 0.06));
        if (this.breakSfx++ < BREAK_SFX_PER_FRAME) sfx.hit(Math.min(3, isFinite(mat(id).tier) ? mat(id).tier : 3));
      }
    }
  }

  /**
   * The player's head hit a ceiling at `speed` blocks/s: `headBump` decides, per block above, whether
   * it breaks (it starts as "tier ≤ the headbutt stat"). Breaking keeps a little of the jump, so
   * you pop up into the gap. Returns the upward speed to keep (0 = stop).
   */
  private headBump(speed: number): number {
    const b = this.player.body, hb = this.stats.get('headbutt');
    const y = Math.floor(b.y + b.h + 0.01);
    let broke = false;
    for (let z = Math.floor(b.z - b.hw + 1e-3); z <= Math.floor(b.z + b.hw - 1e-3); z++)
      for (let x = Math.floor(b.x - b.hw + 1e-3); x <= Math.floor(b.x + b.hw - 1e-3); x++) {
        const id = this.world.get(x, y, z);
        if (id === AIR) continue;
        const m = mat(id);
        const legacyBreak = m.tier <= hb || (this.player.starT > 0 && this.looseBlock(x, y, z));
        const ev = this.bus.emit('headBump', { x, y, z, material: id, speed, breaks: legacyBreak });
        if (ev.cancelled) continue;
        const mining = ev.breaks ? 1e6 : legacyBreak ? 0 : headImpactMining(this.inventory?.has('lionsmane') ?? false, m);
        if (mining > 0 && this.damageBlock(x, y, z, mining, 'crush', 'head', true, { x: 0, y: -1, z: 0 })) broke = true;
      }
    if (!broke) return 0;
    this.hud.shake(0.12);
    sfx.headbutt();
    return speed * 0.45;
  }

  /**
   * The sides of the player's body that touch bedrock now (ACHIEVEMENTS "The Unbreakable Floor"): above the head, below
   * the feet, and the four walls. Each side emits `bedrockTouch` once, when it starts to touch. Checked every frame, so it
   * sees a wall or a ceiling as well as a floor, unlike `touchBlock` (a wall in the way of a walk) and `headBump`.
   */
  private bedrockTouches() {
    // once the achievement is in the save it cannot count again: the per-frame check stops (no cost once earned)
    if (this.keeper?.unlocked('bedrock.touch')) return;
    const b = this.player.body, hw = b.hw, bedrock = MAT.bedrock;
    const x0 = Math.floor(b.x - hw + 1e-3), x1 = Math.floor(b.x + hw - 1e-3);
    const z0 = Math.floor(b.z - hw + 1e-3), z1 = Math.floor(b.z + hw - 1e-3);
    const y0 = Math.floor(b.y + 1e-3), y1 = Math.floor(b.y + b.h - 1e-3);
    const is = (x: number, y: number, z: number) => this.world.get(x, y, z) === bedrock;
    const touching = new Set<string>();
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      if (is(x, Math.floor(b.y - 0.02), z)) touching.add('below');
      if (is(x, Math.floor(b.y + b.h + 0.02), z)) touching.add('above');
    }
    const west = Math.floor(b.x - hw - 0.02), east = Math.floor(b.x + hw + 0.02);
    const north = Math.floor(b.z - hw - 0.02), south = Math.floor(b.z + hw + 0.02);
    for (let y = y0; y <= y1; y++) {
      for (let z = z0; z <= z1; z++) {
        if (is(west, y, z)) touching.add('west');
        if (is(east, y, z)) touching.add('east');
      }
      for (let x = x0; x <= x1; x++) {
        if (is(x, y, north)) touching.add('north');
        if (is(x, y, south)) touching.add('south');
      }
    }
    for (const side of touching) if (!this.bedrockSides.has(side)) this.bus.emit('bedrockTouch', { side });
    this.bedrockSides = touching;
  }

  // ───────────────────────── dungeon ─────────────────────────

  private rootsDoorHeld(d: Door): boolean {
    return this.startInputs?.rootsOnboarding === true && !this.rootsLapUnlocked && rootsGateDoor(this.floors.get(FIRST_FLOOR), d);
  }

  private rootsHoleHeld(x: number, y: number, z: number): boolean {
    if (!this.startInputs?.rootsOnboarding || !this.below || this.world !== this.dw || this.bossRooms.get(FIRST_FLOOR)?.open) return false;
    const hole = this.floors.get(FIRST_FLOOR)?.hole;
    return !!hole && y >= hole.yBottom && y <= hole.yTop && holeContains(hole, x, z);
  }

  private requestDoor(d: Door): boolean {
    if (this.rootsDoorHeld(d)) return false;
    // the practices that answer the door (Socratic's lock) raise their notices inside the gather; the
    // door's own line (or none, when the door opens freely) is the one toast it shows
    const { result: ev, lines } = practiceNotices.gather(() => this.bus.emit('doorOpen', { door: d.id, locked: d.locked, needsKey: d.locked }));
    if (ev.cancelled) { this.hud.toastWithNotices(null, lines); return false; }
    if (ev.needsKey && this.potions.lockDiscount() > 0) {
      this.questioned(lines);
    } else if (ev.needsKey) {
      if (this.player.keys <= 0) { this.hud.toastWithNotices('toast.locked', lines); sfx.denied(); return false; }
      this.player.keys--;
      this.hud.toastWithNotices('toast.unlocked', lines);
      sfx2.unlock();
    } else this.hud.toastWithNotices(null, lines);
    if (d.locked) this.doors.unlock(d);
    // doors of open rooms rise on their own: only the ones near you are heard
    const b = this.player.body;
    if (Math.hypot(d.cx - b.x, d.cz - b.z) < 9 && Math.abs(d.y0 - b.y) < 4) sfx2.door();
    return true;
  }

  /** A blast that reaches a door blows it apart for good (`doorBreak`): Isaac's bombed doors. */
  private blastDoors(x: number, y: number, z: number, r: number, source: string, bedroomOnly = false) {
    for (const d of this.doors.list) {
      if (d.broken || (bedroomOnly && d.rooms[0] !== d.rooms[1])) continue;
      // distance from the blast to the nearest point of the doorway
      const nx = Math.max(d.x0, Math.min(d.x1 + 1, x)), ny = Math.max(d.y0, Math.min(d.y1 + 1, y)), nz = Math.max(d.z0, Math.min(d.z1 + 1, z));
      if (Math.hypot(nx - x, ny - y, nz - z) > r) continue;
      const ev = this.bus.emit('doorBreak', { door: d.id, locked: d.locked, source });
      if (ev.cancelled) continue;
      this.doors.break(d);
      if (this.startInputs?.rootsOnboarding) this.keeper?.recordGateBroken(rootsGateOf(this.floors.get(FIRST_FLOOR), d));
      this.particles.burst(d.cx, d.cy, d.cz, mat(MAT.crate).colors[0], 30, 6, 0.14);
      this.particles.burst(d.cx, d.cy, d.cz, pal('ink.ash'), 16, 3, 0.2);
      sfx.break(2);
    }
  }

  /**
   * A loose thing the touch pushes instead of taking. A red heart at full health is pushed, not taken (issue #473): it
   * stays unconsumed and slides toward the descent; only on the Roots (floor 0's band), a heart that has fallen below
   * is an ordinary pickup again. A monster part is pushed when the hand has no room for it (issue #867): a player who
   * can carry it takes it as before, and the parts left over are pushed out of the way.
   */
  private pushesLoose(p: Pickup): boolean {
    if (p.type === 'part') return p.carried !== null && this.player.hand.length >= Math.floor(this.stats.get('carry'));
    return p.type === 'heart' && p.heart === 'red' && this.player.hp >= this.maxHp && bandOf(p.y) === FIRST_FLOOR;
  }

  /** Pushes a loose pickup away from the player, along the way the player moves when they are running (as a loose cube's kick). */
  private pushLoose(p: Pickup, b: { x: number; z: number; vx: number; vz: number }) {
    const dx = p.x - b.x, dz = p.z - b.z, horiz = Math.hypot(dx, dz);
    const speed = Math.hypot(b.vx, b.vz);
    let kx = horiz > 0.01 ? dx / horiz : -Math.sin(this.player.yaw), kz = horiz > 0.01 ? dz / horiz : -Math.cos(this.player.yaw);
    if (speed > 0.5) { kx = kx * 0.5 + (b.vx / speed) * 0.5; kz = kz * 0.5 + (b.vz / speed) * 0.5; }
    if (!this.pickups.push(p, kx, kz)) return;
    sfx.kick();
  }

  private pullPickups(dt: number) {
    const reach = this.stats.get('magnet');
    if (reach <= 0) return;
    const b = this.player.body;
    for (const p of this.pickups.list) {
      if (p.taken || p.delay > 0 || p.homing || p.age < POP_IN_PULL) continue;
      if (p.type !== 'key' && p.type !== 'bomb' && p.type !== 'heart') continue;
      // a heart the touch would not take (a red one at full health, a layer or blood with no room) stays where it is (issue #555)
      if (p.type === 'heart' && !this.heartFitsNow(p.heart)) continue;
      const dx = b.x - p.x, dy = b.y + 0.9 - p.y, dz = b.z - p.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > reach || d < 1e-3) continue;
      const step = Math.min(d, MAGNET_SPEED * dt);
      p.x += (dx / d) * step; p.y += (dy / d) * step; p.z += (dz / d) * step;
      p.flying = false; p.vx = 0; p.vy = 0; p.vz = 0;
    }
  }

  private touchPickups() {
    const b = this.player.body;
    for (const p of this.pickups.list) {
      // a pickup the Roots' call carries is absorbed by the call when it arrives
      if (p.taken || p.delay > 0 || p.homing) continue;
      const horiz = Math.hypot(p.x - b.x, p.z - b.z);
      const dy = b.y - p.y;
      if (p.type === 'item') {
        // the item floats over a 1-block pedestal: reachable standing next to it or on top
        const reached = reachesItem(p, b.x, b.y, b.z);
        if (this.journeyNeedsClear && p.outerRewardId === JOURNEY_ANCHOR) {
          if (!reached) this.journeyNeedsClear = false;
        } else if (reached) this.absorbPickup(p);
        continue;
      }
      if (horiz > 0.8 || dy < -1.2 || dy > 1.2) continue;
      if (this.pushesLoose(p)) { this.pushLoose(p, b); continue; }
      if (p.type === 'part' || p.type === 'flask') {
        const carried = p.carried;
        if (carried && p.delay <= 0 && this.player.hand.length < Math.floor(this.stats.get('carry'))) {
          this.pickups.take(p);
          if (this.inventory?.has('serendipity')) this.afterGroundPickup(p);
          this.player.gain(p.carried ?? carried);
          if (this.pickupPreview !== false) this.hands.holdUp(carriedDef(carried));
          if (typeof carried === 'object') {
            if (isFlask(carried)) this.hud.toastDrinkHint('hand.took', { item: this.carriedName(carried) }, carried);
            else this.hud.toast('hand.took', { item: this.carriedName(carried) });
          }
          sfx.pickup();
        }
        continue;
      }
      this.absorbPickup(p);
    }
  }

  private treeMilestonePickup(p: Pickup): boolean {
    if (!this.below || !p.item || p.room !== -1) return false;
    if (p === this.leavesGift || this.branchGifts.includes(p)) return true;
    if (p.item.id !== WALK_SLOW_ITEM || !this.branchesAll) return false;
    const i = TREE_STORIES.findIndex(s => s.key === 'branches');
    const at = walkSlowSpot(this.tree.cx, this.tree.cz, this.tree.base + TREE_STORIES[i].y0 + 2);
    return p.x === at.x + .5 && p.y === at.y + 1 && p.z === at.z + .5;
  }

  /**
   * Takes a practice, key, bomb or heart by the touch rules: the practice is gained, the rest through `collect` and
   * `collectHeart`. False when it was refused (it stays where it is). The touch and the Roots' call both use it.
   */
  private absorbPickup(p: Pickup): boolean {
    if (p.taken) return false;
    if (p.type === 'item') {
      if (!p.item || p.taken) return false;
      const threshold = this.startInputs?.rootsOnboarding === true && !this.rootsPracticeCollected && this.below &&
        rootsThresholdPractice(this.floors.get(FIRST_FLOOR), p.room);
      if (p.item.maxCopies !== undefined && !this.inventory.canGainCopy(p.item)) {
        if (!threshold) return false;
        const candidates = [...this.runItemById.values()].filter(def => !def.harmful && this.inventory.canGainCopy(def)).map(def => def.id);
        const replacement = this.pools.drawAmong(candidates, this.rng.fork('floor', FIRST_FLOOR, 'roots', 'threshold-replacement', p.item.id));
        if (replacement) {
          this.pickups.take(p);
          this.pickups.add('item', p.x, p.y, p.z, p.room, this.runItemById.get(replacement)!);
          this.runSave?.request();
          return false;
        }
        this.rootsPracticeCollected = true;
        this.runSave?.request();
        return false;
      }
      const id = p.item.id;
      const award = authoredOuterPractice(p);
      const journey = award?.source === JOURNEY_ANCHOR && id === JOURNEY_ID;
      if (journey && this.journeyNeedsClear) return false;
      this.pickups.take(p);
      if (journey && this.journeyTaken) return true;
      if (journey) this.journeyTaken = true;
      if (!journey || !this.inventory.has(JOURNEY_ID)) this.give(id);
      if (threshold) {
        this.rootsPracticeCollected = true;
        this.runSave?.request();
      }
      if (id === 'kiai') this.collectSecretGift();
      if (award?.source === 'port:freediving' && id === FREEDIVING_ID) {
        this.player.breath = this.stats.get('breath');
        this.marinePeace = true;
        // Coastal animals normally start neutral: unlike projections, setFaction intentionally
        // ignores neutrals. Turn only live native harbour wildlife, not other creatures.
        for (const e of this.enemies.list) {
          if (e.alive && (e.def === 'harbour-ray' || e.def === 'harbour-shark')) {
            e.faction = 'self'; e.hp = convertedHp(e.maxHp);
          }
        }
      }
      if (this.realm === 'sky' && this.guardianGiftPickups.has(p) && !this.cloudGifts.includes(id)) {
        this.cloudGifts.push(id);
        this.checkpointCloudProgress();
      }
      if (award && this.below) this.bus.emit('outerPracticeCollected', award);
      if (award || this.treeMilestonePickup(p) ||
          (this.below && (this.chests.some(c => c.opened && c.spec.meditation && c.spec.room === p.room) ||
            [...this.bossRooms.values()].some(b => b.room === p.room && b.defeated)))) this.requestMilestone();
      else if (p.outerRewardId) this.runSave?.request();
      return true;
    }
    if (p.type === 'part' || p.type === 'flask') return false;
    if (!(p.type === 'heart' ? this.collectHeart(p.heart) : this.collect(p.type, 1))) return false;
    this.pickups.take(p);
    if (this.inventory?.has('serendipity')) this.afterGroundPickup(p);
    this.particles.burst(p.x, p.y + 0.3, p.z, p.type === 'heart' ? pal(HEART_FX[p.heart]) : PICKUP_FX[p.type], 10, 2, 0.06);
    return true;
  }

  /** Complete one successful floor pickup; the item's hook alone decides whether there is a bonus. */
  private afterGroundPickup(p: Pickup) {
    if (p.type === 'item') return;
    const ev = this.bus.emit('groundPickupCollected', {
      kind: p.type, spent: !!(p.unexpectedSpent || p.carried?.unexpectedSpent), considered: false, duplicate: null,
    });
    if (!ev.considered) return;
    // Mark the original as well as a generated copy: dropping a held part or flask never buys another roll.
    p.unexpectedSpent = true;
    if (p.carried) p.carried = { ...p.carried, unexpectedSpent: true };
    if (!ev.duplicate) return;
    const choices = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
    const offset = choices.find(([dx, dz]) => !this.solid(Math.floor(p.x + dx), Math.floor(p.y), Math.floor(p.z + dz)));
    const x = p.x + (offset?.[0] ?? 0), z = p.z + (offset?.[1] ?? 0);
    const copy = this.pickups.add(p.type, x, p.y + (offset ? 0 : 0.6), z, p.room, null, 0.5, p.carried ? { ...p.carried } : null, p.heart);
    copy.unexpectedSpent = true;
  }

  /**
   * The Roots' call (issue #295, CALL.md), one step: once the run is revealed it opens the Roots' free chests and
   * draws every loose object the Roots laid to the player. Never the Sanctuary's practice: its chest is never opened here.
   */
  private updateCall(dt: number) {
    const call = this.call;
    if (!call || this.transitioning || this.player.dead) return;
    const b = this.player.body;
    const began = call.update(dt, {
      player: b,
      inRoots: bandOf(b.y) === FIRST_FLOOR,
      calm: !this.hud.bannerOpen && !this.hud.screenOpen && !this.hud.tollOpen && !this.hud.sanctuaryOpen,
      canAbsorb: q => {
        const p = q as Pickup;
        if (p.type === 'item') return p.item !== null;
        if (p.type === 'heart') {
          // the hearts already flying count as taken: a second red heart does not set off for health the first will fill
          const flying = (call.inFlight as Pickup[]).filter(q => q.type === 'heart');
          const heal = flying.filter(q => q.heart === 'red').length * 2 * HALF_HEART;
          // a blood heart in flight is a charge that has started: a second one waits for it
          const layers = [...this.player.layers, ...flying.filter(q => isLayer(q.heart)).map(() => ({ kind: 'blue' as const, hp: HEART }))];
          const charging = this.player.blood !== null || flying.some(q => q.heart === 'blood');
          return heartFits(p.heart, this.player.hp + heal, this.maxHp, this.stats.get('maxHearts'), layers, charging);
        }
        return p.type === 'key' || p.type === 'bomb';
      },
      absorb: q => this.absorbPickup(q as Pickup),
      launched: q => this.particles.burst(q.x, q.y + 0.3, q.z, pal('light.gold'), 8, 1.4, 0.05),
    });
    if (began) {
      let opened = 0;
      for (const c of this.chests) {
        const s = c.spec;
        // the free chests of the Roots only: a Sanctuary (meditation) or a guarded chest is never opened by the call
        if (c.opened || !chestAnswersCall(s) || bandOf(s.y) !== FIRST_FLOOR) continue;
        this.openChest(c, 0, undefined, p => call.add(p));
        opened++;
      }
      if (opened || call.pending) { this.hud.toast('roots.call'); spatial.cue('pull', b.x, b.y + 1, b.z); }
    }
    // a faint golden trail behind what flies
    this.callTrailT -= dt;
    if (this.callTrailT <= 0) {
      this.callTrailT = 0.05;
      for (const p of call.inFlight) this.particles.burst(p.x, p.y + 0.3, p.z, pal('light.gold'), 1, 0.3, 0.04);
    }
  }

  /** Walking up to a closed chest opens it, spending its keys (some cost none). A guarded chest is not
   *  opened here: its Boundary opens the Sanctuary first (see touchGuards). */
  private touchChests() {
    const b = this.player.body;
    for (const c of this.chests) {
      if (c.opened || c.spec.guard) continue;
      const s = c.spec, dist = Math.hypot(b.x - (s.x + 0.5), b.z - (s.z + 0.5));
      if (dist > 3) c.refused = false;
      if (c.refused || dist > 1.5 || b.y < s.y - 1.2 || b.y > s.y + 2.2) continue;
      // A proximity check must not spend keys through a landmark's wall.
      if (s.outerId && !this.visibleOuterChest(s, b.x, b.y + this.player.eyeHeight, b.z)) continue;
      this.useChest(c);
    }
  }

  /** A positive intention that stops at a closed chest opens it as walking up to it and touching it does (issue #1087):
   *  the same keys, toast and opening, once (useChest). A guarded chest is not opened by a hit: its Boundary comes first.
   *  The hit reached the chest through no wall: the intention's voxel ray stops at the first solid block, and a chest is one. */
  private intentOpensChest(x: number, y: number, z: number, flight?: object) {
    if (!this.below) return;
    const c = this.chests.find(q => !q.opened && !q.spec.guard && q.spec.x === x && q.spec.y === y && q.spec.z === z);
    // a refused keyed chest waits for the player to move away (touchChests clears refused), as touching does: a hit
    // toasts once per approach. A Sanctuary chest reopens on every positive hit, even after a refusal (issue #1082).
    if (!c || (c.refused && !c.spec.meditation)) return;
    if (c.spec.meditation && flight && this.reachedByIntention.has(flight)) return;
    this.useChest(c);
  }

  openMeditationEntry(): boolean {
    if (this.hud.menu.started || this.sandbox || this.isolatedEgoTest || this.hud.sanctuaryOpen) return false;
    const floor = this.floors.get(FIRST_FLOOR);
    const room = floor?.rooms.find(r => r.type === 'treasure');
    const chest = this.chests.find(c => !c.opened && c.spec.meditation && c.spec.room === room?.id);
    if (!floor || !room || !chest) return false;
    const at = meditationEntryStand(chest.spec, room, (x, y, z) => this.solid(x, y, z),
      (x, y, z) => !!elemDef(this.world.elemAt(x, y, z)));
    if (!at) return false;
    this.fromCrown = false;
    this.crownView = null;
    this.vigil.place(floor);
    this.player.spawnAt(...at);
    this.player.body.onGround = true;
    this.player.yaw = Math.atan2(at[0] - chest.spec.x - 0.5, at[2] - chest.spec.z - 0.5);
    this.player.pitch = 0;
    this.room = -1;
    this.groundBand = FIRST_FLOOR;
    this.trackPlace(0);
    this.stream();
    this.hud.menu.enteredPlay();
    this.bus.flush();
    this.runSave?.saveMilestone(this);
    this.useChest(chest, true);
    return this.hud.sanctuaryOpen;
  }

  /** What touching a closed chest does, and what a positive hit on it does too: a Sanctuary chest opens its meditation,
   *  any other spends the keys it asks for. */
  private useChest(c: { spec: ChestSpec; opened: boolean; refused: boolean; view: ChestView }, entry = false) {
    if (c.spec.meditation) {
      c.refused = true;
      this.openSanctuary((outcome, meditation, seconds) => {
        this.answerTutorialChest(c, entry && outcome === 'cancel' ? 'quick' : outcome, meditation, seconds, entry);
      }, 1, () => this.rootsGuard(c.spec).next(), 'roots', entry);
      return;
    }
    this.openKeyedChest(c);
  }

  private visibleOuterChest(s: ChestSpec, x: number, y: number, z: number): boolean {
    const dx = s.x + 0.5 - x, dy = s.y + 0.5 - y, dz = s.z + 0.5 - z;
    const hit = raycastVoxels((a, b, c) => this.world.solid(a, b, c), x, y, z, dx, dy, dz, Math.hypot(dx, dy, dz));
    return hit !== null && hit.x === s.x && hit.y === s.y && hit.z === s.z;
  }

  private openKeyedChest(c: { spec: ChestSpec; opened: boolean; refused: boolean; view: ChestView }) {
    const s = c.spec;
    const ev = this.bus.emit('chestOpen', { x: s.x, y: s.y, z: s.z, cost: s.keys });
    const asked = Math.max(0, Math.floor(ev.cost));
    const question = asked > 0 && !ev.cancelled && this.potions.lockDiscount() > 0 && this.player.keys >= asked - 1;
    const cost = question ? asked - 1 : asked;
    if (ev.cancelled || this.player.keys < cost) {
      c.refused = true;
      this.hud.toast('toast.chestLocked', { n: cost });
      sfx.denied();
      return;
    }
    this.player.keys -= cost;
    if (question) this.questioned();
    this.openChest(c, cost);
  }

  private answerTutorialChest(c: { spec: ChestSpec; opened: boolean; refused: boolean; view: ChestView }, outcome: Outcome, meditation: SequenceId, seconds: number, entry = false) {
    if (c.opened) return;
    if (outcome === 'cancel') {
      c.refused = true;
      this.hud.toast('sanctuary.cancelled');
      return;
    }
    const sitting = sittingPayload(outcome, meditation, 'roots', seconds);
    if (sitting) this.bus.emit('meditationComplete', sitting);
    this.openSanctuaryChest(c, outcome, entry);
    this.releaseBoundary(c.spec.room);
    if (entry) {
      this.bus.flush();
      if (!this.runSave?.saveMilestone(this)) this.requestMilestone();
    }
  }

  /** Walking up to the Boundary of a vault opens the Sanctuary, its meditation app, for the chest it keeps
   *  (docs/design/built/presences/MEDITATION-APP.md). After a "not now" it waits until the player has stepped
   *  three blocks away from the Boundary. */
  private touchGuards() {
    if (this.hud.tollOpen || this.hud.sanctuaryOpen || this.hud.bannerOpen) return;
    const b = this.player.body;
    for (const e of this.enemies.list) {
      if (!e.alive || !e.tags.has('boundary')) continue;
      const dist = Math.hypot(e.body.x - b.x, e.body.z - b.z);
      const near = dist <= TALK_REACH && Math.abs(e.body.y - b.y) <= 2;
      const c = this.chests.find(q => q.spec.guard && !q.opened && q.spec.room === e.room);
      if (!c) continue;
      if (dist > 3) c.refused = false;
      if (c.refused || !near) continue;
      this.openGuardSanctuary(c);
      return;
    }
  }

  /** The Sanctuary of a Boundary's guarded chest: opened by a walk up to the Boundary (touchGuards) and by a positive
   *  intention that reaches it (approachByIntention), through the same call. */
  private openGuardSanctuary(c: { spec: ChestSpec; opened: boolean; refused: boolean; view: ChestView }) {
    this.openSanctuary((outcome, meditation, seconds) => this.answerGuard(c, outcome, meditation, seconds), 1, undefined, 'vault');
  }

  /** Opens the Sanctuary over the paused world and hands the mouse back to play when it closes. `rate` speeds
   *  its clock for the debug console only. The three secret sittings are offered once the save holds the six meditation
   *  achievements or the hour (MEDITATION-APP.md §3a). */
  openSanctuary(done: (outcome: Outcome, meditation: SequenceId, seconds: number) => void, rate = 1, guard: () => number = () => this.rng.stream('guard').next(), source?: 'roots' | 'vault', entry = false) {
    if (this.hud.sanctuaryOpen) return;
    this.input.modal = true;
    this.input.unlockFor();
    this.hud.sanctuary.show((outcome, meditation, seconds) => {
      this.input.modal = false;
      if (this.input.device === 'keyboard') { this.input.release(); this.input.lock(); }
      else this.input.resume();
      done(outcome, meditation, seconds);
    }, rate, guard, source === undefined ? undefined : meditation => {
      this.bus.emit('meditationAnother', { meditation, source });
    }, secretMeditationsOpen(id => this.keeper.unlocked(id)), source === 'roots', id => this.keeper.sittings(id), entry);
  }

  /** The Sanctuary sittings' random draws for a Roots chest: one fork per chest, continued across a "not now" (REWARDS §5). */
  private rootsGuard(s: ChestSpec): Rng {
    const key = `${s.x},${s.y},${s.z}`;
    let g = this.rootsGuards.get(key);
    if (!g) { g = rootsFork(this.rng, 'guard', s.x, s.y, s.z); this.rootsGuards.set(key, g); }
    return g;
  }

  /** The Sanctuary closed. The quick reward draws a tier 1 or 2 practice and a finished meditation a tier 3 or
   *  4 one: the reward spawns from the chest and the Boundary leaves. Not now gives nothing: the chest stays
   *  locked, and the Boundary opens the Sanctuary again once the player has stepped away (more than three
   *  blocks) and come back. An opened chest ignores a second answer, so the reward is given once. */
  private answerGuard(c: { spec: ChestSpec; opened: boolean; refused: boolean; view: ChestView }, outcome: Outcome, meditation: SequenceId, seconds: number) {
    if (c.opened) return;
    if (outcome === 'cancel') {
      c.refused = true;
      this.hud.toast('sanctuary.cancelled');
      return;
    }
    const sitting = sittingPayload(outcome, meditation, 'vault', seconds);
    if (sitting) this.bus.emit('meditationComplete', sitting);
    this.openSanctuaryChest(c, outcome);
    this.releaseBoundary(c.spec.room);
  }

  private openSanctuaryChest(c: { spec: ChestSpec; opened: boolean; view: ChestView }, outcome: Exclude<Outcome, 'cancel'>, immediate = false) {
    const band = rewardBand(outcome, c.spec.meditation);
    // a Sanctuary on floor 0 is the Roots': its practice comes from the Roots' fork and never marks an item taken
    const s = c.spec;
    const def = bandOf(s.y) === FIRST_FLOOR
      ? this.runItemById.get(drawRootsPractice(this.pools, rootsFork(this.rng, 'gift', s.x, s.y, s.z), band, this.rootsDrawn)) ?? null
      : this.runItemById.get(this.pools.drawRuntime('treasure', this.rng.stream('loot'), band, this.buildFavour(s))) ?? null;
    if (immediate) this.openChest(c, 0, def ?? undefined, undefined, true);
    else this.openChest(c, 0, def ?? undefined);
  }

  private buildFavour(s: ChestSpec): BuildFavour {
    return {
      held: this.inventory.items.map(i => i.def.id),
      luck: this.stats.get('luck'),
      rng: s.outerId ? this.rng.fork('outer', 'chest', s.outerId, 'build') : this.rng.fork('chest', 'build', s.x, s.y, s.z),
    };
  }

  /** The Boundary of a vault leaves once its chest has opened. */
  private releaseBoundary(room: number) {
    for (const e of [...this.enemies.list]) {
      if (!e.alive || !e.tags.has('boundary') || e.room !== room) continue;
      if (!this.enemies.farewell(e)) this.particles.burst(e.body.x, e.body.y + 1.5, e.body.z, pal('light.gold'), 16, 2, 0.06);
      this.bus.off(null, `actor:${e.id}`);
      this.actors.remove(e.id);
      this.summonMender(room, { x: e.body.x, y: e.body.y, z: e.body.z });
      this.contacts.forget(e.id);
      this.boundaryRing.delete(e.id);
      this.boundarySpoke.delete(e.id);
    }
  }

  /** A lock that a potion discount spares: the questioned line leads the practice notices of the action
   *  that spared it (`lines`), so they are not overwritten. Shows nothing when no lock is spared and no notice is raised. */
  private questioned(lines: readonly string[] = []) {
    const id = this.potions.spendLock();
    if (!id) { this.hud.toastWithNotices(null, lines); return; }
    this.hud.toastWithNotices('potion.questioned', lines, { name: t(POTIONS[id].name) });
    sfx2.unlock();
  }

  /** `called`: the Roots' call opened it from afar; it opens quietly and hands each thing it spits to the call. */
  private openChest(c: { spec: ChestSpec; opened: boolean; view: ChestView }, cost: number, reward?: ItemDef, called?: (p: Pickup) => void, immediate = false) {
    c.opened = true;
    const s = c.spec;
    this.world.set(s.x, s.y, s.z, MAT.chestopen);
    const lead = this.chestViews.open(c.view);
    const cx = s.x + 0.5, cz = s.z + 0.5;
    this.particles.burst(cx, s.y + 0.5, cz, pal('brass.base'), 10, 2, 0.06);
    if (!called) {
      this.hud.shake(0.08);
      if (cost > 0) { this.hud.toast('toast.chestUnlocked', { n: cost }); sfx2.unlock(); } else sfx2.key();
      sfx3.creak();
    }
    const out: { type: PickupKind | 'item' | 'flask'; def: ItemDef | null; potion?: PotionId; heart?: HeartKind }[] = [];
    if (s.item) out.push({ type: 'item', def: this.pedestalDef(s) });
    else if (reward) out.push({ type: 'item', def: reward });
    else {
      // a free chest of the Roots draws from its own fork and its practice from the Roots' pool (REWARDS §5): it never moves
      // the loot stream the floors below read. Any other chest draws from the loot stream as before.
      const roots = s.draws !== undefined;
      const lootRng = s.outerId ? this.rng.fork('outer', 'chest', s.outerId)
        : roots ? rootsFork(this.rng, 'open', s.x, s.y, s.z) : this.rng.stream('loot');
      out.push(...rollChestContents(lootRng, {
        floor: depthOf(s.y), luck: this.stats.get('luck'), draws: s.draws,
        practice: roots
          ? (r, band) => this.runItemById.get(drawRootsPractice(this.pools, r, band, this.rootsDrawn)) ?? null
          : (r, band) => this.runItemById.get(this.pools.drawRuntime('treasure', r, band, this.buildFavour(s))) ?? null,
      }));
      // a potion or meal on top (issue #526): its own fork, so the contents above never move
      const flaskRng = s.outerId ? this.rng.fork('outer', 'chest', s.outerId, 'flask') : this.rng.fork('chest', 'flask', s.x, s.y, s.z);
      const potion = rollChestFlask(flaskRng, s.keys, out.some(piece => piece.type === 'item'));
      if (potion) out.push({ type: 'flask', def: null, potion });
      // Keyed bonuses use their own coordinate fork: legacy floor loot draws never move.
      const bonusRng = s.outerId ? this.rng.fork('outer', 'chest', s.outerId, 'key-bonus') : this.rng.fork('chest', 'key-bonus', s.x, s.y, s.z);
      const bonus = rollChestKeyBonus(bonusRng, s.keys, out.some(piece => piece.type === 'item'), !!potion);
      if (bonus === 'practice') {
        const def = this.runItemById.get(this.pools.drawRuntime('treasure', bonusRng, undefined, this.buildFavour(s)));
        if (def) out.push({ type: 'item', def });
      }
      if (bonus === 'blood') out.push({ type: 'heart', def: null, heart: 'blood' });
    }
    devlog.line(`chest ${cell(s.x, s.y, s.z)}: opened for ${cost} key(s), contents ${out.map(o => o.type === 'item' ? (o.def?.id ?? 'none') : o.potion ? `flask ${o.potion}` : o.type).join(', ') || 'nothing'}`);
    const queueSpit = (t: number, run: () => void) => { if (immediate) run(); else this.spits.push({ t, run }); };
    out.forEach((o, i) => queueSpit(lead + i * 0.16, () => {
      const spread = out.length > 1 ? (i / (out.length - 1) - 0.5) * 1.1 : 0;
      const p: Pickup = this.pickups.add(o.type, cx, s.y + 1.02, cz, s.room, o.def, 0.6, o.potion ? { potion: o.potion } : null, o.heart);
      const speed = (o.type === 'item' ? 1.7 : 1.5) / 0.68;
      this.ejectReward(p, speed, 6.5, spread);
      this.particles.burst(cx, s.y + 1, cz, pal('light.gold'), o.type === 'item' ? 22 : 10, 2.5, 0.07);
      if (called) called(p);
      else if (o.type === 'item') sfx3.reveal(); else sfx3.spit();
    }));
    // once the last thing has left the mouth the chest is empty: its model and its block go (issue #156)
    const world = this.world;
    queueSpit(Math.max(lead + out.length * 0.16, OPEN_TIME + 0.3), () => this.removeChest(c, world));
  }

  /**
   * An opened chest that has dispensed everything leaves its world: its model, and its block (so no collision).
   * The chest belongs to the dungeon's world, so if a realm swap came first the removal waits in the queue until
   * the dungeon is current again: clearing the same cell in the sky's world would remove a block that is not the chest's.
   */
  private removeChest(c: { spec: ChestSpec; view: ChestView }, world: VoxelSpace) {
    if (this.world !== world) { this.spits.push({ t: 0.25, run: () => this.removeChest(c, world) }); return; }
    const s = c.spec;
    world.set(s.x, s.y, s.z, AIR);
    this.chestViews.remove(c.view);
    if (s.outerId) this.runSave?.request();
  }

  private updateSpits(dt: number) {
    // over a snapshot: a run may queue itself again (a removal waiting for its world), and that waits for the next frame
    for (const q of [...this.spits]) { q.t -= dt; if (q.t <= 0) q.run(); }
    this.spits = this.spits.filter(q => q.t > 0);
  }

  /** Somewhere new without walking there (a star pad, heaven, silence): find room to stand, then
   *  let the HUD, the fog and the floor bookkeeping catch up (review L4–L6 points 3 and 5). */
  // ───────────────────────── player statuses (Lucid Dream: docs/design/built/practices/MIRACLES.md) ─────────────────────────

  /** Starts or extends a status timer. A phase that starts plays its swell; the flight reads the timer each frame. */
  private grantStatus(id: string, seconds: number, opts?: { add?: boolean; cap?: number }) {
    const cur = this.statuses.get(id) ?? 0;
    let next = opts?.add ? cur + seconds : Math.max(cur, seconds);
    if (opts?.cap !== undefined) next = Math.min(next, opts.cap);
    if (next <= 0) return;
    this.statuses.set(id, next);
    if (id === PHASE_STATUS) {
      this.phasePeak = next;
      if (cur <= 0) sfx3.phaseStart();
    }
  }

  /** Counts every status down; a phase that runs out ends where the body is (rescued out of blocks). */
  private tickStatuses(dt: number) {
    if (!this.below && this.statuses.size) this.statuses.clear();
    if (!this.phasing) this.phaseLinks = 0;
    for (const [id, left] of this.statuses) {
      const next = left - dt;
      if (next > 0) {
        if (id === PHASE_STATUS && left > PHASE_WARN_S && next <= PHASE_WARN_S) sfx3.phaseTick();
        this.statuses.set(id, next);
        continue;
      }
      this.statuses.delete(id);
      if (id === PHASE_STATUS) { this.phaseLinks = 0; this.endPhase(); }
    }
    this.hud.setPhase(this.phasing ? this.phaseLeft : null, this.inventory.items.find(i => i.def.id === LUCID_DREAM_ID)?.def ?? null, this.phasePeak);
  }

  /** The solid test of a phased body: every block of the world passes, bedrock included. Doors and the space outside
   *  the world stay solid. */
  private phaseSolid(x: number, y: number, z: number): boolean {
    return !this.world.inside(x, y, z) || (this.below && this.doors.solidAt(x, y, z));
  }

  /** Ends a phase. A body left inside a block moves to the nearest free standing cell of the world. */
  private endPhase() {
    const b = this.player.body;
    const solidNow = (x: number, y: number, z: number) => !this.world.inside(x, y, z) || this.solid(x, y, z);
    const liquid = (x: number, y: number, z: number) => {
      const kind = elemKind(this.world.elemAt(x, y, z));
      return kind === EL_WATER || kind === EL_LAVA;
    };
    const buried = boxHits(solidNow, b.x, b.y, b.z, b.hw, b.h);
    const m = this.bodyMedium(b, this.player.eyeHeight);
    const sunk = [m.feet, m.mid, m.head].some(d => d?.key === 'lava') || m.head?.key === 'water';
    if (!buried && !sunk) return;
    const feet = { x: b.x, y: b.y, z: b.z };
    const dry = rescueSpot(solidNow, feet, b.hw, b.h, RESCUE_RADIUS, liquid);
    if (!dry && !buried) return;
    const at = dry ?? rescueSpot(solidNow, feet, b.hw, b.h, RESCUE_RADIUS);
    // no free cell within the radius (deep in rock): the same way out as any teleport, which opens a way up
    if (at) this.teleport(at.x, at.y, at.z);
    else this.teleport(b.x, b.y, b.z);
  }

  private teleport(x: number, y: number, z: number) {
    const fx0 = Math.floor(x), fz0 = Math.floor(z);
    if (!this.below) {
      // the sky never edits its world to make room: it finds a cell to stand in (SKY.md §2.5a)
      const [cx, cy, cz] = this.skyRealm().placeAt([fx0, Math.floor(y), fz0]);
      this.player.spawnAt(cx + 0.5, cy, cz + 0.5);
      this.room = -1;
      this.zone = '';
      return;
    }
    let fy = Math.floor(y);
    for (let i = 0; i < 24 && (this.solid(fx0, fy, fz0) || this.solid(fx0, fy + 1, fz0)); i++) fy++;
    if (this.solid(fx0, fy, fz0) || this.solid(fx0, fy + 1, fz0)) { this.world.set(fx0, fy, fz0, AIR); this.world.set(fx0, fy + 1, fz0, AIR); }
    this.player.spawnAt(fx0 + 0.5, fy, fz0 + 0.5);
    this.groundBand = bandOf(fy);
    this.room = -1;
    this.zone = '';
  }

  /**
   * The world's loop (L4): in silence, under the frozen bottom, everything goes quiet; stand still
   * there and you are carried up to heaven, above the tree, falling slowly onto its leaves. Once
   * you have known silence, the top of the sky takes you back down to it. And the stars of the
   * tree: each pad carries you to the next star of its constellation.
   */
  private updateRest(dt: number) {
    const b = this.player.body;
    const still = b.onGround && Math.hypot(b.vx, b.vz) < 0.15;
    const prefix = 'moss-rest-used:';
    for (const e of this.enemies.list) {
      if (e.def !== 'mossling') continue;
      const previous = e.mossRest;
      const near = e.alive && !e.hidden && e.frozen <= 0 && e.hold <= 0 && still
        && Math.hypot(e.body.x - b.x, e.body.z - b.z) < 2.5;
      if (!near) {
        if (previous) this.runSave?.request();
        e.mossRest = undefined;
        e.mossRestActive = false;
        continue;
      }
      // An existing completed rest gets no new treatment, except for its final visual second.
      if (e.tags.has('rested') && !(previous && previous.ending > 0)) {
        e.mossRest = undefined;
        e.mossRestActive = false;
        continue;
      }
      if (!previous && this.player.hp >= this.maxHp) { e.mossRestActive = false; continue; }
      const state = e.mossRest ??= { elapsed: 0, ending: 0, notified: false };
      if (state.ending > 0) {
        e.mossRestActive = true;
        e.face = Math.atan2(b.x - e.body.x, b.z - e.body.z);
        state.ending = Math.max(0, state.ending - dt);
        if (state.ending === 0) { e.mossRest = undefined; e.mossRestActive = false; }
        continue;
      }
      if (this.player.hp >= this.maxHp) {
        // Preserve the remaining individual budget for when the player next needs it.
        if (state.elapsed >= 1 && state.notified) state.ending = 1;
        else { e.mossRest = undefined; e.mossRestActive = false; }
        continue;
      }
      const before = state.elapsed;
      state.elapsed += dt;
      e.mossRestActive = state.elapsed >= 1;
      if (!e.mossRestActive) continue;
      e.face = Math.atan2(b.x - e.body.x, b.z - e.body.z);
      const oldTag = [...e.tags].find(t => t.startsWith(prefix));
      const parsed = Number(oldTag?.slice(prefix.length) ?? 0);
      const used = Number.isFinite(parsed) ? Math.max(0, Math.min(HALF_HEART, parsed)) : 0;
      const healingSeconds = Math.max(0, Math.min(6, state.elapsed) - Math.max(1, before));
      const wanted = Math.min(HALF_HEART - used, this.maxHp - this.player.hp, healingSeconds * HALF_HEART / 5);
      if (wanted > 0) {
        const ev = this.bus.emit('heal', { amount: wanted, source: 'mossling' });
        if (!ev.cancelled && ev.amount > 0) {
          const gain = Math.min(ev.amount, HALF_HEART - used, this.maxHp - this.player.hp);
          this.player.hp += gain;
          if (gain > 0) {
            if (oldTag) e.tags.delete(oldTag);
            const total = Math.min(HALF_HEART, used + gain);
            e.tags.add(prefix + total);
            if (!state.notified) { sfx3.heal(); state.notified = true; }
            if (total >= HALF_HEART - 1e-8) e.tags.add('rested');
          }
        }
      }
      if (state.elapsed >= 6 || e.tags.has('rested') || this.player.hp >= this.maxHp) {
        state.ending = 1;
        this.runSave?.request();
        if (state.notified) this.particles.burst(e.body.x, e.body.y + 0.4, e.body.z, pal('living.glow'), 10, 1.4, 0.05);
      }
    }
  }

  private updateBoundaries() {
    const b = this.player.body;
    for (const e of this.enemies.list) {
      if (!e.alive || !e.tags.has('boundary')) continue;
      const rm = this.rooms.get(e.room);
      const inside = !!rm && b.x > rm.x0 && b.x < rm.x0 + rm.w && b.z > rm.z0 && b.z < rm.z0 + rm.d;
      const broken = (this.boundaryRing.get(e.id) ?? []).some(([x, y, z]) => !this.solid(x, y, z));
      // a restored ring makes the next break speak again; a break speaks once, when it turns hostile in its room
      if (!broken) this.boundarySpoke.delete(e.id);
      else if (inside && !this.boundarySpoke.has(e.id)) {
        this.boundarySpoke.add(e.id);
        this.hud.presenceCard('presence.boundary.name', ['presence.boundary.broken']);
      }
      const faction = broken && inside ? 'projection' : 'neutral';
      if (e.faction !== faction) e.faction = faction;
    }
  }

  /** An intention's impact (or a bomb's blast) is heard by the presences: a positive one lifts the silence of those within
   *  LIFT_REACH, a negative one silences those within SILENCE_REACH. A positive impact also starts the interaction of the
   *  nearest presence or Boundary it reaches (issue #1082), once per flight. */
  private hearPresences(x: number, y: number, z: number, polarity: Polarity, flight?: object) {
    this.showPresenceReactions(x, z, polarity);
    for (const e of this.enemies.list) {
      if (!e.alive || !(e.tags.has('presence') || isResident(e)) || !e.tags.has('met') || this.elderStory?.enemyId === e.id) continue;
      const reaction = presenceReaction(polarity, Math.hypot(e.body.x - x, e.body.z - z));
      if (reaction === 'lift') e.tags.delete('silent');
      if (reaction !== 'silence' || e.tags.has('silent')) continue;
      e.tags.add('silent');
      if (!e.tags.has('spoke')) {
        const id = e.def as RoomPresence;
        e.tags.add('spoke');
        this.hud.presenceCard(`presence.${id}.name`, [id === 'boundary' ? 'presence.boundary.home.silent' : PRESENCE_TALK[id].silent]);
      }
    }
    if (polarity === 'positive') this.approachByIntention(x, y, z, flight);
  }

  private showPresenceReactions(x: number, z: number, polarity: Polarity) {
    for (const e of this.enemies.list) {
      if (!e.alive || e.hidden || !e.spec.presence) continue;
      const distance = Math.hypot(e.body.x - x, e.body.z - z), reaction = presenceReaction(polarity, distance);
      if (reaction === 'silence' || (reaction === 'lift' && (distance <= TALK_REACH || e.tags.has('silent')))) {
        this.enemies.presenceIntention(e, reaction === 'lift');
      }
    }
  }

  /** A positive intention that reaches a presence starts its interaction, as if the player had walked into its zone: the
   *  nearest presence or Boundary whose body is within TALK_REACH of the impact (and 2 blocks up or down). The presence's
   *  own branch runs (updatePresences, with the impact as the point of approach), and so does the Boundary's Sanctuary
   *  (touchGuards). A flight starts at most one interaction (`flight` is the intention in flight; a blast has none). */
  private approachByIntention(x: number, y: number, z: number, flight?: object) {
    if (flight && this.reachedByIntention.has(flight)) return;
    let best: Enemy | null = null, bestD = Infinity;
    for (const e of this.enemies.list) {
      if (!e.alive || e.hidden || !(e.tags.has('presence') || e.tags.has('boundary') || isResident(e))) continue;
      if (e.tags.has('walking') || e.tags.has('silent') || this.elderStory?.enemyId === e.id) continue;
      const d = Math.hypot(e.body.x - x, e.body.z - z);
      if (d > TALK_REACH || Math.abs(e.body.y - y) > 2 || d >= bestD) continue;
      best = e; bestD = d;
    }
    if (!best) return;
    if (flight) this.reachedByIntention.add(flight);
    for (const other of this.intents.flights) this.reachedByIntention.add(other);
    if (isResident(best)) { this.restartHomeVisit(best); return; }
    if (!best.tags.has('boundary')) { this.updatePresences({ x, y, z }, best); return; }
    if (this.hud.tollOpen || this.hud.sanctuaryOpen || this.hud.bannerOpen) return;
    const { room } = best;
    const c = this.chests.find(q => (q.spec.guard || q.spec.meditation) && !q.opened && q.spec.room === room);
    if (!c) return;
    if (c.spec.guard) this.openGuardSanctuary(c);
    else this.useChest(c);
  }

  private restartHomeVisit(e: Enemy) {
    const home = this.homes().find(h => h.id === e.def);
    if (!home) return;
    e.tags.delete('answering');
    e.tags.delete('offer-declined');
    const p = this.player.body;
    this.visitHome(e, home, { near: true, away: Math.hypot(p.x - e.body.x, p.z - e.body.z) }, 0);
  }

  /** The intention flights that already started their interaction (issue #1082): one interaction per impact. */
  private reachedByIntention = new WeakSet<object>();

  private visitHome(e: Enemy, home: HomeSite, { near, away }: Visit, dt: number): boolean {
    const { id } = home, m = this.homeMeetings, done = m.done.has(id), p = this.player.body;
    if (away > (done ? HOME_AGAIN_REACH : TALK_REACH + 1)) { e.tags.delete('answering'); e.tags.delete('offer-declined'); }
    if (this.hud.bannerOpen || this.input.modal || !this.player.alive || this.pendingPresenceOffer || this.pendingPresenceChoice || this.elderStory) return near;
    if (e.tags.has('silent')) return near;
    const say = (lines: readonly MessageKey[], params?: Record<string, string | number>) => {
      e.tags.add('answering');
      this.hud.presenceCard(`presence.${id}.name`, lines, params);
      return true;
    };
    if (id === 'wanderer' && this.homeLap) return this.walkHome(e, away, dt);
    if (id === 'boundary' && m.met.has(id) && !done) {
      const calm = m.settle(away, Math.hypot(p.vx, p.vz), dt);
      if (calm === 'open') { this.openBoundaryHome(e, home); return true; }
      if (calm === 'broken') return say(['presence.boundary.home.broken']);
      if (near && !e.tags.has('answering')) return say(['presence.boundary.home.wait']);
      return away <= HOME_CALM_REACH;
    }
    if (!near || (id === 'wanderer' && this.looksAtHomeFire())) return false;
    if (!m.met.has(id)) {
      m.met.add(id);
      e.tags.add('met');
      const place = GUIDES.has(id) ? this.revealWay(home.at, id) : null;
      this.hud.presenceCard(`presence.${id}.name`, place ? [...homeGreeting(id), homeLine(id, 'way')] : homeGreeting(id), place ? { place } : undefined);
      return true;
    }
    if (e.tags.has('answering')) return false;
    if (done) return say([homeLine(id, 'again')]);
    if (id === 'boundary' || e.tags.has('offer-declined')) return false;
    if (id === 'elder') { this.startElder(e); return true; }
    if (id === 'echo') { this.touchEchoHome(e); return true; }
    if (id === 'wanderer') {
      const cells = this.homeResidents!.lead(id, HOME_WALK_CELLS);
      if (!cells) return false;
      this.homeLap = { lap: new WanderLap(), cells };
      return say([PRESENCE_TALK.wanderer.lines[0]]);
    }
    if (id === 'child' && m.blocks !== null && m.blocksLeft > 0) return say(['presence.child.more'], { n: m.blocksLeft });
    const held = id === 'trickster' ? this.heartsHeld() : undefined;
    const offer = held && !tricksterTrades(held) ? undefined : homeOffer(id, this.player.hand, [...HOME_GARDEN, ...m.garden]);
    if (!offer) {
      if (id === 'gardener' && m.garden.length) return say(['presence.gardener.more'], { item: this.gardenLeft() });
      return say([HOME_ASK[id] ?? PRESENCE_TALK[id].hint]);
    }
    this.pendingPresenceOffer = { id, enemyId: e.id, index: offer.index, carried: offer.carried, rest: offer.rest, held, home: true };
    const named = offer.rest ? [offer.carried!, ...offer.rest.map(q => q.carried)] : offer.carried;
    const built = id === 'child' && m.blocks !== null;
    this.hud.presenceOfferCard(PRESENCE_TALK[id].name, named, built ? 'presence.offer.child.gift' : HOME_QUESTION[id] ?? PRESENCE_OFFER_QUESTION[id],
      GIFT_OFFER.has(id), built ? undefined : requestOf(id));
    this.input.modal = true;
    this.input.unlockFor();
    return true;
  }

  private gardenLeft(): string { return homeGardenAsks(this.homeMeetings.garden).map(q => materialName(q)).join(', '); }

  private walkHome(e: Enemy, away: number, dt: number): boolean {
    const walk = this.homeLap!, step = this.homeResidents!.step('wanderer');
    if (step === null || (away > HOME_AGAIN_REACH && !walk.lap.walked)) {
      this.homeResidents!.rest('wanderer');
      this.homeLap = null;
      return false;
    }
    if (!walk.lap.observe(away <= FOLLOW_REACH, step % walk.cells, walk.cells, dt)) return false;
    this.homeLap = null;
    this.homeResidents!.rest('wanderer');
    this.completeHome(e, 'wanderer', ['presence.wanderer.home.done']);
    return true;
  }

  private touchEchoHome(e: Enemy) {
    const owns = (id: string) => this.inventory.has(id), item = (id: string) => this.echoItem(id);
    const kept = echoAtHome(this.startInputs.echoKept, owns, id => item(id) !== undefined);
    if (kept?.kind === 'practice') this.keeper.spendFade(kept.item);
    const rewards = kept ? echoReleases(kept, item, owns) : [];
    this.completeHome(e, 'echo', [rewards.length ? 'presence.echo.home.back' : 'presence.echo.home.empty'], rewards);
  }

  private echoItem(id: string): ItemDef | undefined {
    return (this.startInputs.branchMobilityOnly && isBranchMobilityId(id)) || (this.startInputs.wallSlideBranchOnly && id === 'wall-slide')
      ? undefined : this.runItemById.get(id);
  }

  private openHomeDoor(home: HomeSite | undefined) { for (const c of home?.door ?? []) this.dw.set(c.x, c.y, c.z, AIR); }

  private openBoundaryHome(e: Enemy, home: HomeSite) {
    this.openHomeDoor(home);
    this.homeResidents!.refresh('boundary');
    const item = this.runItemById.get(this.pools.drawRuntime('treasure', this.rng.fork('presence', 'home', 'boundary', 'gift'), rewardBand('quick')));
    this.completeHome(e, 'boundary', ['presence.boundary.home.opened'], [item ? { type: 'item', item } : { type: 'heart', heart: 'stone' }]);
  }

  private acceptHome(e: Enemy, id: PresenceId, picks: readonly OfferPick[]) {
    const m = this.homeMeetings;
    if (id === 'child' && m.blocks === null) {
      m.blocks = 0;
      e.tags.add('answering');
      this.hud.presenceCard(PRESENCE_TALK.child.name, ['presence.child.start']);
      return;
    }
    if (id === 'trickster') this.payTricksterContainer();
    for (const q of [...picks].sort((a, b) => b.index - a.index)) this.player.removeAt(q.index);
    if (picks.length) this.hands.placed();
    if (id === 'gardener') {
      m.garden.push(...picks.flatMap(q => typeof q.carried === 'number' ? [q.carried] : []));
      if (homeGardenAsks(m.garden).length) {
        e.tags.add('offer-declined');
        this.hud.presenceCard(PRESENCE_TALK.gardener.name, ['presence.gardener.more'], { item: this.gardenLeft() });
        return;
      }
      const bed = this.homes().find(h => h.id === id)?.plant;
      if (bed && !this.solid(bed.x, bed.y, bed.z)) this.world.set(bed.x, bed.y, bed.z, MAT.leaves);
    }
    this.completeHome(e, id, id === 'gardener' ? ['presence.gardener.home.planted'] : id === 'cartographer' ? ['presence.cartographer.home.charted'] : []);
  }

  private completeHome(e: Enemy, id: RoomPresence, lines: readonly MessageKey[], rewards: GiftReward[] = homeGift(id, this.rng, q => this.inventory.has(q))) {
    if (!this.homeMeetings.finish(id)) return;
    e.tags.add('answering');
    if (rewards.length) this.launchGiftPickups(e, rewards, Math.min(0.6, ECHO_RELEASE_ARC / Math.max(1, rewards.length - 1)));
    sfx3.reveal();
    this.enemies.presenceIntention(e, true);
    this.particles.burst(e.body.x, e.body.y + 1.2, e.body.z, pal('light.gold'), 8, 1.2, 0.05);
    this.showCodex();
    this.hud.presenceCard(`presence.${id}.name`, [...lines, ...homeStory(id)]);
  }

  private showCodex() { this.hud.setCodex(this.codex, [...this.homeMeetings.done]); }

  private homes(): readonly HomeSite[] { return this.homeResidents?.homes ?? []; }

  private guidePlaces(): GuidePlace[] { return guidePlaces(this.dw.terrain?.biomes.outerLandmarks, this.homes()); }

  private revealWay(from: { x: number; z: number }, guide?: RoomPresence): string | null {
    const m = this.homeMeetings;
    const place = nextWay(from, this.guidePlaces(), { entered: m.entered, met: m.met, ways: m.ways, castles: this.stats.get('prescience') < 1, guide });
    if (!place) return null;
    m.ways.push(place.id);
    return t(placeName(place.id));
  }

  private updateEntered() {
    const m = this.homeMeetings, castle = this.below ? castleEntered(this.dw.terrain?.biomes.outerLandmarks, SURFACE_Y, this.player.body) : null;
    if (castle) m.entered.add(castle);
  }

  wayCompass(): WayCue | null {
    const id = followedWay(this.homeMeetings);
    if (id === null || !this.aboveRoots()) return null;
    const place = this.guidePlaces().find(q => q.id === id), { x, z } = this.player.body;
    return place ? { id, bearing: compassBearing({ x, z }, { x: place.x + 0.5, z: place.z + 0.5 }, this.player.yaw, 2) } : null;
  }

  outerMarks(): OuterMapMark[] {
    const m = this.homeMeetings, all = m.done.has('cartographer');
    if (!all && !m.ways.length) return [];
    const { x, z } = this.player.body, followed = followedWay(m);
    return outerMapMarks(x, z, this.guidePlaces().filter(q => all || m.ways.includes(q.id)), followed);
  }

  /** The presences' interactions. `at` is where the player stands, or the impact of a positive intention; `only` limits
   *  the pass to one presence (the one an intention reached). */
  private updatePresences(at: { x: number; y: number; z: number } = this.player.body, only?: Enemy) {
    if (this.pendingPresenceOffer || this.pendingPresenceChoice) return;
    for (const e of this.enemies.list) {
      if (only && e !== only) continue;
      if (!e.alive || e.hidden || !e.tags.has('presence') || e.tags.has('silent')) continue;
      const id = e.def as PresenceId, talk = PRESENCE_TALK[id];
      const pieces = id === 'cartographer' ? this.secretPiecesInHand(e) : [];
      // a walking Wanderer is not met again: the walk runs on its own, and the gift comes at the end of one lap
      if (e.tags.has('walking')) continue;
      const near = Math.hypot(e.body.x - at.x, e.body.z - at.z) <= TALK_REACH && Math.abs(e.body.y - at.y) <= 2;
      const room = this.below ? this.roomAt(e.body.x, e.body.y + 0.1, e.body.z) : null;
      const here = room ? room.id === this.room : near;
      if (only || !here) { e.tags.delete('answering'); e.tags.delete('offer-declined'); e.tags.delete('mind-declined'); }
      if (!near || (!only && !here)) continue;
      // The Cartographer's reply must not be overwritten while the player is still reading it.
      if (e.tags.has('offer-declined') || (id === 'cartographer' && this.hud.bannerOpen)) continue;
      this.helpPresenceExchange(e, id);
      if (e.tags.has('met') && !pieces.length && !this.elderReads(e)) continue;
      // the Elder tells its story to the end, from a random page (ELDER.md): one encounter at a time
      if (id === 'elder') {
        if (e.tags.has('answering')) continue;
        this.startElder(e);
        return;
      }
      // the Echo gives back what it kept on the touch: it asks for nothing (ECHO.md)
      if (id === 'echo') { this.touchEcho(e); return; }
      // the Wanderer's first meeting is a line, never an offer: it starts its walk, and the gift comes at the end of one
      // lap followed (WANDERER.md)
      if (id === 'wanderer') { this.meetWanderer(e); return; }
      // the Child, once the player agreed to build: it asks for its gift when the blocks are placed, and only tells how
      // many are left until then (one card per approach)
      if (id === 'child' && this.childBuilds.has(e.id)) {
        const mark = this.childBuilds.get(e.id)!;
        if (this.builds.reached(mark)) {
          this.pendingPresenceOffer = { id, enemyId: e.id, index: -1 };
          this.hud.presenceOfferCard(talk.name, undefined, 'presence.offer.child.gift', true);
          this.input.modal = true;
          this.input.unlockFor();
          return;
        }
        if (e.tags.has('answering')) continue;
        e.tags.add('answering');
        this.hud.presenceCard(talk.name, ['presence.child.more'], { n: CHILD_BUILD_BLOCKS - this.builds.since(mark) });
        return;
      }
      // The silk is also a mind part: the secret offer takes precedence over the separate floor chart.
      if (pieces.length) {
        const [first, ...rest] = pieces;
        this.pendingPresenceOffer = { id, enemyId: e.id, index: first.index, carried: first.carried, rest, secret: pieces.map(p => p.piece) };
        const items = rest.length ? pieces.map(p => p.carried) : first.carried;
        const question: MessageKey = rest.length ? 'presence.offer.cartographer.both' : `presence.offer.cartographer.${first.piece}`;
        this.hud.presenceOfferCard(talk.name, items, question, false, requestOf(id));
        this.input.modal = true;
        this.input.unlockFor();
        return;
      }
      if (e.tags.has('met')) continue;
      // the Cartographer's chart: with a mind part in hand, it asks for it first, and charts the whole floor with it; Keep
      // takes nothing and opens the free choice card instead (CARTOGRAPHER.md)
      if (id === 'cartographer' && !e.tags.has('mind-declined')) {
        const mind = findPresenceOffer(id, this.player.hand);
        if (mind?.carried !== undefined) {
          this.pendingPresenceOffer = { id, enemyId: e.id, index: mind.index, carried: mind.carried };
          this.hud.presenceOfferCard(talk.name, mind.carried, 'presence.offer.cartographer.mind', false, requestOf(id));
          this.input.modal = true;
          this.input.unlockFor();
          return;
        }
      }
      if (PRESENCE_CHOICE[id]) {
        const choice = PRESENCE_CHOICE[id];
        this.pendingPresenceChoice = { id, enemyId: e.id };
        this.choiceGuard.open();
        this.hud.presenceChoiceCard(talk.name, choice.question, choice.options, requestOf(id));
        this.input.modal = true;
        this.input.unlockFor();
        return;
      }
      // the Trickster (TRICKSTER.md): it names its trade on one card, and offers the trade on the next approach. With one
      // container and another heart it names the trade and offers nothing, since the price needs two containers; with one
      // container and no other heart it is hidden (syncTricksterVisibility) and never gets here
      if (id === 'trickster') {
        if (e.tags.has('answering')) continue;
        const held = this.heartsHeld();
        if (!tricksterTrades(held) || !e.tags.has('hinted')) {
          e.tags.add('hinted');
          e.tags.add('answering');
          this.hud.presenceCard(talk.name, [talk.hint]);
          return;
        }
        this.pendingPresenceOffer = { id, enemyId: e.id, index: -1, held };
        this.hud.presenceOfferCard(talk.name, undefined, PRESENCE_OFFER_QUESTION[id], false, requestOf(id));
        this.input.modal = true;
        this.input.unlockFor();
        return;
      }
      // the offer itself scans the whole hand in order, as the owner's consent rule asks; a refusal names the active item
      const top = this.player.active;
      const offer = findPresenceOffer(id, this.player.hand, this.gardenGiven.get(e.id));
      if (!offer) {
        if (e.tags.has('answering')) continue;
        const now = performance.now();
        if (!e.tags.has('hinted')) {
          e.tags.add('hinted');
          e.tags.add('answering');
          this.presenceReplies.set(e.id, now);
          this.hud.presenceCard(talk.name, [talk.hint]);
          return;
        }
        if (!only && !answerDue(this.presenceReplies.get(e.id), now)) continue;
        e.tags.add('answering');
        this.presenceReplies.set(e.id, now);
        if (top === undefined) this.hud.presenceCard(talk.name, ['presence.empty']);
        else this.hud.presenceCard(talk.name, ['presence.wrong'], { item: this.carriedName(top) });
        return;
      }
      this.pendingPresenceOffer = { id, enemyId: e.id, index: offer.index, carried: offer.carried, rest: offer.rest };
      // a multi-part agreement names every object of the exchange on the one card (AGREEMENTS.md; owner, #228, D11)
      const named = offer.rest ? [offer.carried!, ...offer.rest.map(r => r.carried)] : offer.carried;
      this.hud.presenceOfferCard(talk.name, named, PRESENCE_OFFER_QUESTION[id], GIFT_OFFER.has(id), requestOf(id));
      this.input.modal = true;
      this.input.unlockFor();
      return;
    }
  }

  /**
   * The Rebirth Draught asks before it is drunk: the offer card (its type, reused) names the potion and asks whether to
   * begin again. Never in the sandbox. The flask stays in hand until the player says yes.
   */
  private askRebirth() {
    if (this.sandbox) { sfx.denied(); this.hud.toast('potion.rebirth.sandbox'); return; }
    if (this.transitioning) return;
    this.pendingRebirth = true;
    this.hud.presenceOfferCard(POTIONS['rebirth-draught'].name, undefined, 'potion.rebirth.question', false, undefined,
      { accept: 'potion.rebirth.begin', decline: 'potion.rebirth.stay', controls: 'potion.rebirth.controls' });
    this.input.modal = true;
    this.input.unlockFor();
  }

  private newVigil(): VigilKeeper {
    return new VigilKeeper({
      root: this.dungeonRoot,
      solid: (x, y, z) => this.solid(x, y, z),
      doors: shut => this.doors.show(shut),
      eye: () => { const p = this.player, e = p.eye; return { x: e.x, y: e.y, z: e.z, yaw: p.yaw, pitch: p.pitch }; },
      still: () => prefersReducedMotion(),
      fade: (way, seconds) => { if (way === 'out') this.hud.fadeOut(seconds); else this.hud.fadeIn(); },
    });
  }

  /** The answer to the Rebirth Draught's card: yes takes the potion out of the hand and starts a new run that keeps the practices. */
  private resolveRebirth(accept: boolean) {
    this.pendingRebirth = false;
    this.hud.closePresenceOffer();
    this.input.modal = false;
    this.input.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm', 'back');
    this.input.resume();
    const top = this.player.active;
    if (!accept) { sfx.denied(); return; }
    if (!top || !isFlask(top) || top.potion !== 'rebirth-draught' || this.transitioning) return;
    this.player.takeActive();
    this.hands.placed();
    // Rebirth consumes a flask without using spend(); resolve the cost before starting a fresh run.
    if (this.inventory.has('toxicity')) {
      this.damageActor(this.player, HALF_HEART, 'item', 'toxicity', this.player.id);
      if (this.player.dead) return;
    }
    this.rebirthKeep = this.inventory.serialize(true);
    this.requestRestart();
  }

  /**
   * The answer to the Reconsidering Tincture's card (issue #345). Yes: the most recent rerollable practice leaves, its new
   * practice is drawn from the treasure pool on the loot stream, and the flask is drunk. No: the flask stays in hand.
   */
  private resolveLetGo(accept: boolean) {
    this.pendingLetGo = false;
    this.hud.closePresenceOffer();
    this.input.modal = false;
    this.input.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm', 'back');
    this.input.resume();
    const top = this.player.active;
    if (!accept) { sfx.denied(); return; }
    if (!top || !isFlask(top) || top.potion !== 'reconsidering-tincture' || this.transitioning) return;
    const copy = lastRerollable(this.inventory, this.pools, 'treasure');
    const r = copy && rerollHeld(this.inventory, this.pools, { uid: copy.uid, pool: 'treasure' }, this.rng.stream('loot'));
    if (!r) { sfx.denied(); this.hud.toast('potion.reconsidering-tincture.refused'); return; }
    // a checkpoint lasts while a practice that carries the checkpoint tag is held (loseItem's rule)
    if (this.respawn && !this.inventory.hasTag(CHECKPOINT_TAG)) this.setRespawn(null);
    this.spend(top);
    if (this.player.dead) return;
    this.showGain(r.added, r.gain);
  }

  /**
   * The answer to the Shedding Draught's card (issue #344). Yes: every held practice that can be rerolled is replaced, one
   * copy at a time, from the treasure pool on the loot stream, and the flask is drunk. No: the flask stays in hand.
   */
  private resolveShed(accept: boolean) {
    this.pendingShed = false;
    this.hud.closePresenceOffer();
    this.input.modal = false;
    this.input.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm', 'back');
    this.input.resume();
    const top = this.player.active;
    if (!accept) { sfx.denied(); return; }
    if (!top || !isFlask(top) || top.potion !== 'shedding-draught' || this.transitioning) return;
    const done = rerollEachHeld(this.inventory, this.pools, 'treasure', this.rng.stream('loot'));
    if (!done.length) { sfx.denied(); this.hud.toast('potion.shedding-draught.refused'); return; }
    // a checkpoint lasts while a practice that carries the checkpoint tag is held (loseItem's rule)
    if (this.respawn && !this.inventory.hasTag(CHECKPOINT_TAG)) this.setRespawn(null);
    this.spend(top);
    if (this.player.dead) return;
    for (const r of done) this.showGain(r.added, r.gain);
  }

  /**
   * The answer to the held-practice chooser (issue #346): a listed practice runs the potion's pick with the flask in hand;
   * "Not now" or back (no index) keeps the flask.
   */
  private resolveHeldChoice(index: number) {
    const held = this.pendingHeldChoice;
    if (!held) return;
    this.pendingHeldChoice = null;
    this.hud.closePresenceOffer();
    this.input.modal = false;
    this.input.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm', 'back');
    this.input.resume();
    const id = held.ids[index];
    if (id === undefined) { sfx.denied(); return; }
    const top = this.player.active;
    if (!top || !isFlask(top) || top.potion !== held.potion || this.transitioning) return;
    held.onPick(id, top);
  }

  /**
   * The Discernment Elixir's pick (issue #346): the chosen practice is replaced by a draw from the treasure on the loot stream
   * (`rerollPractice`, the reroll core), and the flask is drunk. A refusal keeps the flask.
   */
  private resolveDiscern(id: string, flask: Flask) {
    const r = rerollPractice(this.inventory, this.pools, id, 'treasure', this.rng.stream('loot'));
    if (!r) { sfx.denied(); this.hud.toast('potion.discernment-elixir.refused'); return; }
    // a checkpoint lasts while a practice that carries the checkpoint tag is held (loseItem's rule)
    if (this.respawn && !this.inventory.hasTag(CHECKPOINT_TAG)) this.setRespawn(null);
    this.spend(flask);
    if (this.player.dead) return;
    this.showGain(r.added, r.gain);
  }

  /**
   * The Elixir of Choice's pick (issue #347): the chosen practice is gained (`gainChosen`) and the flask is drunk. Refused,
   * flask kept, when the practice is no longer one `choiceOffers` lists.
   */
  private resolveChoice(id: string, flask: Flask) {
    const offered = choiceOffers([...this.runItemById.values()], this.inventory, this.pools, CHOICE_MAX_QUALITY).includes(id);
    const gain = offered ? gainChosen(this.inventory, this.pools, id) : null;
    if (!gain) { sfx.denied(); this.hud.toast('potion.elixir-of-choice.refused'); return; }
    this.spend(flask);
    if (this.player.dead) return;
    this.showGain(id, gain);
  }

  private resolvePresenceOffer(accept: boolean) {
    if (this.pendingRebirth) { this.resolveRebirth(accept); return; }
    if (this.pendingLetGo) { this.resolveLetGo(accept); return; }
    if (this.pendingShed) { this.resolveShed(accept); return; }
    if (this.pendingTravel) { this.resolveTravel(accept); return; }
    const pending = this.pendingPresenceOffer;
    if (!pending) return;
    this.pendingPresenceOffer = null;
    this.hud.closePresenceOffer();
    this.input.modal = false;
    this.input.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm', 'back');
    this.input.resume();

    const e = this.enemies.list.find(enemy => enemy.id === pending.enemyId);
    // the Trickster's trade: a yes without two containers left takes nothing, and it leaves quietly (TRICKSTER.md)
    if (pending.id === 'trickster') {
      const answer = tricksterAnswer(pending.held, this.heartsHeld(), accept);
      if (answer === 'none' || answer === 'quiet') {
        if (pending.home) e?.tags.add('offer-declined');
        else if (e) this.releasePresence(e);
        return;
      }
    }
    const carried = pending.index < 0 ? undefined : this.player.hand[pending.index];
    // every object the card named must still be in its slot: nothing is taken unless the whole exchange still holds.
    const rest = pending.rest ?? [];
    const secret = pending.secret;
    const named = [carried, ...rest.map(r => this.player.hand[r.index])];
    const unlocks = secret
      ? !!e && !this.secretRevealed && !!this.secretOf(e) && secret.length === named.length
        && new Set(secret).size === secret.length && secret.every((piece, i) => {
          const part = named[i];
          return typeof part === 'object' && !isFlask(part) && secretPieceOf(part.id) === piece && !this.secretGiven.has(piece);
        })
      : unlocksPresence(pending.id, carried) && rest.every(r => unlocksPresence(pending.id, r.carried));
    const outcome = offerOutcome(pending.id, accept, {
      present: !!e?.alive && (!!pending.home || e.tags.has('presence')),
      met: pending.home ? this.homeMeetings.done.has(pending.id) : !secret && !!e?.tags.has('met'),
      sameCarried: carried === pending.carried && rest.every(r => this.player.hand[r.index] === r.carried),
      unlocks,
    });
    if (outcome === 'stale' || !e) {
      // Make the refusal a real exit. Proximity must not immediately replace the card just dismissed.
      if (pending.id === 'cartographer') e?.tags.add('offer-declined');
      this.hud.toast('presence.offer.stale');
      return;
    }
    if (pending.home) {
      if (outcome === 'accept') { this.acceptHome(e, pending.id, carried === undefined ? [] : [{ index: pending.index, carried }, ...rest]); return; }
      sfx.denied();
      e.tags.add('offer-declined');
      if (pending.id === 'trickster') this.hud.presenceCard(PRESENCE_TALK.trickster.name, ['presence.trickster.home.decline']);
      return;
    }
    if (outcome !== 'accept') {
      sfx.denied();
      // the Trickster laughs and leaves with nothing taken; the others keep their place and ask again after the player
      // steps away
      if (outcome === 'leave') {
        this.hud.presenceCard(PRESENCE_TALK[pending.id].name, [PRESENCE_TALK[pending.id].farewell!]);
        this.releasePresence(e);
        return;
      }
      // Keep with a piece of the Cartographer's secret: nothing is taken, and it asks again after the player steps away
      if (secret) { e.tags.add('offer-declined'); return; }
      // Keep with the Cartographer's mind part: its free choice card opens next, and the part is not asked for again until
      // the player steps away
      if (pending.id === 'cartographer') { e.tags.add('mind-declined'); return; }
      e.tags.add('offer-declined');
      return;
    }

    // the Cartographer's secret: the piece is taken; with both, the secret room shows on the map
    if (secret) { this.acceptSecretPieces(e, [pending.index, ...rest.map(r => r.index)], secret); return; }
    // the Cartographer's chart: the mind part is taken, and the whole floor is charted
    if (pending.id === 'cartographer') { this.acceptCartographerMind(e, pending.index); return; }
    // the Gardener takes what the card names, one, two or all three; the rest is asked on a later visit (GARDENER.md). A
    // partial give leaves the card until the player steps away and returns. Only the whole agreement completes the exchange,
    // and then the Gardener leaves below (leavesAfterOffer, owner, #640).
    if (pending.id === 'gardener') {
      const taken = [carried, ...rest.map(r => r.carried)].filter((c): c is number => typeof c === 'number');
      const given = [...(this.gardenGiven.get(e.id) ?? []), ...taken];
      this.gardenGiven.set(e.id, given);
      const left = gardenerAsks(given);
      if (left.length) {
        for (const i of [pending.index, ...rest.map(r => r.index)].sort((a, b) => b - a)) this.player.removeAt(i);
        this.hands.placed();
        this.particles.burst(e.body.x, e.body.y + 1.2, e.body.z, pal('mat.grass.base'), 6, 1, 0.05);
        e.tags.add('offer-declined');
        this.hud.presenceCard(PRESENCE_TALK.gardener.name, ['presence.gardener.more'], { item: left.map(m => materialName(m)).join(', ') });
        return;
      }
    }

    // the Child's two answers: the consent to build, and later the gift (acceptChild)
    if (pending.id === 'child') { this.acceptChild(e); return; }

    // the Trickster's price is a red heart container, not a part (payTricksterContainer)
    if (pending.id === 'trickster') this.payTricksterContainer();

    // a gift asks for no part: nothing leaves the hand; a multi-part agreement takes every named part, last slot first
    if (pending.index >= 0) {
      for (const i of [pending.index, ...rest.map(r => r.index)].sort((a, b) => b - a)) this.player.removeAt(i);
      this.hands.placed();
    }
    const color = typeof carried === 'object' && !isFlask(carried) ? carried.color : pal('bone.dim');
    const eye = this.player.eye, fwd = this.player.forward;
    this.particles.burst(eye.x + fwd.x * 0.6, eye.y - 0.4, eye.z + fwd.z * 0.6, color, 10, 1.2, 0.05);
    const talk = PRESENCE_TALK[pending.id];
    this.meet(e);
    // the Listener's pact: the first one is saved, and the Mind Crafter blocks count from it (ACHIEVEMENTS §1)
    if (pending.id === 'listener') this.keeper.recordPact();
    if(this.journalAuthentic())this.egoJournal.pact(pending.id);
    if (talk.drops) this.dropPresenceReward(pending.id, e);
    this.particles.burst(e.body.x, e.body.y + 1.2, e.body.z, pal('light.gold'), 8, 1.2, 0.05);
    if (leavesAfterOffer(pending.id)) this.releasePresence(e);
    // the Listener's Lesson: once it has left, its choice card asks which path weighs (lesson.ts)
    if (pending.id === 'listener') { this.askLesson(); return; }
    const mended = this.mendedNow;
    this.mendedNow = false;
    const lines: readonly MessageKey[] = mended ? [...talk.lines, 'presence.mender.return'] : talk.lines;
    this.hud.presenceCard(talk.name, this.exchangeLines(lines));
  }

  /** A choice card's answer (index into the presence's options) or a decline (-1). The Cartographer's map answer charts its
   *  floor (acceptCartographerMind), and it leaves unless a secret is still open. A decline takes nothing, and the presence
   *  asks again only after the player steps away. The Elder's answers are its own (answerElder). */
  private resolvePresenceChoice(index: number) {
    if (this.pendingHeldChoice) { this.resolveHeldChoice(index); return; }
    const pending = this.pendingPresenceChoice;
    if (!pending) return;
    this.pendingPresenceChoice = null;
    this.hud.closePresenceOffer();
    this.input.modal = false;
    this.input.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm', 'back');
    this.input.resume();
    // the Listener has already left with its reward: its Lesson needs no body
    if (pending.id === 'listener') { this.answerLesson(index); return; }
    const e = this.enemies.list.find(enemy => enemy.id === pending.enemyId);
    const outcome = choiceOutcome(index, PRESENCE_CHOICE[pending.id]?.options.length ?? 0, { present: !!e?.alive && !!e?.tags.has('presence'), met: !!e?.tags.has('met') });
    if (outcome === 'stale' || !e) { this.hud.toast('presence.offer.stale'); return; }
    if (outcome === 'wait') {
      sfx.denied();
      e.tags.add('offer-declined');
      return;
    }
    const talk = PRESENCE_TALK[pending.id];
    // the Cartographer's one answer: the map of its floor, for a part of the mind in hand (CARTOGRAPHER.md)
    if (pending.id === 'cartographer') {
      const mind = findPresenceOffer('cartographer', this.player.hand);
      if (index !== 0 || mind?.carried === undefined) {
        e.tags.add('offer-declined');
        this.hud.presenceCard(talk.name, ['presence.cartographer.map.need']);
        return;
      }
      this.acceptCartographerMind(e, mind.index);
      return;
    }
    this.meet(e);
    this.particles.burst(e.body.x, e.body.y + 1.2, e.body.z, pal('light.gold'), 8, 1.2, 0.05);
  }

  /** The Elder's encounter (ELDER.md): its two lines of introduction, then one random page of the book, read as messages (issue
   *  #470). A page left in the middle is kept for the run: a return reads the same page from the same message. The page is drawn
   *  from a fork of the run's root, one per encounter. */
  private startElder(e: Enemy) {
    const pages = elderBookPages(), home = isResident(e);
    const drawn = (): string => home ? homeElderPage(this.rng, pages, this.elderEncounters) : pages[elderPageOf(this.rng, this.elderEncounters++, pages)];
    let place = elderResume(home ? this.homeMeetings.page : this.elderProgress, drawn);
    // a kept page that the pool no longer holds (a change of build) is read afresh
    if (elderPageMessages(place.page) === undefined) place = elderResume(null, drawn);
    this.keepElderPlace(e, place);
    this.elderStory = { reading: new ElderReading(elderPageMessages(place.page) ?? 0, place.block), page: place.page, enemyId: e.id };
    e.tags.add('answering');
    this.input.modal = true;
    this.input.unlockFor();
    this.hud.presenceCard(PRESENCE_TALK.elder.name, PRESENCE_TALK.elder.lines, undefined, undefined, () => this.elderMessage());
  }

  private keepElderPlace(e: Enemy | undefined, place: ElderPlace) {
    if (e && isResident(e)) this.homeMeetings.page = place;
    else this.elderProgress = place;
  }

  /** The current message of the reading, on the listening card: revealed letter by letter, with "Continue listening" enabled
   *  after ELDER_CONTINUE_MS and "Stop listening" always (hud.presenceListen). */
  private elderMessage() {
    const elder = this.elderStory;
    const now = elder?.reading.now;
    if (!elder || now === undefined) return;
    this.hud.presenceListen(PRESENCE_TALK.elder.name, () => this.elderText(elder.page, elder.reading.messages, now));
  }

  /** "Continue listening" (Enter, the pad's A, the button), once it is enabled: the message is heard, and the next one is read. */
  private elderContinue() {
    if (!this.elderStory || !this.hud.listenReady) return;
    this.elderRead();
  }

  /** A message was heard: the next one, or, after the last, the reward (once per run) and the page is finished, with the Elder's
   *  last words. Nothing is given before the last message is heard. */
  private elderRead() {
    const elder = this.elderStory;
    if (!elder) return;
    if (!elder.reading.confirm()) { this.elderMessage(); return; }
    const e = this.enemies.list.find(enemy => enemy.id === elder.enemyId);
    if (e && isResident(e)) {
      this.endElder();
      this.completeHome(e, 'elder', ['presence.elder.done']);
      return;
    }
    if (e && !this.elderGiven) {
      this.meet(e);
      this.dropElderReward(e);
      this.elderGiven = true;
    }
    this.elderProgress = null;
    this.endElder();
    this.hud.presenceCard(PRESENCE_TALK.elder.name, ['presence.elder.done']);
  }

  /** "Stop listening" (Escape, the pad's B, the button), or Back: the encounter ends with nothing given before the last message is
   *  heard. The page's place is kept for the return (elderProgress). The Elder stays, and asks again only after the player steps
   *  away and returns. */
  private leaveElder() {
    const elder = this.elderStory;
    if (!elder) return;
    elder.reading.leave();
    const e = this.enemies.list.find(enemy => enemy.id === elder.enemyId);
    if (!elder.reading.done) this.keepElderPlace(e, { page: elder.page, block: elder.reading.position });
    e?.tags.add('offer-declined');
    this.hud.dismissBanner();
    this.endElder();
  }

  /** The Elder's encounter is over: the reading and its answering tag are released, and the input is back in play. */
  private endElder() {
    const elder = this.elderStory;
    this.elderStory = null;
    this.enemies.list.find(enemy => enemy.id === elder?.enemyId)?.tags.delete('answering');
    this.input.modal = false;
    this.input.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm', 'back');
    this.input.resume();
  }

  /** The reward of the page's last block (ELDER.md): a practice of quality three or four, or two special hearts. */
  private dropElderReward(e: Enemy) {
    const gift = rollElderGift(this.rng.stream('drops'));
    const rewards: GiftReward[] = gift.kind === 'item'
      ? [{ type: 'item', item: gift.item }]
      : gift.hearts.map(heart => ({ type: 'heart' as const, heart }));
    this.launchGiftPickups(e, rewards);
    sfx3.reveal();
  }

  /** The Elder keeps talking to the player until its reward is given: a met Elder is not silent before that. */
  private elderReads(e: Enemy): boolean {
    return e.def === 'elder' && !this.elderGiven;
  }

  /** One message of the page, in the book's language, with `{action}` placeholders filled with the labels of the player's
   *  device (sotano-book). The messages are cut from the page's sentences (bookPageMessages). */
  private elderText(page: string, count: number, index: number): string {
    const lang = this.bookLang(), device = activeDevice();
    const raw = bookPageMessages(lang, page, count)[index] ?? '';
    return fillControls(raw, action => bookMessage(lang, controlLabelKey(action, device)) ?? action);
  }

  /** The book's language for the Elder's lines: the player's language, English or Spanish. */
  private bookLang(): Lang {
    return locale() === 'es' ? 'es' : 'en';
  }

  /** The Listener's Lesson (LISTENER.md, decided by agent): after its reward, the choice card asks which path weighs on the
   *  player. It opens the same card as the Elder's, with "Not now" to leave it. */
  private askLesson() {
    this.pendingPresenceChoice = { id: 'listener', enemyId: -1 };
    this.choiceGuard.open();
    this.hud.presenceChoiceCard(PRESENCE_TALK.listener.name, LISTENER_LESSON_CHOICE.question, LISTENER_LESSON_CHOICE.options);
    this.input.modal = true;
    this.input.unlockFor();
  }

  /** The Lesson's answer: a path gives its Lesson in words, and the run has heard a Lesson, so the crown of the tree will
   *  give the Covenant's Light (reachCrown). "Not now" gives no Lesson, and never takes back the reward that already
   *  dropped. Draws no randomness. */
  private answerLesson(index: number) {
    const talk = PRESENCE_TALK.listener;
    const path = lessonPathOf(index);
    if (path === null) { this.hud.presenceCard(talk.name, this.exchangeLines([talk.lines[1]])); return; }
    this.heardLesson = true;
    const eye = this.player.eye;
    this.particles.burst(eye.x, eye.y - 0.4, eye.z, pal('light.gold'), 8, 1.2, 0.05);
    this.hud.presenceCard(talk.name, this.exchangeLines([lessonLine(path), talk.lines[1], 'presence.listener.crown']));
  }

  /** The Light's one trigger (COVENANT.md; owner, #228, D4): the body enters a story of the giant tree. In the crown, in a
   *  run that has heard a Listener's Lesson, the Covenant's Light is kept, once. The crown's layout is the tree's; this only
   *  reads the story the body is in. */
  private reachCrown(story: string) {
    if (!crownGivesLight(story, this.heardLesson) || this.covenant.includes('light')) return;
    this.keepCovenantPiece('crown');
    const b = this.player.body;
    this.particles.burst(b.x, b.y + 1.6, b.z, pal('light.gold'), 16, 1.6, 0.05);
    sfx3.reveal();
    this.hud.toast('covenant.light.crown');
  }

  /** Chart the floor for a mind part; an unfinished secret keeps the Cartographer available (#570). */
  private acceptCartographerMind(e: Enemy, index: number) {
    const talk = PRESENCE_TALK.cartographer;
    this.player.removeAt(index);
    this.hands.placed();
    this.meet(e);
    const floor = this.floors.get(this.rooms.get(e.room)?.floor ?? -1);
    if (floor) for (const r of floor.rooms) this.starMarks.charted.add(r.id);
    this.hud.setCharted(this.starMarks.charted);
    sfx3.reveal();
    this.particles.burst(e.body.x, e.body.y + 1.2, e.body.z, pal('light.gold'), 8, 1.2, 0.05);
    const t0 = this.dw.terrain, place = t0 ? this.revealWay({ x: t0.cx, z: t0.cz }) : null;
    this.hud.presenceCard(talk.name, ['presence.cartographer.chart.whole', talk.lines[1], ...(place ? ['presence.cartographer.way' as const] : [])], place ? { place } : undefined);
    if (!this.secretOf(e) || this.secretRevealed) this.releasePresence(e);
  }

  /** The secret room on the Cartographer's floor (issue #414), or null when the floor holds none. */
  private secretOf(e: Enemy) {
    const floor = this.rooms.get(e.room)?.floor;
    return floor === undefined ? null : this.floors.get(floor)?.secret ?? null;
  }

  /** Offer at most one of each missing ingredient (issue #570), top of the hand first. Both can be given together. */
  private secretPiecesInHand(e: Enemy): (OfferPick & { piece: SecretPiece })[] {
    const picks: (OfferPick & { piece: SecretPiece })[] = [];
    if (this.secretRevealed || !this.secretOf(e)) return picks;
    const hand = this.player.hand, accounted = new Set(this.secretGiven);
    for (let index = hand.length - 1; index >= 0 && accounted.size < 2; index--) {
      const carried = hand[index];
      if (typeof carried !== 'object' || isFlask(carried)) continue;
      const piece = secretPieceOf(carried.id);
      if (!piece || accounted.has(piece)) continue;
      picks.push({ index, carried, piece });
      accounted.add(piece);
    }
    return picks;
  }

  /** A validated offer is taken once. A partial exchange confirms the missing piece and ends the current approach. */
  private acceptSecretPieces(e: Enemy, indices: number[], pieces: readonly SecretPiece[]) {
    const secret = this.secretOf(e), from = this.rooms.get(e.room);
    if (!secret || !from) return;
    const talk = PRESENCE_TALK.cartographer;
    for (const index of indices.sort((a, b) => b - a)) this.player.removeAt(index);
    this.hands.placed();
    for (const piece of pieces) this.secretGiven.add(piece);
    e.tags.add('offer-declined');
    // Keep the new hand and progress together at the first calm frame after the reply is read.
    this.runSave?.request();
    this.particles.burst(e.body.x, e.body.y + 1.2, e.body.z, pal('brass.hi'), 8, 1.2, 0.05);
    if (this.secretGiven.size < 2) {
      this.hud.presenceCard(talk.name, [this.secretGiven.has('silk') ? 'presence.cartographer.secret.shell' : 'presence.cartographer.secret.silk']);
      return;
    }
    this.secretRevealed = true;
    if(this.journalAuthentic()){this.egoJournal.secret('hidden-room');this.egoJournal.pact('cartographer');}
    this.markSecret(secret);
    this.meet(e);
    sfx3.reveal();
    const dir = directionOf(secret.gx - from.gx, secret.gz - from.gz);
    this.hud.presenceCard(talk.name, ['presence.cartographer.secret.revealed', 'presence.cartographer.secret.dig'], { dir: t(`dir.${dir}` as MessageKey) });
    if (this.starMarks.charted.has(e.room)) this.releasePresence(e);
  }

  private markSecret(secret: SecretRoom) {
    this.starMarks.secret = { floor: secret.floor, gx: secret.gx, gz: secret.gz };
  }

  /** Submerged exterior and the space beyond the world edge are uncharted, even at a dungeon floor's elevation. */
  exteriorMapSubmerged(): boolean {
    const terrain = this.dw?.terrain;
    if (!terrain || this.world !== this.dw || this.realm !== 'dungeon') return false;
    const { x, y, z } = this.player.body;
    return terrain.beyondEdge(x, z) || (terrain.voidAt(x, z) && this.elementAt(x, y + this.player.eyeHeight, z)?.key === 'water');
  }

  /** Realm precedes height: the coast can be below floor 0 and the mountain can be as high as the crown. */
  exteriorMapZone() {
    const t = this.dw?.terrain;
    if (!t || this.world !== this.dw || this.realm !== 'dungeon') return null;
    const {x, y, z} = this.player.body;
    return outerMapZone(t.biomes.outerLandmarks, t.surfaceY, x, y, z, t.biomeAt(x,z));
  }

  /** Prescience reads the current run's real entrances, only beyond the exterior horizon cue. */
  prescienceCompass(): PrescienceFrame | null {
    if (this.stats.get('prescience') < 1 || !this.outdoors()) return null;
    const terrain = this.dw.terrain!, { x, z } = this.player.body;
    // Use the same radial boundary and terrain origin as the journey cue, not its playback state.
    if (!reachesHorizon(Math.hypot(x - terrain.cx, z - terrain.cz))) return null;
    return prescienceFrame({ x, z }, this.player.yaw, { x: terrain.cx + 0.5, z: terrain.cz + 0.5 }, terrain.biomes.outerLandmarks, this.exteriorMapZone());
  }

  private aboveRoots(): boolean {
    const terrain = this.dw?.terrain;
    if (!terrain || this.player.dead || !this.below || this.world !== this.dw) return false;
    const { x, y, z } = this.player.body;
    // Use the local ground, not the dungeon bands: both the coast and high mountain have different elevations.
    return y >= terrain.groundAt(Math.floor(x), Math.floor(z)) - 3 && (terrain.voidAt(x, z) || bandOf(y) === SURFACE);
  }

  private outdoors(): boolean {
    if (!this.aboveRoots()) return false;
    const terrain = this.dw.terrain!, { x, y, z } = this.player.body;
    if (terrain.voidAt(x, z)) return true;
    const trunk = this.tree.hallSection(Math.max(0, this.tree.storyAt(y))).r;
    return Math.hypot(x - terrain.cx - 0.5, z - terrain.cz - 0.5) > trunk + 0.5;
  }

  /** The star map's view (D15): the floor you stand on under the ground, the crown above it. Read when the tab opens. */
  starMap(showPickups = false): StarMap {
    if (this.exteriorMapSubmerged()) return { kind: 'uncharted' };
    const b = this.player.body;
    const zone = this.exteriorMapZone();
    if (zone) return { kind: 'outer', zone, cells: outerMapSlice(b.x, b.y, b.z, (x, y, z) => this.dw.solid(x, y, z)), marks: this.outerMarks() };
    const round = this.roundMap();
    if (round === null) return { kind: 'uncharted' };
    if (round !== 'grid') return { kind: 'round', map: round, x: b.x, z: b.z, sky: this.realm === 'sky' };
    const floor = this.floors.get(this.depth);
    if (this.realm === 'dungeon' && bandOf(b.y) !== SURFACE && floor) {
      const model = floorStarMap(floor, this.depth, this.visited, this.room, this.starMarks);
      if (showPickups) model.markers = floorMapPickups(this.pickups.list, this.visited, q => bandOf(q.y) === this.depth
        ? mapPlace(floor, q.x, q.y, q.z).room : -1);
      return model;
    }
    const t = this.tree, L = t.leaves;
    const ox = t.cx - (GROUND.sx >> 1), oz = t.cz - (GROUND.sz >> 1);
    const [stx, stz] = t.stairAt(TREE_STORIES.length - 2);
    return {
      kind: 'crown', sx: GROUND.sx, sz: GROUND.sz, centre: [t.cx - ox, t.cz - oz], trunk: TREE_STORIES[0].r, crown: [54, (GROUND.sz >> 1) - 2],
      leaves: { x0: L.x0 - ox, z0: L.z0 - oz, w: L.w, d: L.d }, stair: [stx - ox, stz - oz],
      pads: t.pads.map(p => ({ x: p.x - ox, z: p.z - oz, up: p.up === true })),
      here: this.realm === 'dungeon' ? [Math.floor(b.x) - ox, Math.floor(b.z) - oz] : null,
    };
  }

  /** The HUD's map for where the body is (HUD.md "The round map"): a round map of the giant tree's story above the
   *  ground (inside the trunk at its foot, anywhere above it) or of the sky's deck and halls; 'grid' for the floors'
   *  map of rooms (under the ground, and on the surface outside the trunk); null where there is no map (Totality's
   *  platforms). The map's base is cached by its id, so a frame allocates nothing while nothing on it changes. */
  roundMap(): RoundMap | 'grid' | null {
    const b = this.player.body;
    if (this.realm === 'sky') {
      const sky = this.sky;
      const n = sky ? sky.floorAt(b.y) : 7;
      if (!sky || n > 5) return null;
      const won = new Set(sky.creatures?.all().filter(a => a.role === 'deity' && a.side === 'ally').map(a => a.animal) ?? []);
      const open = sky.plans.floors.map(f => won.has(f.animal));
      const id = `sky:${n}:${open.map(o => (o ? 1 : 0)).join('')}`;
      if (this.roundCache?.id !== id) {
        const t = sky.plans.tree;
        this.roundCache = skyRoundMap({
          clouds: sky.cloudAscent, cx: SKY_AXIS.x, cz: SKY_AXIS.z, halls: t.halls, trunkRadius: y => t.trunkRadius(y), door: t.door, gates: t.gates,
          places: sky.plans.floors.map(f => f.graph.places),
        }, n, open);
      }
      return this.roundCache;
    }
    const t = this.tree;
    if (!t || bandOf(b.y) !== SURFACE) return 'grid';
    const i = t.storyAt(b.y);
    if (i < 0 || (i === 0 && Math.hypot(b.x - t.cx, b.z - t.cz) > TREE_STORIES[0].r + 0.5)) return 'grid';
    const gifts = [this.leavesGift, ...this.branchGifts].filter((g): g is Pickup => !!g && !g.taken && !!g.item && t.storyAt(g.y) === i)
      .map(g => [Math.floor(g.x), Math.floor(g.z)] as const);
    const id = `tree:${i}:${t.pads.length}:${gifts.map(g => g.join(',')).join(';')}`;
    if (this.roundCache?.id !== id) {
      const section = t.hallSection(i);
      this.roundCache = treeRoundMap({
        cx: t.cx, cz: t.cz, stories: TREE_STORIES.map((s, k) => k === i ? { ...s, r: section.r } : s),
        wall: section.wall, stairAt: k => t.stairAt(k),
        branches: t.branchPlans, ballR: BALL_R, leaves: t.leaves, crown: [CROWN_RX, t.cz - 2], canopyFloor: CANOPY_FLOOR_R,
        starsDisc: STARS_DISC_R, pads: t.pads,
      }, i, gifts);
    }
    // Height alone never makes a tree story (issue #893): a high jump or a hill in the forest keeps the surface map
    // unless the body stands within that story's own map (the trunk, the branches, the crown or the stars' pads).
    if (!roundMapCovers(this.roundCache, b.x, b.z)) return 'grid';
    return this.roundCache;
  }

  /** The red heart containers and the other hearts the player holds now: what the Trickster reads at each approach. */
  private heartsHeld(): HeartsHeld {
    const p = this.player;
    return { containers: this.stats.get('maxHearts'), others: p.layers.length + (p.blood ? 1 : 0) + (p.starT > 0 ? 1 : 0) };
  }

  /** A hidden Trickster neither talks nor offers (updatePresences skips it) and does not hold the player (pushPresences).
   *  Checked every frame, so it follows the player's hearts at each approach (TRICKSTER.md). */
  private syncTricksterVisibility() {
    const hidden = !tricksterVisible(this.heartsHeld());
    for (const e of this.enemies.list) {
      if (e.alive && e.def === 'trickster' && !isResident(e) && e.hidden !== hidden) this.enemies.hide(e, hidden);
    }
  }

  /** The Trickster's price: one red heart container, taken from the player's maximum health. The current health is clamped
   *  to the new maximum, so it is never left above it. The stat's own limit keeps at least one container. */
  private payTricksterContainer() {
    this.stats.add({ stat: 'maxHearts', layer: 'add', value: -TRICKSTER_CONTAINER_PRICE, source: TRICKSTER_SOURCE });
    this.player.hp = healthWithin(this.player.hp, this.maxHp);
  }

  /** The reward of an accepted offer, rolled when the offer is accepted, not while the floor is built. The Listener's
   *  15/75/10 table is unchanged (LISTENER.md); the Trickster's and the Wanderer's are seeded weighted tables (their docs). */
  private dropPresenceReward(id: PresenceId, e: Enemy) {
    // the Mender's piece is an item, kept when it is picked up (thread.ts); the others are kept on the exchange
    if (id !== 'mender') this.keepCovenantPiece(id);
    const rng = this.rng.stream('drops');
    if (id === 'listener') return this.dropListenerReward(e);
    if (id === 'trickster') this.launchGiftPickups(e, [{ type: 'item', item: rollTricksterPractice(rng) }]);
    else if (id === 'wanderer') {
      const gift = rollWandererGift(rng);
      this.launchGiftPickups(e, [gift.kind === 'item' ? { type: 'item', item: gift.item } : { type: 'heart', heart: gift.heart }]);
    } else if (id === 'child') {
      const gift = rollChildGift(rng);
      this.launchGiftPickups(e, [gift.kind === 'item' ? { type: 'item', item: gift.item } : { type: 'heart', heart: gift.heart }]);
    } else if (id === 'mender') {
      const gift = rollMenderGift(rng);
      const rewards: GiftReward[] = [gift.kind === 'item' ? { type: 'item', item: gift.item } : { type: 'heart', heart: gift.heart }];
      // the Covenant's Thread, dropped once beside the gift, as an item (owner, #228, D10); it draws no randomness
      const thread = this.runItemById.get(MENDERS_THREAD);
      if (thread && menderDropsThread(this.covenant, this.threadDropped, this.inventory.has(MENDERS_THREAD))) {
        this.threadDropped = true;
        rewards.push({ type: 'item', item: thread });
      }
      this.launchGiftPickups(e, rewards);
      this.mendReleased(e);
    }
    sfx3.reveal();
  }

  /** The Mender's integration (MENDER.md; owner, #228, D9): the last projection released on the Mender's floor comes back
   *  beside it as an ally (part of the self), once, with the gold seam of what was mended. Nothing comes back when nothing
   *  was released there. It draws no randomness. */
  private mendReleased(mender: Enemy) {
    const r = this.rooms.get(mender.room);
    const id = r ? projectionToMend(this.releases.on(r.floor)) : null;
    const def = id ? ENEMY_BY_ID.get(id) : undefined;
    if (!r || !def) return;
    const b = mender.body, player = this.player.body;
    // beside the Mender, on the side away from the player, so it does not stand in the player's way
    const a = Math.atan2(b.z - player.z, b.x - player.x);
    const x = b.x + Math.cos(a) * 1.2, z = b.z + Math.sin(a) * 1.2;
    // it comes back in the tier it was released in (TIERS.md): its numbers, its white ally body
    const tier = this.releases.lastTier(r.floor), s = tierStats(def, tier);
    const e = this.enemies.spawn(def, this.actors.newId(), r.id, x, b.y, z, s.hp, s.speed, s.contactDamage, new Set([MENDED_TAG]), tier);
    e.spawning = 0;
    this.actors.add(e);
    this.setFaction(e, 'self', 'mender');
    this.seeVariation(e);
    this.particles.burst(x, b.y + 1, z, pal('light.gold'), 16, 1.6, 0.05);
    this.mendedNow = true;
  }

  /** The gold seam of each mended ally (DECISIONS.md §14.4): one gold mote rises from its body every 0.6 s, under 2 Hz. */
  private updateSeams(dt: number) {
    this.seamT -= dt;
    if (this.seamT > 0) return;
    this.seamT = MENDED_SEAM_S;
    for (const e of this.enemies.list) {
      if (!e.alive || e.faction !== 'self' || !e.tags.has(MENDED_TAG)) continue;
      const b = e.body;
      this.particles.burst(b.x, b.y + b.h * 0.6, b.z, pal('light.gold'), 1, 0.4, 0.04);
    }
  }

  /** The Gardener waits on the surface, once per run, at one seeded quiet spot of the plain (GARDENER.md, gardener-spot.ts).
   *  A seed with no suitable spot has no Gardener. Its room is -1: no room holds it. */
  private spawnGardener() {
    const ground = gardenGroundOf(this.dw);
    const spot = ground ? gardenerSpotOf(this.rng, ground) : null;
    if (!spot) return;
    const def = PRESENCE_BY_ID.get('gardener')!;
    const e = this.enemies.spawn(def, this.actors.newId(), -1, spot.x + 0.5, spot.y, spot.z + 0.5, birthHp(def), def.speed, 0, new Set(['presence']));
    e.faction = 'neutral';
    e.spawning = 0;
    this.actors.add(e);
    this.firstTime('bestiary', def.id);
  }

  /** The Mender comes to the first vault the player opens on its floor (MENDER.md, proposed): once that vault's Boundary
   *  has left, the Mender stands where the Boundary stood. It comes once per run. The floor is read from the run's root. */
  private summonMender(room: number, at: { x: number; y: number; z: number }) {
    const r = this.rooms.get(room);
    if (!r || !menderComesTo(this.rng, r.floor, this.menderCame)) return;
    this.menderCame = true;
    const def = PRESENCE_BY_ID.get('mender')!;
    const e = this.enemies.spawn(def, this.actors.newId(), room, at.x, at.y, at.z, birthHp(def), def.speed, 0, new Set(['presence']));
    e.faction = 'neutral';
    e.spawning = 0;
    this.actors.add(e);
    // the Mender is not placed with the floor, so its bestiary first time is recorded when it comes (COMPLETION.md)
    this.firstTime('bestiary', def.id);
    this.particles.burst(at.x, at.y + 1.2, at.z, pal('light.gold'), 12, 1.6, 0.05);
  }

  /** The Child's two answers. The first is the consent: from this count of placed blocks on, the Child watches the player
   *  build (CHILD_BUILD_BLOCKS). The second, once that many came, is the exchange: its gift, and it leaves (owner, #640). */
  private acceptChild(e: Enemy) {
    const talk = PRESENCE_TALK.child;
    const mark = this.childBuilds.get(e.id);
    if (mark === undefined) {
      this.childBuilds.set(e.id, this.builds.mark());
      // this card is the answer for this approach: the progress card waits until the player steps away and back
      e.tags.add('answering');
      this.particles.burst(e.body.x, e.body.y + 1.2, e.body.z, pal('light.gold'), 8, 1.2, 0.05);
      this.hud.presenceCard(talk.name, ['presence.child.start']);
      return;
    }
    this.childBuilds.delete(e.id);
    this.meet(e);
    this.dropPresenceReward('child', e);
    this.particles.burst(e.body.x, e.body.y + 1.2, e.body.z, pal('light.gold'), 8, 1.2, 0.05);
    // the exchange is complete: the Child leaves in the frame its gift appears, and its card says its last lines
    this.releasePresence(e);
    this.hud.presenceCard(talk.name, this.exchangeLines(talk.lines));
  }

  /** The world cells of a room's circuit (the Wanderer's loop, WANDERER.md), in order, or undefined for a room without one.
   *  Cached per room, so the walk reads the same list every frame. */
  private circuitOf(room: { template: string; x0: number; z0: number; flipX: boolean; flipZ: boolean } | undefined): [number, number][] | undefined {
    if (!room) return undefined;
    let cells = this.circuits.get(room);
    if (cells === undefined) {
      const t = ROOM_TEMPLATES.find(q => q.id === room.template);
      cells = (t && circuitCells(t, room)) ?? null;
      this.circuits.set(room, cells);
    }
    return cells ?? undefined;
  }

  /** The Wanderer's first meeting (WANDERER.md): a line that invites the player to share the road, and no offer and no
   *  gift. It starts walking its circuit at once; the lap starts with the first frame the player is in reach, and the
   *  gift comes at the end of one lap (updateWanderers, completeWanderer). */
  private meetWanderer(e: Enemy) {
    e.tags.add('walking');
    e.tags.add('wanderer-wait');
    this.wanderLaps.set(e.id, new WanderLap());
    this.particles.burst(e.body.x, e.body.y + 1.2, e.body.z, pal('light.gold'), 8, 1.2, 0.05);
    this.hud.presenceCard(PRESENCE_TALK.wanderer.name, [PRESENCE_TALK.wanderer.lines[0]]);
  }

  /** While a Wanderer walks (WANDERER.md): a player who stays within FOLLOW_REACH of it counts its cells, and a lap of the
   *  whole circuit gives the gift. Letting go for longer than FOLLOW_GRACE ends the lap (WanderLap). */
  private updateWanderers(dt: number) {
    const b = this.player.body;
    for (const e of [...this.enemies.list]) {
      const lap = this.wanderLaps.get(e.id);
      if (!e.alive || !lap || !e.tags.has('walking')) continue;
      // The invitation can cover the screen for longer than FOLLOW_GRACE. Begin only when it is closed.
      if (e.tags.has('wanderer-wait')) {
        if (this.hud.bannerOpen) continue;
        e.tags.delete('wanderer-wait');
      }
      const near = Math.hypot(e.body.x - b.x, e.body.z - b.z) <= FOLLOW_REACH && Math.abs(e.body.y - b.y) <= FOLLOW_HEIGHT;
      const loop = this.circuitOf(this.rooms.get(e.room));
      if (!loop) continue;
      if (lap.observe(near, e.seq, loop.length, dt)) this.completeWanderer(e);
    }
  }

  /** The end of one lap: the gift (the same roll as any gift, dropPresenceReward), the meeting, and the Wanderer leaves in the
   *  same frame, with its thanks. Once per Wanderer: the lap is dropped with it. */
  private completeWanderer(e: Enemy) {
    this.wanderLaps.delete(e.id);
    this.meet(e);
    this.dropPresenceReward('wanderer', e);
    this.particles.burst(e.body.x, e.body.y + 1.2, e.body.z, pal('light.gold'), 8, 1.2, 0.05);
    this.releasePresence(e);
    this.hud.presenceCard(PRESENCE_TALK.wanderer.name, ['presence.wanderer.2']);
  }

  /** The Listener's reward is chosen when its heart is accepted, not while the floor is built. */
  private dropListenerReward(e: Enemy) {
    const gift = rollListenerGift(this.rng.stream('drops'));
    const rewards = gift.kind === 'practice'
      ? [{ type: 'item' as const, item: gift.item }]
      : gift.hearts.map(heart => ({ type: 'heart' as const, heart }));
    this.launchGiftPickups(e, rewards);
    sfx3.reveal();
  }

  /** A presence whose exchange is complete leaves (owner, #640; the Trickster also when its trade is declined): it is removed
   *  from the world, so its silence leaves with it (owner decision on #65: the room returns to normal). */
  private releasePresence(e: Enemy) {
    if (!isResident(e)) this.departed.add(e.def);
    if (!this.enemies.farewell(e)) this.particles.burst(e.body.x, e.body.y + 1.5, e.body.z, pal('bone.paper'), 14, 1.6, 0.06);
    this.bus.off(null, `actor:${e.id}`);
    this.actors.remove(e.id);
    this.contacts.forget(e.id);
    this.presenceReplies.delete(e.id);
    this.wanderLaps.delete(e.id);
  }

  /** The Gardener has no room, so the save does not hold it: begin places it again on every resume (spawnGardener). Its
   *  materials are the record of its exchange (gardenGiven, kept in the save): when all three are given it has left (owner,
   *  #640), so the placed one leaves again; a partial give keeps its place, with the materials it already holds. */
  private restoreGardener(saved: readonly (readonly [number, number[]])[]) {
    const gardener = this.enemies.list.find(e => e.alive && e.def === 'gardener' && e.room === -1 && !isResident(e));
    const given = [...new Set(saved.flatMap(([, ms]) => ms))];
    if (!gardener) return;
    if (!given.length) { this.gardenGiven.clear(); return; }
    this.gardenGiven = new Map([[gardener.id, given]]);
    if (!gardenerAsks(given).length) this.releasePresence(gardener);
  }

  /** The Covenant (COVENANT.md): the piece a presence gives, if it gives one, and the toast when the set is whole. */
  private keepCovenantPiece(id: CovenantSource) {
    const before = covenantComplete(this.covenant);
    this.covenant = keepPiece(this.covenant, id);
    if (!before && covenantComplete(this.covenant)) this.hud.toast('covenant.complete');
  }

  /** The lines of a card that closes an exchange: the presence's own, and once the Covenant is whole, its memory of the
   *  player (COVENANT.md, the set effect). */
  private exchangeLines(lines: readonly MessageKey[]): readonly MessageKey[] {
    return remembersInRun(this.covenant) ? [...lines, 'covenant.remembers'] : lines;
  }

  /** A presence is met: its tag, and its place in this run's codex the first time it is met (CODEX.md). */
  private meet(e: Enemy) {
    const first = !e.tags.has('met');
    e.tags.add('met');
    const id = e.def as PresenceId;
    if (!this.codex.includes(id)) {
      this.codex.push(id);
      this.showCodex();
    }
    // once per presence encounter: the achievements count it once in the save (ACHIEVEMENTS §1)
    if (first) this.bus.emit('presenceMet', { presence: id });
  }

  private pushPresences() {
    const b = this.player.body;
    for (const e of this.enemies.list) {
      if (!e.alive || e.hidden || !(e.tags.has('presence') || e.tags.has('boundary') || isResident(e))) continue;
      // the box the presence is hit with, not its birth size (#102)
      if (b.y + b.h <= e.body.y || b.y >= e.body.y + e.body.h) continue;
      const at = pushedOut(b.x, b.z, e.body.x, e.body.z, e.body.hw / 2 + b.hw);
      if (at && !boxHits((x, y, z) => this.solid(x, y, z), at.x, b.y, at.z, b.hw, b.h)) { b.x = at.x; b.z = at.z; }
    }
  }

  /** Makes a carried item the active one (the next use targets it): a sound and a notice; slots out of the hand are ignored. */
  chooseCarried(slot: number, announceReselection = false) {
    const p = this.player;
    if (slot < 0 || slot >= p.hand.length) return;
    if (slot === p.activeIndex) {
      if (announceReselection) this.hud.toast('hand.active', { item: this.carriedName(p.active!) });
      return;
    }
    p.select(slot);
    sfx.select();
    this.hud.carriedChanged();
    this.hud.toast('hand.active', { item: this.carriedName(p.active!) });
  }

  /** The wheel and the D-pad step the active carried item through the hand, wrapping round. */
  private stepCarried(step: 1 | -1) {
    const p = this.player;
    if (p.hand.length < 2) return;
    p.cycle(step);
    sfx.select();
    this.hud.carriedChanged();
    this.hud.toast('hand.active', { item: this.carriedName(p.active!) });
  }

  private carriedName(c: Carried): string {
    if (typeof c === 'number') return materialName(c);
    if (isFlask(c)) return flaskName(c);
    return partText(c).name;
  }

  private updateLoop(dt: number) {
    tickLabs(this.labs.values(), dt);
    this.updatePortal();
    this.updateRest(dt);
    this.syncTricksterVisibility();
    this.updatePresences();
    this.updateWanderers(dt);
    this.updateSeams(dt);
    this.touchGuards();
    this.pushPresences();
    this.updateBoundaries();
    const p = this.player, b = p.body, last = this.floors.get(LAST_FLOOR)?.silence;
    const inSilence = !!last && b.x >= last.x0 && b.x <= last.x1 + 1 && b.z >= last.z0 && b.z <= last.z1 + 1 && b.y >= last.y0 - 0.5 && b.y <= last.y1 + 1;
    setMasterTarget(inSilence ? 0 : 0.35);
    if (inSilence) {
      if (!this.silenceSeen) { this.silenceSeen = true; if(this.journalAuthentic()){this.egoJournal.secret('silence');this.egoJournal.zone('silence');} this.hud.toast('toast.silence'); }
      const still = Math.hypot(b.vx, b.vz) < 0.15 && Math.abs(b.vy) < 0.2;
      this.stillT = still ? this.stillT + dt : 0;
      if (this.stillT >= SILENCE_STILL) {
        this.stillT = 0;
        p.float = true;
        this.teleport(this.tree.cx + 0.5, SURFACE_Y + SKY_LIMIT - 3, this.tree.cz + 0.5);
        this.particles.burst(b.x, b.y + 1, b.z, pal('bone.paper'), 24, 2, 0.08);
        this.hud.toast('toast.heaven');
        sfx3.reveal();
      }
    } else this.stillT = 0;
    // the cloud layer above the top pad, and the top of the dungeon's sky, lead up into the sky realm (STARS.md, SKY.md §2.4):
    // the gate runs the fade. The cloud's height is checked first, so the bounds are only built when the body is near it.
    if (this.realm === 'dungeon' && ((b.y >= (this.tree.cloud?.y ?? Infinity) && b.vy > 0) || b.y > SKY_TOP)) {
      const travel = RealmGate.check('dungeon', b, this.skyBounds(), b.vy > 0);
      if (travel) { this.gate.start(travel); return; }
    }
    // the Leaves (D14): their name, the first time you stand in them this run
    if (!this.leavesSeen && this.realm === 'dungeon' && inLeaves(b.x, b.y, b.z)) { this.leavesSeen = true; this.hud.toast('toast.leaves'); }
    // the Leaves' gift (#316) leaves once its practice is held some other way (the horse's gift): never offered twice
    const gift = this.leavesGift;
    if (gift && !gift.taken && this.realm === 'dungeon' && gift.item && this.inventory.has(gift.item.id)) this.pickups.take(gift);
    // the branches' gifts (#329, #891): a practice already held is swapped for a random body practice the player does
    // not hold (never the Triple Jump, never one waiting in another ball); with none left, its ball empties
    if (this.realm === 'dungeon') this.swapHeldBranchGifts();
    if (!this.branchesAll && this.realm === 'dungeon' && holdsAllBranchPractices(id => this.inventory.has(id))) this.branchesComplete();
    // what the HUD calls this place: a floor below, a level of the tree above, silence at the bottom
    const zone = inSilence ? 'silence' : bandOf(b.y) !== SURFACE ? '' : TREE_STORIES[Math.max(0, this.tree.storyAt(b.y))].zone;
    // a floor is named again whenever the player is on a different one: going up or down between floors already
    // visited changes neither the zone nor the deepest floor, so the zone test alone left the old floor on screen
    if (zone !== this.zone || (!zone && this.depth !== this.shownDepth)) {
      this.zone = zone;
      if (zone) this.hud.setZone(zone);
      else if (this.floors.get(this.depth)) this.hud.setFloor(this.floors.get(this.depth)!, this.depth);
      this.shownDepth = zone ? -1 : this.depth;
    }
    this.tickMusic(inSilence);
  }

  private clearOuterEpic() {
    this.outerEpic = new OuterEpicCue();
    if (!this.backdropOnly) music.outerEpic(false, true);
  }

  private tickOuterEpic(dt: number) {
    if (this.backdropOnly) return;
    const t = this.dw?.terrain, p = this.player, b = p.body;
    if (!this.below || this.dimension || p.dead || !t || !t.voidAt(Math.floor(b.x), Math.floor(b.z))) {
      music.outerEpic(this.outerEpic.update(dt, false, false, false, false));
      return;
    }
    const w = this.worm, h = w?.head;
    const worm = !!(w && h && wormSurfaced(w.visible, !!w.rider, this.wormSurface(b.x, b.y, b.z),
      Math.hypot(b.x - h.x, b.y + p.eyeHeight - h.y, b.z - h.z)));
    const port = t.biomes.village;
    const inPort = portWaterColumn(b.x, b.z, port, t.biomes.coastAxis) && t.biomeAt(b.x, b.z) === BIOME.sea;
    music.outerEpic(this.outerEpic.update(dt, inPort, this.playerMedium.head?.key === 'water', worm, this.iceGuards?.engagedAt(b) ?? false));
  }

  /** The music zone of the body's place, a few times a second (content/music/place.ts, audio/music.ts). */
  private readonly cardinalJourney = new CardinalJourney();

  private tickMusic(inSilence: boolean) {
    const ms = performance.now();
    const b = this.player.body, band = bandOf(b.y), t = this.dw?.terrain, x = Math.floor(b.x), z = Math.floor(b.z);
    const journeyEvent = this.cardinalJourney.sample(b.x, b.z, t?.cx ?? 0, t?.cz ?? 0,
      !!(this.below && !this.inSky && !this.dimension && !this.player.dead && band === SURFACE && t && !inSilence), ms);
    if (journeyEvent === 'stop') music.journey('stop');
    if (journeyEvent === 'start' && music.journey('start')) this.cardinalJourney.acceptStart();
    if (ms - this.musicAt < 250) return;
    this.musicAt = ms;
    const skyFloor = this.inSky ? this.sky?.floorAt(b.y) ?? 0 : undefined;
    const r = this.below && band >= 0 ? this.roomAt(b.x, b.y, b.z) : null;
    const outer = this.below && band === SURFACE && t?.voidAt(x, z) ? {
      biome: (Object.keys(BIOME) as (keyof typeof BIOME)[]).find(k => BIOME[k] === t.biomeAt(x, z)) ?? 'void',
      structure: t.biomes.structures.find(s => x >= s.x0 - 6 && x <= s.x1 + 6 && z >= s.z0 - 6 && z <= s.z1 + 6)?.key,
      wormDesert: inWormDesert(t.cx, t.cz, x, z), lavaTrap: b.y < SURFACE_Y + LAVA_TOP + 6, inWater: this.elementAt(b.x, b.y + 0.3, b.z)?.key === 'water',
    } : null;
    const story = this.below && band === SURFACE && !outer && this.tree && b.y > SURFACE_Y + 3 ? TREE_STORIES[Math.max(0, this.tree.storyAt(b.y))].key : null;
    music.place(musicZoneOf({
      realm: this.inSky ? 'sky' : 'dungeon', skyFloor, skyAnimal: skyFloor ? this.sky?.plans.floors[skyFloor - 1]?.animal : undefined, band, inSilence,
      room: r && { template: r.template, tollOpen: r.type === 'boss' && !!this.bossRooms.get(r.floor)?.defeated }, outer, treeStory: story, inLeaves: inLeaves(b.x, b.y, b.z),
    }, id => ROOM_TEMPLATES.find(tp => tp.id === id)), ms);
  }

  private stream(extraTreeDetail = false) {
    // a height that is not finite has no story: streaming waits, and the watch warns once a run (height-watch.ts)
    if (!this.heightWatch.check(this.player.eye.y)) return;
    const s = this.storyOf(this.player.eye.y);
    if (!Number.isFinite(s) || (s === this.story && extraTreeDetail === this.extraTreeDetail)) return;
    this.story = s;
    this.extraTreeDetail = extraTreeDetail;
    const ahead = extraTreeDetail && s < 0 && s > -TREE_STORIES.length + 1 ? 2 : 1;
    for (const n of ahead === 2 ? [s - 1, s, s + 1, s - 2] : [s - 1, s, s + 1]) {
      const i = -n - 1;
      if (i < 0 || i >= TREE_STORIES.length || this.tree.isGrown(i)) continue;
      this.growStory(i);
    }
    this.chunks.setLoadedRange(this.storyRange(s + 1)[0], this.storyRange(s - ahead)[1]);
  }

  /** Grows one of the tree's stories and what lives on it (its courses, its life, its water): `stream` on approach, and
   *  the resume of a saved run in the order the stories grew (RUN-SAVE §7). */
  private growStory(i: number) {
    this.tree.grow(i);
    const lab = this.tree.laboratory(i);
    if (lab) {
      const { x, y, z } = lab;
      this.labs.set(this.stationKey(x, y, z), newAlembic(true));
      this.alembicViews.add(x, y, z);
    }
    // the branch courses run once their story has grown (src/world/course.ts)
    if (TREE_STORIES[i].key === 'branches') this.courses = this.tree.branchPlans.filter(b => b.course).map(b => new CourseRunner(b.pieces));
    if (!this.sandbox) this.planStoryLife(i);
    // the water the tree carved (the galleries' waterfall) is meshed and woken, so it flows by rule
    for (; this.watersWoken < this.tree.waters.length; this.watersWoken++) {
      const q = this.tree.waters[this.watersWoken];
      for (let y = q.y0; y <= q.y1; y += 4) this.world.markElemDirty(q.x0, y, q.z0), this.world.markElemDirty(q.x1, y, q.z1);
      this.elements.wakeBox(q.x0, q.y0, q.z0, q.x1, q.y1, q.z1);
    }
    const [y0, y1] = this.tree.range(i);
    for (let y = y0; y <= y1 + CHUNK; y += CHUNK) for (let z = 0; z < this.world.sz + CHUNK; z += CHUNK) for (let x = 0; x < this.world.sx + CHUNK; x += CHUNK)
      this.world.markDirty(Math.min(x, this.world.sx - 1), Math.min(y, y1), Math.min(z, this.world.sz - 1));
    this.world.version++;
  }

  private storyOf(y: number) {
    const band = bandOf(y);
    return band !== SURFACE ? band : -1 - Math.max(0, this.tree.storyAt(y));
  }

  private storyRange(s: number): [number, number] {
    if (s < 0) return this.tree.range(Math.min(-s - 1, TREE_STORIES.length - 1));
    if (s > LAST_FLOOR) return [0, floorY(LAST_FLOOR) - 3];
    return [floorY(s) - 2, floorY(s) - 2 + BAND - 1];
  }

  private leaveShadowRoom(r: RoomInfo) {
    for (const e of this.enemies.list) {
      if (!e.alive || e.room !== r.id || e.faction !== 'self' || !e.tags.delete('shadow-visit') || e.spec.kind !== 'boss') continue;
      e.hp = relapseHp(e.maxHp);
      this.setFaction(e, 'projection', 'shadow');
      e.tags.add('shadow-return');
    }
  }

  /** The wind takes a rider only from the landing; gravity handles the whole return trip. */
  private liftWind() {
    const b = this.player.body;
    for (const [k, st] of this.bossRooms) {
      if (!st.lift || !treeFloor(k)) continue;
      const incoming = this.floors.get(k - 1)?.hole;
      if (!incoming || !this.bossRooms.get(k - 1)?.open) continue;
      const top = incoming.yTop + 1, bottom = floorY(k);
      const cx = incoming.x + incoming.size / 2, cz = incoming.z + incoming.size / 2;
      const inside = Math.abs(b.x - cx) + b.hw < incoming.size / 2 && Math.abs(b.z - cz) + b.hw < incoming.size / 2;
      if (!inside && this.liftSpent === k) this.liftSpent = null;
      if (Math.abs(b.x - cx) > 12 || Math.abs(b.z - cz) > 12 || b.y < bottom - 0.6 || b.y > top + 2.5) continue;
      if (this.time >= this.liftMotesAt) {
        this.liftMotesAt = this.time + 0.10;
        for (let i = 0; i < 4; i++) this.particles.mote({
          x: cx + fx.range(-0.55, 0.55), z: cz + fx.range(-0.55, 0.55),
          y: fx.range(bottom + 0.1, top - 1.6), vx: 0, vy: 1.8, vz: 0, life: 0.8, size: 0.055,
          calm: true, color: pal('light.core'), len: 0.19, dir: { x: 0, y: 1, z: 0 },
        });
      }
      if (!inside) continue;
      if (b.y >= top || (this.ridingLift !== k && b.vy < -2)) this.liftSpent = k;
      if (this.liftSpent === k || b.y >= top) continue;
      if (this.ridingLift !== k && (!b.onGround || b.y > bottom + 0.55)) continue;
      if (this.ridingLift !== k) sfxWorld.ascend();
      this.ridingLift = k;
      b.vy = 7;
      b.onGround = false;
      return;
    }
    if (this.ridingLift !== null && b.y < floorY(this.ridingLift - 1) - 0.5) sfxWorld.ascendCut();
    this.ridingLift = null;
  }

  /** The boss current counts only when the carried body crosses the upper shaft exit during movement. */
  private noteBossCurrentArrival(beforeY: number) {
    const from = this.ridingLift;
    if (from === null || !this.keeper.live || this.keeper.debugRun || this.runDebug || this.meta.readOnly ||
        this.sandbox || this.dimension || this.world !== this.dw || this.keeper.unlocked('climb.boss-current')) return;
    const to = from - 1, incoming = this.floors.get(to)?.hole;
    const y = this.player.body.y;
    if (incoming && beforeY < incoming.yTop + 1 && y >= incoming.yTop + 1 && bandOf(y) === to) {
      this.bus.emit('bossCurrentAscent', { from, to });
    }
  }

  /** First genuine arrival at the surface. The previous floor is context, not a route requirement. */
  private noteSurfaceArrival(raw: number) {
    if (this.surfaceReached || this.fromCrown || !this.keeper?.live || this.keeper.debugRun || this.runDebug ||
        this.meta?.readOnly || this.sandbox || this.dimension || !this.below || this.world !== this.dw) return;
    const terrain = this.dw?.terrain;
    if (!terrain) return;
    const { x, y, z } = this.player.body;
    const waterline = terrain.surfaceY + SEA;
    if (y < waterline + 1 - 0.05) return;
    if (terrain.beyondEdge(x, z)) return;
    const ground = terrain.groundAt(Math.floor(x), Math.floor(z));
    if (y < ground + 1 - 0.05) return;
    this.surfaceReached = true;
    this.bus.emit('surfaceEnter', { from: this.rawBand ?? raw });
  }

  private giftLaboratory(r: RoomInfo) {
    if (this.sandbox || this.backdropOnly) return;
    const floor = this.floors.get(r.floor);
    if (!floor) return;
    const stations = laboratoryStations(floor).filter(s => s.room === r.id);
    if (!stations.length) return;
    let first = ![...this.floors.values()].some(f =>
      laboratoryStations(f).some(s => this.visited.has(s.room)));
    const b = this.player.body;
    const distance = (s: typeof stations[number]) => Math.hypot(s.x + 1 - b.x, s.z + .5 - b.z);
    stations.sort((a, c) => distance(a) - distance(c));
    for (const s of stations) {
      const potion = rollLaboratoryGift(this.rng, s, first);
      if (!potion) continue;
      const spot = laboratoryGiftSpot(s, r, b, {
        solid: (x,y,z) => this.solid(x,y,z),
        element: (x,y,z) => this.elementAt(x+.5,y+.01,z+.5) !== null,
      });
      if (spot) {
        this.pickups.add('flask', spot.x, spot.y, spot.z, r.id, null, 0, { potion });
        first = false;
      }
    }
  }

  /** Floors, rooms and the way down. */
  private trackPlace(dt: number) {
    const b = this.player.body;
    const band = depthOf(b.y);
    if (band !== this.depth && band <= this.maxDepth) {
      const revisited = this.floors.get(band);
      if (revisited) this.hud.setFloor(revisited, band);
    }
    this.depth = band;
    // the fall ends at the sea's surface, the walking level of floor 9: below it no floor is left to count (OUTER-VOID.md).
    // A swimmer sinks at 1.5 blocks a second, so the landing hook (a fall over 2) never fires in the sea.
    if (this.falling && b.y <= floorY(LAST_FLOOR)) this.falling = false;
    const raw = bandOf(b.y);
    if (raw !== SURFACE && this.fromCrown) { this.fromCrown = false; this.treeStoryNow = undefined; }
    this.noteSurfaceArrival(raw);
    this.rawBand = raw;
    // the story of the giant tree the body is in, above the surface: its canopy is the crown (ACHIEVEMENTS §1)
    if (raw === SURFACE && this.tree) {
      const story = TREE_STORIES[Math.max(0, this.tree.storyAt(b.y))].key;
      if (story !== this.treeStoryNow) { this.treeStoryNow = story; if (this.fromCrown) this.firstTime('floors', `tree.${story}`); else this.bus.emit('treeStory', { story }); this.reachCrown(story); }
    }
    const previous = this.rooms.get(this.room);
    if (previous && previous.floor > 5 && previous.floor !== band) {
      this.leaveShadowRoom(previous);
    }
    // the Outer Void's secret zones are floors of the percentage: the first time the body stands in one (COMPLETION §2)
    const zone = this.exteriorMapZone();
    if (zone !== this.outerZoneNow) { this.outerZoneNow = zone; if (zone) this.firstTime('floors', `outer.${zone}`); }
    // a body that drops past several floors (a dug way down) counts each one in turn, as a normal descent does (OUTER-VOID.md)
    for (let k = this.maxDepth + 1; k <= band; k++) this.enterFloor(k, b);
    const r = this.placeRoom(b);
    this.rechargeSpiritAtRoots(r);
    if (r && r.id !== this.room) {
      // allies come through the door with the player, inside one floor only (issue #327)
      const from = this.rooms.get(this.room);
      if (from && from.floor === r.floor && from.floor > 5) this.leaveShadowRoom(from);
      if (from && from.floor === r.floor) this.enemies.crossDoor(from.id, r.id);
      if (r.type === 'boss' && r.floor > 5) {
        const st = this.bossRooms.get(r.floor);
        if (st?.spawned && this.enemies.list.some(e => e.alive && e.room === r.id && e.tags.delete('shadow-return'))) {
          this.reopenBossFight(st, true);
        }
      }
      this.visitTreeRoom(r);
      if (r.type === 'boss' && treeFloor(r.floor)) {
        const f = this.floors.get(r.floor)!;
        const st = this.bossRooms.get(r.floor);
        if (f.boss && st?.spawned && st.defeated && this.keeper.bossAllied(f.boss)) {
          st.lift = true;
          if (!this.enemies.list.some(e => e.alive && e.def === f.boss && this.rooms.get(e.room)?.floor === r.floor)) this.meetAlly(st, f, r);
        }
      }
      this.room = r.id;
      this.player.room = r.id;
      this.polarityHint?.entered();
      const first = !this.visited.has(r.id);
      if (first) this.giftLaboratory(r);
      this.visited.add(r.id);
      if (this.startInputs?.rootsOnboarding && rootsLapHalfway(r)) this.rootsLapUnlocked = true;
      this.bus.emit('roomEnter', { room: r.id, floor: r.floor, type: r.type, template: r.template, firstVisit: first });
      // a checkpoint: the run is saved at the first calm moment from here (RUN-SAVE §10)
      this.runSave?.request();
      // the tutorial book turned back a page (its pages 1 to 6): ACHIEVEMENTS "Turning Back"
      const turn = this.roots?.enterRoom(r.floor === FIRST_FLOOR ? r : undefined);
      this.guideLap(r);
      if (turn && turn.from < FIRST_BOOK_PAGE) this.bus.emit('bookBack', turn);
      this.hud.setRoom(this.floors.get(r.floor)!, r.id, this.visited, this.clearedRooms());
    }
    // A fast fall can already have registered this room; start the fight only when the fall is over.
    if (r?.type === 'boss' && r.floor === LAST_FLOOR && !this.falling && !this.egoQueued && !this.egoPhase && this.egoGateReady) this.egoQueued = true;
    if (r?.type === 'boss' && !this.bossRooms.has(r.floor) && !this.falling) {
      this.activate(r.floor + 1);
      this.enterBossRoom(r);
    }
    if (!this.falling) for (const [k, st] of this.bossRooms) this.updateBossRoom(k, st, dt);
    // the room the projections read as the player's ends the frame as the game's room, even when the early read in
    // simulate (playerRoom) saw the body in a room it was pushed out of later in the same frame (issue #471)
    this.player.room = this.room;
    this.announceSpiritFall(r);
  }

  /** The room the body's feet stand in, as trackPlace counts it: a boss room's cell holds the whole height band,
   *  rock above its ceiling included, so only its arena counts. Null where the feet are in no room. */
  private placeRoom(b: { x: number; y: number; z: number }): RoomInfo | null {
    const feet = b.y + 0.1;
    const candidate = this.roomAt(b.x, feet, b.z);
    return candidate?.type === 'boss' &&
      (feet < candidate.y0 || feet >= candidate.y0 + candidate.height || !inRoomSpace(candidate, b.x, b.z))
      ? null : candidate;
  }

  /**
   * The room the player is in for this frame's projections (issue #471): the room trackPlace will count, read before
   * the projections act, so a player who walks, falls or is thrown into a room is chased from that same frame on. Only
   * player.room is set; the room change itself (this.room, allies through the door, roomEnter, the boss arena, the
   * floor) stays in trackPlace, later in the frame. Where the feet are in no room the game's room holds, as there.
   */
  private playerRoom(): number {
    return this.placeRoom(this.player.body)?.id ?? this.room;
  }

  /** Counts floor k as reached: the deepest floor, its activation, the floor below carved, the potions it ends, the
   *  arrival of its floorEnter (the waymark's checkpoint), the HUD's floor name and its toast. `at` is the body, used where
   *  a band has no floor plan (the sandbox's rock under its one room). */
  private enterFloor(k: number, at: { x: number; y: number; z: number }) {
    // a shot pressed above is dropped; the automatic toll camera stays, even when the player fell through the hole (#1090)
    this.pendingShot = null;
    this.maxDepth = k;
    this.activate(k);
    this.carve(k + 1);
    this.bus.clearDeferred();
    this.potionsEnded(this.potions.endFloor());
    const entered = this.floors.get(k);
    this.bus.emit('floorEnter', { depth: k, arrival: entered ? arrivalOf(entered.spawn) : { x: at.x, y: at.y, z: at.z } });
    this.runSave?.request();
    this.dismissAllies(k);
    if (entered) this.hud.setFloor(entered, k);
    this.hud.toast('toast.floor', { n: k });
    sfxWorld.floor(k);
  }

  private enterBossRoom(r: RoomInfo) {
    const f = this.floors.get(r.floor)!;
    const st: BossRoom = { room: r.id, wake: BOSS_WAKE, spawned: false, defeated: false, t: HOLE_DELAY, open: !f.hole || (r.floor === FIRST_FLOOR && !this.startInputs?.rootsOnboarding), warned: false, dust: 0, asked: false, rewarded: false };
    this.bossRooms.set(r.floor, st);
    if (!f.boss) { st.spawned = true; st.defeated = true; return; }
    // a boss the player left on their side is met friendly (issue #537): its room does not seal and no fight music starts
    if (treeFloor(r.floor) && this.keeper.bossAllied(f.boss)) return;
    this.doors.seal(r.id, true);
    this.slamDoors(r.id);
    sfx3.seal();
    music.boss();
  }

  private summonBoss(f: FloorResult, r: RoomInfo) {
    // the Shadow's arena raises its boss at the far end of the room from you (RoomTemplate.bossStart, ARENAS.md)
    const far = ROOM_TEMPLATES.find(tp => tp.id === r.template)?.bossStart === 'far';
    const at = this.spawnSpot(r, 0, far);
    this.omens.push({ def: f.boss!, room: r.id, seq: 0, x: at.x, y: at.y, z: at.z, t: 0, breached: false, emitted: 0 });
    spatial.omenHum(at.x, at.y + 0.5, at.z, 'floor');
  }

  /**
   * A boss the player left on their side (issue #537) is met friendly: it stands in its room at half its health, on the player's
   * side, with no omen and no fight. The room counts as defeated, so the way down opens as after a fight, but nothing is
   * rewarded: no `bossOvercome`, and no practice on the pedestal.
   */
  private meetAlly(st: BossRoom, f: FloorResult, r: RoomInfo) {
    const far = ROOM_TEMPLATES.find(tp => tp.id === r.template)?.bossStart === 'far';
    const at = this.spawnSpot(r, 0, far);
    const e = this.spawnEnemy(f.boss!, r, 0, at.x, at.y, at.z);
    if (e) {
      e.spawning = 0;
      e.hp = convertedHp(e.maxHp);
      this.setFaction(e, 'self', 'boss');
      this.seeVariation(e);
    }
    st.defeated = true;
    st.lift = true;
    this.checkTreeFloors();
    st.t = HOLE_DELAY;
    const room = this.roomState.get(st.room);
    if (room) { room.cleared = true; room.sealed = false; }
  }

  /** A boss that turned hostile again (a negative intention on its ally bar) is saved as hostile at once, and its fight is on again. */
  private bossTurned(e: Enemy) {
    const floor = this.rooms.get(e.room)?.floor;
    if (floor !== undefined && treeFloor(floor)) this.keeper?.recordBoss(e.def, false);
    const st = floor === undefined ? undefined : this.bossRooms.get(floor);
    if (st?.allyThisRun) {
      st.allyThisRun = false;
      // The Shadow must be allied after the earlier floors, not before a later betrayal.
      if (floor !== undefined && floor < LAST_FLOOR) {
        const shadow = this.bossRooms.get(LAST_FLOOR);
        if (shadow) shadow.allyThisRun = false;
      }
      this.runSave?.request();
    }
    if (st?.defeated) this.reopenBossFight(st, true);
  }

  /** The room of a boss fight again: its doors close and the way down waits for the next defeat (`bossDown`). */
  private reopenBossFight(st: BossRoom, slam: boolean) {
    st.defeated = false;
    const room = this.roomState.get(st.room);
    if (room) room.cleared = false;
    this.doors.seal(st.room, true);
    if (slam) this.slamDoors(st.room);
    music.boss();
  }

  /**
   * A run restored from a save made before the player turned a boss hostile (run saves are written only at calm moments, so
   * the boss may come back allied): the save records it as hostile, so it is hostile and its fight waits in its room (issue #537).
   */
  private reconcileBosses() {
    for (const e of this.enemies.list) {
      if (!e.alive || e.spec.kind !== 'boss' || e.faction !== 'self') continue;
      const floor = this.rooms.get(e.room)?.floor;
      const st = floor === undefined ? undefined : this.bossRooms.get(floor);
      if (floor !== undefined && floor > 5) {
        e.tags.add('shadow-visit');
        if (e.room !== this.room) this.leaveShadowRoom(this.rooms.get(e.room)!);
        continue;
      }
      // Tree bosses whose saved global disposition is friendly stay allied across runs; only stale
      // per-run claims for a boss that has since relapsed are cleared when restoring this run.
      if (this.keeper.bossAllied(e.def)) continue;
      if (!st?.defeated) continue;
      // A newer global relapse invalidates stale per-run alliance claims on Continue too.
      st.allyThisRun = false;
      if (floor !== undefined && floor < LAST_FLOOR) {
        const shadow = this.bossRooms.get(LAST_FLOOR);
        if (shadow) shadow.allyThisRun = false;
      }
      if (floor === undefined || !treeFloor(floor)) continue;
      e.hp = relapseHp(e.maxHp);
      this.setFaction(e, isMarine(e.def) ? 'neutral' : 'projection', 'polarity');
    if (isMarine(e.def)) {
      const slot = marineSlot(e.tags);
      if (slot) this.marineAllies.delete(slot);
      this.runSave?.request();
    }
    if (e.tags.has('mountain-wildlife')) this.runSave?.request();
      this.reopenBossFight(st, false);
    }
  }

  /** True only for authenticated alliances earned on every underground floor in this run. */
  get egoGateReady(): boolean {
    if (!this.keeper?.live || this.keeper.debugRun || this.runDebug || this.sandbox) return false;
    for (let floor = 1; floor <= LAST_FLOOR; floor++) {
      if (!this.bossRooms.get(floor)?.allyThisRun) return false;
      if (floor === LAST_FLOOR && this.floors.get(floor)?.boss !== 'shadow') return false;
    }
    return true;
  }

  /** Real positive conversion or explicit reaffirmation; never a global alliance or achievement. */
  private creditBossAlly(floor: number): void {
    if (!this.keeper?.live || this.keeper.debugRun || this.runDebug || this.sandbox) return;
    if (!Number.isInteger(floor) || floor < 1 || floor > LAST_FLOOR) return;
    const state = this.bossRooms.get(floor), boss = this.floors.get(floor)?.boss;
    if (!state || !boss || (floor === LAST_FLOOR && boss !== 'shadow')) return;
    // The trigger is the fifth floor's own positive completion/reaffirmation, not another floor or a cached alliance.
    if (floor === 5 && state.defeated && this.yinYangReady()) this.bus.emit('treeReconciled', { kind: 'five-bosses' });
    if (state.allyThisRun) return;
    // Shadow opens this route only when allied after every preceding floor.
    if (floor === LAST_FLOOR) {
      for (let previous = 1; previous < LAST_FLOOR; previous++) {
        if (!this.bossRooms.get(previous)?.allyThisRun) return;
      }
    }
    state.allyThisRun = true;
    // A boss from a previous run can be reaffirmed without a new faction change.
    if (this.inventory && this.inventory.companion?.id !== 'teachers') this.bus.defer(() => this.welcomeCompanion('teachers'));

    if(this.journalAuthentic())this.egoJournal.bossAllies([...this.bossRooms.values()].filter(b=>b.allyThisRun).length,floor===LAST_FLOOR);
    if (floor === LAST_FLOOR && this.egoGateReady) {
      this.achieved('egoForgiven', {});
      // Defer entry until the ordinary boss resolution can supply a calm checkpoint.
      this.egoQueued = true;
      this.bus.emit('egoGateOpened', { floor });
    }
    this.runSave?.request();
  }

  /** A floor's boss is overcome once per boss room: `how` says whether its health reached zero, it turned to your side, or it ended in stillness. */
  private bossDown(floor: number, how: 'destroyed' | 'converted' | 'stillness') {
    const st = this.bossRooms.get(floor);
    if (!st || st.defeated) return;
    st.defeated = true;
    st.t = HOLE_DELAY;
    const layout = this.rooms.get(st.room);
    if (layout && this.doors.list.some(d => d.rooms.includes(st.room) && d.sealed && !d.broken)) this.creditAllyRoom(layout);
    this.doors.seal(st.room, false);
    const room = this.roomState.get(st.room)!;
    room.cleared = true;
    room.sealed = false;
    const f = this.floors.get(floor)!;
    if (treeFloor(floor) && how === 'converted') {
      st.lift = true;
    }
    if (how === 'converted') this.creditBossAlly(floor);
    if (treeFloor(floor) && how === 'converted') this.checkTreeFloors();
    // the floor's reward is given once per run (issue #537): a boss turned hostile again and beaten again pays nothing more
    if (!st.rewarded) {
      st.rewarded = true;
      // `mastery`: the level the run was carved with (a debug level counts as 0), for the Shadow at the maximum difficulty (#353)
      if (f.boss) this.bus.emit('bossOvercome', { boss: f.boss, floor, how, mastery: this.runMasteryDebug ? 0 : this.runMastery });
      // the Shadow, the final boss of the underground, unlocks the staircase to the surface for every later run (issue #450)
      if (f.boss === 'shadow') this.keeper.recordStaircase();
      this.revealBossItem(f);
    }
    if (floor >= 6) this.checkTreeFloors();
    this.hud.toast('toast.bossDown');
    music.fightEnd('boss');
    this.hud.shake(0.6);
    sfxBoss.defeat(f.boss);
    this.requestMilestone();
  }

  /** The boss bar follows the one fight the player is in: the spawned boss of this room, alive, while the player lives. Called every underground frame outside the simulation step, so it also runs under the death screen, a menu, the pause card and the R fade; a death, a reset (which clears bossRooms) or leaving the room hides it, and only a resumed fight shows it again. */
  private syncBossBar() {
    const st = [...this.bossRooms.values()].find(s => s.spawned && !s.defeated && s.room === this.room);
    const boss = st && !this.player.dead ? this.enemies.list.find(e => e.alive && e.spec.kind === 'boss' && e.room === st.room) : undefined;
    if (boss) {
      this.hud.bossBar({ name: enemyText(boss.spec).name, ratio: boss.faction === 'projection' ? barShare(boss.hp, boss.maxHp) : boss.hp / boss.maxHp, turn: boss.faction === 'projection' });
      return;
    }
    // Reuse the boss slot instead of competing with the potion/status columns. Worms have no conventional HP.
    // The worm (#648): text only, no calm bar (its calm is its own colour); the control state of a tame worm, or the
    // swallowed blasts of a wild one, their own count.
    const slot = wormSlot(this.worm, { dead: this.player.dead });
    this.hud.bossBar(slot ? { name: slot.kind === 'obeys' ? t('worm.obeys') : t('worm.blasts', { n: slot.n, total: slot.total }), ratio: 0, bare: true } : null);
  }

  /**
   */
  private updateBossRoom(k: number, st: BossRoom, dt: number) {
    const f = this.floors.get(k)!;
    if (!st.spawned) {
      st.wake -= dt;
      if (st.wake <= 0) {
        st.spawned = true;
        const r = this.rooms.get(st.room)!;
        if (f.boss && treeFloor(k) && this.keeper.bossAllied(f.boss)) this.meetAlly(st, f, r); else this.summonBoss(f, r);
      }
      return;
    }
    if (!st.defeated || st.open || (k === LAST_FLOOR && this.egoQueued)) return;
    if (k === FIRST_FLOOR && this.startInputs?.rootsOnboarding && !this.rootsPracticeCollected) return;
    const hole = f.hole;
    st.t -= dt;
    if (hole) this.crackHole(hole, Math.min(1, 1 - st.t / HOLE_DELAY));
    if (st.t > 0 || !hole) return;
    if (tollOf(k)) {
      if (!this.standsOnHole(hole)) st.asked = false;
      // the toll waits for an open achievement card (ACHIEVEMENTS §4): it is asked once the card is read
      else if (!st.asked && tollMayOpen(this.keeper.showable, this.hud.bannerOpen)) { st.asked = true; this.hud.openToll(this, k); }
      return;
    }
    if (f.boss !== 'shadow' && this.standsOnHole(hole)) {
      if (!st.warned) { st.warned = true; this.hud.toast('toast.holeWait'); sfx3.rumble(); }
      st.dust -= dt;
      if (st.dust <= 0) {
        st.dust = 0.25;
        this.particles.burst(hole.x + hole.size / 2, hole.yTop + 1.05, hole.z + hole.size / 2, pal('limestone.dark'), 6, 1.2, 0.06);
      }
      return;
    }
    st.open = true;
    const arena = this.rooms.get(st.room);
    if (f.boss === 'shadow' && f.silence && arena) {
      const p = this.player.body;
      const inArena = p.x >= arena.x0 && p.x < arena.x0 + arena.w && p.z >= arena.z0 && p.z < arena.z0 + arena.d;
      const rim = openShadowExit(this.dw, hole, arena, f.silence);
      if (inArena && p.y > f.silence.y1 && p.y < arena.y0 && rim.length && boxHits(this.dw.solid.bind(this.dw), p.x, p.y, p.z, p.hw, p.h)) {
        const [x, y, z] = rim[0];
        this.teleport(x, y, z);
      }
    } else {
      openHole(this.dw, hole);
    }
    this.particles.burst(hole.x + hole.size / 2, hole.yTop + 1, hole.z + hole.size / 2, pal('limestone.dark'), 40, 4, 0.15);
    this.hud.shake(0.5);
    this.hud.toast('toast.wayDown');
    sfx3.rumble();
  }

  payToll(k: number, ids: readonly string[]): boolean {
    const toll = tollOf(k), f = this.floors.get(k), st = this.bossRooms.get(k);
    if (k === FIRST_FLOOR && (!this.startInputs?.rootsOnboarding || !this.rootsPracticeCollected)) return false;
    const p = this.player;
    if (!toll || !f?.hole || !st || st.open || p.dead || new Set(ids).size !== ids.length || ids.length !== toll.count) return false;
    const hands: number[] = [], items: number[] = [], base: number[] = [], bonus: number[] = [];
    let keys = 0, bombs = 0;
    for (const id of ids) {
      const [kind, at] = id.split(':'), i = tollIndex(at);
      if (i === null) return false;
      if (kind === 'item' ? !toll.practices : toll.practices) return false;
      if (kind === 'hand') { if (!(i < p.hand.length)) return false; hands.push(i); }
      else if (kind === 'key') { if (!(i < p.keys)) return false; keys++; }
      else if (kind === 'bomb') { if (!(i < p.bombs)) return false; bombs++; }
      else if (kind === 'heart') base.push(i);
      else if (kind === 'layer') bonus.push(i);
      else if (kind === 'item') { const held = this.inventory.items[i]; if (!held || isBoundToRun(held.def)) return false; items.push(held.uid); }
      else return false;
    }
    // every heart is checked before anything is taken: a refused payment spends nothing
    const plan = heartTollPlan(p.hp, p.layers, base, bonus);
    if (!plan) return false;
    for (const i of hands.sort((a, b) => b - a)) p.removeAt(i);
    p.keys -= keys;
    p.bombs -= bombs;
    for (const uid of items) this.loseItemCopy(uid);
    // each selected base heart costs one whole heart of red health, never its container; bonus hearts go whole
    p.hp = plan.hp;
    this.clampHealth();
    for (const j of [...plan.layers].sort((a, b) => b - a)) this.heartLost(p.layers.splice(j, 1)[0].kind);
    st.open = true;
    if (k === FIRST_FLOOR) this.openRootsHole(f.hole);
    else openHole(this.dw, f.hole);
    // the opening, its burst and its sound stay here; only the automatic camera waits for the break effects (#1090)
    const opensCamera = !this.sandbox && tollOpensPhoto(this.photoRule(k));
    const h = f.hole;
    this.noteBreakFx(this.particles.burst(h.x + h.size / 2, h.yTop + 1, h.z + h.size / 2, pal('limestone.dark'), 40, 4, 0.15));
    if (opensCamera) this.pendingToll = { floor: k, settleAt: photoSettleAt(this.time, this.breakFxEndsAt) };
    this.hud.shake(0.5);
    this.hud.toast('toast.wayDown');
    sfx3.rumble();
    return true;
  }

  presentTollLesson(onRead: () => void = () => {}): boolean {
    if (this.runSave && !this.runSave.saveMilestone(this)) this.requestMilestone();
    if (!this.keeper?.firstTollLesson()) return false;
    this.vigil.appearForToll();
    this.input.swallowPresses();
    this.touch.clear();
    this.hud.presenceCard('presence.vigil.toll.name', ['presence.vigil.toll.line'], undefined, undefined, () => {
      this.vigil.endToll();
      this.input.swallowPresses();
      onRead();
    }, true);
    return true;
  }

  /** The hole's top blocks show real crack stages as `p` goes 0 → 1 (the floor is about to give way). */
  private crackHole(hole: NonNullable<FloorResult['hole']>, p: number) {
    for (let dz = 0; dz < hole.size; dz++) for (let dx = 0; dx < hole.size; dx++) {
      const x = hole.x + dx, z = hole.z + dz;
      if (!holeContains(hole, x, z)) continue;
      const id = this.world.get(x, hole.yTop, z);
      if (id === AIR) continue;
      const max = mat(id).hp, i = this.world.idx(x, hole.yTop, z);
      const before = this.world.damaged.get(i) ?? max, after = Math.min(before, max * (1 - 0.95 * Math.max(0.05, p)));
      this.world.damaged.set(i, after);
      // the boss's mark on a circular seal is hidden (issue #1000); a player's crack on the same block takes it away
      holeMarksOf(this.world).stage(i, before, after, hole.shape === 'circle');
    }
  }

  /** Is the player standing (or hovering) over the 2×2 hole? */
  private standsOnHole(hole: NonNullable<FloorResult['hole']>) {
    const b = this.player.body;
    if (hole.shape === 'circle') {
      if (b.y < hole.yTop || b.y >= hole.yTop + 1 + ROOM_H) return false;
      for (const x of [b.x - b.hw, b.x + b.hw]) for (const z of [b.z - b.hw, b.z + b.hw]) {
        if (holeContains(hole, x, z)) return true;
      }
      return false;
    }
    return b.x + b.hw > hole.x && b.x - b.hw < hole.x + hole.size && b.z + b.hw > hole.z && b.z - b.hw < hole.z + hole.size
      && b.y >= hole.yTop && b.y < hole.yTop + 1 + ROOM_H;
  }

  /** The boss's practice appears on its pedestal, with light and a chime. */
  private revealBossItem(f: FloorResult) {
    const p = f.pedestals.find(q => q.boss);
    if (!p) return;
    const def = this.placePedestalItem(p);
    const x = p.x + 0.5, y = p.y + 0.6, z = p.z + 0.5;
    this.particles.burst(x, y, z, def?.color ?? pal('light.gold'), 28, 3, 0.08);
    this.particles.burst(x, y, z, pal('light.core'), 14, 2, 0.06);
    sfx3.reveal();
  }

  // ───────────────────────── loop ─────────────────────────

  get fov() { return this.fovNow; }

  /** The Graphics page's two light switches: flips one, shows it and saves the graphics record (the field of view too). */
  private toggleLight(kind: 'practice' | 'intention' | 'torch' | 'object') {
    if (kind === 'practice') this.lightPractice = !this.lightPractice;
    else if (kind === 'intention') this.lightIntention = !this.lightIntention;
    else if (kind === 'object') { this.lightObject = !this.lightObject; if (this.roomLight) this.roomLight.objects = this.lightObject; }
    else { this.lightTorch = !this.lightTorch; if (this.roomLight) this.roomLight.enabled = this.lightTorch; }
    // the field of view's tick, rising for a light that comes on and falling for one that goes off (sotano-sound)
    sfx3.fov(kind === 'practice' ? this.lightPractice : kind === 'intention' ? this.lightIntention : kind === 'object' ? this.lightObject : this.lightTorch);
    this.hud.setLights(this.lightPractice, this.lightIntention, this.lightTorch, this.lightObject);
    this.saveGraphics(this.fovNow);
  }

  private get autoJump() { return this.autoJumpSaved ?? isTouchDevice(); }

  private setLookSpeed(v: number) {
    const value = clampLookSpeed(v);
    if (value === this.lookSpeedNow) return;
    sfx3.fov(value > this.lookSpeedNow);
    this.lookSpeedNow = value;
    this.input.lookScale = value / 100;
    this.hud.setLookSpeed(value);
    this.saveGraphics(this.fovNow);
  }

  private saveGraphics(fov: number) {
    const record: Settings = { v: 1, fov, practiceLight: this.lightPractice, intentionLight: this.lightIntention, torchLight: this.lightTorch, objectLight: this.lightObject, pickupPreview: this.pickupPreview, brightness: this.brightnessSaved, autoJump: this.autoJumpSaved, lookSpeed: this.lookSpeedNow };
    if (this.quality) {
      record.adaptiveQuality = this.quality.policy.auto;
      record.graphicsProfile = this.quality.policy.ceiling;
    }
    saveSettings(record);
  }

  /** Prepare the rendered camera's room and torch uniforms even when the world clock is stopped. */
  private presentRoomLighting() {
    const frame = this.objectScan++;
    if (frame === 0) this.dressing?.prepareStill(id => this.roomState.get(id)?.cleared ?? false);
    if (!this.roomLight) return;
    const eye = this.camera.position;
    const hole = this.floors.get(this.depth)?.hole;
    if (hole) this.roomLight.setHole(hole.x, hole.z, hole.size, hole.yTop + 1);
    this.roomLight.update(eye.x, eye.y, eye.z);
    // Patch lit materials the first time they are drawn, then pick up new objects a few times a second.
    if (frame % 15 === 0) {
      this.roomLight.lightObjects(this.scene, undefined, m => this.dynamicLights.attach(m));
      this.roomLight.lightObjects(this.hands.scene, this.handsFrame);
    }
    this.handsFrame.value.multiplyMatrices(this.camera.matrixWorld, this.hands.camera.matrixWorldInverse);
  }

  /**
   * Feeds the dynamic lights for this frame (DECISIONS §15.1): the practices lying in the world (a soft breath at 0.5 Hz,
   * fading in when they pop), the intentions in flight and the Dr. Launcher's missiles. A switched-off kind gives no
   * candidates at all, so its work is zero; the eight strongest sources nearest the eye reach the shader.
   */
  private updateDynamicLights() {
    const lights = this.dynamicLights, cand = lights.candidates;
    if (this.lightPractice) {
      for (const q of this.pickups.list) {
        if (q.taken || q.type !== 'item' || !q.item) continue;
        const breath = 0.85 + 0.15 * Math.sin(this.time * Math.PI + q.x * 1.7);
        cand.add(q.x + 0.5, q.y + 0.6, q.z + 0.5, PRACTICE_LIGHT_RADIUS, q.item.color, PRACTICE_LIGHT_ENERGY * breath * Math.min(1, q.age / 0.45));
      }
      // the friends give a slight warm light (friendly-light.ts): allies, presences and peaceful creatures
      addFriendlyLights(cand, this.enemies.list, this.time);
    }
    if (this.lightIntention) {
      this.intents.lightsInto(cand);
      // a negative missile is not a light, a positive one is (owner, 2026-12-06)
      for (const m of this.missiles.list) {
        if (m.polarity === 'negative') continue;
        cand.add(m.x, m.y, m.z, PRACTICE_LIGHT_RADIUS + 0.5, pal('light.gold'), 0.8 * Math.min(1, m.age / 0.35));
      }
      // a white bomb glows while its fuse burns; its love explosion is a burst of light (dynamic-lights.ts)
      const deb = this.debris;
      for (let i = 0; i < deb.fuse.length; i++) {
        if (deb.fuse[i]! <= 0 || deb.love[i] !== 1) continue;
        cand.add(deb.pos[i * 3]!, deb.pos[i * 3 + 1]!, deb.pos[i * 3 + 2]!, BOMB_LIGHT_RADIUS, pal('light.hot'), BOMB_LIGHT_ENERGY);
      }
      const bursts = this.lightBursts ?? [];
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]!, t = this.time - b.at;
        if (t >= BURST_LIFE || t < 0) { bursts.splice(i, 1); continue; }
        cand.add(b.x, b.y, b.z, b.r, b.color ?? pal('light.core'), BURST_ENERGY * burstEnvelope(t));
      }
    }
    // the player's own near light, in the dark below ground (player-light.ts, LIGHTING.md §5): only where the rooms' torch
    // light is on, so a sandbox, the classic light and the sky get none; a lit spot adds nothing
    const room = this.roomLight;
    if (this.below && room?.enabled) {
      const p = this.player.body;
      addPlayerLight(cand, p.x, p.y, p.z, room.firelight(p.x, p.y + 1, p.z));
    }
    if (this.roomLight?.enabled) this.homeFittings?.lightsInto(cand, prefersReducedMotion());
    lights.pick(this.camera.position.x, this.camera.position.y, this.camera.position.z, this.lightScale);
  }

  /**
   * The Graphics page's brightness bar (issue #906): the rooms' ambient light times 1 + value / 100, the torches and the
   * practice and intention lights emit less as the room gets brighter. Saved once the player has moved the bar.
   */
  setBrightness(v: number) {
    const value = clampBrightness(v);
    if (value === this.brightnessNow) return;
    sfx3.fov(value > this.brightnessNow);
    this.brightnessNow = value;
    this.brightnessSaved = value;
    this.lightScale = this.emissionAt(value);
    if (this.roomLight) this.roomLight.brightness = value;
    this.hud.setBrightness(value);
    this.saveGraphics(this.fovNow);
  }

  private emissionAt(brightness: number) {
    return this.evenLight ? 0 : lightSourceScale(brightnessMultiplier(brightness));
  }

  setFov(v: number) {
    const fov = applyFov(this.camera, v);
    this.hud.setFov(fov);
    if (fov === this.fovNow) return;
    sfx3.fov(fov > this.fovNow);
    this.fovNow = fov;
    this.saveGraphics(fov);
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    if (this.quality) {
      if (w <= 0 || h <= 0) return;
      this.quality.resize(w, h, devicePixelRatio);
    } else this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.hands.camera.aspect = w / h; this.hands.camera.updateProjectionMatrix();
  }

  private cancelDeityVictory() {
    const active=this.deityVictory;
    if (this.deityVictoryQueue) this.deityVictoryQueue.length=0;
    this.deityVictory=null;
    if (!active) return;
    this.sky?.creatures.finishVictory(active.actor);
    this.hud.dismissBanner();
    this.input.modal=false;
    this.input.swallowPresses();
  }

  private deityVictoryFrame(dt:number,playing:boolean) {
    if (!this.inSky || !this.sky || this.player.dead || this.gate.busy || this.transitioning || this.restartT>0) {
      this.cancelDeityVictory();
      return;
    }
    const active=this.deityVictory;
    if (active) {
      if (!playing || this.paused || this.hud.screenOpen || this.hud.newsOpen) return;
      if (!this.hud.bannerOpen && active.depart<0) active.depart=0;
      if (active.depart>=0) {
        active.depart+=dt;
        const span=prefersReducedMotion()?0:.65;
        this.sky.creatures.presentVictory(active.actor,dt,span?Math.max(.03,1-active.depart/span):.03);
        if (active.depart>=span) {
          this.sky.creatures.finishVictory(active.actor);
          this.deityVictory=null;
          this.input.modal=false;
          this.input.swallowPresses();
        }
      } else this.sky.creatures.presentVictory(active.actor,dt);
      this.particles.update(dt,this.camera.position);
      return;
    }
    if (!playing || this.paused || this.hud.bannerOpen || this.hud.screenOpen || this.hud.newsOpen ||
      this.hud.tollOpen || this.hud.sanctuaryOpen || this.input.modal || this.rite.active || this.waking) return;
    const queued=this.deityVictoryQueue.shift();
    if (!queued) return;
    this.deityVictory={actor:queued.actor,depart:-1};
    this.input.modal=true;
    this.input.unlockFor();
    this.input.swallowPresses();
    this.touch.clear();
    this.hud.deityBar(null);
    const at=this.sky.creatures.beginVictory(queued.actor);
    if (at) {
      const eye=this.player.eye, dx=at.x-eye.x, dy=at.y-eye.y, dz=at.z-eye.z;
      const offset=Math.atan(Math.tan(this.camera.fov*Math.PI/360)*this.camera.aspect*.4);
      this.player.yaw=Math.atan2(-dx,-dz)+offset;
      this.player.pitch=Math.atan2(dy,Math.hypot(dx,dz));
    }
    this.hud.presenceCard(queued.name,queued.lines,undefined,undefined,()=>{
      if (this.deityVictory?.actor===queued.actor) this.deityVictory.depart=0;
    },false,true);
  }

  frame(dt: number) {
    if (this.quality) {
      if (this.quality.dpr !== devicePixelRatio) this.resize();
      if (document.hidden || !document.hasFocus() || this.renderer.getContext().isContextLost()) this.quality.invalidate();
    }
    if (this.realmFrame()) {
      if (this.quality && !this.dimension) {
        this.quality.prepare('loading', -1);
        this.quality.rendered = true;
      }
      this.input.keyboardRestartProgress(false);
      this.hud.restartHoldProgress(0);
      return;
    }
    const presentationDt = Math.min(Math.max(0, dt), FINALE_MAX_FRAME_S);
    dt = Math.min(dt, 0.05);
    this.releaseHandOverflow();
    const inp = this.input;
    inp.practiceCardOpen = this.hud.practiceOpen;
    inp.poll(dt);
    if (this.dreamFrame(presentationDt, dt) || this.morningFrame(presentationDt, dt)) return;
    if (this.egoFrame(dt)) { inp.endFrame(); return; }
    if (this.finale) {
      this.presentIllumination(presentationDt);
      this.drawWorld(dt, false);
      inp.endFrame();
      return;
    }
    this.deadT = this.player.dead ? this.deadT + dt : 0;
    const playing = inp.playing || this.simulateUnlocked;
    const deityWasActive=!!this.deityVictory;
    this.deityVictoryFrame(presentationDt,playing);
    const deityHeld=deityWasActive || !!this.deityVictory;
    const ctx = this.rite.active ? (this.hud.bannerOpen ? 'prompt' : 'rite') : this.player.dead ? 'dead' : this.hud.sanctuaryOpen ? 'meditation' : this.hud.newsOpen ? 'news' : this.hud.screenOpen ? 'inventory' : this.hud.tollOpen ? 'toll' : !playing ? 'paused' : this.hud.bannerOpen || deityHeld ? 'prompt' : 'play';
    if(ctx==='play') this.updateEgoJournal(dt);
    this.grantAwakeningGift(ctx);
    // the press that closed the practice card on its release is the card's: its actions wait until it is up, so the
    // click (a mouse press, or a touch tap that came with it) fires nothing in the play that follows (#552)
    // The world keeps simulating while a practice card is open. Intercept the down/held phase too,
    // otherwise a gesture can fire before its release is identified as the dismissing click.
    if (this.hud.practiceOpen) inp.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity');
    if (ctx === 'prompt' && this.hud.cardHasButtons) {
      inp.suppress('cast', 'place', 'throw', 'bomb', 'polarity');
      if (!this.hud.readingPanel) inp.suppress('jump');
    }
    if (this.hud.takePracticeClosedByPress()) inp.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm');
    // with the camera out, the pad's down zooms the photo out: it does not open the recipe book (#499)
    if (this.photo) inp.suppress('recipes');
    const asking = ctx === 'dead' && this.askDream(dt);
    const restartBy = inp.hitBy('restart');
    const restartAllowed = !asking && (ctx === 'play' || ctx === 'dead') && !this.transitioning && !this.photo &&
      !inp.hit('pause') && !inp.hit('inventory') && !inp.hit('map') && !inp.hit('recipes') && !inp.hit('photo');
    const restartProgress = inp.keyboardRestartProgress(restartAllowed);
    if (restartProgress === 1) {
      this.hud.restartHoldProgress(1);
      this.requestRestart();
    } else {
      if (this.restartT <= 0) this.hud.restartHoldProgress(restartProgress);
      if (ctx === 'paused' && restartBy === 'gamepad' && this.hud.menu.started) this.hud.menu.open('restart');
      else if (asking) this.hud.restartHoldProgress(0);
      else if (ctx === 'dead' && (restartBy === 'gamepad' || restartBy === 'touch')) this.requestRestart();
      else if (ctx === 'dead' && this.deadT > DEATH_GRACE && inp.hit('confirm')) this.requestRestart();
    }
    const photoBy = inp.hitBy('photo');
    if ((photoBy === 'keyboard' && ctx === 'play') || (photoBy === 'gamepad' && ctx === 'paused')) this.act('photo');
    else if (ctx === 'paused' && inp.hitBy('confirm') === 'gamepad') this.hud.menu.activate();
    else if (ctx === 'paused' && inp.hitBy('pause') === 'gamepad' && this.hud.menu.started) this.act('resume');
    else if ((ctx === 'play' || deityHeld && ctx === 'prompt') && inp.hit('pause')) inp.release();
    this.autosave(dt, ctx);
    if (this.expelT > 0) {
      this.expelT -= dt;
      if (this.expelT <= 0) this.finishExpel();
    }
    if (this.restartT > 0) {
      this.restartT -= dt;
      if (this.restartT <= 0) {
        this.hud.restartHoldProgress(0);
        if (this.sandbox) this.newSandbox(this.sandbox);
        else { const keep = this.rebirthKeep ?? undefined; this.rebirthKeep = null; this.newRun(undefined, keep); }
        if (this.egoScene) this.hud.fadeIn();
        else this.revealT = 0;
      }
    } else if (this.revealT >= 0) {
      // stay dark until the new world is meshed, so it never pops in
      this.revealT += dt;
      if ((!this.chunks.busy && !this.wallsLoading) || this.revealT > RESTART_HOLD_MAX) { this.revealT = -1; this.hud.fadeIn(); }
    }
    this.gate.update(dt);
    // the practice card's text scrolls with the arrows (or WASD) and the pad's stick, at 600 px a second (#375)
    if (ctx === 'prompt' && this.hud.practiceOpen) this.hud.scrollPractice(-inp.move.y * 600 * dt);
    // the Elder's listening card runs its clock here: a card on screen in the prompt context, the game not paused (issue #470)
    if (ctx === 'prompt') this.hud.tickListen(dt);
    // an information banner stays until clicked; that click only dismisses it. A practice card closes on a pointer's
    // tap release (hud.practiceRelease), so a pointer's press here does not close it (#375)
    if (ctx === 'prompt' && this.vigil?.tollShowing && inp.hit('back')) {
      this.hud.confirmBanner();
      inp.suppressPressedInputs();
    } else if (ctx === 'prompt' && this.hud.readingPanel) {
      const nav = inp.navigate();
      if (nav.x) this.hud.selectPanelShare(nav.x > 0);
      if (inp.hit('back')) this.hud.closeReadingPanel();
      else if (inp.hit('jump') || (inp.hit('confirm') && !inp.pointerConfirm)) {
        this.hud.confirmPanelAction();
        inp.suppress('jump');
      }
    } else if (ctx === 'prompt' && this.hud.presenceChoiceOpen) {
      // the choice card: navigate moves between the answers, confirm picks the selected one, back declines
      const n = inp.navigate();
      if (n.x || n.y) this.hud.moveChoice(n.x || n.y);
      this.choiceGuard.tick(dt);
      const confirmedBy = inp.hitBy('confirm');
      // a mouse press on an answer is its click (the button's own act), never a confirm of the highlighted one
      if (confirmedBy && confirmedBy !== 'touch' && !inp.pointerConfirm) this.resolvePresenceChoice(this.hud.choiceSelected);
      else if (inp.hit('back')) this.resolvePresenceChoice(-1);
    } else if (ctx === 'prompt' && this.hud.presenceOfferOpen) {
      const confirmedBy = inp.hitBy('confirm');
      if (confirmedBy && confirmedBy !== 'touch' && !inp.pointerConfirm) this.resolvePresenceOffer(true);
      else if (inp.hit('back')) this.resolvePresenceOffer(false);
    } else if (ctx === 'prompt' && this.elderStory && this.hud.listenOpen) {
      // the Elder's listening card (issue #470): Enter or the pad's A continues once it is enabled, Escape or B stops. A pointer
      // acts on its own button (the window's click), never on the card as a whole
      if (inp.hit('confirm') && !inp.pointerConfirm) {
        this.elderContinue();
        inp.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm');
      } else if (inp.hit('back')) this.leaveElder();
    } else if (ctx === 'prompt' && this.hud.practiceOpen && inp.closesPractice) {
      // Three movement presses or an explicit key/pad button dismiss the card; consume the closing input.
      // A click or a tap closes it on its release
      // (hud.practiceRelease)
      this.hud.confirmBanner();
      inp.suppressPressedInputs();
    } else if (ctx === 'prompt' && !this.hud.practiceOpen && (inp.hit('confirm') || inp.hit('jump'))) {
      this.hud.confirmBanner();
      inp.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm');
    } else if (ctx === 'prompt' && this.elderStory && inp.hit('back')) {
      // Back in the middle of one of the Elder's pages: the encounter ends with nothing given (ELDER.md)
      this.leaveElder();
    }
    if (ctx === 'play' || ctx === 'paused' || ctx === 'inventory') {
      const by = inp.hitBy('inventory');
      if (by) this.hud.screenKey(this, by);
      // the star map (D15): M or View opens the screen on it, and closes it when it is the tab on screen
      else if (inp.hit('map') && !(ctx === 'paused' && restartBy === 'gamepad')) this.hud.mapKey(this);
      // J, or D-pad Down in play, opens the available recipe book (the d-pad navigates once open).
      else {
        const rb = inp.hitBy('recipes');
        if (rb && (rb !== 'gamepad' || ctx === 'play')) this.hud.recipesKey(this);
      }
    }
    // the book download (COMPLETION §8): X on the pause card or the death screen; `act` ignores it below 100%
    if ((ctx === 'paused' || ctx === 'dead') && inp.hit('book')) this.act('book-download');
    if (ctx === 'paused') {
      const n = inp.navigate();
      if (n.x || n.y) this.hud.menu.navigate(n.y || n.x, !n.y);
      if (inp.hitBy('back') === 'gamepad') this.hud.menu.back();
    }
    if (ctx === 'inventory') {
      if (inp.hit('back')) { if (this.hud.photoEnlarged) this.hud.closePhoto(); else if (!(this.hud.menuShown && this.hud.menu.back())) this.hud.closeScreen(this); }
      else {
        const n = inp.navigate();
        if (this.hud.menuShown) { if (n.x || n.y) this.hud.menu.navigate(n.y || n.x, !n.y); }
        else if (this.hud.recipesShown) { if (n.x) this.hud.switchRecipeBook(this, n.x); else if (n.y) this.hud.scrollRecipes(n.y); }
        else if (this.hud.photosShown) { if (n.x || n.y) { if (this.hud.photoEnlarged) this.hud.panPhoto(n.x, n.y); else this.hud.movePhoto(n.x, n.y); } }
        else if (this.hud.mapShown) { if (n.x) this.hud.stepMapZoom(n.x); if (n.y) this.hud.stepMapRoom(n.y); }
        else if (n.x || n.y) this.hud.moveSelection(n.x, n.y);
      }
      if (this.hud.menuShown) { if (inp.hitBy('pick') === 'gamepad') this.hud.menu.activate(); }
      else if (this.hud.photosShown) {
        if (inp.hit('erase')) this.erasePhoto(this.hud.photoSelected);
        else if (this.hud.photoEnlarged) this.photoViewerInput(inp, dt);
        else if (inp.hit('pick')) this.hud.openPhoto(null);
      }
      // a number key picks its slot; Enter or A picks the highlighted carried item (not on the star map)
      else if (!this.hud.mapShown && !this.hud.recipesShown && inp.hit('pick')) { const d = inp.digit(); if (d >= 0 || !this.hud.toggleInventorySection()) this.chooseCarried(d >= 0 ? d : this.hud.selectedCarried(), d >= 0); }
    }
    if (ctx === 'toll') {
      if (inp.hit('back')) this.hud.closeToll(this);
      else {
        const n = inp.navigate();
        if (n.x || n.y) this.hud.moveSelection(n.x, n.y);
        if (inp.hit('confirm') && !inp.pointerConfirm) this.hud.confirmToll(this);
      }
    }
    if (ctx === 'meditation') this.hud.sanctuary.input(inp, performance.now());
    if (ctx === 'news') this.hud.news.input(inp, dt);
    this.touch.update(this, ctx === 'rite' ? 'prompt' : ctx);
    // time stays stopped only while the game is running or paused; any other screen ends it, nothing fired
    if (this.kairos.stopped && ((ctx !== 'play' && ctx !== 'paused') || this.transitioning || this.player.dead)) this.cancelKairos();
    this.beginRite(ctx);
    if (this.waking) this.welcomeBack(ctx); else this.showAchievement(ctx);
    const running = this.worldRuns(playing);
    this.frameZoom(ctx === 'play');
    this.hud.viewfinder(!!this.photo && ctx === 'play');
    this.hud.setPhotoButton(this.photo ? 'putAway' : !this.sandbox && keyOpensPhoto(this.photoRule()) ? 'take' : null);
    // the sandbox moves in fixed steps, one per frame, so a session can be replayed
    if (this.rite.active) this.guard('simulate', () => this.riteFrame(dt));
    else if (running && !deityHeld && !this.vigil?.tollShowing && !this.hud.presenceOfferOpen && !this.paused) this.guard('simulate', () => this.simulate(this.sandbox ? SANDBOX_DT : dt));
    // Walk Slowly: the sound follows the slowed world; menus, pauses and Kairos's stop sound as they always did
    setWorldTimeScale(running && !this.paused && !this.kairos.stopped ? this.timeScale : 1);
    // the ascent's blocks hold with the world: a menu, a pause or a card draws their music back and holds their voice
    this.ascentBlocks?.pause(!(running && !this.hud.presenceOfferOpen && !this.paused));
    music.hold('pause', (ctx === 'paused' || ctx === 'news') && !music.inDream);
    if (this.quality) {
      const blocked = this.transitioning || this.wallsLoading || this.photo || this.pendingShot || this.kairos.stopped
        || this.hud.presenceOfferOpen || this.hud.practiceOpen || this.hud.bannerOpen || this.hud.newsOpen || inp.portrait;
      const active = !blocked && ctx === 'play' && running && !this.paused && !this.rite.active && this.player.alive;
      const title = !blocked && !this.hud.menu.started && !this.chunks.busy;
      this.quality.prepare(active ? 'play' : title ? 'title' : 'excluded', this.below ? this.depth : -2);
    }
    this.drawWorld(dt, running);

    this.fpsAcc += dt; this.fpsN++;
    if (this.fpsAcc > 0.5) { this.fps = Math.round(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
    if (this.below) this.syncBossBar();
    this.kairosHud();
    const meter = this.patienceMeter;
    if (meter) {
      const active = this.inventory.has('kaizen') && (!this.weapon || this.weaponId === 'beam' || WEAPONS_KEEPING_SHOT.has(this.weaponId));
      meter.hidden = !(active && ctx === 'play' && running && !this.kairos.stopped);
      if (!meter.hidden) {
        meter.style.setProperty('--charge', String(this.patience.fraction));
        meter.classList.toggle('ready', this.patience.fraction >= 1 - 1e-9);
      }
    }
    this.hud.update(this, running || this.transitioning, dt);
    inp.endFrame();
  }

  /** Draw the restored view without polling input, progressing the game, or opening the menu. */
  drawBackdrop(): boolean {
    return this.drawWorld(0, false);
  }

  private drawWorld(dt: number, running: boolean) {
    if ((!running || this.paused || !this.player.alive || !this.spiderSenseActive()) && this.spiderReaction) this.clearSpiderReaction();
    const p = this.player, rite = this.ritePose(), e = rite ?? p.eye;
    const below = this.below, terrain = below ? this.dw?.terrain : null;
    const sky = !below || e.y > SURFACE_Y - 4;
    const inVoid = !!terrain?.voidAt(e.x, e.z);
    const open = !!terrain?.cavernAt(e.x, e.y, e.z); // fall in the Void's cavern
    const under = below && this.world ? this.elementAt(e.x, e.y, e.z) : null;
    const openAir = !!terrain && !this.sandbox && !open && !under?.fog && e.y >= SURFACE_Y
      && e.y >= terrain.groundAt(Math.floor(e.x), Math.floor(e.z)) + 0.1;
    const treeDistance = openAir ? Math.hypot(e.x - this.tree.cx, e.z - this.tree.cz) : Infinity;
    const exterior = openAir && outsideTree(treeDistance, e.y, SURFACE_Y, this.tree.layout);
    const wideTerrain = exterior && e.y < this.tree.base + TREE_STORIES[TREE_STORIES.length - 1]!.y0;
    const terrainRadius = wideTerrain
      ? (inVoid ? EXTERIOR_VOID_VIEW : EXTERIOR_VIEW)
      : (inVoid ? VOID_VIEW : OUTER_VIEW);
    if (below) {
      this.stream(!this.backdropOnly && exterior && treeDistance <= TREE_LANDMARK_APPROACH);
      this.chunks.streamOuter(p.eye.x, p.eye.z, terrainRadius, open || !!terrain?.nearEdge(e.x, e.z, terrainRadius));
      this.chunks.trimAround(p.eye, this.quality?.decor);
    } else this.sky!.stream(p.eye);
    if (!this.backdropOnly) this.chunks.update();
    if (exterior && treeDistance <= TREE_LANDMARK_FAR + 70 && !this.treeLandmark) {
      this.treeLandmark = new TreeLandmark(this.dungeonRoot, this.chunks.scenicAtlas, {
        sx: this.dw.sx, sy: this.dw.sy, sz: this.dw.sz, surfaceY: SURFACE_Y,
        seed: this.rng.root, generation: this.rng.genVersion, walkway: this.cornerAscent(), layout: this.tree.layout,
      });
    }
    const landmark = exterior ? this.treeLandmark : null;
    const visibleY0 = e.y - (sky ? 60 : 22), visibleY1 = e.y + (sky ? 120 : 22);
    // Keep the ground's shared chunk. Higher exact chunks at this range are already past their terrain fog.
    const base = SURFACE_Y + 1;
    const height = TREE_STORIES[TREE_STORIES.length - 1]!.y0;
    const editedNative = !!landmark?.ready && treeDistance >= TREE_LANDMARK_FULL_NATIVE && treeDistance <= TREE_LANDMARK_APPROACH
      && landmark.hasLiveTreeEdits(this.dw, height);
    const distant = landmark?.ready && treeDistance >= TREE_LANDMARK_NATIVE && !editedNative;
    // Replace complete horizontal slices of bark instead of drawing two transparent trunks.
    // Near a modified tree keep the ordinary native handoff, so its blocks never fade or disappear.
    const reveal = landmark?.ready && treeDistance >= TREE_LANDMARK_FULL_NATIVE && treeDistance < TREE_LANDMARK_NATIVE
      && !editedNative
      ? base + treeNativeRows(treeDistance, height) : undefined;
    const ceiling = distant ? base : reveal;
    const nativeY1 = ceiling === undefined ? visibleY1 : Math.min(visibleY1, Math.ceil(ceiling / CHUNK) * CHUNK);
    const showsLandmark = !!landmark && treeDistance <= TREE_LANDMARK_FAR + 70;
    const groundHorizon = this.treeLandmark?.updateHorizon(showsLandmark ? treeDistance : 0, terrainRadius) ?? 0;
    if (below) this.chunks.setExteriorLook(exterior, ceiling === undefined ? undefined : ceiling + 0.001, groundHorizon, landmark?.groundContact);
    this.chunks.setVisibleRange(visibleY0, visibleY1, sky || inVoid || open,
      inVoid || open ? Math.min(e.y - 60, SURFACE_Y + LAVA_FLOOR - 1) : visibleY0, nativeY1);
    if (landmark && treeDistance <= TREE_LANDMARK_FAR + 70) {
      landmark.show(treeDistance, {
        revision: this.chunks.nativeBlockRevision, minY: visibleY0, maxY: nativeY1, opaqueHandoff: reveal, preferEditedNative: editedNative,
        grown: this.tree.grownOrder().reduce((mask, i) => mask | (1 << i), 0),
        ready: (x, y, z) => this.chunks.nativeBlockReady(x, y, z),
      });
    } else this.treeLandmark?.hide();
    this.setViewDistance(exterior ? TREE_LANDMARK_FAR + 160 : 200);
    this.stars.position.set(e.x, 0, e.z);

    // camera with a little walking bob and explosion shake
    const bob = Math.sin(p.walkPhase * 3.2) * 0.035;
    const sh = this.backdropOnly ? 0 : this.hud.shakeAmount();
    this.camera.position.set(e.x + fx.spread(sh / 2), e.y + bob + fx.spread(sh / 2), e.z + fx.spread(sh / 2)).add(p.viewShift);
    this.camera.rotation.set(rite ? rite.pitch : p.pitch, rite ? rite.yaw : p.yaw, 0, 'YXZ');

    if (exterior && terrain?.biomes.outerLandmarks && treeDistance >= OUTER_SIGHTLINE_START && !rite) {
      this.outerSightlines ??= new OuterSightlineView(this.dungeonRoot, this.chunks.scenicAtlas, terrain, {
        sx: this.dw.sx, sy: this.dw.sy, sz: this.dw.sz, surfaceY: SURFACE_Y,
        seed: this.rng.root, generation: this.rng.genVersion, walkway: this.cornerAscent(),
      }, (x, y, z) => this.dw.solid(x, y, z));
      this.outerSightlines.show(e, p.yaw, this.time, this.chunks, inVoid || open ? Math.min(e.y - 60, SURFACE_Y + LAVA_FLOOR - 1) : visibleY0);
    } else this.outerSightlines?.hide();

    // fog: dark dungeon below, sky above; the element your eyes are in closes it in
    const fog = this.scene.fog as THREE.Fog;
    if (below) {
      const k = THREE.MathUtils.smoothstep(e.y, SURFACE_Y - 3, SURFACE_Y + 2);
      this.fogColor.copy(LEVEL_FOG[Math.min(LAST_FLOOR, depthOf(e.y))] ?? DUNGEON_FOG).lerp(SKY, k);
      if (under?.fog) {
        this.fogColor.setHex(pal(under.fog.color));
        fog.near = 0; fog.far = divingVisibility(under.key, under.fog.far, this.inventory.has(FREEDIVING_ID));
      } else { fog.near = 6 + k * 30; fog.far = 34 + k * 80; }
      // up the tree the sky turns to night and the stars come out (the cosmos); silence is dark
      const night = THREE.MathUtils.smoothstep(e.y, SURFACE_Y + TREE_ZONES.branches, SURFACE_Y + TREE_ZONES.heaven) * (1 - (this.dw?.terrain?.voidMix(e.x, e.z) ?? 0));
      if (night > 0) { this.fogColor.lerp(NIGHT, night); fog.far = 34 + k * 80 + night * 60; }
      this.stars.visible = night > 0.05;
      (this.stars.material as THREE.PointsMaterial).opacity = night;
      const deep = this.floors.get(LAST_FLOOR)?.silence;
      if (deep && e.y < deep.y1 + 2) { this.fogColor.setHex(pal('ink.void')); fog.near = 0; fog.far = 14; }
      const vm = this.dw?.terrain?.voidMix(e.x, e.z) ?? 0;
      if (vm > 0 && !under?.fog) {
        this.fogColor.lerp(VOID_FOG, vm);
        fog.near = THREE.MathUtils.lerp(fog.near, 6, vm);
        fog.far = THREE.MathUtils.lerp(fog.far, VOID_FAR, vm);
      }
      if (open && !under?.fog) { fog.near = 6; fog.far = FALL_FAR; }
      // From the lip, the actual distant sea and cliff should be legible before jumping.
      if (terrain?.nearEdge(e.x, e.z, 48) && !under?.fog) { fog.near = Math.max(fog.near, 80); fog.far = Math.max(fog.far, 260); }
      if (exterior && !inVoid && treeDistance <= TREE_LANDMARK_SCENIC_NEAR) {
        fog.near = Math.max(fog.near, 95);
        fog.far = Math.max(fog.far, 208);
      }
      this.drawOuterClimate(e.x, e.y, e.z, open, !!under?.fog, running, fog);
      fog.color.copy(this.fogColor);
    } else {
      this.hideOuterClimate();
      this.sky!.atmosphere(e, this.fogColor, fog, this.stars);
      this.ascentAtmosphere(fog);
    }
    if (this.backdropOnly && !this.chunks.prepareBackdrop(this.camera, fog.far)) return false;
    if (!this.backdropOnly) easeMaster(dt);
    this.chunks.animate(this.time);
    this.renderer.setClearColor(this.fogColor);

    this.camera.getWorldDirection(this.camDir);
    if (!this.backdropOnly) spatial.listener(this.camera.position.x, this.camera.position.y, this.camera.position.z, this.camDir.x, this.camDir.z);
    this.updateRoots();
    this.kickFov(running);
    const q = this.quality;
    const lightsAt = q ? performance.now() : 0;
    if (below) this.presentRoomLighting();
    // the Sanctuary covers the whole screen: the world under it is not drawn while it does
    this.updateDynamicLights();
    this.lightMenu(dt);
    let submitAt = 0, worldFrame = -1;
    if (!this.hud.sanctuary.covering && !this.dream?.covering && !this.morning?.covering) {
      this.particles.presentCosmetics(this.camera, this.renderer.domElement.height, prefersReducedMotion());
      if (q) {
        if (qualityDecor) q.observeParticles(this.particles.cosmetics.requested, this.particles.protectedParticleCount, this.particles.particleCapacity);
        submitAt = performance.now();
        q.visual += submitAt - lightsAt;
      }
      this.renderer.clear();
      adornments.begin();
      this.renderer.render(this.scene, this.camera);
      if (q) {
        worldFrame = this.renderer.info.render.frame;
        q.draws = this.renderer.info.render.calls;
        q.triangles = this.renderer.info.render.triangles;
        q.observeAdornments(adornments.load(below ? this.dressing?.load : undefined), adornments.draws, adornments.triangles);
      }
      this.renderer.clearDepth();
      if (!this.photo && !rite && !this.dream && !this.morning && !this.deityVictory) this.renderer.render(this.hands.scene, this.hands.camera);
    }
    if (q && worldFrame >= 0) {
      if (this.renderer.info.render.frame !== worldFrame) {
        q.draws += this.renderer.info.render.calls;
        q.triangles += this.renderer.info.render.triangles;
      }
      q.submit = performance.now() - submitAt;
      q.rendered = true;
    }
    this.takePendingPhoto();
    return true;
  }

  private drawHands(dt: number, active: number) {
    const p = this.player, top = p.hand.length - 1, second = top === active ? top - 1 : top;
    this.hands.update(dt, p.walkPhase, p.active ?? 0, p.hand[second] ?? 0, p.chargeAt(active), p.chargeAt(second));
    this.flyEscort(dt);
  }

  /** The companion follows a loose spot beside the view, round walls and under ceilings (issue #994). */
  private flyEscort(dt: number) {
    const def = this.inventory?.companion, p = this.player, b = p.body;
    if (!def) { this.escortFlight.reset(); this.escortView.hide(); return; }
    const ex = b.x, ey = b.y + p.eyeHeight, ez = b.z;
    this.escortFlight.update(dt, ex, ey, ez, -Math.sin(p.yaw), -Math.cos(p.yaw), this.escortSolid,
      def.id === 'friendship' ? this.friendshipFrame.update(p.pitch, this.camera.fov, this.camera.aspect) : undefined);
    const f = this.escortFlight;
    this.escortView.update(def, f.x, f.y, f.z, { x: ex, y: ey, z: ez }, f.opacity);
  }

  /** Where the echo leaves from: the flying companion, or undefined before it has a place (the old shoulder origin). */
  private escortOrigin() { return this.escortFlight.ready ? this.escortFlight : undefined; }

  private setViewDistance(far: number) {
    if (this.camera.far === far) return;
    this.camera.far = far;
    this.camera.updateProjectionMatrix();
  }

  /** Surface presentation only. The Tree and the Sky realm have no weather state from here. */
  private drawOuterClimate(x: number, y: number, z: number, cavern: boolean, submerged: boolean, running: boolean, fog: THREE.Fog) {
    const a = this.outerAtmosphere, t = this.dw?.terrain;
    if (!a || !t || !this.below || this.sandbox
      || cavern || submerged) {
      this.hideOuterClimate();
      return;
    }
    const coast = t.biomes.directionOf(BIOME.sea);
    const dx = x - t.cx, dz = z - t.cz;
    const west = coast ? dx * coast.x + dz * coast.z : 0;
    const across = coast ? dz * coast.x - dx * coast.z : 0;
    const approaching = west > WEST_SUN_FIRST_LIGHT && coastSunCorridor(west, across) > 0;
    if (!approaching && Math.abs(dx) + Math.abs(dz) < BIOME_R) { this.hideOuterClimate(); return; }
    const s = t.biomes.sample(x, z).byKind;
    if (!approaching && s[BIOME.void] >= 1) { this.hideOuterClimate(); return; }
    const ground = t.height(Math.floor(x), Math.floor(z));
    const gate = exteriorWeight({ surfaceWorld: true, cavern, submerged,
      elevation: y - t.surfaceY - Math.max(ground, s[BIOME.sea] > 0.5 ? SEA : -Infinity) });
    const bearings = { desert: t.biomes.directionOf(BIOME.desert), ice: t.biomes.directionOf(BIOME.ice),
      mountains: t.biomes.directionOf(BIOME.mountains), sea: t.biomes.directionOf(BIOME.sea) };
    const f = sampleClimate(s, bearings, gate, y - t.surfaceY, this.climateFrame);
    if (approaching && coast) {
      const v = t.biomes.village;
      holdCoastalSun(f, coast, west, across, (v.x - t.cx) * coast.x + (v.z - t.cz) * coast.z, gate);
    }
    if (f.share <= 0.001 && f.approachSun <= 0.001) { this.hideOuterClimate(); return; }
    let cover = -Infinity;
    for (const q of t.biomes.structures) {
      if (x + 2 >= q.x0 && x - 2 <= q.x1 && z + 2 >= q.z0 && z - 2 <= q.z1)
        cover = Math.max(cover, q.d1 + t.surfaceY);
    }
    const exposure = y >= cover ? 1 : landmarkExposure(x, y, z, cover, (a, b, c) => t.block(a, b, c) !== AIR);
    const reduced = prefersReducedMotion();
    const lightweight = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const decor = this.quality?.decor ?? 0;
    if (this.quality) {
      const wind = f.wind * exposure > 0.008 && !reduced;
      this.quality.exterior = lightweight ? wind ? 'coarseWind' : 'coarse' : wind ? 'wind' : 'sky';
    }
    a.update(f, this.fogColor, this.camera.position, t.surfaceY, bearings.ice, this.rng.root, this.time, exposure, reduced, lightweight || decor > 0);
    this.fogColor.copy(a.fog);
    fog.near += exposure * (10 * f.desert + 4 * f.ice + 14 * f.mountains + 5 * f.coast);
    if (!this.backdropOnly) {
      if (f.wind > 0.008 && !reduced) this.outerWind ??= new OuterWindView(this.dungeonRoot);
      this.outerWind?.update(this.camera.position, this.rng.root, this.time, f.wind, exposure, reduced, lightweight, decor === 3 ? 6 : decor === 2 ? 12 : 24);
      updateOuterWindSound(running ? f.wind * exposure : 0, this.time);
    }
  }

  private hideOuterClimate() {
    this.outerAtmosphere?.hide();
    this.outerWind?.hide();
    if (!this.backdropOnly && this.outerAtmosphere) updateOuterWindSound(0, 0);
  }

  private simulate(realDt: number) {
    if (this.rite.active) { if (this.spiderReaction) this.clearSpiderReaction(); this.riteFrame(realDt); return; }
    // Kairos (#123): while time is stopped this is the only branch of the world: the view turns, the marks
    // and the countdown run; the body, intentions, projections, elements, doors and timers do not.
    // Walk Slowly: crouched on the ground, every system below gets half the step (game/time-scale.ts).
    const p0 = this.player;
    const reacting = this.tickSpiderReaction(realDt);
    const frame = worldFrame(realDt, { kairosStopped: this.kairos.stopped, walkSlow: this.stats.get('walkSlow'), onGround: p0.body.onGround, crouching: p0.crouching });
    if (this.photo) { this.photoFrame(); return; }
    if (frame.kind === 'stopped') { this.stopTime(frame.dt); return; }
    if (this.input.hit('miracle') && this.startKairos()) { if (this.spiderReaction) this.clearSpiderReaction(); return; }
    const scale = reacting ? Math.min(frame.scale, this.spiderReaction!.scale) : frame.scale;
    const dt = scale === frame.scale ? frame.dt : realDt * scale;
    this.timeScale = scale;
    this.time += dt;
    this.patience?.tick(realDt, this.inventory?.has('kaizen') ?? false);
    this.settleTollPhoto();
    this.lookAround(realDt);
    this.potionsEnded(this.potions.tick(realDt));
    this.simFrame++;
    this.breakSfx = this.breakFx = this.elemFx = this.elemSfx = 0;
    this.singNear();
    const inp = this.input;
    this.tickStatuses(dt);
    const phasing = this.phasing;
    const solidHere = phasing ? (x: number, y: number, z: number) => this.phaseSolid(x, y, z) : (x: number, y: number, z: number) => this.solid(x, y, z);
    const b = this.player.body;
    // lavaWalk: a lava surface is ground while walking time is left. The feet are read as they were at the start of the
    // frame, so a body that falls onto the surface lands on it instead of sinking through the cell's own test (see lavaSurface).
    const walk = this.lavaWalkLeft() > 0, feet0 = b.y;
    const solid = (x: number, y: number, z: number) => solidHere(x, y, z) || (walk && this.lavaSurface(x, y, z, feet0));
    // the pickups are not phased: while the body passes through blocks, a pickup still falls on and rests on the world's
    // own blocks (a chest's contents would otherwise fall through the world and be taken at y < -10, issue #871)
    const solidObjects = phasing ? (x: number, y: number, z: number) => this.solid(x, y, z) || (walk && this.lavaSurface(x, y, z, feet0)) : solid;
    const below = this.below;
    const dashFrom = { x: b.x, y: b.y, z: b.z }, dashing = this.player.dashT > 0, wasGround = b.onGround, wasAirTravel = this.player.airTravelActive;
    // the branch courses move before the body does, and carry it when it stands on a moving piece (BRANCHES.md)
    if (below) for (const c of this.courses) c.update(this.time, dt, this.dw, b);
    const skyAir = !below && this.realm === 'sky' && !this.egoGodsVisual ? this.skyAirForces() : null;
    const cloudDune = !below && !phasing ? this.skyDune(solid) : undefined;
    if (skyAir) this.skyWind!.advance(dt);
    this.player.airShield = this.stats.get('airShield') >= 1;
    const bossCurrentEligible = below && !phasing && !this.player.flying && !this.player.dead;
    if (below) {
      if (bossCurrentEligible) this.liftWind();
      this.wormBefore(dt);
      this.iceGuards?.tick(dt, b);
      if (this.iceGuards?.active) this.iceGuardsView ??= new IceGiantsView(this.dungeonRoot);
    } else this.iceGuards?.suspend();
    this.iceGuardsView?.update(below ? this.iceGuards : null, b);
    const preWardenContact = this.iceGuards?.active ? { x: b.x, y: b.y, z: b.z } : undefined;
    this.checkRope();
    this.player.autoJump = this.autoJump;
    this.easeAim(dt);
    this.player.update(dt, inp, this.stats.all, solid, {
      jump: (v, air, source) => {
        // seated on a tame head the jump is the worm's (#648): it lifts its head or, held, steps off (wormAfter)
        if (below && this.worm?.seated) return null;
        const ev = this.bus.emit('jump', { velocity: v });
        if (ev.cancelled) return null;
        if (air === 0 && source !== 'rope' && below && !phasing && !this.player.ghost && !this.player.flying) {
          const escape = this.worm?.shoveEscape(b, this.player.wishX, this.player.wishZ);
          if (escape) this.player.push(escape[0], 0, escape[1], 'self');
        }
        sfx.jump(air > 0);
        if(air===0&&source!=='rope'&&this.egoGodsVisual&&this.sky&&!this.sky.ascension.started)
          return egoLaunchVelocity(b,this.player.forward,this.sky.plans.totality.sun,ev.velocity);
        return ev.velocity;
      },
      land: (fall, x, y, z) => {
        // a way down ends where the body lands on a block; in the sea it ends at the surface (trackPlace)
        this.falling = false;
        // falls never hurt in the sky, and the dungeon's floor bands do not apply there (SKY.md §2.5a)
        const cause = !below ? 'sky' : bandOf(b.y) !== this.groundBand ? 'descent' : 'fall';
        sfx.land(fall);
        const t = below && !phasing && !this.player.ghost && !this.player.flying ? this.dw.terrain : null;
        if (t && this.worm?.state === 'hidden' && this.wormSurface(x, y, z) && t.biomes.desertInterior(x, z, WORM_CALL_MARGIN)) {
          const foot = this.world.get(Math.floor(x), Math.floor(y - .005), Math.floor(z));
          this.worm.landing(fall, foot === MAT.diamond ? 'diamond' : foot === MAT.sand ? 'sand' : 'other');
        }
        this.bus.emit('land', { fallSpeed: fall, cause, x, y, z, acted: new Set<string>() });
      },
      bump: speed => this.headBump(speed),
      ledgeCatch: () => sfx.land(2.5),
      dashBreak: (x, y, z) => this.dashBreak(x, y, z),
      autoStep: (x, y, z) => this.autoStep(x, y, z),
    }, this.playerMedium, below ? { air: this.airForces, phased: phasing, dune: phasing ? undefined : this.desertDune(solid) } :
      { minJump: 1, air: skyAir ?? undefined, phased: phasing, dune: cloudDune });
    if (bossCurrentEligible && !this.player.dead) this.noteBossCurrentArrival(feet0);
    if (this.keeper.live && !this.keeper.debugRun && !this.meta.readOnly && !this.keeper.unlocked('journey.cloud') &&
        cloudJourneyGliding(!!cloudDune, this.player.sandGliding, b.x - dashFrom.x, b.z - dashFrom.z)) {
      this.bus.emit('journeyCloudGlide', {});
    }
    if (below && preWardenContact && !this.player.ghost && !this.player.flying)
      this.iceGuards?.stopPlayer(b, preWardenContact, solid);
    if (below) this.wormAfter(dt, inp.hit('jump'), inp.held('jump'));
    if (this.footstepPace.update(dt, b.x - dashFrom.x, b.z - dashFrom.z,
      wasGround && b.onGround && !phasing && !this.player.dead && !this.player.ghost && !this.player.flying &&
      !this.player.carried && !this.player.sandGliding && !dashing && !this.player.dashStarted &&
      !this.worm?.rider && !this.playerMedium.feet?.fluid && !this.playerMedium.head?.swim &&
      Math.hypot(this.player.wishX, this.player.wishZ) > .05)) {
      const surface = footstepUnder(this.world, b);
      if (surface) sfx.footstep(surface);
    }
    if (below) this.updateSand(dt);
    this.playerSolidBreath(dt);
    if (below && b.onGround) this.groundBand = bandOf(b.y);
    if (this.player.dashStarted) this.dashFx();
    if (dashing || this.player.dashStarted) {
      if (!wasAirTravel || this.player.airTravelActive) { this.dashTrail(dashFrom); this.dashAura(); this.dashSpeedStreaks(); }
      this.dashStrike(dashFrom);
    } else if (this.player.airTravelActive) {
      // The rest of the dry flight stays visible, but does not deal damage or excavate again.
      this.dashTrail(dashFrom); this.dashAura(); this.dashSpeedStreaks();
    } else if (this.player.sandGliding) this.duneTrail(dashFrom, !!cloudDune);
    this.clampHealth();
    this.updateHearts(dt);
    this.touchBlocks(dt);
    this.bedrockTouches();
    this.syncWeapon();
    if (this.input.crouchSwitchPressed() && !this.wormCrouchSpent) this.input.toggleCrouch();
    this.wormCrouchSpent = false;
    this.tapMissile();
    if (this.weapon) this.weapon.update(dt);
    if (!this.weapon || WEAPONS_KEEPING_SHOT.has(this.weaponId)) this.fire();
    if (this.player.ropeSnapped) sfx2.ropeSnap();
    this.rightButton();
    if (inp.hit('throw')) this.throwTop();
    if (inp.hit('drink')) this.drink();
    if (inp.hit('bomb')) this.placeBomb();
    if (inp.hit('polarity')) this.togglePolarity();
    if (inp.hit('previous')) this.stepCarried(-1);
    if (inp.hit('next')) this.stepCarried(1);
    // a number key, or a tap on a slot of the hand (touch), makes that carried item the active one
    if (inp.hit('pick')) this.chooseCarried(inp.digit() >= 0 ? inp.digit() : inp.hitBy('pick') === 'touch' ? inp.touchSlot : -1, inp.digit() >= 0);
    if (below) this.doors.update(dt, b.x, b.y, b.z, b.hw, b.h, d => this.requestDoor(d));
    this.debris.update(dt);
    this.elements.update(dt);
    this.debrisElements(dt);
    this.playerElements(dt);
    this.tickOuterEpic(dt);
    this.tickRapportCubes(dt);
    this.touchDebris();
    this.cubeStrikes();
    this.shoveCubes();
    if (below) this.updateCall(dt);
    this.pullPickups(dt);
    this.touchPickups();
    if (below) this.touchChests();
    this.intents.update(dt);
    this.updateMissiles(dt);
    this.enemyElements(dt);
    if (below && !this.sandbox) this.updateHabitats(dt);
    // the room the enemies read as the player's (issue #471), read now so the projections act on the room the body is in
    // this frame: trackPlace counts the room change later in the frame. It also covers a loaded run, which enters its
    // room without a room change and would leave the player with no room.
    this.player.room = this.playerRoom();
    this.pruneClones();
    this.enemies.update(dt);
    this.tempWater.update(this.time);
    this.updateFreezeCrystals(dt);
    this.blasts.run(b => this.blast(b));
    this.bus.flush();
    this.notePhotoPlace();
    if (below) {
      this.dressing?.update(dt, id => this.roomState.get(id)?.cleared ?? false, this.player.body, this.quality?.decor);
      this.home?.update(dt);
      this.updateAllyHome(dt);
      this.chalk?.update(dt, this.chalkState());
      this.trackPlace(dt);
      this.updateLoop(dt);
      this.updateOmens(dt);
      this.updateCombat(dt);
      this.updateChallenges(dt);
      this.settleDoors();
      this.updateSpits(dt);
    } else {
      if(!this.sky!.recoverEgoLanding())this.skyGate();
      this.sky!.update(dt);
      this.updateEnding(dt);
    }
    if (this.inventory.has('comparison-burden')) updateComparison(this.stats, below ? this.room : -1, this.enemies.list);
    this.pickups.update(dt, solidObjects);
    this.welcomeTierFour(dt);
    this.checkpointMark.update(dt);
    this.cloudLayer.place(this.tree.cloud);
    if (below) this.chestViews.update(dt, this.player.keys);
    this.updateWaves(dt);
    const visualAt = this.quality ? performance.now() : 0;
    this.particles.update(dt, this.camera.position);
    if (skyAir) this.skyWindView!.update(dt, this.camera.position, this.skyWind!.direction);
    else this.skyWindView?.clear();
    this.debrisView.update(this.debris, this.cubesHeldByClones());
    this.missileView.update(this.missiles.list);
    const grapple = this.player.grapple, hand = this.ropeHand();
    const preview = grapple.miss ? missPoint(grapple.miss, this.time, hand) : null;
    if (!preview) grapple.miss = null;
    this.ropeView.update(grapple.rope, hand, this.player.body, preview);
    this.cutHalves.update(dt);
    const marks = holeMarksOf(this.world);
    this.cracks.update(this.world, i => marks.has(i));
    if (this.quality) this.quality.visual += performance.now() - visualAt;
    // the active item is the one in the right hand; the item under the choice goes in the other
    const p = this.player, active = p.activeIndex;
    this.drawHands(dt, active);
    this.saveMilestone();
  }

  private welcomeTierFour(dt: number) {
    const p = this.player;
    this.tierFour.update(dt, {
      pickups: this.pickups.list, eye: p.eye, forward: p.forward,
      solid: (x, y, z) => this.solid(x, y, z),
      reducedMotion: prefersReducedMotion(), light: IS_TOUCH,
      mote: m => this.particles.mote(m),
      cue: style => sfx3[style === 'breath' ? 'rareBreath' : style === 'roots' ? 'rareRoots' : 'rareWonder'](),
    });
    this.hands.wonder(this.tierFour.hands);
  }

  /** A new run: no friend, no companion, no light carried over from the last one. */
  private resetEnding() {
    this.tierFour.stop();
    this.clearOuterEpic();
    this.allies = new AllyTally();
    this.companions = null;
    this.iceGuardsView?.dispose(); this.iceGuardsView = null;
    this.companionView?.dispose();
    this.companionView = null;
    this.companionChimes = 0;
    this.escortFlight.reset();
    this.ascentBlocks?.stop();
    this.ascentBlocks = null;
    this.ascentSky?.dispose();
    this.ascentSky = null;
    this.heardThisRun = [];
    this.illuminated = false;
    if (this.finale) { this.finale.dispose(); this.finale = null; }
    if (!this.backdropOnly) music.endIllumination?.();
    this.lightShown = 0;
    this.hud.lightLevel(0);
  }

  private journalAuthentic() { return this.keeper.live && !this.keeper.debugRun && !this.sandbox && !this.backdropOnly; }

  private egoJournalPart(): NonNullable<RunSnapshot['egoJournal']> {
    return {summary:this.egoJournal.summary(),...(localHistoryEnabled()&&this.egoJournal.handle?{handle:this.egoJournal.handle}:{})};
  }

  private egoVisitCount() {
    return new Set([...this.visited].flatMap(id=>{const r=this.rooms.get(id);return r?[r.floor]:[];})).size;
  }

  private updateEgoJournal(dt:number) {
    if(!this.journalAuthentic())return;
    if(!this.egoJournalStarted){
      this.egoJournalStarted=true;
      const storage=userJournalStorage();
      if(localHistoryEnabled(storage))this.egoJournal=startEgoJournalRecorder(createEgoJournal(storage),true);
      this.egoJournal.floor(this.depth);
    }
    this.egoJournal.advance(dt);
    if(this.realm==='sky')this.egoJournal.zone('sky');
    const exterior=this.exteriorMapZone();
    if(exterior)this.egoJournal.zone(exterior==='port'?'coast':exterior);
  }

  private listenEgoJournal() {
    const source='ego-journal';
    this.bus.on('floorEnter',{priority:310,source,fn:p=>{
      if(!this.journalAuthentic())return;
      this.egoJournal.floor(p.depth);this.egoJournal.visitCount(this.egoVisitCount());
    }});
    this.bus.on('roomEnter',{priority:310,source,fn:()=>{if(this.journalAuthentic())this.egoJournal.visitCount(this.egoVisitCount());}});
    this.bus.on('roomClear',{priority:310,source,fn:p=>{
      if(this.journalAuthentic())this.egoJournal.roomCleared(this.rooms.get(p.room)?.floor??-1);
    }});
    this.bus.on('factionChange',{priority:310,source,fn:p=>{
      if(!this.journalAuthentic()||p.targetKind!=='projection'||p.from!=='projection'||p.to!=='self'||p.source==='sandbox')return;
      const e=this.enemies.get(p.target);
      if(!e||e.tags.has('ego-journal-allied'))return;
      e.tags.add('ego-journal-allied');
      if(e.spec.kind==='creature')this.egoJournal.friend();
      else if(e.spec.kind!=='boss' && p.source!=='mender')this.egoJournal.projectionAllied();
    }});
    this.bus.on('projectionDestroyed',{priority:310,source,fn:p=>{
      if(this.journalAuthentic()&&!p.boss)this.egoJournal.projectionDestroyed();
    }});
    this.bus.on('surfaceEnter',{priority:310,source,fn:()=>{if(this.journalAuthentic())this.egoJournal.firstAscent();}});
    this.bus.on('treeStory',{priority:310,source,fn:()=>{if(this.journalAuthentic())this.egoJournal.zone('tree');}});
    this.bus.on('meditationComplete',{priority:310,source,fn:p=>{if(this.journalAuthentic())this.egoJournal.meditation(p.meditation);}});
    this.bus.on('presenceMet',{priority:310,source,fn:()=>{if(this.journalAuthentic())this.egoJournal.friend();}});
    this.bus.on('brew',{priority:310,source,fn:()=>{if(this.journalAuthentic())this.egoJournal.brew();}});
  }

  /** Realm checkpoints overlay one frozen, valid Roots snapshot; cave coordinates never enter the dungeon validator. */
  private egoSnapshot(now = Date.now()): RunSnapshot {
    const base = this.egoBase!, checkpoint = structuredClone(this.egoPhase!);
    checkpoint.steps=Math.min(1000000,this.egoSteps);
    if (checkpoint.phase === 'cave' && this.player.body.onGround && !this.egoMolten()) {
      const b = this.player.body;
      checkpoint.position = [b.x, b.y, b.z];
      const slots = this.egoRuntime?.snapshot().slots;
      if (slots) checkpoint.roster = {version:1,slots:slots as NonNullable<EgoCheckpoint['roster']>['slots']};
    }
    if(this.egoWorld)checkpoint.edits=this.egoWorld.snapshotEdits();
    const p=this.player;
    const { affirmationCooldownMs: _previousCooldown, ...basePlayer } = base.player;
    return { ...base, egoJournal:this.egoJournalPart(), player: { ...basePlayer, hp:p.hp, bombs:p.bombs, blood:p.blood ? {t:p.blood.t} : null,
      layers:p.layers.map(l=>({...l})), hand:p.hand.map(carriedPlain), ...p.storeHandCharges(), activeSlot:p.activeSlot, polarity:this.polarity,
      ...this.affirmationCooldownPart() },
      story: { ...base.story, flags: { ...base.story.flags, peaceful: this.peaceful } },
      header: { ...base.header, savedAt: now, floor: 10 }, ego: checkpoint };

  }

  private egoMolten(): boolean {
    const m = this.bodyMedium(this.player.body, this.player.eyeHeight);
    return [m.feet, m.mid, m.head].some(d => d?.key === 'lava');
  }

  private clearEgo() {
    if (this.egoRuntime && !this.backdropOnly) { music.cave(false); music.hold('pause', false); }
    this.egoQueued = this.egoPreparing = this.egoSunPending = this.egoGodsVisual = false;
    if(this.egoTestPanelOpen){this.egoTestPanelOpen=false;this.input.modal=false;}
    this.egoOverlay?.dispose(); this.egoOverlay = null;
    this.egoCollapse?.dispose(); this.egoCollapse = null;
    this.egoArrival?.dispose(); this.egoArrival=null;
    this.egoCaveDissolve?.dispose(); this.egoCaveDissolve=null;
    this.egoFlow=null;this.egoFlowView?.dispose();this.egoFlowView=null;
    this.egoBlocks?.dispose();this.egoBlocks=null;this.egoBlasts=[];this.egoSteer=undefined;
    this.egoRuntime?.dispose(); this.egoRuntime = null;
    this.egoEnemies?.dispose(); this.egoEnemies = null;
    this.egoFeedback?.dispose(); this.egoFeedback = null;
    this.egoIntents?.dispose(); this.egoIntents=null;
    this.egoFace?.dispose(); this.egoFace = null;
    this.egoAttackSound?.dispose(); this.egoAttackSound=null;
    this.egoScore.dispose(); this.egoScoreDirector.reset();
    this.hud.bossBar(null);
    this.egoEncounter = this.egoWorld = this.egoScene = null;
    this.egoBase = this.egoPhase = null; this.egoMinions = []; this.egoSummonMade=0;
    this.egoSaveClock = this.egoShot = this.egoLava = this.egoSteps = 0;
  }

  private prepareEgo() {
    if (!this.egoQueued || this.egoPreparing || this.backdropOnly) return;
    if (!this.egoGateReady || this.depth !== LAST_FLOOR) { this.egoQueued = false; return; }
    if (this.lastHomeHolds) return;
    const base = this.snapshot();
    if (!base) return; // Finish ordinary boss resolution before committing the one-way checkpoint.
    this.egoBase = base; this.egoPhase = {version:1,phase:'collapse'};
    const saver = this.runSave;
    if (!saver) { this.egoQueued = false; this.startEgoCollapse(); return; }
    if (!saver.adopt(this.egoSnapshot())) { this.egoBase = this.egoPhase = null; this.egoQueued = false; return; }
    this.egoPreparing = true;
    void saver.savedRun().then(saved => {
      if (this.egoBase !== base) return;
      this.egoPreparing = this.egoQueued = false;
      if (saved?.header.runId === base.header.runId && saved.ego?.phase === 'collapse') this.startEgoCollapse();
      else this.egoBase = this.egoPhase = null;
    }, () => {
      if (this.egoBase !== base) return;
      this.egoPreparing = this.egoQueued = false;
      this.egoBase = this.egoPhase = null;
    });
  }

  private startEgoCollapse() {
    const arena = this.rooms.get(this.bossRooms.get(LAST_FLOOR)?.room ?? -1);
    if (!arena) { this.enterEgoCave(false); return; }
    const b = this.player.body;
    this.egoScene = new THREE.Scene();
    this.egoScene.background = new THREE.Color(pal('fog.ego-collapse'));
    this.egoScene.fog = new THREE.Fog(pal('fog.ego-collapse'), 14, 60);
    this.egoCollapse = new EgoCollapse({
      scene:this.egoScene, atlas:this.atlas, origin:{x:b.x,y:b.y,z:b.z}, bounds:collapseBounds(arena),
      materialAt:(x,y,z)=>this.dw.get(x,y,z), lowDetail:IS_TOUCH,
      reducedMotion:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
      firelightAt:this.roomLight?.enabled ? (x,y,z)=>this.roomLight!.firelight(x,y,z) : undefined,
      onRevealCave:()=>this.enterEgoCave(false),
    });
  }

  private enterEgoCave(resume: boolean) {
    this.egoSummonMade=0;
    this.egoCollapse?.dispose(); this.egoCollapse = null;
    this.egoScene = new THREE.Scene();
    const caveFog=pal(EGO_CAVE_FOG.token);
    this.egoScene.background=new THREE.Color(caveFog);
    this.egoScene.fog=new THREE.Fog(caveFog,EGO_CAVE_FOG.near,EGO_CAVE_FOG.far);
    this.egoScene.add(new THREE.AmbientLight(pal(EGO_CAVE_AMBIENT.token),EGO_CAVE_AMBIENT.intensity));
    const world = this.egoWorld = new EgoCaveWorld(this.seed,this.egoPhase?.edits);
    this.egoBlocks=new EgoBlockPlay(world,this.egoScene,this.atlas,(...args)=>this.withEgoBlocks(()=>this.onDebrisImpact(...args)));
    this.egoBlocks.debris.onRapportBlast=i=>this.withEgoBlocks(()=>this.detonateRapportCube(i));
    this.egoBlocks.debris.onFuse=(_i,x,y,z,love)=>{if(!love)this.detonatePlayerBomb(x,y,z);};
    this.egoFlow=new EgoLavaFlow(world,(kind,x,y,z)=>this.withEgoBlocks(()=>this.elementFx(kind,x,y,z)));
    this.egoFlowView?.dispose();
    this.egoFlowView=new EgoLavaView(world);
    this.egoFlowView.update(Infinity);
    this.egoScene.add(this.egoFlowView.group);
    this.egoFeedback?.dispose();
    const feedback=this.egoFeedback=new EgoProjectionFeedback(this.egoScene);
    const solid=(x:number,y:number,z:number)=>world.solid(x,y,z);
    const molten=(x:number,y:number,z:number)=>elemKind(world.elemAt(x,y,z))===EL_LAVA;
    const steer=this.egoSteer=createEgoSteering(this.seed,solid,molten);
    const enemies = this.egoEnemies = new Enemies(this.egoScene, {
      ...this.enemyHost(),
      caveBatch:true,
      solid:(x,y,z)=>world.solid(x,y,z), worldVersion:()=>world.version, elemVersion:()=>world.elemVersion,
      room:id=>({ id, x0:-52,z0:Math.floor(this.player.body.z/32)*32-32,y0:0,w:104,d:96 }),
      actors:()=>[this.player,...(this.egoEnemies?.list ?? [])],
      actor:id=>id===this.player.id?this.player:this.egoEnemies?.list.find(e=>e.id===id),
      circuit:()=>undefined, lava:molten,
      hazard:(_e,x,y,z)=>!egoCaveSafe(this.seed,x,z)||molten(x,y,z)?'avoid':null,
      steer,
      contact:(e,t)=>{ if(t===this.player) this.damageActor(this.player,e.contactDamage,'contact',e.def,e.id); },
      hurtActor:(t,damage)=>{ if(t===this.player) this.damageActor(this.player,damage,'projectile','ego-minion','world'); },
      projectileHit:(t,damage,_thrower,from)=>{ if(t===this.player) this.damageActor(this.player,damage,'projectile','ego-minion','world',0,0,undefined,from??null); },
      died:()=>sfx3.dissolve(),
      particles:(x,y,z,c,n,s,size)=>feedback.particles.burst(x,y,z,c,n,s,size),
      arena:()=>{}, summon:()=>{}, summonNear:()=>false, summoned:()=>0,
      burst:(e,radius)=>{
        const {x,y,z}=e.body,p=this.player.body;
        feedback.particles.burst(x,y+.5,z,pal('light.ember'),25,5,.11);
        sfx2.boom();
        if(Math.hypot(p.x-x,p.y-y,p.z-z)<=radius) this.damageActor(this.player,BLAST_ACTOR_DAMAGE,'explosion',`enemy:${e.def}`,e.id,0,0,undefined,{x,z});
      },
      drop:()=>{}, placeBomb:()=>{}, pickupsIn:()=>[], projectileBlock:()=>false,
      smash:(e,x,y,z,tier,damage)=>{
        if(!world.breakable(x,y,z)||mat(world.get(x,y,z)).tier>tier)return false;
        this.damageEgoBlock(x,y,z,damage,'crush',`enemy:${e.def}`);return true;
      },
      suffocate:(e,n)=>{e.hp-=n;if(e.hp<=0) enemies.kill(e);},
    });
    this.egoRuntime = new EgoRealmRuntime({
      seed:this.seed, scene:this.egoScene, world, saved:this.egoPhase?.roster, spawnBudget:2,
      actors:nativeCaveProjections({
        enemies, seed:this.seed, room:-10, solid, playerId:()=>this.player.id, nextId:()=>this.actors.newId(),
        register:()=>{}, unregister:()=>{},
      }),
    });
    const contact=this.egoPhase?.contact;
    this.egoEncounter=new SeparationEncounter(contact?{x:contact[0],y:contact[1],z:contact[2]}:undefined);
    const rt=this.egoRuntime, encounter=this.egoEncounter;
    this.egoIntents=new Intents(this.egoScene,{
      spectralPass:(x,y,z)=>this.spectralPass(x,y,z),
      spectralBoundary:(x,y,z)=>this.spectralBoundary(x,y,z),
      solid:(x,y,z)=>world.solid(x,y,z), tier:(x,y,z)=>mat(world.get(x,y,z)).tier,
      hitBlock:(hit,shot)=>{
        if(shot.polarity!=='negative'||!world.breakable(hit.x,hit.y,hit.z))return false;
        const id=world.get(hit.x,hit.y,hit.z), broken=this.damageEgoBlock(hit.x,hit.y,hit.z,shot.mining,'intent','intent');
        if(!broken)sfx.hit(Math.min(3,mat(id).tier));
        return broken;
      },
      absorbAt:(x,y,z,r)=>this.withEgoBlocks(()=>this.absorbBlocksAt(x,y,z,Math.min(8,r))),
      debrisAt:(x,y,z,r)=>this.withEgoBlocks(()=>this.debrisAt(x,y,z,r)),
      hitDebris:(i,v,t)=>this.withEgoBlocks(()=>this.knockCube(i,v,t.knock,t.polarity)),
      enemyAt:(x,y,z,r,p)=>p==='negative'?enemies.at(x,y,z,r):-1,
      helixAimAt:(x,y,z,p)=>p==='negative'&&enemies.at(x,y,z,0,e=>e.faction==='projection')>=0,
      enemyCenter:(id,out)=>{
        const enemy=enemies.get(id);
        return enemy ? out.set(enemy.body.x,enemy.body.y+enemy.body.h*.5,enemy.body.z) : undefined;
      },
      hitEnemy:(id,v,shot)=>{
        const e=enemies.get(id);if(!e)return;
        this.withEgoBlocks(()=>this.damageActor(e,shot.damage,'intent','intent',this.player.id,v.x,v.z,{polarity:'negative',warm:false}));
      },
      touched:(x,y,z,p,_m,d)=>{
        const a=encounter.contact;
        return Math.hypot(x-a.x,z-a.z)<2.6&&Math.abs(y-a.y-1)<2.3 && encounter.hit(d,p==='positive');
      },
      splash:(p,color,big,force)=>splashBurst(feedback.particles,p,color,big,force),
      elementAt:(x,y,z)=>rt.element(x,y,z)?'lava':null,
      hit:(kind,target,p,n,v,spec,block)=>this.withEgoBlocks(()=>this.intentHit(kind,target,p,n,v,spec,block)),
      nearestBlock:(p,r)=>this.nearestSolid(p,Math.min(8,r)),
      nearestEnemy:(p,r,polarity)=>this.withEgoBlocks(()=>this.nearestMeetable(p,r,polarity)),
      bounced:b=>this.withEgoBlocks(()=>this.bus.emit('intentBounce',b)),
    });
    this.egoAttackSound?.dispose();
    this.egoAttackSound=new EgoAttackSound();
    this.egoFace = new SeparationFace(this.egoEncounter.contact);
    this.egoScene.add(this.egoFace.root);
    if (!resume || this.egoPhase?.phase === 'collapse') this.egoPhase = {version:1,phase:'cave'};
    this.egoSteps=this.egoPhase?.steps??0;
    if(this.journalAuthentic()){this.egoJournal.floor(10);this.egoJournal.visitCount(this.egoVisitCount()+1);}

    const entry=this.egoRuntime.entry, dialogue=this.egoPhase?.phase==='dialogue';
    let at:[number,number,number]=this.egoPhase?.position??[entry.x,entry.y,entry.z];
    if(dialogue){
      this.egoEncounter.phase='dialogue';
      const saved=this.egoPhase?.listening;
      if(saved)this.egoEncounter.restoreListening({x:saved[0],y:saved[1],z:saved[2]});
      const pose=this.egoEncounter.pose();
      at=[pose.x,pose.y-.9,pose.z];
    }
    else at=egoDryStand(world,at);
    this.player.spawnAt(...at); this.player.yaw=Math.PI; this.player.pitch=0; this.player.room=-10;
    if(dialogue){
      this.recordEgoCaveVisit();
      this.egoRuntime.view.update(at[2]);
      this.egoEncounter.aimFrozenAt({x:at[0],y:at[1]+.9,z:at[2]});
    } // restore the visible chamber, not the distant cave entrance
    else if(!resume&&!this.isolatedEgoTest){
      // Persist the safe arrival position before the decorative animation; Continue skips it.
      this.egoPhase={...this.egoPhase!,position:at};
      rt.view.update(entry.z);
      this.egoArrival=new EgoArrival({scene:this.egoScene,terrain:rt.view.group,seed:this.seed,entry,
        lowDetail:IS_TOUCH,reducedMotion:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
        onReveal:()=>{},
        onGround:()=>{
          const a=this.egoArrival;if(!a)return;
          this.egoArrival=null;a.dispose();
          this.player.spawnAt(entry.x,entry.y,entry.z);this.player.room=-10;this.player.body.onGround=true;
          rt.update(entry.z);
          this.recordEgoCaveVisit();
          this.runSave?.saveNow(this);
        },
      });
    }else {
      this.egoRuntime.update(at[2]);
      this.recordEgoCaveVisit();
    }
    this.hud.setZone('ego');
    if(dialogue)this.openEgoDialogue();
    this.runSave?.saveNow(this);
  }

  /** Collapse alone is not a visit: record it after landing or restoring a validated cave checkpoint. */
  private recordEgoCaveVisit() {
    if (this.journalAuthentic() && !this.runDebug) this.firstTime('floors', EGO_CAVE_FLOOR);
  }

  private openEgoDialogue() {
    if (this.egoOverlay) return;
    const completed = this.egoBase?.rooms.rooms.filter(r=>r.cleared&&r.started) ?? [];
    const journal=this.egoJournal.summary();
    const count = (from:number,to:number)=>completed.filter(r=>{
      const floor=this.rooms.get(r.id)?.floor??-1;return floor>=from&&floor<=to;
    }).length;
    if(this.journalAuthentic())this.egoJournal.secret('origin');
    const script = this.egoPhase?.script ?? localEgoReflection(locale(), {
      ...this.egoJournal.facts(),
      floorsVisited:Math.max(journal.floorsVisited,this.egoVisitCount()+1), bossAllies:this.isolatedEgoTest?0:9,
      roomsCleared:Math.max(journal.roomsCleared,completed.length), earlyRooms:Math.max(journal.earlyRooms,count(0,3)),
      middleRooms:Math.max(journal.middleRooms,count(4,6)), lateRooms:Math.max(journal.lateRooms,count(7,9)),
      projectionsBefriended:journal.allied || (this.egoBase?.projections.allies.projection?.length ?? 0),
      potionsBrewed:journal.potionsBrewed || (this.egoBase?.things.labs.reduce((n,lab)=>n+lab.brews,0) ?? 0),
      caveSteps:Math.floor(this.egoSteps),
      practicesFound:this.inventory.items.filter(i => !i.def.harmful).length,
    });
    const anchor=this.egoEncounter!.contact;
    const listening=this.egoEncounter!.listeningPose;
    this.egoPhase={...this.egoPhase!,phase:'dialogue',script,contact:[anchor.x,anchor.y,anchor.z],
      ...(listening?{listening:[listening.x,listening.y,listening.z] as [number,number,number]}:{})};
    this.runSave?.saveNow(this);
    this.input.modal = true;
    this.input.unlockFor();
    if(this.egoPhase.cursor?.next===11){this.egoEncounter?.finishDialogue();return;}
    this.egoOverlay = mountEgoDialogue(document.body,script,{
      snapshot:this.egoPhase.cursor,onSpeaking:s=>{this.egoSpeaking=s;},onUtterance:text=>this.egoFace?.say(text),
      onSnapshot:cursor=>{this.egoPhase={...this.egoPhase!,cursor};this.runSave?.saveNow(this);},
      onComplete:()=>{
        this.egoEncounter?.finishDialogue();
        this.egoOverlay=null;
        this.input.modal=false;
        this.input.suppress('jump','cast','place','throw','bomb','confirm');
        this.input.resume();
      },
    });
  }

  private finishEgo() {
    const sky = this.skyRealm(), last = sky.plans.totality.platforms.at(-1)!;
    this.clearEgo();
    this.input.modal = false;
    sky.armEgoLanding(); // install platform collision before RealmGate starts to mesh the destination
    this.input.suppress('jump','cast','place','throw','bomb','confirm');
    this.gate.start({ to:'sky', at:[last.x,last.y,last.z], float:false });
    this.egoSunPending = this.egoGodsVisual = true;
  }
  private egoSunPending = false;
  private egoTestPanelOpen = false;
  private egoTestWasPlaying = false;

  /** The Preview-only tools are scoped to this disposable run and never a real Ego gate. */
  setEgoTestPanel(open:boolean):boolean {
    if(!this.isolatedEgoTest)return false;
    if(open){
      if(this.egoEncounter?.phase!=='approach'||this.player.dead)return false;
      this.egoTestWasPlaying=this.input.playing;
      this.egoTestPanelOpen=true;
      this.input.modal=true;
      this.input.unlockFor();
    }else if(this.egoTestPanelOpen){
      this.egoTestPanelOpen=false;
      this.input.modal=false;
      this.input.suppress('cast','place','jump','confirm','bomb','polarity');
      if(this.egoTestWasPlaying)this.input.resume();
    }
    return true;
  }

  debugEgoEncounter():boolean {
    if(!this.isolatedEgoTest||!this.egoRuntime||this.egoEncounter?.phase!=='approach')return false;
    this.player.spawnAt(0,1,995.5);
    this.player.yaw=Math.PI;this.player.pitch=.12;this.player.body.onGround=true;
    this.player.room=-10-Math.floor(995.5/32);
    this.egoRuntime.update(995.5);
    return true;
  }

  private egoGodsVisual = false;

  private tickEgoMusic() {
    if (this.backdropOnly || !this.egoRuntime || !this.egoEncounter) return;
    const phase = this.egoEncounter.phase, playing = this.input.playing || this.simulateUnlocked;
    music.hold('pause', phase === 'approach' && !this.player.dead && (this.egoTestPanelOpen || !playing));
    music.cave(!this.player.dead && phase !== 'release' && phase !== 'sun', phase === 'dialogue' ? ASCENT_BLOCKS.DUCK_LEVEL : 1);
  }

  private egoFrame(dt: number): boolean {
    this.prepareEgo();
    if (this.egoSunPending && this.realm === 'sky' && !this.gate.busy) {
      this.egoSunPending=false;
      this.sky?.armEgoLanding();
      const last=this.sky!.plans.totality.platforms.at(-1)!, sun=this.sky!.plans.totality.sun;
      this.player.spawnAt(last.x,last.y+.02,last.z);
      this.player.yaw=Math.atan2(last.x-sun.x,last.z-sun.z);
      this.player.pitch=Math.atan2(sun.y-(last.y+this.player.eyeHeight),Math.hypot(sun.x-last.x,sun.z-last.z));
      this.lightShown=0;
      this.hud.lightLevel(0,0.6);
      this.egoScore.play('threshold');
    }
    if (this.egoPreparing) { this.player.look(this.input); this.drawWorld(dt,false); return true; }
    if (!this.egoScene) return false;
    this.tickEgoMusic();
    if (!this.backdropOnly && !this.egoCollapse && !this.egoArrival) easeMaster(dt); // Only combat and release own the new score.
    const inp=this.input, b=this.player.body;
    const posture = this.egoEncounter?.phase;
    const testPaused=this.egoTestPanelOpen;
    if (posture==='approach' && (testPaused || (!inp.playing && !this.simulateUnlocked))) {
      this.egoAttackSound?.dispose(); this.egoScore.dispose();
    }
    if(posture==='approach'&&!this.player.dead&&!this.egoTestPanelOpen){
      if(inp.playing&&inp.hit('pause'))inp.release();
      else if(!inp.playing&&inp.hitBy('confirm')==='gamepad')this.hud.menu.activate();
    }
    this.touch.update(this, this.player.dead ? 'dead' : testPaused ? 'paused' : this.egoCollapse || this.egoArrival || ((posture==='approach' || posture==='recoil') && inp.playing) ? 'play' : 'paused');
    if(this.egoCollapse) {
      this.player.look(inp);
      this.egoCollapse.update(dt);
    } else if(this.egoArrival) {
      this.player.look(inp);
      b.y=this.egoArrival.footY;
      this.egoArrival.update(dt);
    } else if(this.egoRuntime && this.egoEncounter && this.egoEnemies && this.egoWorld) {
      const rt=this.egoRuntime, encounter=this.egoEncounter, enemies=this.egoEnemies;
      if(encounter.phase==='approach' && (inp.playing || this.simulateUnlocked) && !this.player.dead && !testPaused) {
        this.time+=dt;
        this.updateEgoJournal(dt);
        if(inp.hit('polarity')) this.togglePolarity();
        const previous={x:b.x,y:b.y+b.h*.5,z:b.z}, wasGround=b.onGround;
        this.breakFx=this.breakSfx=0;
        this.player.autoJump=this.autoJump;
        this.easeAim(dt);
        this.player.update(dt,inp,this.stats.all,(x,y,z)=>this.egoWorld!.solid(x,y,z),{
          jump:v=>{sfx.jump(false);return v;},
          land:(fall,x,y,z)=>this.withEgoBlocks(()=>{sfx.land(fall);this.bus.emit('land',{fallSpeed:fall,cause:'fall',x,y,z,acted:new Set<string>()});}),
          bump:()=>0,
          dashBreak:(x,y,z)=>this.egoDashBreak(x,y,z),
          autoStep:(x,y,z)=>this.autoStep(x,y,z),
        },this.bodyMedium(b,this.player.eyeHeight));
        if (this.footstepPace.update(dt, b.x - previous.x, b.z - previous.z,
          wasGround && b.onGround && !this.player.dead && !this.player.ghost && !this.player.flying && !this.player.carried &&
          this.player.dashT <= 0 && !this.player.dashStarted &&
          !rt.element(Math.floor(b.x), Math.floor(b.y), Math.floor(b.z)) &&
          Math.hypot(this.player.wishX, this.player.wishZ) > .05)) {
          const surface = footstepUnder(this.egoWorld, b);
          if (surface) sfx.footstep(surface);
        }
        const measured=Math.floor(this.egoSteps);
        this.egoSteps+=Math.hypot(b.x-previous.x,b.z-previous.z);
        if(Math.floor(this.egoSteps)>measured)this.egoJournal.caveSteps(Math.floor(this.egoSteps));
        rt.update(b.z);
        this.player.room = -10-Math.floor(b.z/32);
        enemies.rehome(this.player.room);
        const active=b.z>=EGO_BOSS_START_Z||encounter.attack!=='idle';
        if(active){
          const before={...encounter.contact};
          const result=encounter.combat(dt,previous,{x:b.x,y:b.y+b.h*.5,z:b.z},this.polarity==='positive');
          const dx=encounter.contact.x-b.x,dz=encounter.contact.z-b.z;
          const pan=(dx*Math.cos(this.player.yaw)-dz*Math.sin(this.player.yaw))/Math.max(4,Math.hypot(dx,dz));
          const speed=Math.hypot(encounter.contact.x-before.x,encounter.contact.z-before.z)/Math.max(.001,dt);
          this.egoScoreDirector.combat(dt,encounter.attack,encounter.motionPhase,speed,pan,!!result.cue||!!result.taunt);
          if(result.taunt){this.egoScore.dispose();this.egoFace?.say(t(result.taunt));this.egoScore.play('taunt',pan);}
          if(result.cue){
            const a=encounter.contact, dx=a.x-b.x,dz=a.z-b.z;
            const pan=(dx*Math.cos(this.player.yaw)-dz*Math.sin(this.player.yaw))/Math.max(4,Math.hypot(dx,dz));
            this.egoScore.dispose();
            this.egoAttackSound?.play(result.cue,pan);
            this.egoScore.play(result.cue,pan);
          }
          if(result.hold)this.player.hold(result.hold);
          if(result.impact){
            const v=result.impact;
            if(this.damageActor(this.player,EGO_CHARGE_DAMAGE,'contact','ego-charge','world',0,0,undefined,encounter.contact)){
              launchEgoCharge(this.player,v);
            }
          }
          if(result.cue==='brake'){
            // The accepted positive-intention brake solves the puzzle. The
            // conversation and the Sun ride are the ending, not another gate.
            this.achieved('egoResolved',{});
            b.vx=b.vy=b.vz=0;
            const target={x:(b.x+encounter.contact.x)*.5,z:(b.z+encounter.contact.z)*.5};
            enemies.stageFrozenCaveAudience(target);
          }
        }
        if(encounter.phase==='approach'){
          this.egoFlow?.update(dt);
          this.withEgoBlocks(()=>this.enemyElements(dt));
          enemies.update(dt);
          if(this.egoMolten()) {
            this.egoLava+=dt;if(this.egoLava>.4){this.egoLava=0;this.damageActor(this.player,8,'fire','lava','world');}
          } else this.egoLava=0;
          this.egoShot=Math.max(0,this.egoShot-dt);
          if(inp.held('cast') && this.egoShot===0 && this.player.muteT<=0 && rt.allowsIntention(this.polarity)) this.castEgo();
          this.withEgoBlocks(()=>{
            if(inp.hit('previous'))this.stepCarried(-1);
            if(inp.hit('next'))this.stepCarried(1);
            if(inp.hit('pick'))this.chooseCarried(inp.digit()>=0?inp.digit():inp.hitBy('pick')==='touch'?inp.touchSlot:-1,inp.digit()>=0);
            if(inp.hit('place'))this.tryPlace();
            if(inp.hit('throw')&&this.player.active)this.throwTop();
            if(inp.hit('bomb'))this.placeBomb();
            this.egoBlocks?.update(dt);
            this.debrisElements(dt);
            this.tickRapportCubes(dt);
            this.touchDebris();
            this.cubeStrikes();
            this.touchPickups();
            this.touchBlocks(dt);
            this.updateWaves(dt);
            this.runEgoBlasts();
          });
          const p=this.player,slot=p.activeSlot<0?p.hand.length-1:p.activeSlot;
          this.drawHands(dt, slot);
          this.egoIntents?.update(dt);
          this.egoFeedback?.update(dt);
          if(b.z>=EGO_BOSS_START_Z || (b.z>=EGO_ARENA.startZ && encounter.reinforcementPulse>0)) this.refillEgo();
        }
        this.egoSaveClock+=dt;
        if(this.egoSaveClock>7 && b.onGround) { this.egoSaveClock=0; this.runSave?.saveNow(this); }
      } else if(!testPaused){
        this.player.look(inp);
        if (this.player.dead && !this.askDream(dt) && (inp.hit('restart') || inp.hit('confirm'))) { void this.runSave?.discard(); this.newRun(); return true; }
        if(encounter.phase!=='approach') {
          const p=encounter.pose(); b.x=p.x;b.y=p.y-.9;b.z=p.z;
          if(encounter.phase==='dialogue') {
            this.openEgoDialogue();
            const nav=inp.navigate();
            if(nav.x||nav.y)this.egoOverlay?.navigate(nav.x||nav.y);
            if(inp.hitBy('confirm')==='gamepad')this.egoOverlay?.confirm();
          }
        }
      }
      if(!testPaused)encounter.step(dt);
      this.egoFace?.setAnchor(encounter.contact,encounter.facing);
      this.egoFace?.update(dt,{ speaking:this.egoSpeaking, beat:this.egoPhase?.cursor?.next??0, dissolve:encounter.dissolve, voice:encounter.phase==='approach'?encounter.voiceAmount:0,
        reducedMotion:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches });
      this.showEgoBar(encounter.phase==='approach' && b.z>=EGO_BOSS_START_Z && !this.player.dead,encounter.hp,
        !testPaused && encounter.taunt ? t(encounter.taunt) : undefined);
      if(encounter.phase==='release' || encounter.phase==='sun'){
        if(encounter.phase==='release')this.egoScoreDirector.release(encounter.elapsed);
        const t=encounter.dissolve;
        const smooth=(x:number)=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
        const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        this.egoCaveDissolve??=new EgoCaveDissolve({terrain:rt.view.group,origin:encounter.contact,reducedMotion:quiet,lowDetail:IS_TOUCH});
        this.egoCaveDissolve.update(t);
        const white=smooth((t*EGO_DISSOLVE_SECONDS-(EGO_DISSOLVE_SECONDS-1.5))/1.5);
        this.hud.lightLevel(white*(quiet ? .70 : 1),.065);
      }
      if(encounter.phase==='sun'){ this.egoPhase={version:1,phase:'sun'};this.runSave?.saveNow(this);this.finishEgo();return true; }
    }
    this.camera.position.copy(this.player.eye).add(this.player.viewShift);
    if(this.egoRuntime && (posture==='dialogue' || posture==='release')){
      const f=this.egoEncounter!.contact;
      const side=globalThis.matchMedia?.('(max-height: 490px) and (orientation: landscape)').matches;
      // Look to the side of Ego on short screens, leaving its mouth beside the dialogue.
      this.camera.lookAt(f.x-(side?2.45:0),f.y+(side?1.1:1.55),f.z);
    }else this.camera.rotation.set(this.player.pitch,this.player.yaw,0,'YXZ');
    this.setViewDistance(200);
    this.egoFlowView?.update();
    if(this.egoWorld){
      const eye=this.camera.position, inside=this.elementAt(eye.x,eye.y,eye.z)?.fog, fog=this.egoScene.fog as THREE.Fog;
      fog.color.setHex(pal(inside?.color??EGO_CAVE_FOG.token));
      fog.near=inside?0:EGO_CAVE_FOG.near;fog.far=inside?.far??EGO_CAVE_FOG.far;
      (this.egoScene.background as THREE.Color).copy(fog.color);
    }
    this.renderer.setClearColor(this.egoScene.background as THREE.Color);
    this.renderer.clear();
    this.egoBlocks?.draw();
    this.renderer.render(this.egoScene,this.camera);
    if(posture==='approach'&&!testPaused){
      this.renderer.clearDepth();this.renderer.render(this.hands.scene,this.hands.camera);
    }
    this.hud.update(this,!!this.egoCollapse || !!this.egoArrival || this.egoEncounter?.phase !== 'approach' || inp.playing || this.simulateUnlocked,dt);
    return true;
  }

  /** Temporarily present cave-owned resources to shared, synchronous building controls and practice hooks. */
  private withEgoBlocks<T>(fn:()=>T):T {
    const cave=this.egoBlocks, enemies=this.egoEnemies, intents=this.egoIntents;
    if(!cave||!enemies||!intents||this.world===cave.world)return fn();
    const {world,debris,pickups,particles}=this, normalEnemies=this.enemies,normalIntents=this.intents;
    this.world=cave.world;this.debris=cave.debris;this.pickups=cave.pickups;
    this.enemies=enemies;this.intents=intents;
    this.particles=this.egoFeedback?.particles??particles;
    try{return fn();}finally{
      this.world=world;this.debris=debris;this.pickups=pickups;this.particles=particles;
      this.enemies=normalEnemies;this.intents=normalIntents;
    }
  }

  private damageEgoBlock(x:number,y:number,z:number,amount:number,kind:DamageKind,source:string,debris=true,face?: { x: number; y: number; z: number }):boolean {
    const cave=this.egoBlocks;
    if(!cave||this.egoEncounter?.phase!=='approach'||!cave.world.breakable(x,y,z))return false;
    const w=cave.world,id=w.get(x,y,z),m=mat(id);
    return this.withEgoBlocks(()=>{
      const ev=this.bus.emit('blockDamage',{x,y,z,material:id,amount:blockDamage(amount,m),kind,source});
      if(ev.cancelled||ev.amount<=0||!Number.isFinite(ev.amount))return false;
      const current=w.hp(x,y,z),hp=current-ev.amount;
      const caught=source==='discharge'&&kind==='item'&&current>=m.hp;
      if(hp>1e-6||caught){w.damaged.set(w.idx(x,y,z),caught?Math.max(1,hp):hp);return false;}
      return this.breakEgoBlock(x,y,z,kind,source,debris,face);
    });
  }

  private breakEgoBlock(x:number,y:number,z:number,kind:DamageKind,source:string,debris=true,face?: { x: number; y: number; z: number }):boolean {
    const cave=this.egoBlocks;
    if(!cave||this.egoEncounter?.phase!=='approach'||!cave.world.breakable(x,y,z))return false;
    const w=cave.world,id=w.get(x,y,z);
    return this.withEgoBlocks(()=>{
      const crate=sameMaterial(id,MAT.crate);
      const ev=this.bus.emit('blockBreak',{x,y,z,material:id,kind,source,spawnDebris:debris&&!crate,face});
      if(ev.cancelled||!w.set(x,y,z,AIR))return false;
      cave.debris.wake(x,y,z);
      if(ev.spawnDebris&&!crate){
        const i=cave.debris.spawn(id,x+.5,y+.5,z+.5,fx.spread(1.6),fx.range(1,2.8),fx.spread(1.6));
        if(source.startsWith('enemy:'))this.shed(i);
      }
      if(this.breakFx++<BREAK_FX_PER_FRAME){
        if(crate&&kind!=='fire')this.egoFeedback?.particles.crateShatter(x+.5,y+.5,z+.5,mat(id).colors);
        else this.egoFeedback?.particles.burst(x+.5,y+.5,z+.5,mat(id).colors[0],10,3.5,.09);
      }
      if(this.breakSfx++<BREAK_SFX_PER_FRAME)sfx.break(Math.min(3,mat(id).tier));
      return true;
    });
  }

  /** Practice blasts use the cave voxel shell and are drained outside the originating hook. */
  private egoBombBlast({x,y,z,r:radius,damage,actorDamage,source}:{x:number;y:number;z:number;r:number;damage:number;actorDamage:number;source:string}):void {
    const p=this.player, encounter=this.egoEncounter!, d=this.debris;
    const ev=this.bus.emit('explosion',{x,y,z,radius,damage,actorDamage,source,owner:p.id,cause:{origin:source,gen:0}});
    if(ev.cancelled)return;
    const r=Math.min(8,ev.radius);
    for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++)
      for(let j=Math.floor(y-r);j<=Math.floor(y+r);j++)
        for(let k=Math.floor(z-r);k<=Math.floor(z+r);k++){
          const far=Math.hypot(i+.5-x,j+.5-y,k+.5-z);
          const arenaFloor=k>=EGO_ARENA.startZ&&j<EGO_ARENA.floorY&&Math.abs(i)<=EGO_ARENA.halfWidth;
          if(far<=r&&!arenaFloor)this.damageEgoBlock(i,j,k,ev.damage*(1-.5*far/r),'explosion',`explosion:${source}`);
        }
    for(let i=0;i<d.max;i++){
      if(!d.isAlive(i))continue;
      const i3=i*3, ox=d.pos[i3]-x, oy=d.pos[i3+1]-y, oz=d.pos[i3+2]-z, far=Math.hypot(ox,oy,oz);
      if(far>r*1.8||far<1e-3)continue;
      const push=9*(1-far/(r*1.8))/far;
      d.push(i,ox*push,oy*push+3,oz*push);
      if(d.isBomb(i)&&far<r)d.fuse[i]=Math.min(d.fuse[i],.12);
    }
    const power=ev.actorDamage*this.playerBombPower();
    for(const a of [p,...this.enemies.list]){
      if(!a.alive)continue;
      const b=a.body, ox=b.x-x, oz=b.z-z, far=Math.hypot(ox,b.y+b.h/2-y,oz);
      if(far<r+.4)this.damageActor(a,a===p?ev.actorDamage:power,'explosion',source,p.id,ox/(far||1)*2,oz/(far||1)*2,undefined,{x,z});
    }
    const face=encounter.contact;
    if(Math.hypot(face.x-x,face.y+1-y,face.z-z)<r+2.3)encounter.hit(power);
    this.bus.emit('bombBlast',{x,y,z,radius:r,polarity:'negative',source,acted:new Set()});
    this.particles.burst(x,y,z,pal('light.ember'),40,8,.15);
    this.particles.burst(x,y,z,pal('light.core'),20,5,.1);
    this.particles.burst(x,y,z,pal('ink.ash'),24,4,.22);
    this.hud.shake(.35);
    sfx2.boom();
  }
  private runEgoBlasts():void {
    const next=this.egoBlasts.shift();
    if(!next)return;
    if(next.source==='bomb'){this.egoBombBlast(next);return;}
    const {x,y,z,r,damage,actorDamage,source}=next;
    for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++)
      for(let j=Math.floor(y-r);j<=Math.floor(y+r);j++)
        for(let k=Math.floor(z-r);k<=Math.floor(z+r);k++){
          const d=Math.hypot(i+.5-x,j+.5-y,k+.5-z);
          if(d<=r)this.damageEgoBlock(i,j,k,damage*(1-.5*d/r),'explosion',source);
        }
    this.hitProjections(x,y,z,r,actorDamage,6,source);
    this.egoFeedback?.particles.burst(x,y,z,pal('light.ember'),25,5,.11);
    sfx2.boom();
  }

  private castEgo() {
    this.egoShot=1/Math.max(.5,this.stats.get('fireRate'));
    const dir=this.castDirection(), right=new THREE.Vector3().crossVectors(dir,new THREE.Vector3(0,1,0)).normalize();
    const from=castOrigin(this.player.eye,right,this.castHand(),dir);
    const ev=this.withEgoBlocks(()=>this.bus.emit('fire',{intent:intentFromStats(this.stats.all,'negative')}));
    if(ev.cancelled)return;
    const b=this.player.body;
    const inherit=new THREE.Vector3(b.vx,0,b.vz);
    this.egoIntents?.fire(ev.intent,from,dir,inherit);
    if(this.lifeHelixActive())this.egoIntents?.fireLifeHelix(ev.intent,castOrigin(this.player.eye,right,0,dir),dir,inherit,this.egoShot,this.player.eye);
    if (this.egoIntents) fireCompanion(this.inventory?.companion, this.egoIntents, ev.intent, this.player.eye, dir, right, this.escortOrigin());
    const side=this.castHand();
    this.hands.fire(side);
    if(this.stats.all.twinCast>=1)this.player.castSide=nextCastSide(side);
    sfx.shoot('negative');
  }

  private refillEgo() {
    const enemies=this.egoEnemies!, rt=this.egoRuntime!;
    for(const e of this.egoMinions) if(!e.alive){const i=enemies.list.indexOf(e);if(i>=0)enemies.list.splice(i,1);}
    this.egoMinions=this.egoMinions.filter(e=>e.alive);
    const encounter=this.egoEncounter!, b=this.player.body;
    const living=enemies.list.filter(e=>e.alive&&(e.tags.has(EGO_SUMMON_TAG)||Math.hypot(e.body.x-b.x,e.body.z-b.z)<=EGO_SIGHT)).length;
    const band=encounter.reinforcementPulse;
    const n=encounter.reinforcementCount(living,EGO_SUMMON_CAP-living);
    if(!n)return;
    const occupied=enemies.list.filter(e=>e.alive).map(e=>e.body);
    let spawned=0;
    for(const p of egoSummonBand(rt,b,this.player.forward,band,occupied,n)){
      const original=ENEMY_BY_ID.get(egoSummonKind(this.seed,this.egoSummonMade));
      if(!original)continue;
      const def=hunting(original,this.egoSteer);
      this.egoSummonMade++;
      const e=enemies.spawn(def,this.actors.newId(),this.player.room,p.x,p.y,p.z,birthHp(def),def.speed,def.contactDamage,new Set([EGO_SUMMON_TAG]));
      e.targetId=this.player.id;
      this.egoMinions.push(e);spawned++;
    }
    encounter.recordReinforcements(spawned);
  }

  private showEgoBar(show:boolean,hp:number,caption?:string) {
    this.hud.bossBar(show?{name:t('level.ego'),ratio:hp,caption}:null);
  }

  /** The ascent companions and the ending of illumination, once a frame in the sky (ILLUMINATION.md). */
  private updateEnding(dt: number) {
    const sky = this.sky!;
    const asc = sky.ascension;
    if (asc.started && this.ascentBlocks) {
      if (!this.ascentBlocks.ended) this.companionAudio.setLevel(0, 0.65);
      this.ascentBlocks.handoff(asc.time);
    }
    this.updateCompanions(dt, sky);
    if (asc.phase === 'waiting') return;
    music.illumination(asc.time);
    if (asc.light !== this.lightShown) { this.lightShown = asc.light; this.hud.lightLevel(asc.light, ASCENSION.STEP_EASE_S); }
    if (asc.takeCard()) this.illuminate(asc.time);
  }

  /** The light is full: grant the shared achievement and present Unity without the reusable Presence card. */
  private illuminate(elapsed: number) {
    this.illuminated = true;
    // the finished run ends its save (RUN-SAVE §10)
    void this.runSave?.discard();
    // Snapshot the profile before this arrival can grant Turned to Light, floors or completion.
    const platinum = this.journalAuthentic() && this.keeper.platinumReady;
    const firstAwakening = !this.keeper.unlocked(SUN_ARRIVAL_ACHIEVEMENT);
    this.bus.emit('illumination', { friends: this.allies.total, ...(platinum ? { platinum: true } : {}), ...(this.peaceful ? { peaceful: true } : {}) });
    if(this.journalAuthentic()){this.egoJournal.finish(this.egoGodsVisual?'ego':'sun');this.egoJournal.flush();}
    this.input.modal = true;
    this.input.unlockFor();
    const unlocked = firstAwakening && this.keeper.unlocked(SUN_ARRIVAL_ACHIEVEMENT);
    this.finale = new IlluminationFinale(elapsed, platinum && this.keeper.unlocked(PLATINUM_ACHIEVEMENT), unlocked ? () => {
      const n = this.keeper.acknowledgeFinale(SUN_ARRIVAL_ACHIEVEMENT);
      if (n) {
        sfx3.achievement(this.achievementPlaces.get(n.id) ?? this.achievementPlace());
        this.achievementPlaces.delete(n.id);
      }
    } : undefined);
  }

  enableDream(): Promise<void> {
    this.dream = new DreamIntro(this.atlas, this.brightnessNow, prefersReducedMotion(), () => { this.hud.keysTaken = false; }, this.crownView !== null);
    this.hud.keysTaken = true;
    this.dressHome('first');
    return new Promise(resolve => { this.dreamOver = resolve; });
  }

  private dreamPose(): Pose | null {
    const k = this.dream!.now.face, to = this.vigil.greeting;
    if (!k || !to) return null;
    const p = this.player, e = p.eye, mix = (a: number, b: number) => a + (b - a) * k;
    return { x: mix(e.x, to.x), y: mix(e.y, to.y), z: mix(e.z, to.z), yaw: p.yaw + Math.atan2(Math.sin(to.yaw - p.yaw), Math.cos(to.yaw - p.yaw)) * k, pitch: mix(p.pitch, to.pitch) };
  }

  private dreamFrame(realDt: number, dt: number): boolean {
    const inp = this.input, dream = this.dream;
    if (!dream) return false;
    if (inp.padPress) dream.press();
    const ready = !(dream.crown ? this.chunks.blocksBusy : this.chunks.busy) && !this.wallsLoading;
    if (!dream.skipped) {
      const gone = dream.step(realDt, ready, !inp.portrait);
      if (this.vigil.walking) this.vigil.step(gone);
      else {
        this.vigil.dawn(gone, dream.now.wake);
        if (dream.walkDue && !dream.done && !this.vigil.guide({ say: line => dream.say(line), hush: () => dream.hush(), done: () => { dream.done = true; if (dream.crown) this.keeper.recordCrownWelcome(); } }, this.keeper.crownWelcomed)) dream.done = true;
      }
    }
    if (dream.skipped || dream.done) {
      this.vigil.endLap();
      this.dressHome();
      this.hud.fadeIn();
      dream.close();
      this.dream = null;
      inp.swallowPresses();
      this.dreamOver?.();
      return false;
    }
    if (this.quality && !inp.portrait) this.quality.prepare(ready && !dream.covering ? 'dream' : 'dreamLoading', -3);
    this.drawWorld(dt, false);
    const seat = this.vigil.where();
    dream.render(this.renderer, ready, this.camera, seat && this.dreamSeat.set(seat.x, seat.y + VIGIL_FACE, seat.z));
    if (this.quality) this.quality.rendered = true;
    this.hud.update(this, true, 0);
    inp.endFrame();
    return true;
  }

  private presentIllumination(dt: number) {
    const finale = this.finale!;
    if (!document.hidden && document.hasFocus()) finale.step(dt);
    music.illumination(finale.clock, finale.afterlightClock);
    const by = this.input.hitBy('confirm');
    if ((by === 'keyboard' || by === 'gamepad') && !this.input.pointerConfirm) finale.confirm();
    if (!finale.confirmed) return;
    this.input.suppress('cast', 'place', 'jump', 'throw', 'bomb', 'polarity', 'confirm');
    this.input.modal = false;
    finale.dispose();
    this.finale = null;
    music.endIllumination();
    this.wakeInBed();
  }

  private lightMenu(dt: number) {
    if (this.backdropOnly) return;
    const awake = this.keeper.unlocked(SUN_ARRIVAL_ACHIEVEMENT);
    this.hud.menu.awake = awake;
    this.hud.menu.question = this.keeper.transcended ? CROWN_WHERE : 'presence.vigil.walk.where';
    const on = awake && !this.hud.menu.started && !this.dream && !this.sandbox && this.below;
    if (!on && !this.menuLight?.group.visible) return;
    if (!this.menuLight) {
      this.menuLight = new MenuLight(prefersReducedMotion());
      this.dungeonRoot.add(this.menuLight.group);
    }
    const crown = this.crownView, spawn = this.floors.get(FIRST_FLOOR)?.spawn;
    if (on && crown) this.menuLight.place(crown.at[0] - Math.sin(crown.yaw) * MENU_LIGHT_AHEAD, crown.at[1], crown.at[2] - Math.cos(crown.yaw) * MENU_LIGHT_AHEAD, crown.yaw + Math.PI);
    else if (on && spawn) this.menuLight.place(spawn[0], spawn[1], spawn[2] + MENU_LIGHT_AHEAD);
    this.menuLight.update(dt, on && !!spawn);
  }

  private wakeInBed() {
    this.hud.keysTaken = true;
    this.morning = new Morning(this.atlas, this.brightnessNow, prefersReducedMotion(), () => { this.hud.keysTaken = false; });
    this.input.release();
    this.hud.menu.title();
    this.newRun();
  }

  private morningFrame(realDt: number, dt: number): boolean {
    const inp = this.input, morning = this.morning;
    if (!morning) return false;
    if (inp.padPress) morning.press();
    morning.step(realDt, !this.loader.busy, !this.chunks.busy && !this.wallsLoading);
    if (morning.done) {
      morning.close();
      this.morning = null;
      inp.swallowPresses();
      return false;
    }
    if (!this.egoScene && !morning.covering && !this.chunks.busy && !this.wallsLoading && !inp.portrait) this.quality?.prepare('morning', -4);
    if (!this.egoScene) this.drawWorld(dt, false);
    morning.render(this.renderer, this.camera);
    this.hud.update(this, true, 0);
    inp.endFrame();
    return true;
  }

  /** From the first checkpoint of the final ascent on, the run's friends rise round the player (ILLUMINATION.md §3). */
  private updateCompanions(dt: number, sky: SkyRealm) {
    const tot = sky.plans.totality, first = tot.platforms[tot.checkpoints[0]], last = tot.platforms[tot.platforms.length - 1];
    const b = this.player.body, inTotality = sky.floorAt(b.y) === 6;
    if (!this.companions) {
      if (!inTotality || b.y < first.y - 0.5) return;
      this.companions = new AscentCompanions();
      this.companionView = new CompanionView(this.skyRoot, this.particles.cosmetics);
      this.beginAscentBlocks();
    }
    this.ascentBlocks?.setAway(!inTotality);
    this.tickClimbMusic(sky, inTotality);
    this.ascentBlocks?.update(dt);
    const won = sky.creatures.all().filter(a => a.role === 'deity' && a.side === 'ally').map(a => a.animal);
    this.allies.syncDeities(sky.plans.floors.map(f => f.animal).filter(a => won.includes(a)));
    const progress = (b.y - first.y) / Math.max(1, last.y - first.y);
    const cast = roster(this.allies);
    const companions = this.egoGodsVisual
      ? [...CLOUD_ORDER.map(def=>({kind:'deity' as const,def})),...cast.filter(e=>e.kind!=='deity')]
      : cast;
    for (const kind of this.companions.update(dt, companions, progress, b, this.egoGodsVisual)) if (!sky.ascension.started) this.friendChime(kind);
    this.companionView!.visible = inTotality;
    this.companionView!.update(dt, this.companions.companions, b);
  }

  private tickClimbMusic(sky: SkyRealm, inTotality: boolean) {
    if (this.backdropOnly || sky.ascension.phase !== 'waiting') return;
    if (!inTotality || this.player.dead) { music.climbLeave(); return; }
    const { platforms, checkpoints } = sky.plans.totality;
    const on = checkpoints.findIndex(i => onLast(platforms[i], this.player.body));
    music.climb(on < 0 ? null : on);
  }

  /**
   * The ascent's blocks begin with the companions (ILLUMINATION.md §3a): the sky and the sound share one clock. The
   * Sanctuary's own mute silences them and the friends' chimes; its voice switch does not, the ascent speaks.
   */
  private beginAscentBlocks() {
    const muted = loadPrefs().mute;
    this.companionAudio.setMuted(muted);
    this.companionAudio.setLevel(ASCENT_BLOCKS.FRIENDS_LEVEL);
    this.ascentBlocks = new AscentBlocks([this.climbMusic, this.climbMusic], this.blockVoice, key => clipUrl(import.meta.env.BASE_URL, locale(), key), muted);
    this.ascentSky = new MeditationSky(this.scene);
    this.ascentSky.warm(this.renderer, this.camera);
  }

  /** The ascent's sky over the strata's (after `atmosphere`): the meditation's background on the dome, the fog melting into its horizon. */
  private ascentAtmosphere(fog: THREE.Fog) {
    const blocks = this.ascentBlocks, dome = this.ascentSky;
    if (!blocks || !dome) return;
    const s = blocks.sky();
    const inTotality = this.sky!.floorAt(this.player.body.y) === 6;
    if (!inTotality) { dome.hide(); return; }
    const horizon = dome.update(this.player.eye, this.fogColor.getHex(), s.from, s.to, s.k, s.share);
    if (horizon === null || s.share <= 0.001) return;
    fog.color.setHex(mixColour(fog.color.getHex(), horizon, s.share));
    this.fogColor.setHex(mixColour(this.fogColor.getHex(), horizon, s.share));
    const m = this.stars.material as THREE.PointsMaterial;
    m.opacity *= 1 - STAR_DIM * s.share;
  }

  /** A kind's first friend joins: one of the meditations the player has heard sounds, in turn; a soft bell when none. */
  private friendChime(_kind: AllyKind) {
    const heard = SEQUENCE_IDS.filter(id => this.heardThisRun.includes(id) || this.keeper.unlocked(`meditation.${id}`));
    if (!heard.length) { sfx3.bell('rest'); return; }
    this.companionAudio.chime(SEQUENCE[heard[this.companionChimes++ % heard.length]]);
  }

  /** The autosave's frame (RUN-SAVE §10): only once the player has entered the run (never behind the title, where
   *  Continue may still replace it); opening the pause card saves the run (issue #996); play time counts toward the timed one. */
  private requestMilestone() {
    this.milestonePending = true;
    this.runSave?.request();
  }

  private saveMilestone() {
    if (!this.milestonePending || !this.runSave || !this.hud.menu.started) return;
    if (this.runSave.saveMilestone(this)) this.milestonePending = false;
  }

  private autosave(dt: number, ctx: string) {
    if (!this.runSave || !this.hud.menu.started) return;
    this.saveMilestone();
    if (ctx === 'paused' && this.autosaveCtx === 'play') this.pauseSave();
    this.autosaveCtx = ctx;
    if(this.runSave.tick(dt, ctx === 'play', this))this.egoJournal.flush();
  }

  /** Opening the pause card is a checkpoint (issue #996): the run is saved at once when the moment is calm, and at the
   *  first calm moment after it otherwise (the calm rule of RUN-SAVE §4 is not bypassed). A failing save never blocks the card. */
  private pauseSave(): void {
    try {
      this.runSave?.request();
      this.runSave?.saveNow(this);
    } catch {
      // the card opens regardless; the run keeps its last saved state
    }
  }

  private askDream(dt: number): boolean {
    if (!this.hud.dreamQuestion) return false;
    const before = this.dreamT, inp = this.input;
    this.dreamT += dt;
    if (inp.device !== 'touch' && before <= DEATH_GRACE && this.dreamT > DEATH_GRACE) {
      if (inp.keys.size) this.dreamT = before; else this.hud.focusDream();
    }
    if (inp.device === 'gamepad' && this.dreamT > DEATH_GRACE) {
      const nav = inp.navigate();
      if (nav.x || nav.y) this.hud.moveDream(nav.x || nav.y);
      else if (inp.hitBy('confirm') === 'gamepad') this.hud.pressDream();
    }
    return true;
  }

  private answerDream(act: string) {
    const ask = this.hud.dreamQuestion;
    if (!ask) return;
    if (act === 'dream-answer') { if (!this.dreamAnswers.write(ask.id, this.hud.dreamText)) { this.hud.focusDream(); return; } }
    else if (act === 'dream-skip') this.dreamAnswers.skip(ask.id);
    else this.dreamAnswers.pick(ask.id, Number(act.slice('dream-pick-'.length)) as DreamPick);
    this.hud.closeDream();
    this.deadT = 0;
    this.input.swallowPresses();
  }

  requestRestart() {
    if (this.transitioning) return;
    if(this.egoScene && (this.player.dead || !this.input.playing)){
      this.newRun();
      return;
    }
    this.restartT = RESTART_FADE;
    this.hud.fadeOut(RESTART_FADE);
    sfx3.restart();
  }

  /**
   * The Sun refused the player's jump: the screen fades to black (a transition, never a cut), then the player is set
   * down on the deck, the base of the sky, under a card that says why. Repeated jumps during the fade change nothing.
   */
  private expelFromSun() {
    if (this.expelT > 0 || this.restartT > 0 || this.gate.busy) return;
    this.expelT = EXPEL_FADE;
    this.hud.fadeOut(EXPEL_FADE);
  }

  private finishExpel() {
    const at = this.skyBounds().deck;
    this.teleport(at[0], at[1], at[2]);
    this.hud.fadeIn();
    this.hud.presenceCard('sun.gate.name', ['sun.gate.line']);
  }

  act(act: string) {
    if (act==='deity-continue') {
      if (this.deityVictory && this.hud.deityCardOpen) {
        this.hud.confirmBanner();
        this.input.swallowPresses();
      }
      return;
    }
    const ui = uiCueFor(act);
    if (ui) sfxUi.play(ui);
    if (act === 'book-download') { if (this.keeper.completion.percent >= 100) downloadRootsBook(); return; }
    if (act === 'elder-continue') this.elderContinue();
    else if (act === 'elder-stop') { if (this.elderStory && this.hud.listenOpen) this.leaveElder(); }
    if (act === 'presence-offer-accept') this.resolvePresenceOffer(true);
    else if (act === 'presence-offer-decline') { if (this.pendingPresenceChoice || this.pendingHeldChoice) this.resolvePresenceChoice(-1); else this.resolvePresenceOffer(false); }
    else if (act.startsWith('dream-')) this.answerDream(act);
    else if (act.startsWith('presence-choice-')) this.resolvePresenceChoice(Number(act.slice('presence-choice-'.length)));
    else if (act === 'restart' && !this.hud.dreamQuestion && (this.player.dead || !this.input.playing || this.hud.screenOpen)) this.requestRestart();
    else if (act === 'resume' && !this.player.dead) {
      if (this.hud.screenOpen) this.hud.closeScreen(this);
      else this.input.resume();
    }
    else if (act === 'inventory' && this.hud.screenOpen) this.hud.closeScreen(this);
    else if (act === 'tab-menu') this.hud.openScreen(this, 'menu');
    else if (act === 'tab-items') this.hud.openScreen(this, 'items');
    else if (act === 'tab-map') this.hud.openScreen(this, 'map');
    else if (act === 'tab-recipes' && this.recipeAccess.recipes) this.hud.openScreen(this, 'recipes');
    else if (act === 'tab-nourishment' && this.recipeAccess.nourishment) this.hud.openScreen(this, 'nourishment');
    else if (act === 'tab-photos' && this.album.count > 0) this.hud.openScreen(this, 'photos');
    else if (act === 'photo' && !this.player.dead) {
      if (this.hud.screenOpen) this.hud.closeScreen(this);
      else if (!this.input.playing) this.input.resume();
      this.photoKey();
    }
    else if (act.startsWith('photo-open-')) this.hud.openPhoto(act.slice('photo-open-'.length));
    else if (act.startsWith('photo-erase-')) this.erasePhoto(act.slice('photo-erase-'.length));
    else if (act === 'photo-close') this.hud.closePhoto();
    else if (act === 'photo-delete') this.erasePhoto(this.hud.photoSelected);
    else if (act === 'photo-share') void this.sharePhotoNow();
    else if (act === 'site-share') void this.shareSiteNow();
    else if (act === 'photo-download') this.downloadPhotoNow();
    else if (act === 'photo-zoom-in') this.hud.stepPhotoZoom(1);
    else if (act === 'photo-zoom-out') this.hud.stepPhotoZoom(-1);
    else if (act === 'map-size-down' || act === 'map-size-up') this.hud.stepMapSize(act === 'map-size-up' ? 1 : -1);
    else if (act === 'map-room-prev' || act === 'map-room-next') this.hud.stepMapRoom(act === 'map-room-next' ? 1 : -1);
    else if (act === 'map-zoom-out' || act === 'map-zoom-in') this.hud.stepMapZoom(act === 'map-zoom-in' ? 1 : -1);
    else if (act === 'fov-down' || act === 'fov-up') this.setFov(stepFov(this.fovNow, act === 'fov-up' ? 1 : -1));
    else if (act === 'bright-down' || act === 'bright-up') this.setBrightness(stepBrightness(this.brightnessNow, act === 'bright-up' ? 1 : -1));
    else if (act === 'look-down' || act === 'look-up') this.setLookSpeed(stepLookSpeed(this.lookSpeedNow, act === 'look-up' ? 1 : -1));
    else if (act === 'pickup-preview') {
      this.pickupPreview = !this.pickupPreview;
      this.hud.setPickupPreview(this.pickupPreview);
      this.saveGraphics(this.fovNow);
    }
    else if (act === 'auto-jump') {
      this.autoJumpSaved = !this.autoJump;
      this.hud.setAutoJump(this.autoJump);
      this.saveGraphics(this.fovNow);
    }
    else if (this.quality && (act === 'quality-auto' || act === 'quality-profile')) {
      const p = this.quality.policy;
      const toggle = act === 'quality-auto';
      this.quality.edit(toggle ? !p.auto : p.auto, toggle ? p.ceiling : (p.ceiling + 1) % 4);
      sfx3.fov(toggle ? p.auto : !p.ceiling);
      this.saveGraphics(this.fovNow);
    }
    else if (act === 'light-practice' || act === 'light-intention' || act === 'light-torch' || act === 'light-object') this.toggleLight(act === 'light-practice' ? 'practice' : act === 'light-intention' ? 'intention' : act === 'light-object' ? 'object' : 'torch');
  }

  /** Rooms whose projections are all released (the minimap lights them). */
  private clearedRooms() {
    const out = new Set<number>();
    for (const [id, st] of this.roomState) if (st.cleared && this.visited.has(id)) out.add(id);
    return out;
  }

  /** Fading between runs (R): the world is frozen and the screen goes dark. */
  get transitioning() { return this.restartT > 0 || this.expelT > 0 || this.revealT >= 0 || this.gate.busy; }

  /** What the debug HUD shows. */
  get debug() {
    const r = this.room >= 0 ? this.rooms.get(this.room) : undefined;
    return {
      fps: this.fps,
      tris: this.chunks.triangles,
      debris: this.debris.count,
      intents: this.intents.count,
      enemies: this.enemies.list.length,
      damaged: this.world.damaged.size,
      elements: `${this.elements.pending} active · ${this.elements.lastWork}/tick`,
      pos: [this.player.body.x, this.player.body.y, this.player.body.z].map(v => v.toFixed(1)).join(' '),
      held: this.player.hand.length ? this.player.hand.map(c => typeof c === 'number' ? MATERIALS[c].name : isFlask(c) ? c.potion : c.name).join(', ') : '—',
      room: r ? `${r.id} (${r.type}, ${r.template})` : '—',
      realm: this.below ? 'dungeon' : `sky · ${this.sky!.set.world.stats().exceptions} exceptions · ${this.sky!.set.world.stats().cached} cached chunks`,
    };
  }
}
