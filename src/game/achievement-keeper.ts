// The Roots' achievements in one session (docs/design/built/progression/ACHIEVEMENTS.md §2-4, MASTERY.md §1,
// SAVE.md §3): the tracker over the save record, the notices queued for the calm moments, and the words each
// notice shows. Pure: no DOM, no WebGL, no game state. The game (game.ts) makes one keeper for the session, feeds
// it the events its bus emits, takes one notice at a time when the player is calm, and shows it in the corner notice (hud.ts).
//
// An unlock is written to the record and the store at once (through saveMeta), so a closed tab never loses it.
// Notices are queued in order and kept across runs: a page achievement is earned at a run's end, and its card waits
// for the next run's calm start. The sandbox and the lab never track (`live` is false): they unlock nothing and
// write nothing. A record from a newer build is read-only: nothing is tracked or written.

import { SUN_ARRIVAL_ACHIEVEMENT } from '../content/items/luciddream';
import { EGO_RESOLVED_ACHIEVEMENT } from './crown-welcome';
import { ACHIEVEMENT_CAP, ACHIEVEMENTS } from '../content/achievements';
import type { EchoKept } from '../content/presences/echo';
import { gainsAt, type GainLine } from '../content/tables/roots-mastery';
import type { MessageKey } from '../i18n';
import type { Params } from '../i18n';
import { qualityStars } from '../render/icons';
import { canUnlockPlatinum, isUnlocked, mastery, matches, track, type Payload } from './achievements';
import { bestiaryVariations, completion, type Completion, type VariationCount } from './completion';
import type { RecipeTab } from './recipe-navigation';
import { adoptMeta, emptyFirsts, loadMeta, resetMeta, saveMeta, type FirstKind, type LoadedMeta, type MetaStore } from './meta';
import type { RootsGate } from './roots-onboarding';

/** One achievement earned, waiting for its card. `level` is the mastery level once it counts (1 to 100). */
export interface AchievementNotice {
  readonly id: string;
  readonly level: number;
  /** The step lines the new level brings (REWARDS §7): empty at the cap, where no step is left. */
  readonly gains: readonly GainLine[];
}

/** The payload of a finished sitting: a `complete` outcome only, never a quick reward or a cancel (ACHIEVEMENTS §1). */
export function sittingPayload(outcome: 'cancel' | 'quick' | 'complete', meditation: string, source: 'roots' | 'vault', seconds: number): { meditation: string; source: 'roots' | 'vault'; seconds: number } | null {
  return outcome === 'complete' ? { meditation, source, seconds } : null;
}

export class AchievementKeeper {
  private queue: AchievementNotice[] = [];
  /** False in the sandbox and the lab: nothing is tracked, queued or written. */
  live = true;
  /** Whether a debug command has barred new achievements for this run. */
  debugRun = false;

  constructor(private readonly record: LoadedMeta, private readonly store: MetaStore) {}

  /** The Roots' mastery level now: the achievements unlocked, capped at 100 (MASTERY §1). */
  get level(): number { return mastery(this.record); }

  /** Snapshot this before the Sun event so that an unlock from the same arrival cannot qualify it. */
  get platinumReady(): boolean {
    return this.live && !this.debugRun && !this.record.readOnly && canUnlockPlatinum(this.record);
  }

  /** Notices waiting for their card, in the order they were earned. */
  get pending(): number { return this.queue.length; }

  /**
   * The notices that can be shown from this session: none while the keeper is not live (the sandbox and the lab show no
   * card), so a notice a real run queued never holds back a toll in a sandbox (ACHIEVEMENTS §4).
   */
  get showable(): number { return this.live && !this.record.readOnly ? this.queue.length : 0; }

  /**
   * Feeds one event to the catalogue. Counts and unlocks are saved at once when they change. Every achievement that
   * unlocks is queued as one notice, in catalogue order, with the level it brings. Returns the new notices.
   */
  track(event: string, payload: Payload, now: number): AchievementNotice[] {
    if (!this.live || this.debugRun || this.record.readOnly) return [];
    const before = { achievements: this.record.achievements, counts: this.record.counts };
    const r = track(before, event, payload, now, ACHIEVEMENTS);
    if (r.state === before) return [];
    this.record.achievements = { ...r.state.achievements };
    this.record.counts = { ...r.state.counts };
    // the save merges with what the store holds now (another tab's unlocks, page), and this tab takes that over
    const merged = saveMeta(this.record, this.store);
    if (merged) adoptMeta(this.record, merged);
    // the level before this track's unlocks, as the record now stands (the store may hold unlocks this tab did not see)
    const base = mastery(this.record) - r.unlocked.length;
    const fresh = r.unlocked.map((def, i): AchievementNotice => {
      const level = Math.min(ACHIEVEMENT_CAP, base + i + 1);
      return { id: def.id, level, gains: gainsAt(level) };
    });
    this.queue.push(...fresh);
    return fresh;
  }

