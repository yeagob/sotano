import { makePanelCard, sharePanelFile } from './panel-share';
import { InventoryPanels } from './inventory-panels';
import { PrescienceView } from './prescience-view';
import { codexHtml } from './codex';
import { statDiffers, statLegendRow } from './stat-glyphs';
import { potionStatReadout } from './potion-stat-readout';
// DOM HUD. Isaac-style corner: hearts, bombs and keys (capped at 99); item icons; minimap and
// floor; hand slots; the pickup banner (icon, quality, what it changed, new synergies) with a
// screen flash; damage vignette and screen shake; the screen (menu and practices, one window with
// two tabs: Esc and Tab open it, the touch tab button too); the death screen;
// toasts; the language selector on the pause card; and the debug readout (English on purpose:
// it is for developers). Every player-facing word goes through i18n (docs/architecture/
// LOCALIZATION.md); `relocalize()` redraws whatever is on screen when the language changes.

import { heartQuarters, HEART } from '../entities/actors';
import { heartCount } from '../entities/hearts';
import { HeartStrip } from './heart-strip';
import { BERSERKER_FRAME, HEART_HUD, STAR_GLOW } from '../content/heart-art';
import { SYNERGIES } from '../content/synergies';
import { BASE_STATS, type StatName } from '../core/stats';
import { fill, fmtNum, locale, locales, onLocaleChange, t, type MessageKey, type Params } from '../i18n';
import { chakraEffect, chakraName, effectMessage, deathCause, isPath, itemText, materialName, partText, pathName, practiceTeaching, synergyText } from '../i18n/content';
import { chooseLocale } from '../i18n/dom';
import { type ItemDef, type Req, type SynergyDef } from '../items/types';
import { isBoundToRun } from '../items/pool';
import type { Polarity } from '../combat/polarity';
import type { Tier } from '../enemies/tiers';
import { HUD_ICONS, intentGlyph } from '../content/hud-icons';
import { palCss, PATH_GLYPH, type PalToken, type PathName } from '../content/palette';
import { CHAKRA_LOOK, CHAKRA_THRESHOLD, CHAKRAS, chakraSynergyId, isChakra } from '../content/chakras';
import { materialTexture } from '../render/atlas';
import { applyPaletteCss, hudIconUrl, iconDataUrl } from '../render/icons';
import { familyPart, PART_BY_ID, PARTS as PROJECTION_PARTS } from '../content/parts';
import { createSpiritRing, paintSpiritRing } from '../render/spirit-ring';
import { bandOf, ROOM_ID_STRIDE, SURFACE, type FloorResult } from '../world/floor';
import { AIR } from '../content/materials';
import {
  ARROW_BORDER, ARROW_BORDER_PX, arrowFill, arrowPoints, bandRange, COMPASS_FONT_PX, COMPASS_PX, COMPASS_TONE, FOLLOW_MARGIN, followView, gridPx,
  knownRooms, mapSpecialMarkVisible, MAP_CELL, MAP_PAD, mapBackingScale, mapPlace as placeOnMap, mapPx, practiceRooms, PRACTICE_MARK, TUNNEL_TONE, tunnelRect, type MapPlace, type MapView,
} from './minimap';
import { level, tollOf } from '../content/levels';
import { carriedDef, flaskIcon, flaskSeconds, isFlask, POTIONS, type Flask } from '../content/potions';
import { flaskEffect, flaskName } from '../content/potion-text';
import { practiceTollEntries, handTollIds, heartTollIds, heartTollPlan, rememberTollScroll, restoreTollScroll, splitHeartPicks } from './toll';
import { ScrollBar } from './scroll-bar';
import { MeditationView } from './meditation-view';
import { NewsPanel } from './news-panel';
import { sfxUi } from '../audio/sfx';
import type { Game } from './game';
import { PHASE_WARN_S } from './phase';
import { hurtEdge } from './hurt-feedback';
import { noticeLine, practiceNotices } from './practice-notices';
import type { Carried } from '../entities/player';
import { visibleControlRows, type ControlRow, type Device } from '../input/bindings';
import { PressTravel, practiceReleaseCloses } from '../input/gestures';
import { activeDevice, onDeviceChange } from '../input/input';
import { DREAM_TEXT_MAX, dreamQuestion, type DreamAsk } from './dream-answers';
import type { EgoJournalSummary } from '../ego/dialogue/journal';
import { controlKey, controlParams, forDevice, keyLabel } from '../input/labels';
import type { CardKeys } from './achievement-keeper';
import { PARTS, partPercent, type Completion } from './completion';
import { bookButtonHtml } from './book-download';
import { qualityOn } from '../render/quality-flags';
import { scales } from '../render/quality-policy';
import { FOV_DEFAULT, FOV_MAX, FOV_MIN, FOV_STEP, LIGHT_DEFAULT, prefersReducedMotion } from './settings';
import { CounterRise, PULSE_CLASS, PULSE_SPARKS, restartPulse, sparkCount, sparkPaths } from './counter-pulse';
import { BRIGHTNESS_DESKTOP, BRIGHTNESS_MAX, BRIGHTNESS_MIN, BRIGHTNESS_STEP } from '../render/brightness';
import { LOOK_SPEED_DEFAULT, LOOK_SPEED_MAX, LOOK_SPEED_MIN, LOOK_SPEED_STEP } from './settings';
import type { PresenceId, RoomPresence } from '../content/presences';
import { elderCanContinue, elderRevealed } from '../content/presences/elder-story';
import { COVENANT_PIECES } from '../content/presences/covenant';
import { mapInspection, mapKeyOutcome, starMapHtml } from './star-map';
import { clampMapSize, clampMapZoom, loadMapSize, saveMapSize, maxMapSize, MAP_SIZE_MIN, MAP_SIZE_MAX, MAP_SIZE_STEP, MAP_ZOOM_STEP, MAP_PICKUP_ZOOM } from './map-controls';
import { outerMapSlice, outerMapInk, outerMapSampleDue, outerMapNextSample, OUTER_MAP_RADIUS, type OuterMapCell, type OuterMapMark } from './outer-local-map';
import { ROUND_MAP, roundHere, roundMapPixels, type RoundMap } from './round-map';
import { LandingMenu } from './landing-menu';
import { OptionPress, backdropBacksOut, backdropClosesScreen, backdropResumes, hoverRedraws } from './menu-pointer';
import { recipePortrait } from '../render/recipe-portrait';
import { bindRecipeDetails, bindRecipeSearch, recipeBook, recipeBookHtml } from './recipe-book';
import { isRecipeTab, neighboringRecipeTab, recipeKeyTarget, type RecipeTab } from './recipe-navigation';
import { ITEMS } from '../content/items';
import artOfNourishment from '../content/items/art-of-nourishment';
import { copyGain, practiceBannerHtml, practiceBannerMillis, practiceDetailHtml, stopCounts } from './practice-card';
import { emptyCache, type PhotoCache } from './polaroid';
import { movePhotoSelection, photoStripHtml, photosTabHtml } from './photos-view';
import { PAN_STEP, panBy, toggleZoom, VIEW_START, WHEEL_ZOOM, zoomAbout, type View } from './photo-viewer';

const $ = (id: string) => document.getElementById(id)!;
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
/** A message, escaped for innerHTML. */
const th = (key: MessageKey, params?: Params) => esc(t(key, params));
/** A parameter of the Presence card: text, a number, or a function that gives the text on each redraw (see presenceCard). */
export type CardParams = Record<string, string | number | (() => string)>;
/** A line of the Presence card: a message key, or a function that gives the text on each redraw (the book's own pages, read in the
 *  player's language, sotano-book). */
export type CardLine = MessageKey | (() => string);
/** A Presence card with the listening option (issue #470, the Elder): its text is revealed letter by letter, and it has two
 *  buttons, Stop listening (always) and Continue listening (enabled after ELDER_CONTINUE_MS). `text` gives the message. */
interface ListenSpec { text: () => string }
interface CardSpec { nameKey: MessageKey; lineKeys: readonly CardLine[]; params?: CardParams; kicker?: MessageKey; onRead?: () => void; low?: boolean; deity?: boolean; listen?: ListenSpec }
/** A heart's name in the toll window, with its quarters when it is not whole (the window's tiles show them). */
const tollHeartLabel = (name: string, quarters: number) => (quarters >= 4 ? name : t('toll.heartPart', { name, q: quarters }));

const CHAKRA_SYNERGIES: ReadonlySet<string> = new Set(CHAKRAS.map(chakraSynergyId));

const STAT_ORDER: StatName[] = [
  'damage', 'fireRate', 'shotSpeed', 'range', 'gravity', 'size', 'mining',
  'moveSpeed', 'jump', 'maxHearts', 'invuln', 'carry', 'kick', 'throw', 'crush', 'headbutt', 'missile', 'reach',
  'bombRadius', 'bombDamage', 'luck',
];

/** Path chips: the path's base colour, always next to its glyph and word (§10.2). */
const pathColor = (p: string) => palCss(`path.${p}.base` as PalToken);
/** Minimap tones (docs/art/DECISIONS.md §10.2). */
const MAP = {
  unvisited: palCss('bone.faded'), visited: palCss('ink.ash'), cleared: palCss('light.gold'), current: palCss('bone.paper'),
  treasure: palCss('light.gold'), vault: palCss('brass.base'), boss: palCss('cold.white'), start: palCss('bone.dim'), challenge: palCss('cold.body'),
  tunnel: palCss(TUNNEL_TONE), secret: palCss('brass.hi'),
};
/** Seconds between two looks at the tunnels while the player digs: the map follows the digging without a frame's cost. */
const TUNNEL_REFRESH_S = 0.25;
/** A full-screen effect may not retrigger within this many ms (the flash budget, §10.4). */
const FLASH_BUDGET_MS = 333;

/** A presence's request as the consent card shows it: what it asks, and the alternative (requests.ts, REQUESTS.md). */
export interface PresenceRequestText { ask: MessageKey; alt: MessageKey }

/** "Floor 3 · The rain": the number and the circle's image (docs/design/built/levels/floors/README.md). */
export function floorLabel(depth: number): string {
  return `${t('hud.floor', { n: depth })} · ${t(`level.${level(depth).key}` as MessageKey)}`;
}

/** The tabs of the screen: the menu (pause, controls, language), the practices, the star map (D15 of #149), and the
 *  independently unlocked recipe books. */
export type ScreenTab = 'menu' | 'items' | 'map' | RecipeTab | 'photos';

/** The objects of one exchange in one phrase, in the player's language: "A", "A and B" or "A, B and C" (one message per
 *  count, so the word order can change). A card names at most three (MAX_OFFER_PARTS), so a fourth is never asked for. */
export function offerList(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length === 2) return t('presence.offer.two', { a: names[0], b: names[1] });
  return t('presence.offer.three', { a: names[0], b: names[1], c: names[2] });
}

/** The answers an offer card shows in place of a presence's own (the Rebirth Draught asks on the same card). */
export interface OfferAnswers { accept: MessageKey; decline: MessageKey; controls: MessageKey }

export class Hud {
  private hand = $('hand');
  private itemsBar = $('items');
  private debugEl = $('debug');
  private overlay = $('overlay');
  readonly menu = new LandingMenu(this.overlay);
  private bannerEl = $('banner');
  /** The achievement notice's own element (sotano-popups §2): a corner panel, not the banner. */
  private achievementEl = $('achievement');
  private lastAchievement: { keys: CardKeys; level: number } | null = null;
  /** Time the achievement notice has left on screen, in ms. It runs on game time (`update`), so a pause holds it. */
  private achievementLeft = 0;
  private achievementDone: (() => void) | undefined;
  private toastEl = $('toast');
  private bossEl = $('boss');
  private bossFill = $('bossfill');
  private bossLove = $('bosslove');
  private bossName = $('bossname');
  private bossCaption = $('bosscaption');
  private heartsEl = $('hearts');
  private heartStrip = new HeartStrip(this.heartsEl);
  private heartsRow = $('hearts-row');
  /** The spirit (sky only): its outline round the hearts and its number; -1 until first drawn. */
  private spiritRing = createSpiritRing();
  private spiritNum = $('spirit-num');
  private spiritShown = -1;
  private spiritRefillFrom = 100;
  private spiritRefillAt = -Infinity;
  private spiritRefillLabel = $('spirit-refilled');
  private breathEl = $('breath');
  private breathKey = '';
  private bombsEl = $('bombs');
  private keysEl = $('keys');
  /** Pickup feedback (#1083): each counter watches its own rise; the pulse class leaves on animationend. */
  private bombRise = new CounterRise();
  private keyRise = new CounterRise();
  private potionEffectsEl = $('potion-effects');
  private potionEffectsKey = '';
  private polarityEl = $('polarity');
  /** The corner of counters: it carries the polarity too, so the bomb counter and its icon take the intention's colour. */
  private statusEl = $('status');
  private kairosEl = $('kairos');
  private kairosMarksEl = $('kairos-marks');
  private kairosTone = '';
  /** The camera's charge light (issue #899): a dot with no text anywhere, so it is not explained in the game. */
  private cameraLedEl = $('camera-led');
  private phaseEl = $('phase');
  private phaseTint = $('phase-tint');
  private phaseShown = '';
  private lastPolarity: Polarity = 'positive';
  private depthEl = $('depth');
  private invEl = $('inventory');
  private mapEl = $('starmap');
  /** Both recipe tabs use the same pane. Each loses its new mark the first time it is opened. */
  private bookEl = $('recipebook');
  private recipeTabs = this.overlay.querySelectorAll<HTMLButtonElement>('.tabs button[data-tab="recipes"], .tabs button[data-tab="nourishment"]');
  private readonly recipeSearch: Record<RecipeTab, string> = { recipes: '', nourishment: '' };
  /** In isolated previews or read-only profiles the notice can be dismissed for this session only. */
  private previewRecipeRead: Record<RecipeTab, boolean> = { recipes: false, nourishment: false };
  private photosEl = $('photos');
  private stripEl = $('photostrip');
  private photoTakeEl = $('phototake');
  private viewfinderEl = $('viewfinder');
  private photoCache: PhotoCache = emptyCache();
  private photoSel: string | null = null;
  private photoBig = false;
  /** The full-screen photo's zoom and pan (photo-viewer.ts); starts again for each photo opened (issue #529). */
  private photoView: View = { ...VIEW_START };
  /** The pointers on the full-screen photo (a pinch has two), their last place, and the spread of two fingers at the last move. */
  private viewPointers = new Map<number, { x: number; y: number }>();
  private viewPinch = 0;
  /** The last touch on the full-screen photo, for a double tap. */
  private viewTap: { t: number; x: number; y: number } | null = null;
  private photoButton: 'take' | 'putAway' | null = null;
  private tollEl = $('toll');
  tollOpen = false;
  private tollFloor = 0;
  private tollPicked = new Set<string>();
  private tollShown = '';
  private tollBars: ScrollBar[] = [];
  /** The Sanctuary, the Boundary's meditation app: a full-screen layer of its own (meditation-view.ts). */
  readonly sanctuary = new MeditationView();
  get sanctuaryOpen() { return this.sanctuary.open; }
  /** The news of a release, over the menu (news-panel.ts). Closing it gives the focus back to the menu's first action. */
  readonly news = new NewsPanel($('news'), {
    sound: cue => sfxUi.play(cue),
    closed: () => {
      const saved = $('continue-run');
      (saved.hidden ? $('play') : saved).focus({ preventScroll: true });
    },
  });

  keysTaken = false;

  get newsOpen() { return this.news.open; }
  /** The one way to open the news panel: an item of src/content/news, and what a ticked "Don't show this again" does. */
  openNews(id: string, o: { preview: boolean; dismiss: () => void }) { this.news.show(id, o); }
  private flashEl = $('flash');
  private hurtEl = $('hurt');
  private impairments = ['slow', 'freeze', 'mute', 'hold'].map(key => $('impair-' + key));
  private impairmentMask = -1;
  private frozenEl = $('frozen-hold');
  private hurtSideEl = $('hurt-side');
  private berserkEl = $('berserk');
  private starEl = $('star');
  private deathEl = $('death');
  private fadeEl = $('fade');
  private restartHoldEl = $('restart-hold');
  private map = $('minimap') as HTMLCanvasElement;
  private readonly prescience = new PrescienceView(document.getElementById('prescience-compass'));
  /** The secret room is revealed: the minimap frames its cell. */
  private secretShown = false;
  private handKey = '';
  private heartsKey = -1;
  private slotUrls = new Map<number, string>();
  private debugTimer = 0;
  private toastTimer = 0;
  private shakeT = 0;
  private selected: string | null = null;
  // last inputs of each surface, to redraw them in another language (relocalize)
  private lastItems: readonly ItemDef[] = [];
  private lastDepth = -1;
  private lastBanner: Parameters<Hud['itemBanner']> | null = null;
  /** The press on the practice card in progress (#375): its pointer, whether it started on the card, and how far it moved. */
  private press: { id: number; onCard: boolean; travel: PressTravel } | null = null;
  /** The practice card was closed by a press's release since the game last asked (#552): that press is the card's, not the game's. */
  private practiceClosedByPress = false;
  private practiceTimer: ReturnType<typeof setTimeout> | null = null;
  /** Whether the last press started on the menu's backdrop, outside its card (#521): a click closes a section only then. */
  private pressedBackdrop = false;
  private lastCard: CardSpec | null = null;
  /** The listening card's clock and reveal (issue #470): the message's full text, the letters shown, the time since its start
   *  (ms), and whether "Continue listening" is enabled. */
  private listenFull = '';
  private listenShown = 0;
  private listenMs = 0;
  private listenReadyNow = false;
  private lastPresenceOffer: { nameKey: MessageKey; carried: Carried | readonly Carried[] | undefined; questionKey?: MessageKey; gift: boolean; request?: PresenceRequestText; answers?: OfferAnswers; params?: Params } | null = null;
  /** The choice card of a presence: a question with up to four answers, and a decline; a `list` (the held-practice chooser,
   *  issue #346) stacks any number of answers in one column that scrolls. `selected` is the answer the navigate action has
   *  reached; a tap or the confirm action picks one. */
  private lastPresenceChoice: { nameKey: MessageKey; questionKey: MessageKey; options: readonly CardLine[]; selected: number; request?: PresenceRequestText; list: boolean } | null = null;
  /** The presences met in this run, in the order met: the codex (CODEX.md). */
  private codexIds: readonly PresenceId[] = [];
  private codexHomes: readonly RoomPresence[] = [];
  private lastDeath: Parameters<Hud['showDeath']> | null = null;
  /** The completion percentage shown on the pause card and the death screen (COMPLETION.md). */
  private completionView: Completion | null = null;
  private game: Game | null = null;
  /** The screen (menu and practices) is open; it pauses the world on every device. */
  screenOpen = false;
  private screenTab: ScreenTab = 'menu';
  private shownTab: ScreenTab | null = null;
  bannerOpen = false;
  get presenceOfferOpen() { return this.lastPresenceOffer !== null; }
  get presenceChoiceOpen() { return this.lastPresenceChoice !== null; }
  get choiceSelected() { return this.lastPresenceChoice?.selected ?? -1; }
  /** The debug readout is off by default; F3 toggles it (it's for developers). */
  showDebug = false;
  private lastFlash = 0;
  rumble: ((strength: number, ms: number) => void) | null = null;
  onAct: ((act: string) => void) | null = null;
  /** The popup options act on the press (#523); the click that the release sends is consumed here. */
  private readonly optionPress = new OptionPress(name => this.onAct?.(name));
  onFov: ((fov: number) => void) | null = null;
  private fovInput = $('fov') as HTMLInputElement;
  private fovShown = FOV_DEFAULT;
  /** The Graphics page's brightness bar (-50 to +50, issue #906); the game applies and saves it through onBrightness. */
  onBrightness: ((v: number) => void) | null = null;
  private brightnessInput = $('brightness') as HTMLInputElement;
  private brightnessShown = BRIGHTNESS_DESKTOP;
  private mapSizeInput = $('map-size') as HTMLInputElement;
  private mapSizeShown = 200;
  private qualityShown = { auto: true, profile: 0, effectivePercent: 100, decor: 0 };
  private mapZoom = 1;
  private mapFocusRoom: number | null = null;
  /** The two graphics switches on the Graphics page (the game keeps and saves them). */
  private pickupPreviewShown = true;
  private autoJumpShown = false;
  onLookSpeed: ((value: number) => void) | null = null;
  private lookSpeedInput = $('look-speed') as HTMLInputElement;
  private lookSpeedShown = LOOK_SPEED_DEFAULT;
  private lightsShown = { practice: LIGHT_DEFAULT, intention: LIGHT_DEFAULT, torch: LIGHT_DEFAULT, object: LIGHT_DEFAULT };
  private lastCleared = new Set<number>();
  private mapState: { floor: FloorResult; room: number; visited: Set<number> } | null = null;
  private mapYaw = 0;
  /** The player holds Prescience: the map shows every room and where the practices lie (issue #354). */
  private prescient = false;
  private kaliPlan = false;
  /** The rooms the Cartographer charted (its mind part, CARTOGRAPHER.md): on the minimap they are known as if walked. */
  private charted: ReadonlySet<number> = new Set();
  /** Where the arrow is (updateMap), and what the map was last drawn from: it redraws only when that changes. */
  private mapPlace: MapPlace | null = null;
  /** On the surface the map is a window that follows the player (minimap.ts followView); under the ground it is the grid. */
  private mapFollow = false;
  private mapView: MapView | null = null;
  private mapDrawn = '';
  /** The whole-number factor the map's canvas is drawn at (sizeMapCanvas, issue #872). */
  private mapK = 1;
  private outerMapWait = 0;
  private outerMapZoneKey = '';
  private outerMapRevision = -1;
  private outerMapSampleKey = '';
  private outerMapCells: OuterMapCell[] = [];
  /** Whether the map may show (setMinimap); the round map's painted base, by its id (drawRound). */
  private mapOn = true;
  private roundBase: { id: string; canvas: HTMLCanvasElement } | null = null;
  /** The tunnel layer of the floor on the map, refreshed at most every TUNNEL_REFRESH_S while digging. */
  private mapTunnels: [number, number][] = [];
  private tunnelStamp = -1;
  private tunnelDepth = NaN;
  private tunnelWait = 0;

