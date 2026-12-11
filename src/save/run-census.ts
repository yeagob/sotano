// The census of the Game's fields (docs/design/not-built/progression/RUN-SAVE.md §3, §6.2): every own field of `Game`
// is in one of three classes. tests/save-census.test.ts reads the fields of class Game in src/game/game.ts and fails
// when one is not in this table, so a new field cannot be forgotten: whoever adds it says whether it is regenerated
// (rebuilt from the seed and the generation inputs), saved (in the run snapshot) or dropped (transient, a view, or
// refused by the calm rule). `pending` marks a field that belongs in the saved class but is not in the snapshot yet.

export type CensusClass = 'regenerated' | 'saved' | 'dropped';
export interface CensusEntry { readonly cls: CensusClass; readonly why: string; readonly pending?: true }

const R = (why: string): CensusEntry => ({ cls: 'regenerated', why });
const S = (why: string): CensusEntry => ({ cls: 'saved', why });
const D = (why: string): CensusEntry => ({ cls: 'dropped', why });

const VIEW = 'a three.js object or view, rebuilt from state';
const CALM = 'the calm rule refuses a save while it is set (RUN-SAVE §4)';
const FX = 'cosmetic or per-frame scratch';

export const GAME_CENSUS: Readonly<Record<string, CensusEntry>> = {
  // views, devices and the frame
  renderer: D(VIEW), scene: D(VIEW), camera: D(VIEW), fovNow: D('a device setting'), input: D('the device'), hud: D(VIEW),
  hands: D(VIEW), touch: D('the device'), dungeonRoot: D(VIEW), skyRoot: D(VIEW), portalView: D(VIEW), atlas: D(VIEW),
  chunks: D(VIEW), treeLandmark: D(VIEW), outerSightlines: D(VIEW), extraTreeDetail: D('recomputed from the current exterior camera; streaming detail only'),
  debrisView: D(VIEW), cutHalves: D(VIEW), cracks: D('cracks are never saved (decision 4)'), particles: D(VIEW),
  missileView: D(VIEW), stars: D(VIEW), tablets: D(VIEW), pageStone: D(VIEW), masteryStone: D(VIEW), chakraWall: D(VIEW),
  photoBoard: D(VIEW), checkpointMark: D(VIEW), cloudLayer: D(VIEW), outerAtmosphere: D(VIEW), outerWind: D(VIEW), climateFrame: D(FX), chestViews: D(VIEW), alembicViews: D(VIEW),
  kitchenViews: D(VIEW), companionView: D(VIEW), wormView: D(VIEW), wormTameCard: D('the tame card of this moment (#648)'), wormCrouchSpent: D('a crouch spent this frame (#648)'), iceGuardsView: D(VIEW), skyWindView: D(VIEW), fogColor: D(VIEW), camDir: D(FX),
  frustum: D(FX), frustumM: D(FX), rootsBoxes: D('rebuilt by hangRoots'), walls: D('a sink of closures'), loader: D('the realm loader'),
  gate: D('the realm gate'), router: D('rebuilt each frame'), api: D('closures'), weaponHost: D('closures'), intents: D(CALM),
  fpsAcc: D(FX), fpsN: D(FX), fps: D(FX), failures: D(FX), breakSfx: D(FX), breakFx: D(FX), elemFx: D(FX), elemSfx: D(FX), waves: D(FX),
  motifVoices: D('sound voices'), creatureVoices: D('sound voices'), companionAudio: D('sound'), blockAudio: D('sound'),
  blockVoice: D('sound'), musicAt: D(FX), cardinalJourney: D('recomputed from local surface travel; presentation only'), outerEpic: D('recomputed from live encounter and head immersion; music presentation only'), zone: D('recomputed'), story: D('the story streamed last; recomputed by stream()'), shownDepth: D('recomputed'), simulateUnlocked: D('a test flag'),
  paused: D('the sandbox'), sandbox: D(CALM), polarityHint: D(FX), roundCache: D('a cache'), circuits: D('a cache'),
  mountainWildlife: S('bounded slot outcome only (extra.mountainWildlife); current attack/motion is rebuilt'),
  exteriorPartClaims: S('extra.exteriorPartClaims (stable creature reward source IDs)'),
  harbour: S('extra.harbourSpent (only stable home IDs, not reef actor FSM)'), portFittings: D('a local instanced view of voxel berths'),
  harbourSharks: D('bounded proximity lanes; no saved pose'),
  marineAllies: S('story.lists.marineAllies, stable individually converted home IDs'),
  marinePeace: S('story.flags.marinePeace; older unique Wu Wei holders migrate on Continue'),
  habitatTerrain: D('a cache'), heightWatch: D('a warning once a run'), contacts: D(FX), roomWatch: D(FX), recountRooms: D(FX),
  time: D('the game clock; the play time is header.playMs'), simFrame: D(FX), fluidFrame: D(FX), playerLastVy: D(FX),
  playerMedium: D('recomputed each frame'), playerIn: D(CALM),
  // in flight: the calm rule keeps them empty
  bus: D('rebuilt by begin (inventory.rebuild, listenAchievements)'), debris: D('loose cubes; bombs refused by the calm rule'),
  blasts: D(CALM), bombCause: D(CALM), bombBlast: D(CALM), missiles: D(CALM), spits: D(CALM), returning: D(CALM),
  omens: D(CALM), stroke: D(FX), fireShields: D('a practice\'s seconds of shield'), lastCastTap: D(FX), strikeDebris: D(FX),
  contactT: D(FX), deadT: D(CALM), restartT: D(CALM), expelT: D(CALM), revealT: D(CALM), burningDue: D(CALM), falling: D(CALM),
  serpentFalling: D(CALM), pendingPresenceOffer: D(CALM), pendingPresenceChoice: D(CALM), pendingRebirth: D(CALM), pendingLetGo: D(CALM), pendingShed: D(CALM), pendingHeldChoice: D(CALM),
  pendingTravel: D(CALM),
  rebirthKeep: D('read by the next new run only'), choiceGuard: D(FX), rite: D(CALM), riteDrawn: D(FX), photo: D(CALM),
  kairos: D(CALM), kairosBeatT: D(FX), timeScale: D(CALM), finale: D(VIEW), illuminated: D(CALM), lightShown: D(FX), seamT: D(FX), viewZoomT: D(FX),
  mendedNow: D(FX), stillT: D(FX), drownT: D(FX), toxicT: D(FX), toxicMoteT: D(FX), toxicMotes: D(FX), callTrailT: D(FX),
  wormDeafAt: D(FX), wormCutFxAt: D('short audio and dust cooldown'), sandSettleFxAt: D('short audio and dust cooldown'),
  duneFxAt: D('only the ground dust emission cooldown'),
  solidBreath: D('short, continuous exposure to recompute from restored solids; the voxel edits and player health are saved'),
  sandFall: D('falling sand settles again'), spheres: D('freeze spheres melt'), tempWater: D('temporary water'),
  iceWalls: D('ice walls melt'), boundarySpoke: D('once per break'), inPortal: D(FX), wallsLoading: D(FX), wallsToken: D(FX),
  rawBand: D('last frame'), treeStoryNow: D('last frame'), outerZoneNow: D('last frame'), bedrockSides: D('last frame'), fallLost: D('a toast count'),
  underground: D('a passage from the sky; the sky is not saved (§4)'), photoTaken: D('the album ids count'),
  // The Ego realm is the deliberate exception: a checkpoint against the frozen Roots baseline.
  isolatedEgoTest: D('Preview-only scratch room; never enrolls, resumes, writes or exports an actual save'),
  egoJournal: S('bounded current-run diary summary and optional device-only history handle'),
  egoJournalStarted: R('native active frame vs restored Continue, never enrol an imported run'),
  egoQueued: D('recomputed from nine genuine alliances and the current Shadow floor'),
  egoPreparing: D('awaiting durable storage confirmation; never a saved live promise'),
  egoBase: S('frozen underlying Roots run, the ordinary RunSnapshot sections'),
  egoPhase: S('ego checkpoints: collapse, cave, local script and cursor, or the shared finale'),
  egoArrival: D('optional introduction; Continue starts at the durable dry pad'),
  egoCaveDissolve: D(VIEW),
  egoScene: D(VIEW), egoCollapse: R('from the saved Shadow chamber and seed'),
  egoRuntime: S('only deterministic slot deaths and normalized live positions/health'),
  egoWorld: R('authored cave geometry plus sparse edits in the Ego checkpoint'), egoEnemies: R('the active cave slots'),
  egoBlocks: D('native cave loose cubes, immediate pickups and crack views'),
  egoBlasts: D('bounded cave-only pending practice blasts; never replayed'),
  egoSteer: R('cave-local safe approach paths, invalidated by changed terrain'),
  egoFeedback: D(VIEW), egoAttackSound: D(FX), egoScore: D(FX), egoScoreDirector: D(FX),
  egoSummonMade: D('transient arena wave and shuffled bag position'),
  egoTestPanelOpen: D('isolated Preview UI only'), egoTestWasPlaying: D('isolated Preview UI only'),
  egoIntents: D('short cave projectiles never cross checkpoints'), egoFace: D(VIEW),
  egoEncounter: R('phase from ego checkpoint; cosmetic health starts fresh'),
  egoOverlay: D(VIEW), egoSpeaking: D(FX), egoShot: D(FX), egoLava: D(FX),
  egoSaveClock: D(FX), egoSteps: S('bounded local cave distance in ego checkpoint'),
  egoMinions: R('local encounter reinforcements, no loot'), egoSunPending: R('ego sun phase arms one shared ride'),
  egoGodsVisual: R('presentation based on the Ego exit; never counted as guardian wins or gifts'),
  // other realms: not saved (RUN-SAVE §4, open question 4)
  realm: D(CALM), stash: D('the inactive realm'), sky: D('the sky is rebuilt on entry'), dimension: D(CALM), released: D('realm sets'),
  guardianGiftPickups: D('live Sky pickup provenance; confirmed claims and their practice delta are saved separately'),
  skyAir: D('the sky'), skyWind: D('the sky'), airForces: D('per frame'), companions: D('the ascent, in the sky'),
  ascentBlocks: D('the ascent, in the sky'), ascentSky: D('the ascent, in the sky'), companionChimes: D('the ascent'),
  // the record and debug: never in the run part (§6.3)
  meta: D('the save record'), metaStore: D('the save record'), keeper: D('the save record'), album: D('the photos'),
  debugMastery: D('debug, never saved'), debugRootsPage: D('debug, never saved'), runMasteryDebug: D(CALM), runDebug: D(CALM),
  runSave: D('the run store itself (run-autosave.ts)'), autosaveCtx: D('last frame'),
  // the graphics switches are the settings record (the-roots.settings), never the run; the lights are rebuilt each frame
  lightPractice: D('the graphics record, not the run'), lightIntention: D('the graphics record, not the run'),
  lightTorch: D('the graphics record, not the run'), lightObject: D('the graphics record, not the run'),
  handsFrame: D('per frame'), objectScan: D('per frame'), lightBursts: D('a second of light after a love explosion'),
  dynamicLights: D('the lights of this frame, rebuilt from the pickups and the intentions'),
  // regenerated from the seed and the inputs
  dungeon: R('planDungeon'), world: R('the dungeon world'), dw: R('regenerated; play is the world part (voxel log)'),
  floors: R('carved again in world.floors order'), rooms: R('from the floors'), seedCode: R('from the seed'),
  dressing: R('the lamps and decals, rebuilt from the world as each floor is carved; not saved'),
  roomLight: R('the room light of the world, rebuilt with each world; not saved'),
  tree: R('stories grown again in world.stories order'), habitats: R('planStoryLife on growth'), habitatSeed: R('a fork'),
  courses: R('on growth'), watersWoken: R('on growth'), bossUsed: R('carve order'), boundaryRing: R('activate'),
  leavesGift: R('laid at start; matched to the saved pickups'), branchGifts: R('laid at start; matched to the saved pickups'),
  rootsSpots: R('drawn at start; their pickups matched'), call: R('from the mastery level'), stoneBlock: R('hangRoots'),
  masteryBlocks: R('hangRoots'), chakraBlocks: R('hangRoots'), photoBlocks: R('hangRoots'), photoMount: R('hangRoots'), elements: R('rebuilt, then woken over the changed cells'),
  stats: R('rebuilt by the inventory, the potions and the sources'), weapon: R('syncWeapon'), weaponId: R('syncWeapon'),
  appliedBerserkLevel: R('the berserk stats for the hearts and the draught (setBerserkLevel, every tick)'),
  actors: R('one id space, rebuilt by begin and the beings\' restore'), roots: R('opened on inputs.rootsPage'),
  // saved
  player: S('player'), potions: S('player.potions'), inventory: S('practices.items and memory'), pools: S('practices.pools'),
  rng: S('the root is inputs.seed; the streams are random'), seed: S('inputs.seed'), depth: S('rooms.depth'), maxDepth: S('rooms.maxDepth'),
  groundBand: S('rooms.depth'), room: S('rooms.room'), visited: S('rooms.visited'), activated: S('rooms.activated'),
  roomState: S('rooms.rooms'), challenges: S('rooms.challenges'), bossRooms: S('rooms.bosses'), chests: S('things.chests'),
  doors: S('things.doors'), pickups: S('things.pickups'), labs: S('things.labs'), kitchens: S('things.kitchens'),
  respawn: S('things.respawn'), enemies: S('projections.list'), spawnSeq: S('projections.spawnSeq'),
  nextAllyGiftSlot: S('projections.nextAllyGiftSlot, optional stable gift-source counter'),
  allyGiftShots: D('weak set of in-flight intention shots; deduplicates ricochets and is empty on resume'),
  projectionTier: S('projections.projectionTier'), presenceReplies: S('projections.byId'), gardenGiven: S('projections.byId'),
  childBuilds: S('projections.byId'), allies: S('projections.allies'), statuses: S('player.statuses'), polarity: S('player.polarity'),
  berserkOn: S('player.berserk'), runMastery: S('inputs.mastery'), runDifficulty: S('inputs.difficulty'),
  startInputs: S('inputs'), resumeInputs: S('inputs (a resumed run)'), runId: S('header.runId'), playStart: S('header.playMs'),
  codex: S('story.lists'), covenant: S('story.lists'), secretGiven: S('story.lists'), rootsDrawn: S('story.lists'),
  heardThisRun: S('story.lists'), elderProgress: S('story.lists'), photoSpent: S('story.numbers'), starMarks: S('story.numbers (charted)'),
  dimensionComplete: S('story.flags'), dimensionGiven: S('story.flags'), heardLesson: S('story.flags'), elderGiven: S('story.flags'),
  threadDropped: S('story.flags'), menderCame: S('story.flags'), guilt: S('story.flags'), silenceSeen: S('story.flags'),
  leavesSeen: S('story.flags'), secretRevealed: S('story.flags'), starMapSeen: S('story.flags'), wormKnifeLaid: S('story.flags'),
  journeyTaken: S('story.flags.journeyTaken, optional in older snapshots'),
  journeyNeedsClear: D('recomputed on Continue from the unclaimed pickup and restored body'),
  branchesAll: S('story.flags'), missileHinted: S('story.flags'), stoneGone: S('story.flags'), spirit: S('story.counters'),
  cloudWins: S('story.lists'), cloudGifts: S('story.lists'),
  captures: S('story.counters'), elderEncounters: S('story.counters'), rootsHearts: S('story.counters'), builds: S('story.counters'),
  tunnels: S('extra.tunnels'), releases: S('extra.releases'), elderStory: S('extra.elder'), wanderLaps: S('extra.wanderLaps'),
  summoner: S('extra.summoner'), projectionSeq: S('extra.projectionSeq'), worm: S('extra.worm (calm only)'), iceGuards: S('extra.iceGuards (only in eligible generation)'),
  wormRng: S('extra.worm.rng'), serpent: S('extra.serpent (an index into things.pickups)'), rootsGuards: S('extra.rootsGuards'),
  lavaSpent: S('extra.lavaSpent'),
};