  /**
   * Debug (the console's S.meta.reset, SAVE §4): forgets the Roots. The default record is written at once (resetMeta, which
   * replaces the stored progress rather than merging it), this tab takes that record over, so its old unlocks and page are
   * not merged back by the next save, and the notices still queued are cleared. Refused, and nothing changes, in the sandbox
   * and the lab, on a read-only record, and when the store holds a newer build's record. Returns whether it was reset.
   */
  reset(): boolean {
    if (!this.live || this.record.readOnly) return false;
    const out = resetMeta(this.record, this.store);
    if (out.readOnly) return false;
    adoptMeta(this.record, out);
    this.queue.length = 0;
    return true;
  }

  get awakeningGiftDue(): boolean {
    if (!this.live || this.debugRun || this.record.readOnly || !this.unlocked(SUN_ARRIVAL_ACHIEVEMENT) || this.record.awakeningGiftClaimed) return false;
    const stored = loadMeta(this.store);
    if (stored.readOnly || stored.awakeningGiftClaimed) return false;
    return true;
  }

  claimAwakeningGift(grant: () => boolean): boolean {
    if (!this.awakeningGiftDue || !grant()) return false;
    this.record.awakeningGiftClaimed = true;
    this.save();
    return true;
  }

  get transcended(): boolean {
    return this.live && !this.debugRun && !this.record.readOnly && this.unlocked(EGO_RESOLVED_ACHIEVEMENT) && this.unlocked(SUN_ARRIVAL_ACHIEVEMENT);
  }

  get crownWelcomed(): boolean { return this.record.crownWelcomed === true; }

  recordCrownWelcome(): void {
    if (!this.live || this.record.readOnly || this.record.crownWelcomed) return;
    this.record.crownWelcomed = true;
    this.save();
  }

  gateBroken(gate: RootsGate | undefined): boolean {
    return this.live && !!gate && !!this.record.brokenGates?.includes(gate);
  }

  recordGateBroken(gate: RootsGate | undefined): void {
    if (!gate || !this.live || this.debugRun || this.record.readOnly || this.gateBroken(gate)) return;
    this.record.brokenGates = [...(this.record.brokenGates ?? []), gate];
    this.save();
  }

  acknowledgeFinale(id: string): AchievementNotice | undefined {
    const at = this.queue.findIndex(n => n.id === id);
    return at < 0 ? undefined : this.queue.splice(at, 1)[0];
  }

  /** Whether the player has made the Listener's pact in any run (the save's `pact`). False in the sandbox and the lab. */
  get pact(): boolean { return this.record.pact === true; }

  /** The dimension's post-it of marks is complete, in any run (the save's `postit`, issue #595). */
  get postit(): boolean { return this.record.postit === true; }

  /** The player completed the dimension's post-it: saved at once, once. Nothing is written in the sandbox, the lab or a
   *  read-only record. */
  recordPostit(): void {
    if (!this.live || this.record.readOnly || this.record.postit) return;
    this.record.postit = true;
    this.save();
  }

  /** Whether the achievement `id` is unlocked in the save (any run). Lets a per-frame check stop once it cannot count again. */
  unlocked(id: string): boolean { return isUnlocked(this.record, id); }

  sittings(meditation: string): number {
    const def = ACHIEVEMENTS.find(d => !d.amount && matches(d, 'meditationComplete', { meditation }));
    if (!def) return 0;
    const times = def.times ?? 1;
    if (this.unlocked(def.id)) return times;
    return Math.min(times, this.record.counts[def.each ? `${def.id}:${meditation}` : def.id] ?? 0);
  }

  /**
   * The player made the Listener's pact (accepted its offer). The first time is saved at once, so the "Mind Crafter"
   * blocks count from then on, in any later run. Nothing is written in the sandbox, the lab or a read-only record.
   */
  recordPact(): void {
    if (!this.live || this.record.readOnly || this.record.pact) return;
    this.record.pact = true;
    const merged = saveMeta(this.record, this.store);
    if (merged) adoptMeta(this.record, merged);
  }

