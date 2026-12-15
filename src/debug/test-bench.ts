// The test bench (docs/testing/TEST-BENCH.md): what the ?test panel does, without the DOM, so the tests can drive it.
// It owns no rule of its own. God mode reuses the console's helpers (S.god, S.keys, S.bombs, S.heal in main.ts) and
// keeps them applied on a tick; floors and the sky go through Game.debugFloor and Game.debugSky; practices through
// Game.give (with its banner) and Game.grant (quietly, for Give all). Nothing here runs unless ?test is in the URL.

import { BOSS_BY_ID, BOSS_ZONES, bossLifeRange } from '../content/bosses';
import { ITEMS } from '../content/items';
import { LEVELS, tollOf, type LevelDef } from '../content/levels';
import { hashStr, Rng } from '../core/rng';
import type { MessageKey } from '../i18n/locales/en';
import { SPIRIT_MAX } from '../sky/types';
import { OUTER_ZONES, type OuterZone } from '../world/outer-zones';

/** The flag is `?test`; without it nothing of the bench is loaded or built. */
export function testBenchOn(params: URLSearchParams): boolean {
  return params.has('test');
}

/** Scratch play is unavailable even by direct URL in a production build. */
export function isolatedEgoOn(params: URLSearchParams, allowed: boolean): boolean {
  return allowed && (params.get('test') === 'ego' || (params.has('test') && params.has('ego'))) &&
    !['sandbox','sky','gallery','lab','resume-backdrop'].some(key=>params.has(key));
}

/** Share generation inputs only; never propagate arbitrary console or save-load parameters. */
export function isolatedEgoUrl(current: string, test: 'ego' | '1'): string {
  const url = new URL(current);
  const seed=url.searchParams.get('seed'), generation=url.searchParams.get('v');
  url.search=''; url.hash=''; url.searchParams.set('test',test);
  if(seed!==null)url.searchParams.set('seed',seed);
  if(generation!==null)url.searchParams.set('v',generation);
  return url.href;
}

/** God mode tops the counters up when they fall under this, so spending one makes no sound. */
export const COUNTER_FLOOR = 90;
const COUNTER_TOP = 99;
/** `S.god(true)` sets this; a run's restart or a toll clears it, and the tick sets it again. */
const GOD_INVULN = 1e8;

/** The console's helpers the bench reuses (main.ts `S`). */
export interface BenchHelpers {
  god(on?: boolean): void;
  keys(n?: number): void;
  bombs(n?: number): void;
  /** Hearts (S.heal heals n × 4 points). */
  heal(n?: number): void;
}

/** What the bench reads and calls on the game: every member is a real Game member. */
export interface BenchGame {
  readonly player: { invulnT: number; keys: number; bombs: number; hp: number; flying: boolean; ghost: boolean };
  readonly maxHp: number;
  readonly seedLabel: string;
  markDebugCommand?(): void;
  readonly spiritNow: number;
  readonly inSky: boolean;
  readonly depth: number;
  debugFloor(k: number): boolean;
  debugSky(): void;
  debugSkyFloor(k: number): boolean;
  debugZone(zone: OuterZone): boolean;
  debugZoneDirection?(zone: OuterZone): 'east' | 'south' | 'west' | 'north' | undefined;
  debugBranches(): boolean;
  refillSpirit(): void;
  give(id: string): void;
  grant(id: string): boolean;
  debugGrantLateGameHeart(kind: LateGameHeart): boolean;
}

export { OUTER_ZONES, type OuterZone };

const LATE_GAME_PRACTICES = 35;
const LATE_GAME_HEARTS = ['blood', 'stone', 'blue'] as const;
export type LateGameHeart = typeof LATE_GAME_HEARTS[number];

export class TestBench {
  private godOn = false;
  private lateGameRoll = 0;

  constructor(private readonly game: BenchGame, private readonly helpers: BenchHelpers) {}

  get god() { return this.godOn; }

  get fly() { return this.game.player.flying; }

  get ghost() { return this.game.player.ghost; }

  setFly(on: boolean) { this.game.markDebugCommand?.(); this.game.player.flying = on; }