  constructor() {
    applyPaletteCss(HUD_ICONS);
    addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); this.showDebug = !this.showDebug; } });
    this.fadeEl.style.setProperty('--fade-bg', palCss('ink.void'));
    this.fadeEl.style.setProperty('--fade-ink', palCss('bone.paper'));
    this.viewfinderEl.style.setProperty('--vf-mask', palCss('ink.void'));
    this.viewfinderEl.style.setProperty('--vf-line', palCss('bone.paper'));
    this.photosEl.style.setProperty('--photo-paper', palCss('bone.paper'));
    this.photosEl.style.setProperty('--photo-bad', palCss('light.dusk'));
    this.photosEl.style.setProperty('--photo-backdrop', palCss('ink.panel'));
    this.cameraLedEl.style.setProperty('--camera-led', palCss('bone.paper'));
    this.photosEl.addEventListener('contextmenu', e => {
      const b = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('[data-photo]');
      if (!b) return;
      e.preventDefault();
      this.onAct?.(`photo-erase-${b.dataset.photo}`);
    });
    // the full-screen photo's zoom and pan (issue #529): they repaint only the image, never the controls (#356)
    this.photosEl.addEventListener('wheel', e => this.onPhotoWheel(e), { passive: false });
    this.photosEl.addEventListener('pointerdown', e => this.onViewDown(e));
    this.photosEl.addEventListener('pointermove', e => this.onViewMove(e));
    this.photosEl.addEventListener('pointerup', e => this.onViewUp(e));
    this.photosEl.addEventListener('pointercancel', e => this.onViewUp(e));
    this.photosEl.addEventListener('dblclick', e => this.onViewDouble(e));
    document.documentElement.style.setProperty('--berserk-edge', palCss(BERSERKER_FRAME.edge));
    document.documentElement.style.setProperty('--berserk-glow', palCss(BERSERKER_FRAME.glow));
    document.documentElement.style.setProperty('--star-glow', palCss(STAR_GLOW));
    this.renderLanguages();
    $('hearts-box').appendChild(this.spiritRing);
    this.renderSpiritLabel();
    onLocaleChange(() => this.relocalize());
    onDeviceChange(d => {
      this.applyDevice(d);
      if (this.presenceOfferOpen) {
        this.renderControls();
        this.renderGraphics();
        this.renderPresenceOfferControls();
      } else if (this.tollOpen) this.updateTollHint();
      else this.relocalize(true);
    });
    this.applyDevice(activeDevice());
    this.deathEl.addEventListener('input', () => { this.dreamDraft = this.dreamText; });
    this.deathEl.addEventListener('keydown', e => {
      if (e.target !== this.dreamInput || e.code === 'Tab') return;
      e.stopPropagation();
      if (e.key === 'Enter' && !e.isComposing && !e.repeat) { e.preventDefault(); this.onAct?.('dream-answer'); }
    });
    this.renderControls();
    this.mapSizeInput.min = String(MAP_SIZE_MIN); this.mapSizeInput.max = String(MAP_SIZE_MAX); this.mapSizeInput.step = String(MAP_SIZE_STEP);
    this.mapSizeInput.addEventListener('input', () => this.setMapSize(Number(this.mapSizeInput.value)));
    // the shown size and the pixel ratio both follow the window (issue #872): redraw the map at the new sharpness
    addEventListener('resize', () => { this.mapDrawn = ''; });
    this.mapSizeInput.addEventListener('keydown', e => {
      const dir = e.code === 'ArrowLeft' || e.code === 'ArrowDown' ? -1 : e.code === 'ArrowRight' || e.code === 'ArrowUp' ? 1 : 0;
      if (!dir && e.code !== 'Home' && e.code !== 'End') return;
      // A focused slider owns its keys; the game also listens for arrows at the window.
      e.preventDefault(); e.stopPropagation();
      this.setMapSize(dir ? this.mapSizeShown + dir * MAP_SIZE_STEP : e.code === 'Home' ? MAP_SIZE_MIN : MAP_SIZE_MAX);
    });
    this.fovInput.min = String(FOV_MIN);
    this.fovInput.max = String(FOV_MAX);
    this.fovInput.step = String(FOV_STEP);
    this.fovInput.addEventListener('input', () => this.onFov?.(Number(this.fovInput.value)));
    this.lookSpeedInput.min = String(LOOK_SPEED_MIN);
    this.lookSpeedInput.max = String(LOOK_SPEED_MAX);
    this.lookSpeedInput.step = String(LOOK_SPEED_STEP);
    this.lookSpeedInput.addEventListener('input', () => this.onLookSpeed?.(Number(this.lookSpeedInput.value)));
    this.brightnessInput.min = String(BRIGHTNESS_MIN);
    this.brightnessInput.max = String(BRIGHTNESS_MAX);
    this.brightnessInput.step = String(BRIGHTNESS_STEP);
    this.brightnessInput.addEventListener('input', () => this.onBrightness?.(Number(this.brightnessInput.value)));
    this.renderGraphics();
    addEventListener('click', e => {
      if (this.optionPress.click()) { e.stopPropagation(); return; }
      const el = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('[data-act]');
      if (el) { e.stopPropagation(); this.onAct?.(el.dataset.act!); return; }
      // a click on the backdrop of an open main-menu pop-up (outside its card) does what its Back button does (#521)
      if (backdropBacksOut({ inSection: this.menu.inSection, menuShown: this.menuShown, pressedOnBackdrop: this.pressedBackdrop, onBackdrop: e.target === this.overlay, offsetX: e.offsetX, clientWidth: this.overlay.clientWidth })) {
        this.menu.back();
        return;
      }
      // a click on the backdrop of an open screen tab (Practices, the map, the recipes, the photos) closes the screen, as Back does (#844)
      if (this.game && backdropClosesScreen({ screenTabShown: this.screenOpen && !this.menuShown, pressedOnBackdrop: this.pressedBackdrop, onBackdrop: e.target === this.overlay, offsetX: e.offsetX, clientWidth: this.overlay.clientWidth })) {
        this.closeScreen(this.game);
        return;
      }
      // a click or a tap on the pause card's backdrop (outside the card, not its scrollbar) starts play, from the click
      // itself, as Continue does (#533); Input.resume() suppresses the button actions that the same tap could make on
      // touch. A press inside the menu never captures the mouse (input.ts capturesMouse, #356)
      if (this.menu.started && !this.menu.inSection && backdropResumes({ device: activeDevice(), screenOpen: this.screenOpen, onBackdrop: e.target === this.overlay, offsetX: e.offsetX, clientWidth: this.overlay.clientWidth })) {
        this.onAct?.('resume');
        return;
      }

    });
    // the practice card closes on the release of a tap, never on a press (#375, practiceReleaseCloses)
    addEventListener('pointerdown', e => { this.optionDown(e); this.practicePress(e); }, true);
    addEventListener('pointerdown', e => { this.pressedBackdrop = e.target === this.overlay; }, true);
    addEventListener('keydown', () => this.optionPress.key(), true);
    addEventListener('pointermove', e => { this.optionPress.move(e.pointerId, e.clientX, e.clientY); this.practiceMove(e); }, true);
    addEventListener('pointerup', e => { this.optionPress.up(e.pointerId); this.practiceRelease(e); }, true);
    addEventListener('pointercancel', () => { this.optionPress.cancel(); this.press = null; }, true);
    // with the pointer locked, a wheel targets the canvas, not the card: the card still scrolls
    addEventListener('wheel', e => {
      if (!this.practiceOpen || !e.deltaY) return;
      this.cancelPracticeTimer();
      if (!this.bannerEl.contains(e.target as Node)) this.scrollPractice(e.deltaY);
    }, { passive: true });
    this.bannerEl.addEventListener('scroll', () => { if (this.practiceOpen) this.cancelPracticeTimer(); }, true);
    this.overlay.addEventListener('click', e => {
      const button = (e.target as HTMLElement).closest<HTMLElement>('[data-lang]');
      if (!button) return;
      e.stopPropagation();
      chooseLocale(button.dataset.lang!);
      this.overlay.querySelector<HTMLElement>('[data-lang="' + locale() + '"]')?.focus();
    });
    addEventListener('keydown', e => {
      if (this.keysTaken) return;
      if (this.news.key(e)) return;
      if (this.tollOpen && e.code === 'Tab') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const choices = [...this.tollEl.querySelectorAll<HTMLButtonElement>('.tile')];
        const at = choices.indexOf(document.activeElement as HTMLButtonElement);
        const next = choices[(at + (e.shiftKey ? -1 : 1) + choices.length) % choices.length];
        if (next) this.moveCursor(next.dataset.id!);
        return;
      }
      if (this.tollOpen && (e.code === 'Enter' || e.code === 'Space') && this.tollEl.contains(document.activeElement)) {
        e.stopImmediatePropagation();
        return;
      }
      if (this.screenOpen && document.activeElement?.matches('#inventory summary') && (e.code === 'Enter' || e.code === 'Space')) {
        e.stopImmediatePropagation();
        return;
      }
      if (!this.overlay.getClientRects().length || !this.menuShown) return;
      if (e.code === 'Tab') {
        e.stopImmediatePropagation();
        if (!this.overlay.contains(document.activeElement)) {
          e.preventDefault();
          this.menu.navigate(1);
        }
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.stopImmediatePropagation();
        if (!this.overlay.contains(document.activeElement) || document.activeElement?.matches('[role="button"]:not(button)')) {
          e.preventDefault();
          this.menu.activate();
        }
      } else if (e.code === 'Escape' && this.menu.back()) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);
  }

  /** Redraw localized UI. A device switch must not replace the target of an in-progress recipe tap. */
  relocalize(deviceChanged = false) {
    this.handKey = '';
    this.setItems(this.lastItems);
    if (this.lastDepth >= 0) this.depthEl.textContent = floorLabel(this.lastDepth);
    // the map's compass letters are text: the map redraws in the new language
    if (this.mapState) { this.mapDrawn = ''; this.drawMap(this.mapState.floor, this.mapState.room, this.mapState.visited); }
    this.renderSeed();
    this.renderCompletion();
    this.renderPolarity();
    this.renderSpiritLabel();
    this.renderLanguages();
    this.renderControls();
    this.renderGraphics();
    if (this.lastAchievement) this.renderAchievement(this.lastAchievement);
    else if (this.bannerOpen && this.lastPresenceOffer) this.renderPresenceOffer();
    else if (this.bannerOpen && this.lastPresenceChoice) this.renderPresenceChoice();
    else if (this.bannerOpen && this.lastCard) this.renderCard(this.lastCard);
    else if (this.bannerOpen && this.lastBanner) this.renderBanner(...this.lastBanner);
    if (this.deathEl.classList.contains('show') && this.lastDeath) this.renderDeath(...this.lastDeath);
    if (this.screenOpen && this.game) {
      if (deviceChanged && isRecipeTab(this.screenTab)) {
        const hint = this.bookEl.querySelector<HTMLElement>('[data-recipe-controls]');
        if (hint) hint.textContent = t(forDevice('recipes.close', activeDevice()));
        const swap = this.bookEl.querySelector<HTMLElement>('[data-recipe-switch]');
        if (swap) swap.hidden = activeDevice() === 'touch';
      } else this.renderScreen(this.game);
    }
    if (this.tollOpen && this.game) this.renderToll(this.game);
    // not on a change of device: a redraw between a press and its release loses the click (#356)
    if (!deviceChanged) this.news.relocalize();
    this.toastEl.classList.remove('show');
  }

  /** The spirit's name for its aria-label and title (hud.spirit). */
  private renderSpiritLabel() {
    const name = t('hud.spirit');
    this.spiritNum.setAttribute('aria-label', name);
    this.spiritNum.title = name;
    if (!this.spiritRefillLabel.hidden) this.spiritRefillLabel.textContent = t('hud.spiritRestored');
  }

  private applyDevice(d: Device) {
    for (const k of ['keyboard', 'gamepad', 'touch']) document.body.classList.toggle(`dev-${k}`, k === d);
    this.mapSizeInput.max = String(maxMapSize(d));
    this.mapSizeShown = loadMapSize(d); this.applyMapSize();
  }

  private applyMapSize() {
    document.body.style.setProperty('--map-size', `${(activeDevice() === 'touch' ? 130 : 180) * this.mapSizeShown / 100}px`);
    this.mapDrawn = ''; // the canvas is drawn at the size it is shown (sizeMapCanvas): a new size is a new drawing
  }

  private setMapSize(size: number) {
    this.mapSizeShown = clampMapSize(size, activeDevice());
    saveMapSize(activeDevice(), this.mapSizeShown);
    this.applyMapSize(); this.renderGraphics();
  }

  stepMapSize(dir: number) { this.setMapSize(this.mapSizeShown + Math.sign(dir) * MAP_SIZE_STEP); }

  stepMapZoom(dir: number) {
    if (!this.mapShown || !this.mapEl.querySelector('.zoom-controls')) return;
    const act = dir > 0 ? 'map-zoom-in' : 'map-zoom-out';
    this.mapZoom = clampMapZoom(this.mapZoom + Math.sign(dir) * MAP_ZOOM_STEP);
    if (this.mapZoom === 1) this.mapFocusRoom = null;
    if (this.game) this.renderScreen(this.game);
    const next = this.mapEl.querySelector<HTMLButtonElement>(`[data-act="${act}"]:not(:disabled)`)
      ?? this.mapEl.querySelector<HTMLButtonElement>('.zoom-controls button:not(:disabled)');
    next?.focus({ preventScroll: true });
  }

  stepMapRoom(dir: number) {
    if (!this.mapShown || this.mapZoom <= 1 || !this.game) return;
    const m = this.game.starMap();
    if (m.kind !== 'floor') return;
    const { order, index } = mapInspection(m, this.mapFocusRoom);
    const next = index + Math.sign(dir);
    if (next < 0 || next >= order.length) return;
    this.mapFocusRoom = order[next].id;
    this.renderScreen(this.game);
    const act = dir < 0 ? 'map-room-prev' : 'map-room-next';
    const button = this.mapEl.querySelector<HTMLButtonElement>(`[data-act="${act}"]:not(:disabled)`)
      ?? this.mapEl.querySelector<HTMLButtonElement>('.room-controls button:not(:disabled)');
    button?.focus({ preventScroll: true });
  }

  /** The controls list shows the rows the player meets (CONTROL_GATES). It starts with the basic rows only. */
  private controlRows: readonly ControlRow[] = visibleControlRows({ stat: () => 0, holds: () => false, starMapSeen: false });

  /** Redraws the controls list when the rows the player meets change (an item, a stat or the star map gained or lost). */
  private syncControls(g: Game) {
    const rows = visibleControlRows({ stat: n => n === 'recipes' && (g.recipeAccess.recipes || g.recipeAccess.nourishment) ? 1 : g.stats.get(n), holds: id => g.inventory.has(id), starMapSeen: g.starMapSeen });
    if (rows.length === this.controlRows.length && rows.every((r, i) => r === this.controlRows[i])) return;
    this.controlRows = rows;
    this.renderControls();
  }

  private renderControls() {
    const d = activeDevice();
    const table = document.getElementById('controls');
    if (table) table.innerHTML = this.controlRows.map(r =>
      `<tr><td>${th(controlKey(r, d))}</td><td>${th(`controls.${r}` as MessageKey)}</td></tr>`).join('');
    this.menu.refresh();
    const nr = document.getElementById('newrun');
    if (nr) nr.textContent = t('pause.newRun');
    for (const b of document.querySelectorAll<HTMLElement>('#overlay .tabs button')) {
      b.textContent = t(b.dataset.tab === 'items' ? 'inv.title' : b.dataset.tab === 'map' ? 'tab.map' : b.dataset.tab === 'recipes' ? 'tab.recipes' : b.dataset.tab === 'nourishment' ? 'tab.nourishment' : b.dataset.tab === 'photos' ? 'tab.photos' : 'tab.menu');
    }
    const rot = document.getElementById('rotate');
    if (rot) rot.textContent = t('touch.rotate');
    this.renderCodex();
    this.renderStrip();
    this.renderPhotoButton();
    this.renderViewfinder();
  }

  /** The codex (CODEX.md): the presences met this run, with what each asks and what it gives. Text only, in the language on screen. */
  setCodex(ids: readonly PresenceId[], homes: readonly RoomPresence[] = []) {
    this.codexIds = [...ids];
    this.codexHomes = [...homes];
    this.renderCodex();
  }

  private renderCodex() {
    const list = document.querySelector<HTMLElement>('#codex ul');
    if (!list) return;
    list.innerHTML = codexHtml(this.codexIds, this.codexHomes);
  }

  get menuShown() { return !this.screenOpen || this.screenTab === 'menu'; }

  /** The star map is the tab on screen (D15): navigate and pick do nothing there. */
  get mapShown() { return this.screenOpen && this.screenTab === 'map'; }

  /** The Recipe Book is the tab on screen: navigate scrolls it, pick does nothing. */
  get recipesShown() { return this.screenOpen && isRecipeTab(this.screenTab); }

  get photosShown() { return this.screenOpen && this.screenTab === 'photos'; }
  get photoEnlarged() { return this.photosShown && this.photoBig; }
  get photoSelected(): string | null { return this.photoSel; }

  setPhotos(cache: PhotoCache) {
    this.photoCache = cache;
    if (this.photoSel && !cache.photos.some(p => p.id === this.photoSel)) { this.photoSel = null; this.photoBig = false; this.photoView = { ...VIEW_START }; }
    this.renderStrip();
    if (this.screenOpen && this.game) this.renderScreen(this.game);
  }

  selectPhoto(id: string | null) {
    this.photoSel = id;
    if (!id) { this.photoBig = false; this.photoView = { ...VIEW_START }; }
    if (this.photosShown && this.game) this.renderScreen(this.game);
  }

  movePhoto(dx: number, dy: number) {
    this.photoSel = movePhotoSelection(this.photoCache, this.photoSel, dx, dy);
    if (this.game) this.renderScreen(this.game);
    this.photosEl.querySelector<HTMLElement>('.print.sel')?.scrollIntoView({ block: 'nearest' });
  }

  openPhoto(id: string | null) {
    const target = id ?? this.photoSel ?? movePhotoSelection(this.photoCache, null, 0, 0);
    if (!target || !this.photoCache.photos.some(p => p.id === target)) return;
    this.photoSel = target;
    this.photoBig = true;
    this.photoView = { ...VIEW_START };
    if (this.game) this.renderScreen(this.game);
  }

  /** A positive intention on the photo wall (issue #529): the photos tab opens with the nearest photo selected, not enlarged. */
  openWallGrid(g: Game, id: string) {
    this.openScreen(g, 'photos');
    this.photoBig = false;
    this.photoView = { ...VIEW_START };
    this.photoSel = id;
    this.renderScreen(g);
  }

  /** Back from the full-screen photo: to the grid (issue #529). */
  closePhoto() {
    this.photoBig = false;
    this.photoView = { ...VIEW_START };
    if (this.game) this.renderScreen(this.game);
  }

  /** The full-screen photo's window on the screen, in CSS pixels (zero when nothing is drawn). */
  private viewFrame(): { w: number; h: number } {
    const el = this.photosEl.querySelector<HTMLElement>('.big .view');
    return el ? { w: el.clientWidth, h: el.clientHeight } : { w: 0, h: 0 };
  }

  /** The window's centre on the screen, or null when the full-screen photo is not shown. */
  private viewCentre(): { x: number; y: number } | null {
    const el = this.photosEl.querySelector<HTMLElement>('.big .view');
    if (!el || !this.photoEnlarged) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  /** Paints the zoom and the pan on the photo's image: the only redraw of a zoom or a pan, so no control moves under the pointer (#356). */
  private paintView() {
    const img = this.photosEl.querySelector<HTMLElement>('.big .view img');
    if (!img) return;
    const v = this.photoView;
    img.style.transform = `translate(${v.panX}px, ${v.panY}px) scale(${v.zoom})`;
  }

  private setView(next: View) {
    this.photoView = next;
    this.paintView();
  }

  /** A zoom step of 0.5 about the window's centre: the + and - keys, the buttons and the pad triggers (dir 1 in, -1 out). */
  stepPhotoZoom(dir: 1 | -1) {
    if (!this.photoEnlarged) return;
    const z = this.photoView.zoom;
    this.setView(zoomAbout(this.photoView, (z + 0.5 * dir) / z, 0, 0, this.viewFrame()));
  }

  /** Enter or A on the full-screen photo: zoom 1 and 2 about a point (the centre, or the tap). */
  togglePhotoZoom(px = 0, py = 0) {
    if (!this.photoEnlarged) return;
    this.setView(toggleZoom(this.photoView, px, py, this.viewFrame()));
  }

  /** The arrows and the d-pad pan the full-screen photo a tenth of its window a press (PAN_STEP): the image moves against the arrow. */
  panPhoto(nx: number, ny: number) {
    if (!this.photoEnlarged) return;
    const f = this.viewFrame();
    const step = PAN_STEP * f.w;
    this.setView(panBy(this.photoView, -nx * step, -ny * step, f));
  }

  /** The wheel over the full-screen photo: one notch zooms by WHEEL_ZOOM about the cursor. The page does not scroll. */
  private onPhotoWheel(e: WheelEvent) {
    const c = this.viewCentre();
    if (!c || !(e.target as Element | null)?.closest?.('.big .view')) return;
    e.preventDefault();
    this.setView(zoomAbout(this.photoView, e.deltaY < 0 ? WHEEL_ZOOM : 1 / WHEEL_ZOOM, e.clientX - c.x, e.clientY - c.y, this.viewFrame()));
  }

  private viewSpread(): number {
    const [a, b] = [...this.viewPointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  /** A press on the window: it captures the pointer; two fingers start a pinch; a touch's second tap close to the first is a double tap. */
  private onViewDown(e: PointerEvent) {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('.big .view');
    const c = this.viewCentre();
    if (!el || !c) return;
    el.setPointerCapture?.(e.pointerId);
    this.viewPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.viewPointers.size === 2) this.viewPinch = this.viewSpread();
    else if (e.pointerType !== 'mouse') {
      const now = performance.now();
      if (this.viewTap && now - this.viewTap.t < 300 && Math.hypot(e.clientX - this.viewTap.x, e.clientY - this.viewTap.y) < 24) {
        this.viewTap = null;
        this.togglePhotoZoom(e.clientX - c.x, e.clientY - c.y);
      } else this.viewTap = { t: now, x: e.clientX, y: e.clientY };
    }
  }

  /** A pinch zooms about the midpoint of the two fingers by the ratio of their spread; one finger (or the mouse) pans when zoomed. */
  private onViewMove(e: PointerEvent) {
    const prev = this.viewPointers.get(e.pointerId);
    const c = this.viewCentre();
    if (!prev || !c) return;
    this.viewPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.viewPointers.size >= 2) {
      const [a, b] = [...this.viewPointers.values()];
      const s = this.viewSpread();
      if (this.viewPinch > 0 && s > 0) {
        const mx = (a.x + b.x) / 2 - c.x, my = (a.y + b.y) / 2 - c.y;
        this.setView(zoomAbout(this.photoView, s / this.viewPinch, mx, my, this.viewFrame()));
      }
      this.viewPinch = s;
      return;
    }
    if (this.photoView.zoom > 1) this.setView(panBy(this.photoView, e.clientX - prev.x, e.clientY - prev.y, this.viewFrame()));
  }

  private onViewUp(e: PointerEvent) {
    this.viewPointers.delete(e.pointerId);
    if (this.viewPointers.size < 2) this.viewPinch = 0;
  }

  /** A double click with the mouse toggles the zoom about the point. */
  private onViewDouble(e: MouseEvent) {
    const c = this.viewCentre();
    if (!c || !(e.target as Element | null)?.closest?.('.big .view')) return;
    this.togglePhotoZoom(e.clientX - c.x, e.clientY - c.y);
  }

  viewfinder(on: boolean) {
    if (this.viewfinderEl.hidden === !on) return;
    this.viewfinderEl.hidden = !on;
    document.body.classList.toggle('photo-mode', on);
    if (on) this.renderViewfinder();
  }

  setPhotoButton(state: 'take' | 'putAway' | null) {
    if (state === this.photoButton) return;
    this.photoButton = state;
    this.renderPhotoButton();
  }

  private renderPhotoButton() {
    const b = this.photoTakeEl;
    b.hidden = this.photoButton === null;
    if (this.photoButton) b.textContent = t(this.photoButton === 'take' ? 'photos.take' : 'photos.putAway');
  }

  private renderViewfinder() {
    const hint = this.viewfinderEl.querySelector('.hint');
    if (hint) hint.textContent = t(forDevice('viewfinder.hint', activeDevice()));
  }

  private renderStrip() {
    this.stripEl.innerHTML = photoStripHtml(this.photoCache);
    const tab = this.overlay.querySelector<HTMLElement>('.tabs button[data-tab="photos"]');
    const any = this.photoCache.photos.length > 0;
    if (tab && tab.hidden === any) tab.hidden = !any;
  }

  setFov(fov: number) {
    this.fovShown = fov;
    this.renderGraphics();
  }

  setBrightness(value: number) {
    this.brightnessShown = value;
    this.renderGraphics();
  }

  /** The Graphics page's two light switches, shown on or off. */
  setLights(practice: boolean, intention: boolean, torch = LIGHT_DEFAULT, object = LIGHT_DEFAULT) {
    this.lightsShown = { practice, intention, torch, object };
    this.renderGraphics();
  }

  setEvenLight(on: boolean) {
    for (const id of ['light-practice', 'light-intention', 'light-torch', 'light-object']) $(id).closest<HTMLElement>('.row')!.hidden = on;
  }

  setPickupPreview(on: boolean) {
    this.pickupPreviewShown = on;
    this.renderGraphics();
  }

  setAutoJump(on: boolean) {
    this.autoJumpShown = on;
    this.renderGraphics();
  }

  setLookSpeed(value: number) {
    this.lookSpeedShown = value;
    this.renderGraphics();
  }

  setQuality(auto: boolean, profile: number, effectivePercent: number, decor: number) {
    if (!qualityOn) return;
    const q = this.qualityShown;
    if (q.auto === auto && q.profile === profile && q.effectivePercent === effectivePercent && q.decor === decor) return;
    this.qualityShown = { auto, profile, effectivePercent, decor };
    this.renderQuality();
  }

  private renderQuality() {
    const { auto, profile, effectivePercent, decor } = this.qualityShown;
    const levels = ['graphics.full', 'graphics.balanced', 'graphics.performance', 'graphics.minimum'] as const;
    const toggle = $('quality-auto');
    toggle.setAttribute('aria-checked', String(auto));
    toggle.textContent = t(auto ? 'graphics.adaptiveOn' : 'graphics.adaptiveOff');
    $('quality-label').textContent = t(auto ? 'graphics.maximum' : 'graphics.quality');
    $('quality-profile').textContent = t(levels[profile]);
    $('quality-hint').textContent = t(auto ? 'graphics.autoHint' : 'graphics.fixedHint');
    $('quality-effective').textContent = t('graphics.effective', { scale: fmtNum(effectivePercent, 0), level: t(levels[decor]) });
    $('quality-floor').hidden = decor < profile || effectivePercent <= scales[profile] * 100;
    $('quality-controls').hidden = false;
  }

  private renderGraphics() {
    if (qualityOn) this.renderQuality();
    this.mapSizeInput.value = String(this.mapSizeShown);
    this.mapSizeInput.setAttribute('aria-valuetext', `${this.mapSizeShown}%`);
    $('map-size-value').textContent = `${this.mapSizeShown}%`;
    for (const [act, key] of [['map-size-down', 'graphics.mapSmaller'], ['map-size-up', 'graphics.mapLarger']] as const) {
      const button = this.overlay.querySelector<HTMLButtonElement>(`[data-act="${act}"]`);
      if (button) { button.title = t(key); button.setAttribute('aria-label', button.title); button.disabled = act === 'map-size-up' ? this.mapSizeShown >= maxMapSize(activeDevice()) : this.mapSizeShown <= MAP_SIZE_MIN; }
    }
    const v = String(this.fovShown);
    if (this.fovInput.value !== v) this.fovInput.value = v;
    this.fovInput.setAttribute('aria-valuetext', t('graphics.fovValue', { n: this.fovShown }));
    $('fov-value').textContent = t('graphics.fovValue', { n: this.fovShown });
    $('fov-hint').textContent = t(forDevice('graphics.hint', activeDevice()));
    for (const [act, key] of [['fov-down', 'graphics.fovNarrower'], ['fov-up', 'graphics.fovWider']] as const) {
      const b = this.overlay.querySelector<HTMLElement>(`[data-act="${act}"]`);
      if (b) { const label = t(key); b.title = label; b.setAttribute('aria-label', label); }
    }
    const look = String(this.lookSpeedShown), lookText = t('menu.lookSpeedValue', { n: look });
    if (this.lookSpeedInput.value !== look) this.lookSpeedInput.value = look;
    this.lookSpeedInput.setAttribute('aria-valuetext', lookText);
    $('look-speed-value').textContent = lookText;
    for (const [act, key] of [['look-down', 'menu.lookSlower'], ['look-up', 'menu.lookFaster']] as const) {
      const b = this.overlay.querySelector<HTMLElement>(`[data-act="${act}"]`);
      if (b) { const label = t(key); b.title = label; b.setAttribute('aria-label', label); }
    }
    const bv = this.brightnessShown;
    const bText = t('graphics.brightnessValue', { n: `${bv > 0 ? '+' : bv < 0 ? '−' : ''}${Math.abs(bv)}` });
    if (this.brightnessInput.value !== String(bv)) this.brightnessInput.value = String(bv);
    this.brightnessInput.setAttribute('aria-valuetext', bText);
    $('brightness-value').textContent = bText;
    for (const [act, key] of [['bright-down', 'graphics.brightnessDarker'], ['bright-up', 'graphics.brightnessBrighter']] as const) {
      const b = this.overlay.querySelector<HTMLElement>(`[data-act="${act}"]`);
      if (b) { const label = t(key); b.title = label; b.setAttribute('aria-label', label); }
    }
    for (const [id, key, on] of [
      ['light-practice', 'graphics.practiceLight', this.lightsShown.practice],
      ['light-intention', 'graphics.intentionLight', this.lightsShown.intention],
      ['light-torch', 'graphics.torchLight', this.lightsShown.torch],
      ['light-object', 'graphics.objectLight', this.lightsShown.object],
      ['pickup-preview', 'menu.pickupPreview', this.pickupPreviewShown],
      ['auto-jump', 'menu.autoJump', this.autoJumpShown],
    ] as const) {
      const b = this.overlay.querySelector<HTMLElement>('#' + id);
      if (!b) continue;
      const name = t(key), state = id === 'auto-jump' ? t(on ? 'menu.autoJumpOn' : 'menu.autoJumpOff') : t(on ? 'graphics.lightOn' : 'graphics.lightOff');
      b.textContent = state;
      b.setAttribute('aria-checked', String(on));
      b.setAttribute('aria-label', `${name}: ${state}`);
      b.title = name;
    }
  }

  /** The selector on the pause card: every shipped language by its own name. */
  private renderLanguages() {
    const el = document.getElementById('lang');
    if (!el) return;
    el.innerHTML = locales().map(l =>
      `<button type="button" data-lang="${l.code}"${l.code === locale() ? ' class="on" aria-pressed="true"' : ''}>${esc(l.name)}</button>`).join('');
  }

  /** The camera's charge light (issue #899): shown while the camera is held, lit while it can take a photo on this floor.
   *  It carries no text, label or tooltip; index.html hides it in photo mode so the view stays clear. */
  cameraLed(c: { shown: boolean; lit: boolean }) {
    this.cameraLedEl.hidden = !c.shown;
    this.cameraLedEl.classList.toggle('on', c.lit);
  }

  /** Kairos (#123), a persistent status: the charge pips while the practice is held, and while time is stopped the
   *  marks, each drawn where its point is on screen. A mark that is behind the camera is hidden, not moved. */
  kairos(k: { held: boolean; charge: number; max: number; stopped: boolean; marks: { x: number; y: number; n: number; on: boolean }[] }) {
    const el = this.kairosEl;
    el.hidden = !k.held;
    if (!this.kairosTone) {
      this.kairosTone = palCss('light.gold');
      el.style.setProperty('--kairos', this.kairosTone);
      this.kairosMarksEl.style.setProperty('--kairos', this.kairosTone);
    }
    if (!k.held) { if (this.kairosMarksEl.childElementCount) this.kairosMarksEl.replaceChildren(); return; }
    el.classList.toggle('stopped', k.stopped);
    el.title = t('hud.kairos', { n: k.charge, max: k.max });
    el.querySelectorAll('i').forEach((pip, i) => pip.classList.toggle('on', i < k.charge));
    el.querySelector('em')!.textContent = k.stopped ? t('hud.kairos.marks', { n: k.marks.length, max: 5 }) : '';
    this.kairosMarksEl.replaceChildren(...k.marks.map(m => {
      const b = document.createElement('b');
      b.textContent = String(m.n);
      b.style.left = `${m.x}px`;
      b.style.top = `${m.y}px`;
      b.hidden = !m.on;
      return b;
    }));
  }

  /** The boss bar. With `turn` it is the conversion bar of a hostile boss (combat/polarity.ts): a centre mark,
   *  the cold fill up to the middle and the captive fill past it, so harm empties it and love fills it to the
   *  top (DECISIONS §14.10). Without it, a plain fill (an allied boss, the sky's presences). `bare`: the name alone,
   *  no bar (the worm's readouts, #648: its control state and its swallowed blasts; its calm is its own colour). */
  bossBar(boss: { name: string; ratio: number; turn?: boolean; caption?: string; bare?: boolean } | null) {
    const caption = boss?.caption ?? '';
    if (this.bossCaption.textContent !== caption) this.bossCaption.textContent = caption;
    this.bossEl.hidden = !boss;
    if (!boss) return;
    if (this.bossName.textContent !== boss.name) this.bossName.textContent = boss.name;
    const r = Math.max(0, Math.min(1, boss.ratio));
    this.bossEl.classList.toggle('turn', !!boss.turn);
    this.bossEl.classList.remove('alliance');
    this.bossEl.classList.toggle('bare', !!boss.bare);
    this.bossFill.style.width = `${(boss.turn ? Math.min(r, 0.5) : r) * 100}%`;
    this.bossLove.style.width = `${(boss.turn ? Math.max(0, r - 0.5) : 0) * 100}%`;
  }

  deityBar(progress: { name: string; ratio: number } | null) {
    this.bossBar(progress);
    this.bossEl.classList.toggle('alliance', progress !== null);
  }

  /** The loaded intention's polarity: a static mark (filled = positive, ring = negative), set only when it changes. */
  setPolarity(p: Polarity) {
    this.lastPolarity = p;
    this.renderPolarity();
  }

  /** Lucid Dream's status (the persistent status type of sotano-popups): its practice icon, the seconds left and a soft
   *  tint over the screen, shown while the phase runs. `left` null hides it. Redraws only when what shows changes. */
  setPhase(left: number | null, def: ItemDef | null, peak = 0) {
    const on = left !== null && def !== null;
    this.phaseTint.style.opacity = String(on && peak > 0 ? Math.min(1, left / peak) : 0);
    const warn = on && left <= PHASE_WARN_S;
    const key = on ? `${Math.ceil(left)}:${warn}` : '';
    if (key === this.phaseShown) return;
    this.phaseShown = key;
    this.phaseEl.hidden = !on;
    if (!on) return;
    document.documentElement.style.setProperty('--phase-tint', palCss('path.milagros.glow'));
    this.phaseEl.classList.toggle('warn', warn);
    const name = esc(itemText(def).name);
    this.phaseEl.innerHTML = `<img src="${iconDataUrl(def, 2)}" alt="" title="${name}"><b>${esc(t('hud.phase.left', { n: fmtNum(Math.ceil(left)) }))}</b>`;
  }

  private renderPolarity() {
    const el = this.polarityEl;
    const positive = this.lastPolarity === 'positive';
    el.dataset.polarity = this.lastPolarity;
    this.statusEl.dataset.polarity = this.lastPolarity;
    // the frame's colour: gold for the good intention, ember for the bad one (never cold: it is yours)
    el.style.setProperty('--pol', palCss(positive ? 'light.gold' : 'light.ember'));
    // the bead itself: the same mapping the phone's fire button draws from (intentGlyph), so both show the same pixels
    el.style.setProperty('--intent', `var(--ico-${intentGlyph(this.lastPolarity)})`);
    el.title = t(positive ? 'hud.polarity.positive' : 'hud.polarity.negative');
  }

  /** A corner counter: the two-digit count, written only when it changes, and the pickup pulse when it rises (#1083). */
  private showCounter(el: HTMLElement, rise: CounterRise, n: number, epoch: number) {
    const text = String(n).padStart(2, '0');
    if (el.textContent !== text) el.textContent = text;
    if (!rise.rose(n, epoch)) return;
    const counter = el.parentElement;
    if (!counter) return;
    if (!counter.dataset.pulse) {
      counter.dataset.pulse = '1';
      counter.addEventListener('animationend', e => { if (e.target === counter) counter.classList.remove(PULSE_CLASS); });
    }
    restartPulse(counter);
    const icon = counter.querySelector<HTMLElement>('.ico');
    if (!icon) return;
    icon.querySelectorAll('.spark').forEach(s => s.remove());
    for (const { dx, dy } of sparkPaths(sparkCount(PULSE_SPARKS, prefersReducedMotion()))) {
      const s = document.createElement('i');
      s.className = 'spark';
      s.style.setProperty('--dx', `${dx}px`);
      s.style.setProperty('--dy', `${dy}px`);
      s.addEventListener('animationend', () => s.remove(), { once: true });
      icon.appendChild(s);
    }
  }

  update(g: Game, running: boolean, dt: number) {
    this.shakeT = Math.max(0, this.shakeT - dt);
    if (running) this.tickAchievement(dt);
    this.syncRecipesTab(g);
    this.syncControls(g);
    // the screen is the overlay's tab while it is open; otherwise the pause card shows the menu
    if (g.input.playing && !this.screenOpen && !this.keysTaken) this.menu.enteredPlay();
    this.showTab(this.screenOpen ? this.screenTab : 'menu');
    const menuVisible = !running && !this.tollOpen && !this.sanctuaryOpen && !g.player.dead;
    this.overlay.style.display = menuVisible ? 'flex' : 'none';
    document.body.classList.toggle('game-menu-visible', menuVisible);

    if(g.egoActive) {
      this.map.style.display='none';
      const level=t('level.egoFloor');
      if(this.depthEl.textContent!==level)this.depthEl.textContent=level;
    }
    else this.updateMap(g, dt);
    const guided = running && !this.screenOpen && !this.tollOpen && !this.sanctuaryOpen && !this.bannerOpen && this.viewfinderEl.hidden;
    this.prescience.update(guided ? g.prescienceCompass() : null, guided ? g.wayCompass() : null);

    const max = Math.floor(g.stats.get('maxHearts')), p = g.player, hp = p.hp;
    // A held body reads as frost at the edges, not damage or a white full-screen flash.
    this.frozenEl.classList.toggle('on', running && !p.dead && p.ice.frozen);
    const mask = running && !p.dead ? Number(p.slowT > 0) | Number(p.ice.frozen) << 1
      | Number(p.muteT > 0) << 2 | Number(p.holdT > 0) << 3 : 0;
    if (mask !== this.impairmentMask) {
      this.impairmentMask = mask;
      this.impairments.forEach((el, i) => { el.hidden = !(mask & (1 << i)); });
    }
    this.heartStrip.update(g.countersEpoch, max, p);
    const star = p.starT > 0;
    const low = hp > 0 && heartCount(hp, p.layers) <= 1 && hp + p.layers.reduce((a, l) => a + l.hp, 0) <= HEART;
    const hk = Number(star) | Number(p.invulnT > 0 && !star) << 1 | Number(low) << 2;
    if (this.heartsKey !== hk) {
      this.heartsKey = hk;
      this.heartsEl.classList.toggle('safe', p.invulnT > 0 && !star);
      this.heartsEl.classList.toggle('star', star);
      this.heartsEl.classList.toggle('low', low);
      this.starEl.classList.toggle('on', star);
    }
    // spirit: only in the sky; the outline slides (CSS) to the new length, and the number is whole
    const sky = g.inSky, age = (performance.now() - this.spiritRefillAt) / 1000;
    const refill = !sky && !p.dead && age < 1.8;
    this.heartsRow.classList.toggle('sky', sky);
    this.heartsRow.classList.toggle('spirit-refill', refill);
    this.spiritRefillLabel.hidden = !refill;
    if (sky || refill) {
      const progress = refill && !prefersReducedMotion() ? Math.max(0, Math.min(1, age / 0.65)) : 1;
      const spirit = Math.round(refill ? this.spiritRefillFrom + (g.spiritNow - this.spiritRefillFrom) * progress : g.spiritNow);
      if (spirit !== this.spiritShown) {
        this.spiritShown = spirit;
        paintSpiritRing(this.spiritRing, spirit);
        this.spiritNum.textContent = fmtNum(spirit, 0);
        this.spiritNum.setAttribute('aria-valuenow', String(spirit));
      }
    }
    // breath: only while it isn't full (under water, or catching it back)
    const bmax = g.stats.get('breath'), bubbles = 8;
    const full = Math.ceil(g.player.breath / bmax * bubbles - 1e-6);
    const bk = g.player.breath >= bmax - 1e-3 ? '' : String(full);
    if (bk !== this.breathKey) {
      this.breathKey = bk;
      this.breathEl.classList.toggle('on', bk !== '');
      this.breathEl.classList.toggle('low', full <= 2);
      let html = '';
      for (let i = 0; i < bubbles; i++) html += `<span class="bubble${i < full ? (i === full - 1 ? ' last' : '') : ' empty'}"></span>`;
      this.breathEl.innerHTML = bk ? html : '';
    }
    this.showCounter(this.bombsEl, this.bombRise, g.player.bombs, g.countersEpoch);
    this.showCounter(this.keysEl, this.keyRise, g.player.keys, g.countersEpoch);
    const effects = g.potions.active;
    const effectKey = effects.map(a => `${a.potion}:${Math.ceil(a.seconds)}:${Math.round(100 * a.seconds / a.totalSeconds)}:${a.echo ?? ''}`).join('|');
    if (effectKey !== this.potionEffectsKey) {
      this.potionEffectsKey = effectKey;
      this.potionEffectsEl.innerHTML = effects.map(a => {
        const image = iconDataUrl({ id: `flask.${a.potion}`, icon: flaskIcon(a.potion) }, 3);
        const remaining = Math.max(0, Math.min(100, a.seconds / a.totalSeconds * 100));
        const label = `${flaskName({ potion: a.potion, echo: a.echo })}: ${Math.ceil(a.seconds)} s`;
        return `<span class="active-potion" title="${esc(label)}" aria-label="${esc(label)}"><img src="${image}" alt="" style="clip-path:inset(${100 - remaining}% 0 0 0)"></span>`;
      }).join('');
    }

    // hand slots: one per carry point; the active carried item is outlined in gold
    const carry = Math.floor(g.stats.get('carry'));
    const active = g.player.activeIndex;
    const key = carry + ':' + active + ':' + g.player.hand.map(c => typeof c === 'number' ? c : carriedDef(c).id).join(',');
    if (key !== this.handKey) {
      this.handKey = key;
      this.hand.innerHTML = '';
      // slots past the base carry (Furoshiki) are drawn dimmer
      for (let i = 0; i < carry; i++) this.hand.appendChild(this.handSlot(g.player.hand[i], i === active, i >= BASE_STATS.carry));
    }
    if (--this.debugTimer <= 0 && this.showDebug) {
      this.debugTimer = 15;
      const d = g.debug;
      this.debugEl.textContent =
        `${d.fps} fps · ${Math.round(d.tris / 1000)}k tris · cubes ${d.debris} · enemies ${d.enemies} · intents ${d.intents}\n` +
        `pos ${d.pos} · room ${d.room}\nhand: ${d.held}`;
    }
    this.debugEl.style.display = this.showDebug ? 'block' : 'none';
    const now = performance.now();
    if (now > this.toastTimer) this.toastEl.classList.remove('show');
    this.sanctuary.frame(now);
  }

  /** How long a flask lasts, in active seconds, or at once. */
  private potionDuration(f: Flask): string {
    const d = POTIONS[f.potion].duration;
    return d.kind === 'instant' ? t('potion.duration.instant') : t('potion.duration.rooms', { rooms: flaskSeconds(f) });
  }

  /** The same flask-specific readout for the equipped and the highlighted flask (which may differ). */
  private flaskEffectBlock(f: Flask): string {
    const readout = potionStatReadout(f);
    return readout ? `<p>${readout}</p>` : `<p>${esc(flaskEffect(f))}</p><small>${esc(this.potionDuration(f))}</small>`;
  }

  private inHandBlock(f: Flask): string {
    return `<section class="in-hand"><h3>${th('inv.carried')}</h3><b class="d-name">${esc(flaskName(f))}</b>${this.flaskEffectBlock(f)}</section>`;
  }

  private slotUrl(m: number) {
    let url = this.slotUrls.get(m);
    if (!url) { url = (materialTexture(m).image as HTMLCanvasElement).toDataURL(); this.slotUrls.set(m, url); }
    return url;
  }

  /** One carry slot: the item in it, or an empty well; outlined in gold when it is the active item. */
  private handSlot(c: Carried | undefined, active: boolean, extra = false) {
    const slot = document.createElement('div');
    slot.className = 'slot' + (c ? ' full' : '') + (active ? ' on' : '') + (extra ? ' extra' : '');
    if (c) {
      const img = document.createElement('img');
      if (typeof c === 'number') {
        img.src = this.slotUrl(c);
        img.title = materialName(c);
      } else if (isFlask(c)) {
        img.src = iconDataUrl(carriedDef(c), 3);
        img.title = `${flaskName(c)}\n${flaskEffect(c)}`;
      } else {
        const tx = partText(c);
        img.src = iconDataUrl(c.familyItem ?? c, 3);
        img.title = `${tx.name}\n${tx.description}`;
      }
      slot.appendChild(img);
    }
    return slot;
  }

  /** Small icons of the items you hold, under the counters. */
  setItems(items: readonly ItemDef[]) {
    this.lastItems = items;
    this.itemsBar.innerHTML = items.map(it => `<img src="${iconDataUrl(it, 2)}" title="${esc(itemText(it).name)}" alt="">`).join('');
  }

  /** Somewhere that is not a floor: a level of the tree, heaven or silence (`level.<zone>`). */
  setZone(zone: string) {
    this.depthEl.textContent = t(`level.${zone}` as MessageKey);
  }

  /** The sky's place label, set every frame; the text only changes when the place does. */
  placeLabel(key: MessageKey) {
    const text = t(key);
    if (this.depthEl.textContent !== text) this.depthEl.textContent = text;
  }

  /** Whether the map shows at all; where it shows, `Game.roundMap` says which map (the grid, a round map, or none). */
  setMinimap(on: boolean) {
    this.mapOn = on;
    this.map.style.display = on ? '' : 'none';
    this.mapDrawn = '';
  }

  /** The realm gate's fade, set each frame (0 clear → 1 black). At 0 the restart's own fade takes over again. */
  fadeLevel(k: number) {
    this.fadeEl.style.setProperty('--fade-t', '0s');
    this.fadeEl.style.opacity = k > 0 ? String(k) : '';
  }

  setFloor(floor: FloorResult, depth: number) {
    this.lastDepth = depth;
    this.depthEl.textContent = floorLabel(depth);
    // the rooms already explored stay: `visited` holds every floor's rooms (global ids), so a floor reached again,
    // or the next band touched by a deep hole, never wipes the map (issue #302)
    this.mapState = { floor, room: -1, visited: this.mapState?.visited ?? new Set() };
    this.mapDrawn = '';
    this.drawMap(floor, -1, this.mapState.visited);
  }

  /** The rooms the Cartographer charted: the minimap shows them at once, and a new run starts with none. */
  setCharted(charted: ReadonlySet<number>) {
    this.charted = charted;
    this.mapDrawn = '';
    if (this.mapState) this.drawMap(this.mapState.floor, this.mapState.room, this.mapState.visited);
  }

  setRoom(floor: FloorResult, room: number, visited: Set<number>, cleared: Set<number> = this.lastCleared) {
    this.lastCleared = cleared;
    this.mapState = { floor, room, visited };
    this.mapDrawn = '';
    this.drawMap(floor, room, visited);
  }

  private outerMarks(ctx: CanvasRenderingContext2D, marks: readonly OuterMapMark[], px: number) {
    for (const q of marks) {
      const x = COMPASS_PX + (q.x + OUTER_MAP_RADIUS) * px, y = COMPASS_PX + (q.z + OUTER_MAP_RADIUS) * px;
      ctx.fillStyle = palCss('ink.void');
      ctx.fillRect(x - 2, y - 2, px + 4, px + 4);
      ctx.fillStyle = palCss(q.followed ? 'light.core' : 'light.gold');
      if (q.castle) ctx.fillRect(x - 1, y - 1, px + 2, px + 2);
      else ctx.fillRect(x, y, px, px);
    }
  }

  /**
   * Each frame: the floor of the band the body is in, where the arrow is, and the tunnel layer. The map is redrawn
   * only when one of them (or the view's yaw) changes; the tunnels are gathered at most every TUNNEL_REFRESH_S.
   */
  private updateMap(g: Game, dt: number) {
    this.mapYaw = g.player.yaw;
    if (!this.mapOn || this.mapShown) return;
    if (g.exteriorMapSubmerged()) {
      this.map.style.display = 'none';
      this.mapDrawn = '';
      return;
    }
    // Exterior landmarks do not belong to the dungeon floor grid. Read a small slice of the real world instead.
    const b0 = g.player.body;
    const zone = g.exteriorMapZone();
    if (zone) {
      if (this.map.style.display !== '') { this.map.style.display = ''; this.mapDrawn = ''; }
      const sampleKey = `outer:${zone}:${Math.floor(b0.x)}:${Math.floor(b0.y)}:${Math.floor(b0.z)}`;
      this.outerMapWait -= dt;
      const moved = sampleKey !== this.outerMapSampleKey;
      const sample = zone !== this.outerMapZoneKey || (outerMapSampleDue(this.outerMapWait) && (moved || this.outerMapRevision !== g.dw.version));
      this.outerMapZoneKey = zone;
      if (sample) {
        this.outerMapRevision = g.dw.version;
        this.outerMapSampleKey = sampleKey; this.outerMapWait = outerMapNextSample(moved);
        this.outerMapCells = outerMapSlice(b0.x, b0.y, b0.z, (x, y, z) => g.dw.solid(x, y, z));
      }
      const marks = g.outerMarks();
      const key = `${sampleKey}:${Math.round(this.mapYaw * 16)}:${marks.map(q => `${q.x},${q.z},${q.followed}`).join(';')}`;
      if (key !== this.mapDrawn || sample) {
        this.mapDrawn = key;
        const side = 2 * OUTER_MAP_RADIUS + 1, px = 2, lw = side * px + 2 * COMPASS_PX;
        const ctx = this.sizeMapCanvas(lw, lw);
        ctx.clearRect(0, 0, lw, lw);
        for (const tile of this.outerMapCells) {
          ctx.fillStyle = palCss(outerMapInk(tile));
          ctx.fillRect(COMPASS_PX + (tile.x + OUTER_MAP_RADIUS) * px, COMPASS_PX + (tile.z + OUTER_MAP_RADIUS) * px, px, px);
        }
        this.outerMarks(ctx, marks, px);
        ctx.globalAlpha = 1;
        this.mapArrow(ctx, COMPASS_PX + (OUTER_MAP_RADIUS + 0.5) * px, COMPASS_PX + (OUTER_MAP_RADIUS + 0.5) * px, false);
        this.mapCompass(ctx, lw, lw);
      }
      return;
    }
    this.outerMapZoneKey = '';
    // the giant tree above the ground and the sky's floors have a round map each; Totality has none (round-map.ts)
    const round = g.roundMap();
    const shown = round === null ? 'none' : '';
    if (this.map.style.display !== shown) { this.map.style.display = shown; this.mapDrawn = ''; }
    if (round !== 'grid') { if (round) this.drawRound(round, g.player.body.x, g.player.body.z); return; }
    if (!this.mapState) return;
    const b = g.player.body;
    const floor = g.floors.get(g.depth) ?? this.mapState.floor;
    if (floor !== this.mapState.floor) this.mapState = { floor, room: g.room, visited: g.visited };
    this.mapState.visited = g.visited;
    this.mapPlace = placeOnMap(floor, b.x, b.y, b.z);
    const [px, pz] = mapPx(this.mapPlace.u, this.mapPlace.v);
    // the surface's window travels with the player; under the ground the whole grid is shown, as it always was
    this.mapFollow = bandOf(b.y) === SURFACE;
    this.mapView = this.mapFollow ? followView(this.mapView, [px, pz], gridPx(floor.plan), FOLLOW_MARGIN) : null;
    this.tunnelWait -= dt;
    if (g.tunnels.version !== this.tunnelStamp || g.depth !== this.tunnelDepth) {
      if (this.tunnelWait <= 0 || g.depth !== this.tunnelDepth) {
        const [y0, y1] = bandRange(g.depth);
        this.mapTunnels = g.tunnels.tiles(y0, y1, (x, y, z) => g.dw.get(x, y, z) === AIR);
        this.tunnelStamp = g.tunnels.version;
        this.tunnelDepth = g.depth;
        this.tunnelWait = TUNNEL_REFRESH_S;
      }
    }
    // Prescience (issue #354): every room of the floor and where its practices lie
    this.prescient = g.stats.get('prescience') >= 1;
    this.kaliPlan = g.inventory.copyCount('meditations') >= 2;
    this.secretShown = g.secretRevealed;
    const win = this.mapView ? `${Math.round(this.mapView.x)}:${Math.round(this.mapView.y)}` : '';
    const key = `${this.secretShown}:${g.depth}:${this.mapState.room}:${Math.round(px)}:${Math.round(pz)}:${Math.round(this.mapYaw * 64)}:` +
      `${g.visited.size}:${this.charted.size}:${this.lastCleared.size}:${this.tunnelStamp}:${win}:${this.prescient}:${this.kaliPlan}`;
    if (key === this.mapDrawn) return;
    this.mapDrawn = key;
    this.drawMap(floor, this.mapState.room, g.visited);
  }

  /**
   * Sizes the map's canvas for the width it is shown at (issue #872). The backing store is the logical size (the map
   * pixels the drawing uses) times mapBackingScale, and the context is scaled by the same factor, so the drawing code
   * keeps its map pixels and the canvas shows them sharp. The shown width is read from the page; a hidden map reads 0.
   */
  private sizeMapCanvas(lw: number, lh: number): CanvasRenderingContext2D {
    const c = this.map, cs = getComputedStyle(c);
    const shown = c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    this.mapK = mapBackingScale(shown, lw, devicePixelRatio || 1);
    c.width = lw * this.mapK; c.height = lh * this.mapK;
    const g = c.getContext('2d')!;
    g.setTransform(this.mapK, 0, 0, this.mapK, 0, 0);
    return g;
  }

  /** Isaac-style minimap: visited rooms, their neighbours as outlines, special rooms marked, the dug tunnels, the player. */
  private drawMap(floor: FloorResult, current: number, visited: Set<number>) {
    const { w: cw, h: ch, gap } = MAP_CELL;
    // on the surface the window (the grid's size) is cut out of the map and the compass strips frame it; under the
    // ground the grid sits inside a border of rock (MAP_PAD), so the tunnels and the arrow in the floor's margin stay on it (#305)
    const view: MapView | null = this.mapFollow ? this.mapView ?? { x: 0, y: 0 } : null;
    const [gridW, gridH] = gridPx(floor.plan);
    const [padX, padZ] = view ? [COMPASS_PX, COMPASS_PX] : MAP_PAD;
    const lw = gridW + 2 * padX, lh = gridH + 2 * padZ;
    const g = this.sizeMapCanvas(lw, lh);
    g.clearRect(0, 0, lw, lh);
    const [vx, vy] = view ? [Math.round(view.x), Math.round(view.y)] : [0, 0];
    g.translate(padX - vx, padZ - vy);
    if (view) { g.save(); g.beginPath(); g.rect(vx, vy, gridW, gridH); g.clip(); }
    const known = knownRooms(floor, visited, this.prescient || this.kaliPlan, id => Object.values(floor.plan.rooms[id % ROOM_ID_STRIDE].links).map(i => floor.rooms[i as number].id));
    for (const r of floor.rooms) if (this.charted.has(r.id)) known.add(r.id);
    const holds = this.prescient ? practiceRooms(floor) : null;
    const marks: [string, number, number][] = [];
    for (const r of floor.rooms) {
      if (!known.has(r.id)) continue;
      const x = gap + r.gx * (cw + gap), y = gap + r.gz * (ch + gap);
      // every room is one cell: the map tells how many rooms and how they join, never their size or shape
      const rw = cw, rh = ch;
      const visitedHere = visited.has(r.id);
      const paint = (px: number, py: number, pw: number, ph: number) => {
        if (visitedHere) {
          g.globalAlpha = this.lastCleared.has(r.id) && r.id !== current ? 0.5 : 1;
          g.fillStyle = r.id === current ? MAP.current : this.lastCleared.has(r.id) ? MAP.cleared : MAP.visited;
          g.fillRect(px, py, pw, ph);
        } else {
          g.globalAlpha = r.type === 'path' ? 0.35 : 0.25;
          if (r.type === 'path') { g.fillStyle = MAP.unvisited; g.fillRect(px, py, pw, ph); }
          else { g.strokeStyle = MAP.unvisited; g.lineWidth = 1; g.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1); }
        }
        g.globalAlpha = 1;
      };
      // a path of the Tree is a connector: a thin band from the middle of its cell to each neighbour,
      // reaching across the gap so the emanations it joins touch it with no break
      if (r.type === 'path') {
        const links = floor.plan.rooms[r.id % ROOM_ID_STRIDE].links;
        const bx = x + Math.floor(cw / 2) - 1, by = y + Math.floor(ch / 2) - 1;
        const west = links.W !== undefined, east = links.E !== undefined, north = links.N !== undefined, south = links.S !== undefined;
        if (west || east) {
          const x0 = west ? x - gap : bx, x1 = east ? x + cw + gap : bx + 3;
          paint(x0, by, x1 - x0, 3);
        }
        if (north || south) {
          const y0 = north ? y - gap : by, y1 = south ? y + ch + gap : by + 3;
          paint(bx, y0, 3, y1 - y0);
        }
        continue;
      }
      paint(x, y, rw, rh);
      if (r.type !== 'normal' && mapSpecialMarkVisible(this.prescient, this.kaliPlan, visitedHere)) marks.push([r.type, x + cw / 2, y + ch / 2]);
      if (holds?.has(r.id)) { g.fillStyle = palCss(PRACTICE_MARK); g.fillRect(x + cw - 3, y + 1, 2, 2); }
    }
    // the secret room, once the Cartographer has revealed it (issue #414): its cell framed by four brass corners, as on the star map
    const secret = floor.secret;
    if (secret && this.secretShown) {
      const sx = gap + secret.gx * (cw + gap), sy = gap + secret.gz * (ch + gap);
      g.fillStyle = MAP.secret;
      for (const [cx, cy] of [[sx, sy], [sx + cw - 3, sy], [sx, sy + ch - 3], [sx + cw - 3, sy + ch - 3]]) {
        g.fillRect(cx, cy, 3, 1);
        g.fillRect(cx + (cx === sx ? 0 : 2), cy, 1, 3);
      }
    }
    // the tunnels the player dug: a solid light trail over the rock, at least 2 px a column (DECISIONS §10.2, #305)
    if (this.mapTunnels.length && this.tunnelDepth === this.lastDepthOf(floor)) {
      g.fillStyle = MAP.tunnel;
      for (const [x, z] of this.mapTunnels) g.fillRect(...tunnelRect(floor.plan, x, z));
    }
    // the room marks over the tunnels, so a glyph always reads whole
    for (const [type, mx, mz] of marks) this.mapMark(g, type, mx, mz);
    // the player is always on the map: on the room's cell inside a room, on the body's place anywhere else
    const place = this.mapPlace;
    const here = current >= 0 ? floor.rooms.find(r => r.id === current) : undefined;
    if (place) { const [px, pz] = mapPx(place.u, place.v); this.mapArrow(g, px, pz, place.room >= 0); }
    else if (here) this.mapArrow(g, gap + here.gx * (cw + gap) + cw / 2, gap + here.gz * (ch + gap) + ch / 2, true);
    if (view) { g.restore(); this.mapCompass(g, lw, lh); }
  }

  /**
   * The surface's compass: N, S, E and W on the strips round the window (owner, 2026-11-28). The map is north up, so the
   * letters stay on its edges and the arrow shows the way the player looks.
   */
  private mapCompass(g: CanvasRenderingContext2D, width: number, height: number) {
    // width and height are the logical size: the letters are drawn at the canvas's scale (sizeMapCanvas)
    g.setTransform(this.mapK, 0, 0, this.mapK, 0, 0);
    g.fillStyle = palCss(COMPASS_TONE);
    g.font = `${COMPASS_FONT_PX}px "Pixelify Sans", system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const mid = COMPASS_PX / 2;
    g.fillText(t('map.north'), width / 2, mid);
    g.fillText(t('map.south'), width / 2, height - mid);
    g.fillText(t('map.east'), width - mid, height / 2);
    g.fillText(t('map.west'), mid, height / 2);
  }

  /** The round map of a level (round-map.ts): its base painted once per id, then the player's arrow over it. */
  private drawRound(m: RoundMap, x: number, z: number) {
    const [px, pz] = roundHere(m, x, z);
    const key = `R:${m.id}:${Math.round(px)}:${Math.round(pz)}:${Math.round(this.mapYaw * 64)}`;
    if (key === this.mapDrawn) return;
    this.mapDrawn = key;
    if (this.roundBase?.id !== m.id) {
      const base = this.roundBase?.canvas ?? document.createElement('canvas');
      base.width = ROUND_MAP.disc + ROUND_MAP.pips; base.height = ROUND_MAP.disc;
      const b = base.getContext('2d')!;
      b.clearRect(0, 0, base.width, base.height);
      for (const p of roundMapPixels(m)) { b.globalAlpha = p.a; b.fillStyle = palCss(p.tok); b.fillRect(p.x, p.y, 1, 1); }
      b.globalAlpha = 1;
      this.roundBase = { id: m.id, canvas: base };
    }
    const lw = ROUND_MAP.disc + ROUND_MAP.pips, lh = ROUND_MAP.disc;
    const g = this.sizeMapCanvas(lw, lh);
    g.clearRect(0, 0, lw, lh);
    // the base is one canvas pixel per map pixel: copied whole and unsmoothed, it stays sharp at the canvas's scale
    g.imageSmoothingEnabled = false;
    g.drawImage(this.roundBase.canvas, 0, 0);
    this.mapArrow(g, px, pz, false);
  }

  /** The depth of a floor result on the map (its rooms carry their floor). */
  private lastDepthOf(floor: FloorResult): number {
    return floor.rooms[0]?.floor ?? this.lastDepth;
  }

  /** The player's arrow: a light border under the fill, so it reads on the dark map and on the room's cell (#305). */
  private mapArrow(g: CanvasRenderingContext2D, cx: number, cy: number, inRoom: boolean) {
    const [tip, left, right] = arrowPoints(cx, cy, this.mapYaw);
    g.beginPath();
    g.moveTo(...tip);
    g.lineTo(...left);
    g.lineTo(...right);
    g.closePath();
    // the stroke is centred on the edge: twice the border width leaves ARROW_BORDER_PX outside the fill
    g.strokeStyle = palCss(ARROW_BORDER);
    g.lineWidth = ARROW_BORDER_PX * 2;
    g.lineJoin = 'round';
    g.stroke();
    g.fillStyle = palCss(arrowFill(inRoom));
    g.fill();
  }

  /** Room marks are glyphs, never colour alone: a house, a hollow ◇, a ▭, a ▣. */
  private mapMark(g: CanvasRenderingContext2D, type: string, cx: number, cy: number) {
    const x = Math.round(cx), y = Math.round(cy);
    const dot = (dx: number, dy: number) => g.fillRect(x + dx, y + dy, 1, 1);
    g.fillStyle = (MAP as Record<string, string>)[type] ?? MAP.start;
    if (type === 'start') { dot(0, -2); dot(-1, -1); dot(0, -1); dot(1, -1); g.fillRect(x - 1, y, 3, 2); }
    else if (type === 'treasure') { dot(0, -2); dot(-1, -1); dot(1, -1); dot(-2, 0); dot(2, 0); dot(-1, 1); dot(1, 1); dot(0, 2); }
    else if (type === 'vault') { g.fillRect(x - 2, y - 1, 5, 1); g.fillRect(x - 2, y + 1, 5, 1); dot(-2, 0); dot(2, 0); }
    else if (type === 'challenge') { for (let i = -2; i <= 2; i++) { dot(i, i); dot(i, -i); } }
    else if (type === 'boss') { g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = palCss('ink.void'); g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = MAP.boss; dot(0, 0); }
  }

  // ───────────────────────── feedback ─────────────────────────

  /**
   * The Presence card: a name and a few lines read once, confirmed to continue (sotano-popups §2). `kicker` is an optional
   * short line above the name (the achievements' "Achievement", ACHIEVEMENTS §4). A param may be a function: it is
   * called again on every redraw, so a line that names a sentence built from other keys follows a language change.
   * `onRead` runs only when the player confirms this card (`confirmBanner`), never when it is cut off.
   */
  /** Read the currently projected panel on an opaque backdrop, using the existing blocking banner. */
  private panelShareButton: HTMLButtonElement | null = null;
  private panelClose: (() => void) | null = null;
  get readingPanel(): boolean { return this.panelClose !== null; }

  get cardHasButtons(): boolean { return this.listenOpen || this.presenceOfferOpen || this.presenceChoiceOpen || this.readingPanel; }
  selectPanelShare(selected: boolean) {
    if (selected) this.panelShareButton?.focus({ preventScroll: true });
    else this.panelShareButton?.blur();
  }
  confirmPanelAction() {
    if (this.panelShareButton && document.activeElement === this.panelShareButton) this.panelShareButton.click();
    else this.panelClose?.();
  }
  closeReadingPanel() { this.panelClose?.(); }

  bookPanel(canvas: HTMLCanvasElement, close: () => void) {
    this.hideAchievement();
    this.lastBanner = null;
    this.lastCard = null;
    this.clearPresenceOfferState();
    this.panelClose = close;
    this.bannerEl.dataset.bookPanel = 'true';
    this.bannerEl.innerHTML = '';
    const image = document.createElement('img');
    image.src = canvas.toDataURL();
    image.alt = t('panel.reading');
    this.bannerEl.append(image);
    const controls = document.createElement('div');
    controls.className = 'panel-toolbar';
    const hint = document.createElement('p');
    hint.className = 'dismiss';
    hint.textContent = t(forDevice('banner.continue', activeDevice()));
    const button = document.createElement('button');
    this.panelShareButton = button;
    button.type = 'button'; button.disabled = true; button.textContent = t('photos.share');
    controls.append(hint, button);
    this.bannerEl.append(controls);
    this.bannerEl.classList.add('show');
    this.bannerOpen = true;
    const isCurrent = () => this.panelShareButton === button;
    // Keep press/release out of the global input state. A click anywhere else dismisses only this reader.
    for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']) {
      this.bannerEl.addEventListener(ev, stopPanelEvent);
    }
    this.bannerEl.onclick = e => { e.stopPropagation(); if (!button.contains(e.target as Node)) close(); };
    button.onclick = e => e.stopPropagation();
    image.decode().then(() => makePanelCard(image, canvas.width, canvas.height)).then(file => {
      if (!isCurrent()) return;
      button.disabled = false;
      button.onclick = async e => {
        e.stopPropagation(); if (button.disabled) return;
        button.disabled = true;
        try { await sharePanelFile(file); }
        finally { if (isCurrent()) button.disabled = false; }
      };
    }).catch(() => { if (isCurrent()) { button.textContent = t('panel.shareError'); } });
  }

  presenceCard(nameKey: MessageKey, lineKeys: readonly CardLine[], params?: CardParams, kicker?: MessageKey, onRead?: () => void, low = false, deity = false) {
    this.openCard({ nameKey, lineKeys, params, kicker, onRead, low, deity });
  }

  /**
   * The Elder's listening card (issue #470): one message of its reading, revealed letter by letter. Its two buttons are
   * "Stop listening" (always enabled, data-act `elder-stop`) and "Continue listening" (data-act `elder-continue`, disabled
   * until ELDER_CONTINUE_MS after the message starts). The timer runs on game time (`tickListen`). `text` gives the message
   * in the player's language, and a language change redraws it.
   */
  presenceListen(nameKey: MessageKey, text: () => string) {
    this.listenMs = 0;
    this.listenShown = 0;
    this.listenReadyNow = false;
    this.openCard({ nameKey, lineKeys: [], listen: { text } });
  }

  /** The listening card is on screen (its buttons, not the card, answer the player). */
  get deityCardOpen(): boolean { return this.bannerOpen && this.lastCard?.deity === true; }

  get listenOpen(): boolean { return this.bannerOpen && this.lastCard?.listen !== undefined; }

  /** "Continue listening" is enabled on the card on screen. */
  get listenReady(): boolean { return this.listenOpen && this.listenReadyNow; }

  /** One card of the presence type on screen: it replaces the one before, and it is the card a redraw shows. */
  private openCard(card: CardSpec) {
    this.hideAchievement();
    this.lastBanner = null;
    this.lastCard = card;
    this.clearPresenceOfferState();
    if (card.low) this.bannerEl.dataset.low = 'true';
    if (card.deity) {
      this.bannerEl.dataset.deity = 'true';
      this.bannerEl.setAttribute('role','dialog');
      this.bannerEl.setAttribute('aria-modal','true');
      this.bannerEl.setAttribute('aria-label',t(card.nameKey));
    }
    this.renderCard(card);
    this.bannerEl.classList.remove('show');
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('show');
    this.bannerOpen = true;
  }

  /** The listening card's clock (issue #470), called by the game each frame of the prompt context: the card is up and the game is
   *  not paused, whether or not the pointer is locked. The reveal grows one letter per ELDER_LETTER_MS, and "Continue listening"
   *  is enabled at ELDER_CONTINUE_MS. Only the text and the button change in place, never the whole card: a redraw under the
   *  pointer would lose its click. */
  tickListen(dt: number) {
    if (!this.listenOpen) return;
    this.listenMs += dt * 1000;
    const shown = elderRevealed(this.listenMs, this.listenFull.length);
    const ready = elderCanContinue(this.listenMs);
    if (shown === this.listenShown && ready === this.listenReadyNow) return;
    this.listenShown = shown;
    this.listenReadyNow = ready;
    const line = this.bannerEl.querySelector<HTMLElement>('#listen-line');
    if (line) line.textContent = this.listenFull.slice(0, shown);
    const next = this.bannerEl.querySelector<HTMLButtonElement>('#listen-continue');
    if (next) next.disabled = !ready;
  }

  /** The listening card's text and its two buttons, for a redraw (the reveal so far is kept). */
  private listenMarkup(): string {
    return `<span class="listen-line" id="listen-line">${esc(this.listenFull.slice(0, this.listenShown))}</span>` +
      `<div class="offer-actions"><button type="button" class="offer-decline" data-act="elder-stop">${th('presence.listen.stop')}</button>` +
      `<button type="button" class="offer-accept" id="listen-continue" data-act="elder-continue"${this.listenReadyNow ? '' : ' disabled'}>` +
      `${th('presence.listen.continue')}</button></div>`;
  }

  private renderCard(c: CardSpec) {
    const params: Params = {};
    for (const [k, v] of Object.entries(c.params ?? {})) params[k] = typeof v === 'function' ? v() : v;
    this.bannerEl.style.setProperty('--c', palCss('bone.paper'));
    this.bannerEl.style.setProperty('--gold', palCss('light.gold'));
    if (c.listen) {
      this.bannerEl.dataset.listen = 'true';
      this.listenFull = c.listen.text();
    } else delete this.bannerEl.dataset.listen;
    const body = c.listen
      ? this.listenMarkup()
      : c.lineKeys.map(k => `<span>${typeof k === 'function' ? esc(k()) : th(k, params)}</span>`).join('') +
        (c.deity ? `<button type="button" class="dismiss deity-continue" data-act="deity-continue">${th(forDevice('banner.continue', activeDevice()))}</button>` : `<p class="dismiss">${th(forDevice('banner.continue', activeDevice()))}</p>`);
    this.bannerEl.innerHTML =
      `<div class="ribbon slate"><div>${c.kicker ? `<em class="kicker">${th(c.kicker)}</em>` : ''}<b>${th(c.nameKey)}</b>` +
      body + '</div></div>';
  }

  /** The consent card of an offer. `questionKey` says what the presence gives back when it is not the plain question
   *  (the Trickster's trade, the Echo's key or bomb); the card always names the exact part offered. */
  /** The consent card of a presence: `carried` is the part it asks for, or undefined for a gift it asks for nothing (`gift`). */
  presenceOfferCard(nameKey: MessageKey, carried: Carried | readonly Carried[] | undefined, questionKey?: MessageKey, gift = false, request?: PresenceRequestText, answers?: OfferAnswers, params?: Params) {
    this.hideAchievement();
    this.lastBanner = null;
    this.lastCard = null;
    this.lastPresenceOffer = { nameKey, carried, questionKey, gift, request, answers, params };
    this.bannerEl.dataset.offer = 'true';
    this.bannerEl.setAttribute('role', 'dialog');
    this.bannerEl.setAttribute('aria-modal', 'true');
    this.bannerEl.setAttribute('aria-labelledby', 'presence-offer-title');
    this.bannerEl.setAttribute('aria-describedby', 'presence-offer-question');
    this.bannerEl.style.setProperty('--c', palCss('bone.paper'));
    this.renderPresenceOffer();
    this.bannerEl.classList.remove('show');
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('show');
    this.bannerOpen = true;
  }

  private renderPresenceOffer() {
    const offer = this.lastPresenceOffer;
    if (!offer) return;
    const carried = offer.carried;
    const nameOf = (c: Carried) => typeof c === 'number' ? materialName(c) : isFlask(c) ? flaskName(c) : partText(c).name;
    // a multi-part agreement names every object in one sentence (AGREEMENTS.md; owner, #228, D11)
    const item = carried === undefined
      ? ''
      : Array.isArray(carried)
        ? offerList((carried as readonly Carried[]).map(nameOf))
        : nameOf(carried as Carried);
    this.bannerEl.innerHTML =
      `<div class="ribbon slate"><div><b id="presence-offer-title">${th(offer.nameKey)}</b>` +
      `<span class="offer-question" id="presence-offer-question">${th(offer.questionKey ?? 'presence.offer.question', { item, presence: t(offer.nameKey), ...offer.params })}</span>` +
      (offer.request ? `<span class="offer-request">${th(offer.request.ask)}<small>${th(offer.request.alt)}</small></span>` : '') +
      `<div class="offer-actions"><button type="button" class="offer-accept" data-act="presence-offer-accept">${th(offer.answers?.accept ?? (offer.gift ? 'presence.offer.take' : 'presence.offer.accept'))}</button>` +
      `<button type="button" class="offer-decline" data-act="presence-offer-decline">${th(offer.answers?.decline ?? (offer.gift ? 'presence.offer.leave' : 'presence.offer.decline'))}</button></div>` +
      `<small class="offer-controls"></small></div></div>`;
    this.renderPresenceOfferControls();
    this.bannerEl.querySelector<HTMLButtonElement>('.offer-accept')?.focus({ preventScroll: true });
  }

  private renderPresenceOfferControls() {
    const el = this.bannerEl.querySelector<HTMLElement>('.offer-controls');
    if (!el) return;
    const base = this.lastPresenceChoice ? 'presence.choice.controls' : this.lastPresenceOffer?.answers?.controls ?? (this.lastPresenceOffer?.gift ? 'presence.offer.take.controls' : 'presence.offer.controls');
    el.textContent = t(forDevice(base, activeDevice()), controlParams(activeDevice()));
  }

  closePresenceOffer() {
    this.clearPresenceOfferState();
    this.bannerOpen = false;
    this.bannerEl.classList.remove('show');
  }

  /** The choice card (see `lastPresenceChoice`): the presence asks, and the player picks one of its answers or declines. */
  presenceChoiceCard(nameKey: MessageKey, questionKey: MessageKey, options: readonly CardLine[], request?: PresenceRequestText, list = false) {
    this.hideAchievement();
    this.lastBanner = null;
    this.lastCard = null;
    this.clearPresenceOfferState();
    this.lastPresenceChoice = { nameKey, questionKey, options, selected: 0, request, list };
    this.bannerEl.dataset.offer = 'true';
    this.bannerEl.setAttribute('role', 'dialog');
    this.bannerEl.setAttribute('aria-modal', 'true');
    this.bannerEl.setAttribute('aria-labelledby', 'presence-offer-title');
    this.bannerEl.setAttribute('aria-describedby', 'presence-offer-question');
    this.bannerEl.style.setProperty('--c', palCss('bone.paper'));
    this.renderPresenceChoice();
    this.bannerEl.classList.remove('show');
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('show');
    this.bannerOpen = true;
  }

  /** Moves the selected answer by one (navigate); wraps at the ends. */
  moveChoice(dx: number) {
    const c = this.lastPresenceChoice;
    if (!c || dx === 0) return;
    c.selected = (c.selected + Math.sign(dx) + c.options.length) % c.options.length;
    this.renderPresenceChoice(true);
  }

  private renderPresenceChoice(keepScroll = false) {
    const c = this.lastPresenceChoice;
    if (!c) return;
    // an answer is a message key, or a function that gives its text on each redraw (a practice's name, read in the language on screen)
    const label = (line: CardLine) => typeof line === 'function' ? esc(line()) : th(line);
    const answers = c.options.map((line, i) =>
      `<button type="button" class="${i === c.selected ? 'on' : ''}" aria-pressed="${i === c.selected}" data-act="presence-choice-${i}">${label(line)}</button>`).join('');
    const scrolled = keepScroll ? this.bannerEl.querySelector<HTMLElement>('.offer-actions.choices.list')?.scrollTop ?? 0 : 0;
    this.bannerEl.innerHTML =
      `<div class="ribbon slate"><div><b id="presence-offer-title">${th(c.nameKey)}</b>` +
      `<span class="offer-question" id="presence-offer-question">${th(c.questionKey)}</span>` +
      (c.request ? `<span class="offer-request">${th(c.request.ask)}<small>${th(c.request.alt)}</small></span>` : '') +
      `<div class="offer-actions choices${c.list ? ' list' : ''}">${answers}` +
      `<button type="button" class="offer-decline" data-act="presence-offer-decline">${th('presence.choice.decline')}</button></div>` +
      `<small class="offer-controls"></small></div></div>`;
    this.renderPresenceOfferControls();
    const on = this.bannerEl.querySelector<HTMLButtonElement>('.offer-actions button.on');
    on?.focus({ preventScroll: true });
    // a long list keeps its place, and the selected answer is brought into view when the arrows move past its edge
    const box = this.bannerEl.querySelector<HTMLElement>('.offer-actions.choices.list');
    if (box && on) {
      box.scrollTop = scrolled;
      if (on.offsetTop < box.scrollTop) box.scrollTop = on.offsetTop;
      else if (on.offsetTop + on.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = on.offsetTop + on.offsetHeight - box.clientHeight;
    }
  }

  private clearPresenceOfferState() {
    this.cancelPracticeTimer();
    this.lastPresenceOffer = null;
    this.lastPresenceChoice = null;
    delete this.bannerEl.dataset.offer;
    delete this.bannerEl.dataset.practice;
    if (this.panelClose) {
      this.panelClose = null; this.panelShareButton = null;
      this.bannerEl.onclick = null;
      for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']) {
        this.bannerEl.removeEventListener(ev, stopPanelEvent);
      }
    }
    delete this.bannerEl.dataset.bookPanel;
    delete this.bannerEl.dataset.listen;
    delete this.bannerEl.dataset.low;
    delete this.bannerEl.dataset.deity;
    this.bannerEl.removeAttribute('role');
    this.bannerEl.removeAttribute('aria-modal');
    this.bannerEl.removeAttribute('aria-label');
    this.bannerEl.removeAttribute('aria-labelledby');
    this.bannerEl.removeAttribute('aria-describedby');
  }

  itemBanner(def: ItemDef, changes: { stat: StatName; from: number; to: number }[], synergies: SynergyDef[], game?: Game) {
    this.hideAchievement();
    this.lastBanner = [def, changes, synergies, game];
    this.lastCard = null;
    this.clearPresenceOfferState();
    this.renderBanner(def, changes, synergies, game);
    this.bannerEl.dataset.practice = 'true';
    this.bannerEl.classList.remove('show');
    void this.bannerEl.offsetWidth; // restart the entrance animation
    this.bannerEl.classList.add('show');
    this.bannerOpen = true;
    // A held pointer cannot close the card underneath the player's ongoing press.
    const count = this.bannerEl.textContent?.length ?? 0;
    this.practiceTimer = setTimeout(() => {
      this.practiceTimer = null;
      if (this.practiceOpen && !this.press) this.confirmBanner();
    }, practiceBannerMillis(count));
  }

  private cancelPracticeTimer() {
    if (this.practiceTimer !== null) clearTimeout(this.practiceTimer);
    this.practiceTimer = null;
  }

  private renderBanner(def: ItemDef, changes: { stat: StatName; from: number; to: number }[], synergies: SynergyDef[], game?: Game) {
    this.bannerEl.style.setProperty('--c', hex(def.color));
    this.bannerEl.innerHTML = practiceBannerHtml(def, itemText(def), changes, synergies, activeDevice(), game ? this.copyGains(game, def).slice(-1) : []);
  }

  /** The practice card (the item banner) is on screen: its text scrolls, and a tap's release closes it (#375). */
  get practiceOpen() { return this.bannerOpen && this.lastBanner !== null; }

  /** Scrolls the practice card's text by `dy` pixels: the keyboard, the pad stick, a wheel the card does not get. */
  scrollPractice(dy: number) {
    if (dy !== 0 && this.practiceOpen) this.cancelPracticeTimer();
    this.bannerEl.querySelector<HTMLElement>('.ribbon')?.scrollBy({ top: dy });
  }

  /** A press on an option of the presence offer or the presence choice: the primary button only (#523). */
  private optionDown(e: PointerEvent) {
    const el = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('[data-act]');
    const option = e.button === 0 && this.bannerEl.dataset.offer === 'true' && el && this.bannerEl.contains(el) ? el.dataset.act! : null;
    this.optionPress.down(option, { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' });
  }

  private practicePress(e: PointerEvent) {
    if (!this.practiceOpen) return;
    this.cancelPracticeTimer();
    this.press = { id: e.pointerId, onCard: this.bannerEl.contains(e.target as Node), travel: new PressTravel(e.clientX, e.clientY) };
  }

  private practiceMove(e: PointerEvent) {
    const p = this.press;
    if (!p || p.id !== e.pointerId) return;
    // a locked pointer keeps its position: the movement (netted, so a click's jitter is not a drag) tells how far it went
    p.travel.move(e.clientX, e.clientY, e.movementX, e.movementY);
  }

  private practiceRelease(e: PointerEvent) {
    const p = this.press;
    this.press = null;
    if (!p || p.id !== e.pointerId || !this.practiceOpen) return;
    const target = e.target as Element | null;
    const endedOnCard = this.bannerEl.contains(target as Node);
    const endedOnClose = endedOnCard && !!target?.closest?.('.dismiss');
    if (!practiceReleaseCloses({ startedOnCard: p.onCard, endedOnCard, endedOnClose, travel: p.travel.travel })) return;
    this.confirmBanner();
    this.practiceClosedByPress = true;
  }

  /**
   * Whether a press's release closed the practice card since the last call (#552). The game consumes that press's
   * actions (cast, place, the touch tap that came with it) so the click that dismissed the card does nothing else.
   */
  takePracticeClosedByPress(): boolean {
    const closed = this.practiceClosedByPress;
    this.practiceClosedByPress = false;
    return closed;
  }

  /** Information banners stay until the player clicks (owner rule). */
  dismissBanner() {
    this.lastCard = null;
    this.clearPresenceOfferState();
    this.hideAchievement();
    this.bannerOpen = false;
    this.bannerEl.classList.remove('show');
  }

  /**
   * The player confirmed the window on screen: it closes, and the Presence card's `onRead` runs once (the achievement
   * notice takes no confirmation: it leaves by its timer). Any other close (a restart, another window) is `dismissBanner`,
   * which runs no `onRead`.
   */
  confirmBanner() {
    const read = this.lastCard?.onRead;
    this.dismissBanner();
    read?.();
  }

  /** Whether an achievement notice is on screen (the game shows the next one only when none is). */
  get achievementOpen() { return this.lastAchievement !== null; }

  /**
   * The achievement notice (sotano-popups §2, "Achievement notice"): a slate medal strip in the top-right corner with its
   * kicker, the achievement's name, what it does, and the mastery count. It is not blocking and takes no input: it leaves
   * by itself after `ms` (5 s, or 7 s for a long text), and then `onDone` runs once. A window that arrives first cuts it
   * off: `onDone` does not run, and the notice stays queued. One at a time.
   */
  achievementNotice(keys: CardKeys, level: number, ms: number, onDone: () => void) {
    this.hideAchievement();
    this.lastAchievement = { keys, level };
    this.renderAchievement(this.lastAchievement);
    this.achievementEl.classList.remove('show');
    void this.achievementEl.offsetWidth;
    this.achievementEl.classList.add('show');
    this.achievementDone = onDone;
    this.achievementLeft = ms;
  }

  /** Counts the notice down on game time: a paused game (the menu, a window) holds it, and so does a background tab. */
  private tickAchievement(dt: number) {
    if (!this.lastAchievement) return;
    this.achievementLeft -= dt * 1000;
    if (this.achievementLeft > 0) return;
    const done = this.achievementDone;
    this.hideAchievement();
    done?.();
  }

  private renderAchievement(a: { keys: CardKeys; level: number }) {
    this.achievementEl.innerHTML =
      `<div class="slate ach"><i class="ach-medal" aria-hidden="true"></i><div class="ach-text">` +
      `<em class="ach-kicker">${th(a.keys.kicker)}</em><b class="ach-name">${th(a.keys.name)}</b>` +
      `<span class="ach-desc">${th(a.keys.desc)}</span><small class="ach-mastery">${th(a.keys.mastery, { level: a.level })}</small></div></div>`;
  }

  /**
   * Closes the achievement notice without its answer: a restart, a death or another window cuts it off. `onRead` does not
   * run, so the notice stays queued for the next calm moment.
   */
  private hideAchievement() {
    if (!this.lastAchievement) return;
    this.achievementDone = undefined;
    this.lastAchievement = null;
    this.achievementEl.classList.remove('show');
  }

  flash(color: number) {
    // the flash budget: a full-screen effect never retriggers within 333 ms
    const now = performance.now();
    if (now - this.lastFlash < FLASH_BUDGET_MS) return;
    this.lastFlash = now;
    this.flashEl.style.setProperty('--c', hex(color));
    this.flashEl.classList.remove('on');
    void this.flashEl.offsetWidth;
    this.flashEl.classList.add('on');
  }

  setBerserk(on: boolean) {
    this.berserkEl.classList.toggle('on', on);
    document.body.classList.toggle('berserk', on);
  }

  hurt(angle: number | null = null) {
    const el = angle === null ? this.hurtEl : this.hurtSideEl;
    if (angle !== null) {
      const at = hurtEdge(angle);
      el.style.setProperty('--hx', `${at.x.toFixed(1)}%`);
      el.style.setProperty('--hy', `${at.y.toFixed(1)}%`);
    }
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    this.shake(0.2);
  }

  /** Keeps the hold preview independent of the actual transition and the world's other fades. */
  restartHoldProgress(progress: number) {
    const opacity = progress > 0 ? String(progress) : '';
    if (this.restartHoldEl.style.opacity !== opacity) this.restartHoldEl.style.opacity = opacity;
  }

  /** R: the screen eases to black over `seconds` (one transition, within the flash budget). */
  fadeOut(seconds: number) {
    this.fadeEl.style.setProperty('--fade-t', `${seconds}s`);
    this.fadeEl.classList.add('on');
  }

  /** …and back, a little slower, once the new run is ready. After the light of the ending it comes back from the
   *  light, and the fade's own dark returns only once it is clear. */
  fadeIn() {
    this.fadeEl.style.setProperty('--fade-t', '0.6s');
    this.fadeEl.style.opacity = '';
    this.fadeEl.classList.remove('on');
    this.bannerEl.classList.remove('over-light');
    if (this.fadeEl.classList.contains('light')) setTimeout(() => this.lightLevel(0), 700);
  }

  /**
   * The Fade in its light tone (the ending of illumination, ILLUMINATION.md): the screen whitens to `k` (0 → 1) in the
   * light's core colour, each change easing in over `easeS` seconds, with no ensō. A card opened over it stays on top.
   * 0 gives the screen back to the Fade's dark tone.
   */
  lightLevel(k: number, easeS = 0) {
    if (k > 0) {
      this.fadeEl.classList.add('light');
      this.fadeEl.style.setProperty('--fade-bg', palCss('light.core'));
      this.fadeEl.style.setProperty('--fade-t', `${easeS}s`);
      this.fadeEl.style.opacity = String(Math.min(1, k));
      this.bannerEl.classList.add('over-light');
      return;
    }
    if (this.fadeEl.classList.contains('on')) return;
    this.fadeEl.classList.remove('light');
    this.fadeEl.style.opacity = '';
    this.fadeEl.style.setProperty('--fade-bg', palCss('ink.void'));
    this.bannerEl.classList.remove('over-light');
  }

  shake(seconds: number) {
    this.shakeT = Math.max(this.shakeT, seconds);
    this.rumble?.(Math.min(1, seconds * 2), Math.min(400, seconds * 1000));
  }
  shakeAmount() { return this.shakeT > 0 ? Math.min(0.25, this.shakeT * 0.6) : 0; }

  /** A short notice that fades: a message key, in the player's language. */
  showSpiritRefill(from: number) {
    this.spiritRefillFrom = from;
    this.spiritRefillAt = performance.now();
    this.spiritRefillLabel.hidden = false;
    this.spiritRefillLabel.textContent = t('hud.spiritRestored');
  }

  clearSpiritRefill() {
    this.spiritRefillAt = -Infinity;
    this.heartsRow.classList.remove('spirit-refill');
    this.spiritRefillLabel.hidden = true;
    this.spiritRefillLabel.textContent = '';
  }

  toast(key: MessageKey, params?: Params) { this.showToast(t(key, params), false, key === 'toast.skyEnter' ? 12000 : undefined); }

  polarityHint(params: Params, marked: boolean) {
    if (!marked) { this.toast('toast.polarityHint', params); return; }
    this.showToast(t('toast.polarityHint', { ...params, polarity: `<b class="mark">${params.polarity}</b>` }), true);
  }

  /** A notice followed by the drink hint: which key or button drinks the flask or meal ('potion.drinkHint'). */
  toastDrinkHint(key: MessageKey, params?: Params, flask?: Flask) {
    const lead = t(key, params);
    const hint = t('potion.drinkHint', { key: keyLabel('drink', activeDevice()) });
    const readout = flask && potionStatReadout(flask);
    if (readout) this.showToast([esc(lead), readout, esc(hint)].join(' · '), true);
    else this.showToast([lead, hint].join(' · '));
  }

  /** A notice raised by an item or synergy (`api.toast(id)`): one of its own `messages`. Inside an action
   *  that gathers notices (`practiceNotices.gather`), it is kept for that action's one toast instead of shown. */
  effectToast(owner: ItemDef | SynergyDef, id: string, params?: Params) {
    const text = effectMessage(owner, id, params);
    if (text === null) { console.warn(`[i18n] ${owner.id} has no message "${id}"`); return; }
    if (!practiceNotices.take(text)) this.showToast(text);
  }

  /** The one toast of an action: its message `key` (when there is one), then the practices' notices
   *  gathered around it (`practiceNotices.gather`). Shows nothing when there is neither. Future item
   *  triggers (keys, doors, pickups) use this path. */
  toastWithNotices(key: MessageKey | null, lines: readonly string[], params?: Params) {
    const text = noticeLine(key ? t(key, params) : null, lines);
    if (text !== null) this.showToast(text);
  }

  toastPotionDrink(f: Flask, lines: readonly string[]) {
    const readout = potionStatReadout(f);
    if (!readout) {
      this.toastWithNotices('potion.drunk', lines, {name: flaskName(f), effect: flaskEffect(f)});
      return;
    }
    const lead = esc(t('potion.drunk', {name: flaskName(f), effect: ''}).trim());
    this.showToast([lead + ' ' + readout, ...lines.map(esc)].join(' · '), true);
  }

  private showToast(text: string, html = false, durationMs?: number) {
    if (html) this.toastEl.innerHTML = text; else this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    this.toastTimer = performance.now() + (durationMs ?? Math.min(6000, Math.max(1500, 1200 + 50 * text.replace(/<[^>]*>/g, '').length)));
  }

  /** Gives the HUD the completion percentage to show (COMPLETION.md). Redraws the pause card; the death screen takes it when it shows. */
  setCompletion(c: Completion) {
    this.completionView = c;
    this.renderCompletion();
  }

  /** Redraws the block; a focused download button keeps its focus across the redraw (a first time changes only the count). */
  private renderCompletion() {
    const el = document.getElementById('completion');
    if (!el) return;
    const focused = document.activeElement instanceof HTMLElement && document.activeElement.classList.contains('book-download') && el.contains(document.activeElement);
    el.innerHTML = this.completionHtml();
    if (focused) el.querySelector<HTMLElement>('.book-download')?.focus();
  }

  /**
   * The completion block, one render function for the pause card and the death screen: the percentage, then each part with
   * its own percentage (COMPLETION.md §4). Empty until the game gives a completion.
   */
  private completionHtml(): string {
    const c = this.completionView;
    if (!c) return '';
    const rows = PARTS.map(p => `<li><span>${th(`completion.part.${p}`)}</span><span>${th('completion.share', { share: partPercent(c.parts[p]) })}</span></li>`).join('');
    return `<section class="completion"><h2>${th('completion.title', { percent: c.percent })}</h2><ul>${rows}</ul>${bookButtonHtml(c.percent)}</section>`;
  }

  private seedText = '';
  private seedListener = false;

  /** Shown on the pause card, the inventory and the death screen; clicking it copies a share link. */
  setSeed(label: string) {
    this.seedText = label;
    this.renderSeed();
    if (this.seedListener) return;
    this.seedListener = true;
    addEventListener('click', e => {
      const t = (e.target as HTMLElement | null)?.closest?.('.seed');
      if (!t) return;
      e.stopPropagation();
      // the link carries only the seed and generator version, never the language (?lang)
      const [code, v] = this.seedText.split(' · v');
      const url = `${location.origin}${location.pathname}?seed=${code.replace(' ', '-')}&v=${v}`;
      navigator.clipboard?.writeText(url).then(() => this.toast('seed.copied'), () => this.toast('seed.label', { seed: this.seedText }));
    }, true);
  }

  private renderSeed() {
    const el = document.getElementById('seed');
    if (el && this.seedText) el.textContent = t('seed.copy', { seed: this.seedText });
  }

  /** `tier`: the colour tier of the projection that held the player, when it was Yellow or Red. */
  showDeath(depth: number, items: readonly ItemDef[], source: string, tier?: Tier, dream?: { ask: DreamAsk; lived: EgoJournalSummary }) {
    this.dismissBanner();
    document.exitPointerLock?.();
    this.lastDeath = [depth, items, source, tier, dream];
    this.dreamAsk = dream?.ask ?? null;
    this.dreamDraft = '';
    this.renderDeath(depth, items, source, tier, dream);
    this.deathEl.classList.add('show');
  }

  private dreamAsk: DreamAsk | null = null;
  private dreamDraft = '';

  get dreamQuestion(): DreamAsk | null { return this.deathEl.classList.contains('show') ? this.dreamAsk : null; }
  get dreamText(): string { return this.dreamInput?.value ?? ''; }
  private get dreamInput() { return this.deathEl.querySelector<HTMLInputElement>('#dream-text'); }
  private get dreamButtons() { return [...this.deathEl.querySelectorAll<HTMLButtonElement>('.dream button')]; }

  focusDream() {
    (this.dreamInput ?? this.dreamButtons[0])?.focus({ preventScroll: true });
  }

  moveDream(d: number) {
    const all = this.dreamButtons, at = all.indexOf(document.activeElement as HTMLButtonElement);
    all[at < 0 ? 0 : (at + d + all.length) % all.length]?.focus();
  }

  pressDream() {
    const button = this.dreamButtons.find(b => b === document.activeElement);
    if (button) button.click(); else this.moveDream(0);
  }

  closeDream() {
    this.dreamAsk = null;
    if (this.lastDeath) this.renderDeath(...this.lastDeath);
    this.deathEl.scrollTop = 0;
    this.deathEl.querySelector<HTMLElement>('.go')?.focus({ preventScroll: true });
  }

  private dreamHtml(ask: DreamAsk): string {
    const [question, ...options] = dreamQuestion(locale(), ask.id);
    const skip = ask.choice ? '' : `<button type="button" class="skip" data-act="dream-skip">${th('dream.ask.skip')}</button>`;
    const answer = ask.choice || activeDevice() === 'gamepad'
      ? `<div class="options">${options.map((o, i) => `<button type="button" data-act="dream-pick-${i}">${esc(o)}</button>`).join('')}</div>${skip}`
      : `<input id="dream-text" type="text" maxlength="${DREAM_TEXT_MAX}" autocomplete="off" enterkeyhint="done" aria-labelledby="dream-question" placeholder="${th('dream.ask.hint')}" value="${esc(this.dreamDraft)}">` +
        `<div class="actions">${skip}<button type="button" class="answer" data-act="dream-answer">${th('dream.ask.answer')}</button></div>`;
    return `<section class="dream"><h2 id="dream-question">${esc(question)}</h2>${answer}<small>${th('dream.ask.private')}</small></section>`;
  }

  private renderDeath(depth: number, items: readonly ItemDef[], source: string, tier?: Tier, dream?: { ask: DreamAsk; lived: EgoJournalSummary }) {
    const lived = dream?.lived;
    const head = `<div class="card slate"><h1>${th('death.title')}</h1><p>${esc(deathCause(source, depth, tier))}</p>` +
      (lived ? `<p class="lived">${th('journal.line', { time: Math.round(lived.durationSeconds / 60), floor: depth, rooms: lived.roomsCleared, allies: lived.allied })}</p>` : '');
    if (this.dreamAsk) {
      this.deathEl.dataset.menu = 'true';
      this.deathEl.innerHTML = `${head}${this.dreamHtml(this.dreamAsk)}</div>`;
      return;
    }
    delete this.deathEl.dataset.menu;
    this.deathEl.innerHTML = head +
      `<div class="icons">${items.map(i => `<img src="${iconDataUrl(i, 3)}" title="${esc(itemText(i).name)}" alt="">`).join('')}</div>` +
      `${this.completionHtml()}<p class="seed">${th('seed.label', { seed: this.seedText })}</p><button type="button" class="go" data-act="restart">${th(forDevice('death.restart', activeDevice()))}</button></div>`;
  }

  hideDeath() { this.deathEl.classList.remove('show'); }

  // ───────────────────────── inventory window ─────────────────────────

  /** Opens the screen on a tab (or switches tabs when it is open). Opening pauses the world. */
  openScreen(g: Game, tab: ScreenTab) {
    this.game = g;
    if (tab !== 'menu') this.menu.home();
    if (tab === 'map') {
      if (!this.mapShown) { this.mapZoom = 1; this.mapFocusRoom = null; }
      g.starMapSeen = true;
    }
    if (!this.screenOpen) {
      this.screenOpen = true;
      if (g.input.device === 'keyboard') g.input.unlockFor(); else g.input.release();
      this.selected = null;
    }
    if (tab !== 'photos') this.photoBig = false;
    this.screenTab = tab;
    this.renderScreen(g);
    if (isRecipeTab(this.screenTab) && activeDevice() === 'keyboard')
      this.bookEl.querySelector<HTMLButtonElement>('.card > header > .close')?.focus({ preventScroll: true });
  }

  /** Closes the screen and returns to play; on the keyboard the mouse is captured again. */
  closeScreen(g: Game) {
    if (!this.screenOpen) return;
    const detail = this.openRecipeDetail();
    if (detail) { detail.close(); return; }
    this.screenOpen = false;
    this.photoBig = false;
    this.showTab('menu');
    if (g.input.device === 'keyboard') { g.input.release(); g.input.lock(); }
    else g.input.resume();
  }

  /** Tab, Y and the touch tab button: the same screen, two tabs (docs/architecture/input/README.md). */
  screenKey(g: Game, by: Device) {
    const touchTab = by === 'touch';
    if (this.screenOpen && (touchTab || this.screenTab === 'items')) this.closeScreen(g);
    else this.openScreen(g, touchTab ? 'menu' : 'items');
  }

  /** M, View and the map tab (D15): the screen on the star map, or closed when the map is what it shows. */
  mapKey(g: Game) {
    if (mapKeyOutcome(this.screenOpen, this.screenTab) === 'close') this.closeScreen(g);
    else this.openScreen(g, 'map');
  }

  /** J and D-pad Down open the first available recipe book, or close the one on screen. */
  recipesKey(g: Game) {
    const target = recipeKeyTarget(g.recipeAccess, this.screenOpen, this.screenTab);
    if (target === 'close') this.closeScreen(g);
    else if (target) this.openScreen(g, target);
  }

  /** Arrows and the d-pad switch books only when both are available. */
  switchRecipeBook(g: Game, dx: number) {
    if (this.openRecipeDetail()) return;
    const next = neighboringRecipeTab(g.recipeAccess, this.screenTab, dx);
    if (next) g.act('tab-' + next);
  }

  private openRecipeDetail(): HTMLDialogElement | null {
    return isRecipeTab(this.screenTab) ? this.bookEl.querySelector<HTMLDialogElement>('.recipe-detail[open]') : null;
  }

  scrollRecipes(dy: number) {
    (this.openRecipeDetail() ?? this.overlay).scrollBy({ top: dy * 120 });
  }

  private syncRecipesTab(g: Game) {
    const access = g.recipeAccess;
    if (this.screenOpen && isRecipeTab(this.screenTab) && !access[this.screenTab]) this.renderScreen(g);
    for (const button of this.recipeTabs) {
      const tab = button.dataset.tab as RecipeTab;
      button.hidden = !access[tab];
      const read = g.saveRecord.openedRecipeBooks?.includes(tab) ||
        (g.sessionOnlyRecipeVisits && this.previewRecipeRead[tab]);
      button.classList.toggle('new', access[tab] && !read);
    }
  }

  private renderScreen(g: Game) {
    const access = g.recipeAccess;
    if (isRecipeTab(this.screenTab) && !access[this.screenTab]) this.screenTab = 'menu';
    if (this.screenTab === 'photos' && !this.photoCache.photos.length) { this.screenTab = 'menu'; this.photoBig = false; }
    this.photosEl.classList.toggle('viewer', this.screenTab === 'photos' && this.photoBig);
    if (this.screenTab === 'photos') {
      if (!this.photoSel) this.photoSel = movePhotoSelection(this.photoCache, null, 0, 0);
      this.photosEl.innerHTML = photosTabHtml(this.photoCache, this.photoSel, this.photoBig, activeDevice());
      if (this.photoBig) this.paintView();
    }
    this.showTab(this.screenTab);
    if (this.screenTab === 'items') this.renderInventory(g);
    if (this.screenTab === 'map') this.mapEl.innerHTML = starMapHtml(g.starMap(this.mapZoom >= MAP_PICKUP_ZOOM), activeDevice(), this.mapZoom, this.mapFocusRoom);
    if (isRecipeTab(this.screenTab)) {
      const plant = this.screenTab === 'nourishment';
      this.bookEl.innerHTML = recipeBookHtml(recipeBook(plant ? 'plant-mineral' : 'beings'), {
        flask: id => iconDataUrl({ id: `flask.${id}`, icon: flaskIcon(id) }, 3),
        material: m => this.slotUrl(m),
        part: (kind, source) => {
          const part = PART_BY_ID.get(`${source}.${kind}`) ?? PROJECTION_PARTS.find(p => p.kind === kind)!;
          return iconDataUrl(part.familyItem ?? part, 3);
        },
        familyPart: (kind, family) => iconDataUrl(familyPart(family, kind), 3),
        portrait: recipePortrait,
        container: () => hudIconUrl(HEART_HUD.red),
      }, activeDevice(), { discoveries: plant ? undefined : g.recipeDiscoveries, nourishmentIcon: plant ? iconDataUrl(artOfNourishment, 3) : undefined, both: access.recipes && access.nourishment });
      const bookTab = this.screenTab;
      bindRecipeSearch(this.bookEl, this.recipeSearch[bookTab], query => { this.recipeSearch[bookTab] = query; });
      bindRecipeDetails(this.bookEl);
      if (this.screenOpen) {
        if (!g.sessionOnlyRecipeVisits) g.openedRecipeBook(bookTab);
        else this.previewRecipeRead[bookTab] = true;
        this.syncRecipesTab(g);
      }
    }
  }

  /** The active carried item changed (the game calls this): an open screen redraws its outline. */
  carriedChanged() {
    if (this.screenOpen && this.game) this.renderScreen(this.game);
  }

  /** The carried item the inventory has highlighted, as its hand slot; -1 when a practice is highlighted. */
  selectedCarried(): number {
    const m = /^hand:(\d+)$/.exec(this.selected ?? '');
    return m ? Number(m[1]) : -1;
  }

  private showTab(tab: ScreenTab) {
    if (tab === this.shownTab) return;
    this.shownTab = tab;
    this.overlay.dataset.tab = tab;
    this.overlay.scrollTop = 0;
    for (const b of this.overlay.querySelectorAll<HTMLElement>('.tabs button')) {
      b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    }
  }

  moveSelection(dx: number, dy: number) {
    const g = this.game;
    if (!g) return;
    const root = this.tollOpen ? this.tollEl : this.invEl;
    const tiles = [...root.querySelectorAll<HTMLElement>('.tile, .hand-row .slot, summary[data-id]')];
    if (!tiles.length) return;
    const cols = Math.max(1, tiles.filter(b => b.offsetTop === tiles[0].offsetTop).length);
    const at = Math.max(0, tiles.findIndex(b => b.dataset.id === this.selected));
    const next = Math.min(tiles.length - 1, Math.max(0, at + dx + dy * cols));
    this.selected = tiles[next].dataset.id!;
    if (this.tollOpen) this.moveCursor(this.selected);
    else if (tiles[next].matches('summary')) { tiles[next].focus(); return; }
    else this.renderInventory(g);
    root.querySelector<HTMLElement>('.tile.sel, .tile.cur, .slot.sel')?.scrollIntoView({ block: 'nearest' });
  }

  openToll(g: Game, k: number) {
    this.game = g;
    this.tollOpen = true;
    this.tollFloor = k;
    this.tollPicked.clear();
    this.tollEl.classList.add('show');
    g.input.modal = true;
    g.input.unlockFor();
    this.selected = this.tollIds(g)[0];
    this.tollShown = this.selected;
    this.tollEl.replaceChildren(); // a window opened anew starts at the top, not where the last one was left
    this.renderToll(g);
    this.moveCursor(this.selected);
  }

  closeToll(g: Game, resume = true) {
    this.tollOpen = false;
    this.tollEl.classList.remove('show');
    for (const bar of this.tollBars) bar.dispose();
    this.tollBars = [];
    if (resume) this.resumeAfterToll(g);
  }

  private resumeAfterToll(g: Game) {
    g.input.modal = false;
    if (g.input.device === 'keyboard') { g.input.release(); g.input.lock(); }
    else g.input.resume();
  }

  confirmToll(g: Game) {
    if (this.selected) this.tollAct(g, this.selected);
  }

  private tollIds(g: Game): string[] {
    const toll = tollOf(this.tollFloor);
    const p = g.player;
    const ids: string[] = [];
    // a promised piece (the Mender's Thread) is never offered to a toll (GIFTS.md, the promised trait)
    if (toll?.practices) ids.push(...practiceTollEntries(g.inventory.items, it => !isBoundToRun(it.def)).map(entry => entry.id));
    else if (toll) {
      ids.push(...handTollIds(p.hand));
      for (let i = 0; i < p.keys; i++) ids.push(`key:${i}`);
      for (let i = 0; i < p.bombs; i++) ids.push(`bomb:${i}`);
      ids.push(...heartTollIds(p.hp, p.layers));
    }
    return [...ids, 'pay', 'close'];
  }

  private tollAct(g: Game, id: string) {
    const toll = tollOf(this.tollFloor);
    if (!toll) return;
    if (id === 'close') { this.closeToll(g); return; }
    if (id === 'pay') {
      if (this.tollPicked.size !== toll.count) this.toast('toll.need', { n: toll.count });
      else if (g.payToll(this.tollFloor, [...this.tollPicked])) {
        this.closeToll(g, false);
        if (!g.presentTollLesson(() => this.resumeAfterToll(g))) this.resumeAfterToll(g);
        return;
      }
      else this.toast('toll.cannot');
      this.renderToll(g);
      return;
    }
    if (this.tollPicked.has(id)) this.tollPicked.delete(id);
    else if (this.tollPicked.size < toll.count) this.tollPicked.add(id);
    this.renderToll(g);
  }

  private renderToll(g: Game) {
    const toll = tollOf(this.tollFloor);
    if (!toll) return;
    const p = g.player;
    const ids = this.tollIds(g);
    const cur = this.selected && ids.includes(this.selected) ? this.selected : ids[0];
    const offering: string[] = [];
    const tile = (id: string, icon: string, label: string) => {
      const picked = this.tollPicked.has(id);
      const image = `<img src="${icon}" alt="">`;
      if (picked) offering.push(`<li>${image}<span>${esc(label)}</span></li>`);
      return `<button type="button" class="tile${picked ? ' on' : ''}${id === cur ? ' cur' : ''}" data-id="${id}" aria-pressed="${picked}">${image}<span class="lbl">${esc(label)}</span></button>`;
    };
    const section = (key: MessageKey, body: string) => (body ? `<h3>${th(key)}</h3>${body}` : '');
    // each heart is its own tile, with its current fill; the cost preview states the full red-heart charge
    const hearts = heartTollIds(p.hp, p.layers).map(id => {
      const [kind, at] = id.split(':'), i = Number(at);
      if (kind === 'heart') return tile(id, hudIconUrl(HUD_ICONS.heart), tollHeartLabel(t('toll.heart'), heartQuarters(p.hp, i)));
      const layer = p.layers[i];
      return tile(id, hudIconUrl(HEART_HUD[layer.kind]), tollHeartLabel(t(`toll.layer.${layer.kind}`), heartQuarters(layer.hp, 0)));
    }).join('');
    const keys = Array.from({ length: p.keys }, (_, i) => tile(`key:${i}`, hudIconUrl(HUD_ICONS.key), t('toll.key'))).join('');
    const bombs = Array.from({ length: p.bombs }, (_, i) => tile(`bomb:${i}`, hudIconUrl(this.lastPolarity === 'positive' ? HUD_ICONS.seedLove : HUD_ICONS.seed), t('toll.bomb'))).join('');
    const hands = p.hand.map((m, i) => (typeof m === 'number'
      ? tile(`hand:${i}`, this.slotUrl(m), materialName(m))
      : isFlask(m)
        ? tile(`hand:${i}`, iconDataUrl(carriedDef(m), 3), flaskName(m))
        : tile(`hand:${i}`, iconDataUrl(m.familyItem ?? m, 3), partText(m).name))).join('');
    const items = practiceTollEntries(g.inventory.items, it => !isBoundToRun(it.def)).map(({ id, item, ordinal, total }) => {
      const name = itemText(item.def).name;
      return tile(id, iconDataUrl(item.def, 3), total > 1 ? `${name} (${ordinal}/${total})` : name);
    }).join('');
    const body = toll.practices
      ? section('toll.sec.item', items)
      : section('toll.sec.hand', hands) + section('toll.sec.key', keys) + section('toll.sec.bomb', bombs) + section('toll.sec.heart', hearts);
    const heartsGiven = splitHeartPicks(this.tollPicked);
    const ready = this.tollPicked.size === toll.count && !!heartTollPlan(p.hp, p.layers, heartsGiven.base, heartsGiven.bonus);
    const tip = th('toll.hint', controlParams(activeDevice()));
    const hadFocus = this.tollEl.contains(document.activeElement);
    // the rebuild replaces the card, so its scroll (desktop) and the layout's (phone) are put back by hand (#600)
    const scrolled = rememberTollScroll(this.tollEl);
    this.tollEl.innerHTML =
      `<div class="card slate"><header><small>${esc(floorLabel(this.tollFloor))}</small><h2 id="toll-title">${th('toll.title')}</h2>` +
      `<p class="threshold">${th('toll.threshold')}</p></header>` +
      `<div class="offering-layout"><section><small>${th(toll.practices ? 'toll.leadPractices' : 'toll.lead', { n: toll.count })}</small>` +
      `<div class="grid">${body || `<p class="none">${th('toll.none')}</p>`}</div></section>` +
      `<section class="offering-summary" aria-live="polite"><h3>${th('toll.offering')}</h3>` +
      `<b class="count">${th('toll.chosen', { n: this.tollPicked.size, total: toll.count })}</b>` +
      (offering.length ? `<ul>${offering.join('')}</ul>` : '') +
      `</section></div>` +
      `<div class="toll-panel" aria-live="polite">${this.tollPanelHtml(g)}</div>` +
      `<div class="toll-bar list" aria-hidden="true"></div><div class="toll-bar text" aria-hidden="true"></div>` +
      `<div class="go-row"><button type="button" class="tile go${ready ? '' : ' off'}${cur === 'pay' ? ' cur' : ''}" aria-disabled="${!ready}" data-id="pay"><span class="lbl">${th('toll.go')}</span></button>` +
      `<button type="button" class="tile go${cur === 'close' ? ' cur' : ''}" data-id="close"><span class="lbl">${th('toll.stay')}</span></button></div><p class="hint">${tip}</p></div>`;
    restoreTollScroll(this.tollEl, scrolled);
    this.barToll();
    if (hadFocus && cur) this.moveCursor(cur);
    for (const b of this.tollEl.querySelectorAll<HTMLButtonElement>('.tile')) {
      b.addEventListener('pointermove', () => { if (b.dataset.id !== this.selected) this.moveCursor(b.dataset.id!); });
      b.addEventListener('click', () => { this.moveCursor(b.dataset.id!); this.tollAct(g, b.dataset.id!); });
    }
  }

  /** What the picks would cost, in words: the bonus hearts by type, the base hearts, and the health left. */
  private tollCost(g: Game): string {
    const p = g.player;
    const { base, bonus } = splitHeartPicks(this.tollPicked);
    if (!base.length && !bonus.length) return th(this.tollPicked.size ? 'toll.noHealthCost' : 'toll.costNone');
    const plan = heartTollPlan(p.hp, p.layers, base, bonus);
    if (!plan) return th('toll.cannot');
    const lines: string[] = [];
    if (bonus.length) {
      lines.push(th('toll.costBonus'));
    }
    if (bonus.length && !base.length) {
      lines.push(th('toll.costBonusNoBase'));
    }
    if (base.length) lines.push(th('toll.costBase'));
    if (base.length) lines.push(th('toll.costNow', {
      hpFrom: fmtNum(p.hp / HEART, 2), hpTo: fmtNum(plan.hp / HEART, 2),
    }));
    return lines.join('<br>');
  }

  private barToll() {
    for (const bar of this.tollBars) bar.dispose();
    const find = (selector: string) => this.tollEl.querySelector<HTMLElement>(selector)!;
    this.tollBars = [
      new ScrollBar(find('.offering-layout > section:first-child'), find('.toll-bar.list')),
      new ScrollBar(find('.toll-panel'), find('.toll-bar.text')),
    ];
  }

  private tollPanelHtml(g: Game): string {
    return tollOf(this.tollFloor)?.practices ? this.tollPracticeHtml(g) : `<p class="cost">${this.tollCost(g)}</p>`;
  }

  private tollPracticeHtml(g: Game): string {
    const params = controlParams(activeDevice());
    return practiceTollEntries(g.inventory.items, it => !isBoundToRun(it.def)).map(({ id, item }) => {
      const words = itemText(item.def);
      return `<div class="does${id === this.tollShown ? ' shown' : ''}" data-does="${id}"><b>${esc(words.name)}</b><p>${esc(fill(words.effect, params))}</p></div>`;
    }).join('');
  }

  private showTollPractice(id: string) {
    const panel = this.tollEl.querySelector<HTMLElement>('.toll-panel');
    const next = panel?.querySelector(`[data-does="${id}"]`);
    if (!panel || !next || id === this.tollShown) return;
    this.tollShown = id;
    panel.querySelector('.does.shown')?.classList.remove('shown');
    next.classList.add('shown');
    panel.scrollTop = 0;
    for (const bar of this.tollBars) bar.update();
  }

  private moveCursor(id: string) {
    this.selected = id;
    this.showTollPractice(id);
    this.tollEl.querySelector('.tile.cur')?.classList.remove('cur');
    const button = this.tollEl.querySelector<HTMLButtonElement>(`.tile[data-id="${id}"]`);
    button?.classList.add('cur');
    button?.focus({ preventScroll: true });
    if (button && matchMedia('(max-height: 540px) and (min-width: 561px)').matches) {
      const scroller = button.closest('.offering-summary')?.querySelector<HTMLElement>('ul') ??
        button.closest('#toll .offering-layout > section');
      if (scroller) {
        const item = button.getBoundingClientRect();
        const view = scroller.getBoundingClientRect();
        if (item.top < view.top) scroller.scrollTop -= view.top - item.top;
        else if (item.bottom > view.bottom) scroller.scrollTop += item.bottom - view.bottom;
      }
    } else button?.scrollIntoView({ block: 'nearest' });
  }

  private updateTollHint() {
    const hint = this.tollEl.querySelector<HTMLElement>('.card > .hint');
    if (hint) hint.innerHTML = th('toll.hint', controlParams(activeDevice()));
    const panel = this.tollEl.querySelector<HTMLElement>('.toll-panel');
    if (panel && this.game) { panel.innerHTML = this.tollPanelHtml(this.game); this.barToll(); }
  }

  private readonly inventoryPanels = new InventoryPanels();

  resetInventoryPanels(): void {
    this.inventoryPanels.reset();
  }

  /** Remember a first unlock even if the player loses it before opening the inventory. */
  noteChakraUnlocked(): void {
    this.inventoryPanels.observeChakras(true);
  }

  toggleInventorySection(): boolean {
    const summary = this.invEl.querySelector<HTMLElement>('summary:focus');
    return summary ? this.toggleInventoryDetails(summary) : false;
  }

  private toggleInventoryDetails(summary: HTMLElement): boolean {
    const section = summary.parentElement;
    if (!(section instanceof HTMLDetailsElement)) return false;
    const open = !section.open;
    if (summary.dataset.id === 'chakras') this.inventoryPanels.chakras = open;
    else if (summary.dataset.id === 'stats') this.inventoryPanels.stats = open;
    section.open = open;
    return true;
  }

  private renderInventory(g: Game) {
    const s = g.stats.all;
    const held = g.inventory.items.map(i => i.def);
    const counts = new Map<string, number>();
    for (const d of held) counts.set(d.id, (counts.get(d.id) ?? 0) + 1);
    const unique = [...new Map(held.map(d => [d.id, d])).values()];
    const hand = g.player.hand, chosen = g.player.activeIndex;
    const ids =[...hand.map((_, i) => `hand:${i}`), ...unique.map(d => d.id)];
    const selId = ids.find(id => id === this.selected);
    const sel = unique.find(d => d.id === selId);
    const handSel = selId?.startsWith('hand:') ? hand[Number(selId.slice(5))] : undefined;

    const tile = (id: string, c: number, icon: { id: string; icon: ItemDef['icon'] }, name: string, n: number) =>
      `<button class="tile${id === selId ? ' sel' : ''}" data-id="${id}" style="--c:${hex(c)}">` +
      `<img src="${iconDataUrl(icon, 3)}" alt=""><span class="lbl">${esc(name)}</span>${n > 1 ? `<i>×${n}</i>` : ''}</button>`;
    const grid = unique.map(d => tile(d.id, d.color, d, itemText(d).name, counts.get(d.id) ?? 1)).join('');
    const handBlock = hand.length ? `<h3>${th('inv.hand')}</h3><div class="hand-row"></div>` : '';
    const top = chosen >= 0 ? hand[chosen] : undefined;
    const inHand = top && isFlask(top) ? this.inHandBlock(top) : '';

    const detail = sel ? this.itemDetail(g, sel)
      : handSel ? this.carriedDetail(handSel)
      : `<p class="none">${th(held.length || hand.length ? 'inv.selectPractice' : 'inv.empty')}</p>`;

    const active = new Set(g.inventory.synergiesActive.map(x => x.id));
    const discovered = g.discoveredChakras;
    this.inventoryPanels.observeChakras(discovered.size > 0 || CHAKRAS.some(c => active.has(chakraSynergyId(c))));
    const tree = this.chakraTree(g, active, discovered);
    const synRows = SYNERGIES.filter(sy => !CHAKRA_SYNERGIES.has(sy.id)).map(sy => {
      const met = sy.requires.filter(r => g.inventory.meets(r)).length;
      if (!active.has(sy.id) && met === 0) return '';
      const reqs = sy.requires.map(r => this.reqLabel(r, g)).join(' + ');
      const st = synergyText(sy);
      return active.has(sy.id)
        ? `<li class="on"><b>✦ ${esc(st.name)}</b><span>${esc(st.description)}</span><small>${reqs}</small></li>`
        : `<li class="off"><b>✧ ???</b><small>${reqs} (${met}/${sy.requires.length})</small></li>`;
    }).join('');

    // the Covenant (COVENANT.md): each piece held is a labelled tile with its gold seam and "promised"; nothing shows before
    // the first piece, so the set is never announced before it is begun
    const pieces = g.covenantPieces;
    const covenant = pieces.length
      ? `<h3>${th('covenant.title')} <small>${pieces.length}/${COVENANT_PIECES.length}</small></h3><ul class="covenant">` + pieces.map(p =>
        `<li class="piece"><b>${th(`covenant.piece.${p}` as MessageKey)}</b><span>${th(`covenant.from.${p}` as MessageKey)}</span><small>${th('covenant.promised')}</small></li>`).join('') + '</ul>'
      : '';

    const order = [...new Set([...STAT_ORDER, ...Object.keys(BASE_STATS) as StatName[]])];
    // From two held copies on, the selected practice's stats show their state with one copy fewer (#950). What a copy the
    // player does not hold yet would do is never shown.
    const copies = sel ? g.inventory.copyCount(sel.id) : 0;
    const previous = sel && copies > 1 ? g.inventory.statsWithCopies(sel.id, copies - 1) : null;
    const changes = (n: StatName) => Number(previous !== null && statDiffers(previous[n], s[n]));
    const shown = [...order].sort((a, b) => changes(b) - changes(a));
    const stats = shown.map(n => statLegendRow(n, s[n], previous?.[n])).join('');

    const bombIcon = this.lastPolarity === 'positive' ? HUD_ICONS.seedLove : HUD_ICONS.seed;
    const supplies = `<div class="supplies"><span><img src="${hudIconUrl(bombIcon)}" alt="${th('toll.bomb')}">${fmtNum(g.player.bombs)}</span>` +
      `<span><img src="${hudIconUrl(HUD_ICONS.key)}" alt="${th('toll.key')}">${fmtNum(g.player.keys)}</span></div>`;

    const burdens = g.canChooseBurden
      ? `<details><summary data-id="burdens">${th('inv.burden')}</summary><p>${th('inv.burdenCost')}</p>` +
        ITEMS.filter(i => i.harmful).map(i => {
          const label = itemText(i);
          return `<p><b>${esc(label.name)}</b> · ${esc(label.effect)} <button type="button" data-burden="${i.id}">${th('inv.acceptBurden')}</button></p>`;
        }).join('') + '</details>' : '';

    this.invEl.innerHTML =
      `<div class="card slate"><header><h2>${th('inv.title')}</h2><small>${th('inv.held', { n: held.length })} · <span class="seed">${th('inv.seed', { seed: this.seedText })}</span> · ${th(forDevice('inv.close', activeDevice()))}</small><button type="button" class="close" data-act="inventory" aria-label="${th('inv.closeLabel')}">✕</button></header>` +
      `<div class="cols"><section class="left">${inHand}${handBlock}<div class="grid">${grid || '<p class="none">—</p>'}</div>${detail}` +
      `<h3>${th('inv.synergies')}</h3><ul class="syns">${synRows || `<li class="none">${th('inv.noSynergies')}</li>`}</ul>${covenant}${burdens}</section>` +
      `<section class="right">${supplies}${tree}<details${this.inventoryPanels.stats ? ' open' : ''}><summary data-id="stats">${th('inv.state')}</summary>${order.some(changes) ? `<p>${th('inv.statsPrevious')} <button type="button" data-clear-practice>${th('inv.clearPractice')}</button></p>` : ''}<dl class="stat-grid">${stats}</dl></details></section></div></div>`;

    this.invEl.querySelector<HTMLButtonElement>('[data-clear-practice]')?.addEventListener('click', () => {
      this.selected = null;
      this.renderInventory(g);
    });
    for (const button of this.invEl.querySelectorAll<HTMLButtonElement>('[data-burden]')) {
      button.addEventListener('click', () => {
        if (!g.chooseBurden(button.dataset.burden!)) return;
        this.selected = button.dataset.burden!;
        this.renderInventory(g);
      });
    }
    for (const summary of this.invEl.querySelectorAll<HTMLElement>('details > summary')) {
      summary.addEventListener('click', event => {
        // The native toggle event is deferred and can be lost when closing or redrawing immediately.
        event.preventDefault();
        this.toggleInventoryDetails(summary);
      });
    }
    // the carried items are the HUD's own hand slots, chosen by a click or a tap
    this.invEl.querySelector('.hand-row')?.replaceChildren(...hand.map((c, i) => {
      const slot = this.handSlot(c, i === chosen);
      slot.dataset.id = `hand:${i}`;
      slot.classList.toggle('sel', selId === slot.dataset.id);
      return slot;
    }));
    for (const b of this.invEl.querySelectorAll<HTMLElement>('.tile, .hand-row .slot')) {
      // only a new tile redraws: redrawing replaces the tile under the pointer, and a redraw between press and release
      // would send the click to no tile (#356)
      b.addEventListener('mouseenter', () => { if (hoverRedraws(this.selected, b.dataset.id!)) { this.selected = b.dataset.id!; this.renderInventory(g); } });
      b.addEventListener('click', () => {
        this.selected = b.dataset.id!;
        if (this.selected.startsWith('hand:')) g.chooseCarried(this.selectedCarried());
        this.renderInventory(g);
      });
    }
  }

  private carriedDetail(c: Carried) {
    const header = `<div class="detail"><header class="d-head"><div><b class="d-name">${esc(this.carriedLabel(c))}</b></div></header>`;
    if (isFlask(c)) {
      const device = activeDevice();
      const hint = device === 'touch' ? th('inv.consumeHint.touch') : th('inv.consumeHint', { key: keyLabel('drink', device) });
      return header + `<section class="d-block">${this.flaskEffectBlock(c)}<p class="d-consume-hint"><small>${hint}</small></p></section></div>`;
    }
    const source = typeof c !== 'number' && c.familyItem ? `<p>${esc(partText(c).description)}</p>` : '';
    return header + `<section class="d-block">${source}<p>${th(forDevice('inv.choose', activeDevice()))}</p></section></div>`;
  }

  private carriedLabel(c: Carried): string {
    if (typeof c === 'number') return materialName(c);
    if (isFlask(c)) return flaskName(c);
    return partText(c).name;
  }

  /** A practice in the inventory: its teaching, what it does in the game and its stats (practice-card.ts, issue #202). */
  private itemDetail(g: Game, d: ItemDef) {
    const stacks = g.inventory.items.filter(i => i.def.id === d.id).map(i => i.stacks);
    const states = stopCounts(stacks.length).flatMap(copies => {
      const stats = g.inventory.statsWithCopies(d.id, copies);
      return stats ? [{ copies, stats }] : [];
    });
    return practiceDetailHtml(d, itemText(d), practiceTeaching(d), stacks, iconDataUrl, states, this.copyGains(g, d));
  }

  private copyGains(g: Game, d: ItemDef) {
    const words = itemText(d);
    return Array.from({ length: Math.max(0, g.inventory.copyCount(d.id) - 1) }, (_, i) =>
      copyGain(d, words, i + 2, g.inventory.statsWithCopies(d.id, i + 1), g.inventory.statsWithCopies(d.id, i + 2)));
  }

  private chakraTree(g: Game, active: ReadonlySet<string>, discovered: Game['discoveredChakras']) {
    const rows = [...CHAKRAS].reverse().map(c => {
      const look = CHAKRA_LOOK[c], open = active.has(chakraSynergyId(c));
      const have = Math.min(g.inventory.countTag(c), CHAKRA_THRESHOLD);
      const known = discovered.has(c);
      const status = open ? th('inv.chakraOpen') : th(known ? 'inv.chakraDiscovered' : 'inv.chakraCount', { n: have, need: CHAKRA_THRESHOLD });
      return `<li class="${open ? 'on' : known ? 'known' : 'off'}"><b><em class="path" style="--p:${palCss(look.base)}">${look.glyph} ${esc(chakraName(c))}</em></b>` +
        `${open ? `<span>${esc(chakraEffect(c))}</span>` : ''}<small>${status}</small></li>`;
    }).join('');
    return `<details${this.inventoryPanels.chakras ? ' open' : ''}><summary data-id="chakras">${th('inv.chakras')}</summary><ul class="syns chakras">${rows}</ul></details>`;
  }

  private reqLabel(r: Req, g: Game) {
    if (typeof r !== 'string') {
      const have = g.inventory.countTag(r.tag), need = r.count ?? 1;
      if (isChakra(r.tag)) return `<em class="path" style="--p:${palCss(CHAKRA_LOOK[r.tag].base)}">${CHAKRA_LOOK[r.tag].glyph} ${esc(chakraName(r.tag))} ${Math.min(have, need)}/${need}</em>`;
      const label = isPath(r.tag) ? `${PATH_GLYPH[r.tag as PathName]} ${pathName(r.tag)}` : r.tag;
      return `<em class="path" style="--p:${isPath(r.tag) ? pathColor(r.tag) : palCss('bone.dim')}">${esc(label)} ${Math.min(have, need)}/${need}</em>`;
    }
    const held = g.inventory.has(r);
    const def = g.inventory.items.find(i => i.def.id === r)?.def;
    return held && def ? esc(itemText(def).name) : '???';
  }
}

function stopPanelEvent(e: Event) { e.stopPropagation(); }