  /** The staircase to the surface is unlocked (the save's `staircase`): from the first overcome of the Shadow, the final
   *  boss of the underground (issue #450). Kept across runs. */
  get staircase(): boolean { return this.record.staircase; }

  /** Unlocks the staircase and saves it at once. Nothing is written in the sandbox, the lab or a read-only record. */
  recordStaircase(): void {
    if (!this.live || this.record.readOnly || this.record.staircase) return;
    this.record.staircase = true;
    this.save();
  }

  /** Whether the boss `id` was left on the player's side (the save's `bosses`, issue #537). A boss the save does not name is hostile. */
  bossAllied(id: string): boolean { return this.record.bosses?.[id]?.allied === true; }

  /**
   * Records that the boss `id` now stands on the player's side (`allied`) or is hostile again (issue #537). Saved at once; nothing
   * is written when the save already says so, in the sandbox, the lab or a read-only record.
   */
  recordBoss(id: string, allied: boolean): void {
    if (!this.live || this.record.readOnly) return;
    const cur = this.record.bosses?.[id];
    if (cur ? cur.allied === allied : !allied) return;
    this.record.bosses = { ...this.record.bosses, [id]: { allied, at: Date.now() } };
    this.save();
  }

  roomAllied(key: string): boolean { return this.record.alliedRooms?.includes(key) ?? false; }

  recordRoom(key: string): void {
    if (!this.live || this.record.readOnly || this.roomAllied(key)) return;
    this.record.alliedRooms = [...(this.record.alliedRooms ?? []), key];
    this.save();
  }

  /** The depth the last run faded on, for the Echo (the save's `fade`), or undefined when no Echo waits. */
  get fade(): number | undefined { return this.record.fade?.floor; }

  /** What the death kept for the Echo (ECHO.md), or undefined when nothing waits. */
  get fadeKept(): EchoKept | undefined { return this.record.fade?.kept; }

  /** The run ended by a death on `floor` (ECHO.md). Only dungeon floors count, and only in a live run; the save is written at
   *  once. A death that kept nothing (`kept` undefined) forgets the place: no Echo waits for it. */
  recordFade(floor: number, kept?: EchoKept): void {
    if (!this.live || this.record.readOnly || floor < 1) return;
    if (kept) this.record.fade = { floor, kept };
    else delete this.record.fade;
    this.save();
  }

  /** The Echo was met: its place is forgotten, so it waits only once. Nothing is written in the sandbox or a read-only record. */
  clearFade(): void {
    if (!this.live || this.record.readOnly || this.record.fade === undefined) return;
    delete this.record.fade;
    this.save();
  }

  spendFade(item: string): void {
    const kept = this.record.fade?.kept;
    if (!this.live || this.record.readOnly || kept?.kind !== 'practice' || !kept.pool?.includes(item)) return;
    kept.pool = kept.pool.filter(id => id !== item);
    this.save();
  }

  firstTollLesson(): boolean {
    if (!this.live || this.debugRun || this.record.readOnly || this.record.tollLessonSeen) return false;
    const stored = loadMeta(this.store);
    if (stored.readOnly || stored.tollLessonSeen) return false;
    this.record.tollLessonSeen = true;
    this.save();
    return true;
  }

  private save(): void {
    const merged = saveMeta(this.record, this.store);
    if (merged) adoptMeta(this.record, merged);
  }

  /** The completion percentage now (completion.ts): the achievements, the page and the first-time records of this record. */
  get completion(): Completion { return completion(this.record); }

  /** The projections' variations this record has seen (completion.ts `bestiaryVariations`, issue #360). */
  get variations(): VariationCount { return bestiaryVariations(this.record.firsts); }

  /** Mark the tab only after its book has been displayed. A repeat visit must not write. */
  openedRecipeBook(tab: RecipeTab): void {
    if (!this.live || this.record.readOnly || this.record.openedRecipeBooks?.includes(tab)) return;
    this.record.openedRecipeBooks = [...(this.record.openedRecipeBooks ?? []), tab];
    const merged = saveMeta(this.record, this.store);
    if (merged) adoptMeta(this.record, merged);
  }