  setGhost(on: boolean) { this.game.markDebugCommand?.(); this.game.player.ghost = on; }

  setGod(on: boolean) {
    this.godOn = on;
    this.helpers.god(on);
    if (on) this.tick();
  }

  /** Keeps god mode true: called a few times a second by the panel (a new run, a toll or a spent key undo it). */
  tick() {
    if (!this.godOn) return;
    const g = this.game, p = g.player;
    if (p.invulnT < GOD_INVULN) this.helpers.god(true);
    if (p.keys < COUNTER_FLOOR) this.helpers.keys(COUNTER_TOP - p.keys);
    if (p.bombs < COUNTER_FLOOR) this.helpers.bombs(COUNTER_TOP - p.bombs);
    if (p.hp < g.maxHp) this.helpers.heal(Math.ceil((g.maxHp - p.hp) / 4));
    if (g.spiritNow < SPIRIT_MAX) g.refillSpirit();
  }

  floor(k: number): boolean { this.game.markDebugCommand?.(); return this.game.debugFloor(k); }

  sky() { this.game.markDebugCommand?.(); this.game.debugSky(); }

  skyFloor(k: number): boolean { this.game.markDebugCommand?.(); return this.game.debugSkyFloor(k); }

  /** Stands the player on a secret zone of the Outer Void (OUTER_ZONES); false when the game refuses. */
  zone(z: OuterZone): boolean { this.game.markDebugCommand?.(); return this.game.debugZone(z); }

  /** Stands the player at the centre of the giant tree's branch floor (issue #891), by the zones' path; false when the
   *  game refuses. */
  branches(): boolean { this.game.markDebugCommand?.(); return this.game.debugBranches(); }

  refillSpirit() { this.game.markDebugCommand?.(); this.game.refillSpirit(); }

  give(id: string, quietly = false) {
    this.game.markDebugCommand?.();
    if(quietly)this.game.grant(id);
    else this.game.give(id);
  }

