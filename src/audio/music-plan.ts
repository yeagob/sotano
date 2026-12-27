// The music planner (issue #217, docs/design/built/feel/music/RULES.md): given what just happened and where, it says
// what to play: which segment, from where, with which fades, after how much silence. Pure: no DOM, no WebAudio, no
// globals; the random function is injected (the player passes the cosmetic `fx` stream, the tests a seeded Rng).

import { POOLS, type Energy, type PoolDef, type PoolId, type ZoneMusic } from '../content/music/zones';

/** One entry of public/audio/music/manifest.json (written by scripts/music/segment.mjs). */
export interface Segment {
  id: string;
  file: string;
  track: string;
  role: 'ambient' | 'combat' | 'boss';
  start: number;
  end: number;
  duration: number;
  energy: Energy;
  /** It starts a song's introduction: heard from its start only. */
  opening: boolean;
  /** Its ends fade into any other segment of its pool (neither the opening nor the song's ending). */
  loop: boolean;
  bytes: number;
}

export type Mood = 'ambient' | 'combat' | 'boss';

/** What happened. `zone` is the music of the place it happened in. */
export type Situation =
  | { kind: 'run-start'; zone: ZoneMusic }
  | { kind: 'enter'; zone: ZoneMusic }
  | { kind: 'combat'; zone: ZoneMusic }
  | { kind: 'boss'; zone: ZoneMusic; first: boolean }
  | { kind: 'fight-end'; zone: ZoneMusic }
  | { kind: 'meditation-end'; zone: ZoneMusic }
  | { kind: 'next'; zone: ZoneMusic; mood: Mood; steady?: boolean };

/** A segment to play: `silence` seconds after the plan (the current music fades out meanwhile), from `offset` seconds
 *  into the segment, fading in over `fadeIn` and out over the last `fadeOut` seconds. */
export interface Cue {
  segment: Segment;
  mood: Mood;
  offset: number;
  fadeIn: number;
  fadeOut: number;
  silence: number;
  steady?: boolean;
}

/** `keep`: change nothing. `quiet`: fade out and ask again (`next`) after `wait` seconds. `play`: the cue. */
export type Plan = { kind: 'keep' } | { kind: 'quiet'; fadeOut: number; wait: number } | { kind: 'play'; cue: Cue };

// ── the numbers (the owner's are in zones.ts: fight and boss chances, silences per zone) ──

/** A new run starts mid-song at least half the time (owner, #217 point 1). */
export const RUN_START_MID_CHANCE = 0.6;
/** Silence before the first extract of a run. */
export const RUN_START_SILENCE: Range = [0.5, 2.5];
/** A mid-song start lands in the first share of its segment, and always leaves this much to hear. */
export const MID_OFFSET_SHARE = 0.5;
export const MIN_PLAY = 12;
/** Exploring: a long silence (zone's chance) or a short breath between two extracts. */
export const LONG_SILENCE: Range = [20, 75];
export const SHORT_SILENCE: Range = [2, 6];
export const IMMEDIATE_NEXT_CHANCE = 0.275;
/** Arriving in a zone with another pool: a long silence (zone's chance) or a short one. */
export const ARRIVAL_LONG: Range = [8, 30];
export const ARRIVAL_SHORT: Range = [1, 4];
/** After a fight: the calm comes back after this, long with this chance. */
export const AFTER_FIGHT_LONG_CHANCE = 0.6;
export const AFTER_FIGHT_LONG: Range = [10, 35];
export const AFTER_FIGHT_SHORT: Range = [2, 5];
/** After a sitting the music comes back unannounced, at a random point, after this pause (#217 point 5). */
export const MEDITATION_PAUSE: Range = [20, 90];
/** An ambient extract starts at its opening this often (else anywhere in a middle segment). */
export const AMBIENT_OPENING_CHANCE = 0.2;
/** Fades, in seconds. */
export const AMBIENT_FADE: Range = [3, 6];
export const SOFT_FADE: Range = [6, 9];
export const OPENING_FADE = 0.3;
export const COMBAT_FADE_IN = 1.5;
export const BOSS_FADE_IN = 1;
export const FIGHT_FADE_OUT = 2.5;
export const QUIET_FADE = 4;
/** A fight's music goes on with the segment that follows the last one in its song this often (else any of its pool). */
export const FIGHT_FOLLOW_CHANCE = 0.6;
/** A fight starts within the first share of its segment, so its energy comes at once. */
export const FIGHT_OFFSET_SHARE = 0.3;

export type Range = readonly [number, number];

export class MusicPlanner {
  /** The last segment planned: never planned twice in a row. */
  last: Segment | null = null;
  private readonly pools = new Map<PoolId, Segment[]>();

  constructor(readonly segments: readonly Segment[], private readonly rand: () => number, pools: Record<PoolId, PoolDef> = POOLS) {
    for (const id of Object.keys(pools) as PoolId[]) this.pools.set(id, segments.filter(s => fits(s, pools[id])));
  }

  /** The segments of a pool (empty when its songs are missing). */
  pool(id: PoolId): readonly Segment[] {
    return this.pools.get(id) ?? [];
  }

  following(pool: readonly Segment[]): Segment | null {
    return pool[(pool.findIndex(p => p.id === this.last?.id) + 1) % pool.length] ?? null;
  }