  /** Whether a practice was legitimately acquired in any run. Uses the existing personal record. */
  discoveredPractice(id: string): boolean { return this.record.firsts?.practices?.includes(id) ?? false; }

  /**
   * Records a first time for the completion percentage (COMPLETION.md): the id is kept once, saved at once like an unlock.
   * Returns whether it was new. Nothing is written in the sandbox, the lab or a read-only record.
   */
  recordFirst(kind: FirstKind, id: string): boolean {
    if (this.debugRun || !this.live || this.record.readOnly) return false;
    const have = this.record.firsts?.[kind] ?? [];
    if (have.includes(id)) return false;
    this.record.firsts = { ...emptyFirsts(), ...this.record.firsts, [kind]: [...have, id] };
    if (kind === 'bestiary') this.record.seen ??= [];
    const merged = saveMeta(this.record, this.store);
    if (merged) adoptMeta(this.record, merged);
    return true;
  }

  recordSeen(ids: readonly string[]): boolean {
    if (this.debugRun || !this.live || this.record.readOnly) return false;
    const have = this.record.seen ?? [], fresh = ids.filter(id => !have.includes(id));
    if (!fresh.length) return false;
    this.record.seen = [...have, ...fresh];
    const merged = saveMeta(this.record, this.store);
    if (merged) adoptMeta(this.record, merged);
    return true;
  }

  /**
   * The notice to show next, still queued: it leaves the queue only when its time on screen ends (`confirm`). A notice cut
   * off before that (a restart, a death, another window) is the same notice at the next calm moment. Undefined when none
   * waits.
   */
  peek(): AchievementNotice | undefined {
    return this.queue[0];
  }

  /**
   * The notice `notice` has been on screen for its time: it leaves the queue. Only the head of the queue can leave, so a
   * late call never removes another notice.
   */
  confirm(notice: AchievementNotice): void {
    if (this.queue[0] === notice) this.queue.shift();
  }
}

/** The words the notice's card shows (issue #191): the kicker, the name, what the achievement does, and the mastery count. */
export interface CardKeys {
  readonly name: MessageKey;
  readonly desc: MessageKey;
  readonly kicker: MessageKey;
  readonly mastery: MessageKey;
}

/**
 * The card's keys. The gain lines (what the level brings in the Roots) are NOT on the card: the owner keeps them off the
 * unlock panel (issue #191). The notice still carries them (`gains`) for a later place that shows them.
 */
export function cardKeys(n: AchievementNotice): CardKeys {
  return {
    name: `achievement.${n.id}.name` as MessageKey,
    desc: `achievement.${n.id}.desc` as MessageKey,
    kicker: 'achievement.card.kicker',
    mastery: 'achievement.card.mastery',
  };
}

/** A description longer than this many characters keeps the notice on screen for five seconds, not three (issue #191). */
export const NOTICE_LONG_CHARS = 70;

/** How long the notice stays on screen: 5 s, or 7 s when its description is long (the longest runs to about 77 characters). */
export function noticeMillis(desc: string): number {
  return desc.length > NOTICE_LONG_CHARS ? 7000 : 5000;
}

/** Every message key a notice can use: its card's keys and the step lines its data carries. */
export function noticeKeys(n: AchievementNotice): MessageKey[] {
  const c = cardKeys(n);
  return [c.name, c.desc, c.kicker, c.mastery, ...n.gains.map(g => g.key as MessageKey)];
}

/** The gain line parameters with the star counts drawn with `qualityStars` (the same stars the item banner shows). */
export function gainParams(params: Readonly<Record<string, number>>): Params {
  const out: Params = {};
  for (const [k, v] of Object.entries(params)) out[k] = k === 'stars' ? qualityStars(v) : v;
  return out;
}

/** The step sentences of a notice in the given translator, joined by a space. */
export function gainText(gains: readonly GainLine[], tr: (key: MessageKey, params?: Params) => string): string {
  return gains.map(g => tr(g.key as MessageKey, gainParams(g.params))).join(' ');
}

/**
 * Whether the toll window may open now. It waits while an achievement card that can be shown is queued or on screen, so
 * the card is read first (ACHIEVEMENTS §4). `showableCards` is the keeper's `showable`, never `pending`: a card no
 * session can show must not block. Pure, so the rule is tested without the game.
 */
export function tollMayOpen(showableCards: number, cardOpen: boolean): boolean {
  return showableCards === 0 && !cardOpen;
}