  /** Adds one test loadout without drawing from the run's gameplay streams. */
  giveLateGame() {
    this.game.markDebugCommand?.();
    const rng = new Rng(hashStr(`${this.game.seedLabel}:late-game:${this.lateGameRoll++}`));
    const pool = ITEMS.filter(def => !def.harmful).map(def => def.id);
    let practices = 0;
    for (let i = 0; i < Math.min(LATE_GAME_PRACTICES, pool.length); i++) {
      const j = rng.int(i, pool.length - 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
      if (this.game.grant(pool[i])) practices++;
    }

    const player = this.game.player;
    const keysBefore = player.keys, bombsBefore = player.bombs;
    this.helpers.keys(rng.int(5, 50));
    this.helpers.bombs(rng.int(5, 50));
    const hearts = { blood: 0, stone: 0, blue: 0 };
    const rolled = { blood: rng.int(1, 3), stone: rng.int(1, 3), blue: rng.int(1, 3) };
    // Give each type a turn before adding second or third hearts when there is limited room.
    for (let i = 0; i < 3; i++) {
      for (const kind of LATE_GAME_HEARTS) {
        if (i < rolled[kind] && this.game.debugGrantLateGameHeart(kind)) hearts[kind]++;
      }
    }
    return { practices, keys: player.keys - keysBefore, bombs: player.bombs - bombsBefore, ...hearts };
  }

  /** Every practice (the sky's gifts too), without banners; the count of the ones gained. */
  giveAll(): number {
    this.game.markDebugCommand?.();
    let n = 0;
    for (const def of ITEMS) if (!def.harmful && this.game.grant(def.id)) n++;
    return n;
  }
}

/** The practice finder's match: an item whose name (as the player reads it) or whose id holds the query, ignoring case. An empty query matches all. */
export function findPractices<T extends { id: string }>(items: readonly T[], query: string, nameOf: (item: T) => string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  return items.filter(item => item.id.toLowerCase().includes(q) || nameOf(item).toLowerCase().includes(q));
}

// ───────────────────────── the guide (the same text as docs/testing/TEST-BENCH.md) ─────────────────────────

export interface GuideRow { label?: MessageKey; text: MessageKey | { key: MessageKey; params: Record<string, string | number> } | { boss: number } }
export interface GuideEntry { title: MessageKey; n?: number; rows: GuideRow[] }

/** The underground floor k's guide text keys, by its kind and depth. */
function floorKeys(l: LevelDef): { layout: MessageKey; exit: MessageKey } {
  if (l.kind === 'roots') return { layout: 'test.g.roots.layout', exit: 'test.g.roots.exit' };
  if (l.frozen) return { layout: 'test.g.ice.layout', exit: 'test.g.ice.exit' };
  if (l.kind === 'random') return { layout: 'test.g.circle.layout', exit: 'test.g.circle.exit' };
  if (l.floor === 5) return { layout: 'test.g.pit.layout', exit: 'test.g.pit.exit' };
  return { layout: 'test.g.tree.layout', exit: 'test.g.tree.exit' };
}

function tollRow(floor: number): GuideRow {
  const t = tollOf(floor);
  if (!t) return { label: 'test.guide.asks', text: 'test.toll.none' };
  return { label: 'test.guide.asks', text: { key: t.practices ? 'test.toll.practices' : 'test.toll.things', params: { n: t.count } } };
}

/** One entry per underground floor (from LEVELS), then silence. */
export function dungeonGuide(): GuideEntry[] {
  const out: GuideEntry[] = LEVELS.map(l => {
    const k = floorKeys(l);
    return {
      title: `level.${l.key}` as MessageKey, n: l.floor,
      rows: [
        { label: 'test.guide.layout', text: k.layout },
        { label: 'test.guide.boss', text: { boss: l.floor } },
        { label: 'test.guide.exit', text: k.exit },
        tollRow(l.floor),
      ],
    };
  });
  out.push({ title: 'level.silence', rows: [{ label: 'test.guide.layout', text: 'test.g.silence.layout' }, { label: 'test.guide.exit', text: 'test.g.silence.exit' }] });
  return out;
}

/** The boss of an underground floor, from its zone (content/bosses): the pool's ids, or the keystone; empty on the roots. */
export function bossesOf(floor: number): { ids: string[]; fixed: boolean; hp: string } {
  const zone = BOSS_ZONES.find(z => floor >= z.floors[0] && floor <= z.floors[1]);
  if (!zone) return { ids: [], fixed: false, hp: '' };
  const ids = zone.keystone ? [zone.keystone] : [...zone.pool];
  const [lo, hi] = bossLifeRange(floor);
  return { ids: ids.filter(id => BOSS_BY_ID.has(id)), fixed: !!zone.keystone, hp: `${lo}–${hi}` };
}

const SKY_FLOORS = ['panda', 'koala', 'elephant', 'lion', 'horse'] as const;

/** The deck, the five guardian floors in their order, Totality, then the spirit rules. */
export function skyGuide(): GuideEntry[] {
  return [
    { title: 'level.skyDeck', rows: [{ text: 'test.g.sky.note' }, { label: 'test.guide.layout', text: 'test.g.deck.layout' }, { label: 'test.guide.exit', text: 'test.g.deck.exit' }] },
    ...SKY_FLOORS.map((a, i): GuideEntry => ({
      title: `level.sky${i + 1}` as MessageKey, n: i + 1,
      rows: [
        { label: 'test.guide.layout', text: `test.g.${a}.layout` as MessageKey },
        { label: 'test.guide.win', text: `test.g.${a}.win` as MessageKey },
        { label: 'test.guide.exit', text: `test.g.${a}.exit` as MessageKey },
      ],
    })),
    { title: 'test.g.totality.title', rows: [{ label: 'test.guide.layout', text: 'test.g.totality.layout' }, { label: 'test.guide.exit', text: 'test.g.totality.exit' }] },
    { title: 'test.guide.spirit', rows: [
      { text: 'test.g.spirit.health' },
      { text: 'test.g.spirit.zero' },
      { text: 'test.g.spirit.rules' },
    ] },
  ];
}