  plan(s: Situation): Plan {
    const z = s.zone;
    switch (s.kind) {
      case 'run-start': {
        const pool = this.pool(z.ambient.pool);
        const mid = this.rand() < RUN_START_MID_CHANCE;
        return this.play(pool, 'ambient', { mid, silence: this.range(RUN_START_SILENCE) });
      }
      case 'enter': {
        if (z.silence >= 1) return { kind: 'quiet', fadeOut: QUIET_FADE, wait: this.range(ARRIVAL_LONG) };
        const long = this.rand() < z.silence;
        return this.ambient(z, this.range(long ? ARRIVAL_LONG : ARRIVAL_SHORT));
      }
      case 'combat':
        if (this.rand() >= z.combat.chance) return { kind: 'keep' };
        return this.fight(this.pool(z.combat.pool), 'combat', COMBAT_FADE_IN, false);
      case 'boss':
        if (!s.first && this.rand() >= z.boss.chance) return { kind: 'keep' };
        return this.fight(this.pool(z.boss.pool), 'boss', BOSS_FADE_IN, true);
      case 'fight-end': {
        const long = this.rand() < AFTER_FIGHT_LONG_CHANCE;
        return this.ambient(z, this.range(long ? AFTER_FIGHT_LONG : AFTER_FIGHT_SHORT));
      }
      case 'meditation-end':
        return this.play(this.pool(z.ambient.pool), 'ambient', { mid: true, silence: this.range(MEDITATION_PAUSE), fade: SOFT_FADE });
      case 'next': {
        if (s.mood !== 'ambient') {
          const pool = this.pool(s.mood === 'boss' ? z.boss.pool : z.combat.pool);
          const steady = s.steady ? this.following(pool) : null;
          if (steady) {
            this.last = steady;
            return { kind: 'play', cue: { segment: steady, mood: s.mood, offset: 0, fadeIn: FIGHT_FADE_OUT, fadeOut: FIGHT_FADE_OUT, silence: 0, steady: true } };
          }
          const follow = this.last && this.rand() < FIGHT_FOLLOW_CHANCE ? pool.find(p => p.track === this.last!.track && Math.abs(p.start - this.last!.end) < 0.05) : undefined;
          const seg = follow ?? this.pick(pool.filter(p => !p.opening));
          if (!seg) return { kind: 'quiet', fadeOut: FIGHT_FADE_OUT, wait: this.range(LONG_SILENCE) };
          return this.cue(seg, s.mood, 0, FIGHT_FADE_OUT, FIGHT_FADE_OUT, 0);
        }
        if (z.ambient.silence >= 1) return { kind: 'quiet', fadeOut: QUIET_FADE, wait: this.range(LONG_SILENCE) };
        const immediate = this.rand() < IMMEDIATE_NEXT_CHANCE;
        const long = !immediate && this.rand() < z.ambient.silence;
        return this.ambient(z, immediate ? 0 : this.range(long ? LONG_SILENCE : SHORT_SILENCE));
      }
    }
  }

  private ambient(z: ZoneMusic, silence: number): Plan {
    if (z.silence >= 1) return { kind: 'quiet', fadeOut: QUIET_FADE, wait: this.range(LONG_SILENCE) };
    return this.play(this.pool(z.ambient.pool), 'ambient', { mid: this.rand() >= AMBIENT_OPENING_CHANCE, silence });
  }

  /** An extract of `pool`: its opening from the start, or a middle segment from a random point. */
  private play(pool: readonly Segment[], mood: Mood, o: { mid: boolean; silence: number; fade?: Range }): Plan {
    const middles = pool.filter(p => !p.opening), openings = pool.filter(p => p.opening);
    const mid = o.mid ? middles.length > 0 : openings.length === 0;
    const seg = this.pick(mid ? middles : openings, pool);
    if (!seg) return { kind: 'quiet', fadeOut: QUIET_FADE, wait: this.range(LONG_SILENCE) };
    const fade = o.fade ?? AMBIENT_FADE;
    const offset = mid ? this.rand() * Math.max(0, Math.min(seg.duration * MID_OFFSET_SHARE, seg.duration - MIN_PLAY)) : 0;
    return this.cue(seg, mood, offset, mid ? this.range(fade) : OPENING_FADE, this.range(fade), o.silence);
  }

  /** A fight's music: at once, near the start of a segment (a boss may also start from its song's opening). */
  private fight(pool: readonly Segment[], mood: Mood, fadeIn: number, openings: boolean): Plan {
    const seg = this.pick(openings ? pool : pool.filter(p => !p.opening), pool);
    if (!seg) return { kind: 'keep' };
    const offset = seg.opening ? 0 : this.rand() * Math.max(0, Math.min(seg.duration * FIGHT_OFFSET_SHARE, seg.duration - MIN_PLAY));
    return this.cue(seg, mood, offset, fadeIn, FIGHT_FADE_OUT, 0);
  }

  private cue(segment: Segment, mood: Mood, offset: number, fadeIn: number, fadeOut: number, silence: number): Plan {
    this.last = segment;
    return { kind: 'play', cue: { segment, mood, offset, fadeIn, fadeOut, silence } };
  }

  /** A uniform pick that is never the last segment: from `pool`, else from `fallback`, and only when nothing else
   *  is left, the last one again. */
  private pick(pool: readonly Segment[], fallback: readonly Segment[] = pool): Segment | null {
    for (const from of [pool, fallback]) {
      const fresh = from.filter(p => p.id !== this.last?.id);
      if (fresh.length) return fresh[Math.floor(this.rand() * fresh.length)];
    }
    return pool[0] ?? fallback[0] ?? null;
  }

  private range([a, b]: Range): number {
    return a + (b - a) * this.rand();
  }
}

function fits(s: Segment, p: PoolDef): boolean {
  return p.tracks.includes(s.track) && (!p.energy || p.energy.includes(s.energy)) && (!p.loop || s.loop);
}
