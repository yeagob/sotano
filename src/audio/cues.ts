// The sound design as data (issue #217, docs/design/built/feel/AUDIO.md): every cue's family, the spatial profiles,
// each boss's voice, each projection's and creature's motif, the floor entry, the menus, the mute rule and the
// voice budget. Pure: no WebAudio here, so the rules are tested in node (tests/sfx-*.test.ts). src/audio/sfx.ts plays them.

import type { HeartKind } from '../content/heart-art';

/** The families a cue belongs to: each family keeps one recognisable voice (AUDIO.md, "Families"). */
export type CueFamily =
  | 'intention' | 'block' | 'door' | 'practice' | 'heart' | 'feedback' | 'world'
  | 'telegraph' | 'boss' | 'motif' | 'creature' | 'ui' | 'breath';

/** Every one-shot cue, by its call name, and its family. A test checks this list against src/audio/sfx.ts. */
export const CUE_FAMILY: Readonly<Record<string, CueFamily>> = {
  'sfx.shoot': 'intention', 'sfx.hit': 'block', 'sfx.break': 'block', 'sfx.pickup': 'feedback', 'sfx.kick': 'block',
  'sfx.jump': 'intention', 'sfx.land': 'block', 'sfx.bounce': 'block', 'sfx.thud': 'block', 'sfx.footstep': 'world',
  'sfx.place': 'block', 'sfx.denied': 'ui', 'sfx.select': 'ui', 'sfx.mend': 'block', 'sfx.headbutt': 'block',
  'sfx2.boom': 'feedback', 'sfx2.door': 'door', 'sfx2.unlock': 'door', 'sfx2.key': 'door', 'sfx2.item': 'practice', 'sfx2.rareItem': 'practice',
  'sfx2.descend': 'world', 'sfx2.ropeSnap': 'feedback', 'sfx2.swish': 'practice', 'sfx2.charged': 'practice', 'sfx2.beam': 'practice', 'sfx2.greatcut': 'practice',
  'sfx3.bell': 'breath', 'sfx3.hurt': 'feedback', 'sfx3.heal': 'heart', 'sfx3.heartPickup': 'heart', 'sfx3.bombPickup': 'feedback', 'sfx3.phaseStart': 'practice',
  'sfx3.phaseTick': 'practice', 'sfx3.fuse': 'feedback', 'sfx3.spawn': 'feedback', 'sfx3.dissolve': 'feedback', 'sfx3.seal': 'door',
  'sfx3.clear': 'feedback', 'sfx3.rumble': 'world', 'sfx3.tremor': 'world', 'sfx3.buried': 'breath', 'sfx3.polarity': 'intention', 'sfx3.dash': 'practice',
  'sfx3.launch': 'intention', 'sfx3.loveBoom': 'intention', 'sfx3.converted': 'feedback', 'sfx3.achievement': 'feedback',
  'sfx3.celestialBells': 'world', 'sfx3.relapsed': 'feedback', 'sfx3.judge': 'feedback', 'sfx3.death': 'feedback', 'sfx3.reveal': 'practice',
  'sfx3.rareBreath': 'practice', 'sfx3.rareRoots': 'practice', 'sfx3.rareWonder': 'practice',
  'sfx3.hiss': 'world', 'sfx3.catch': 'world', 'sfx3.splash': 'world', 'sfx3.emerge': 'world', 'sfx3.gulp': 'world', 'sfx3.creak': 'world', 'sfx3.spit': 'feedback',
  'sfx3.restart': 'ui', 'sfx3.fov': 'ui', 'sfx3.shutter': 'feedback', 'sfx3.photoGone': 'ui',
  'sfx3.chakraOpen': 'practice', 'sfx3.chakraLine': 'practice', 'sfx3.serpentLand': 'practice', 'sfx3.wormRise': 'world',
  'sfxWorld.ascend': 'world', 'sfxWorld.ascendCut': 'world',
  'sfxHeart.collected': 'heart', 'sfxHeart.blue': 'heart', 'sfxHeart.black': 'heart', 'sfxHeart.blackAura': 'heart', 'sfxHeart.stone': 'heart', 'sfxHeart.stoneHit': 'heart',
  'sfxHeart.blood': 'heart', 'sfxHeart.bloodEnd': 'heart', 'sfxHeart.star': 'heart', 'sfxHeart.starEnd': 'heart', 'sfxHeart.berserk': 'heart',
  'sfxHeart.layerLost': 'heart', 'sfxHeart.berserkEnd': 'heart', 'sfxHeart.reflect': 'heart',
  'sfxKairos.beat': 'practice', 'sfxKairos.start': 'practice', 'sfxKairos.mark': 'practice', 'sfxKairos.release': 'practice',
  'sfxBoss.defeat': 'boss',
  'sfxWorld.creatureJoy': 'creature', 'sfxWorld.noiseBuzz': 'telegraph', 'sfxWorld.floor': 'world', 'sfxWorld.wormCut': 'world', 'sfxWorld.sandSettle': 'block',
  'sfxUi.play': 'ui',
  'sfxStat.changes': 'feedback', 'sfxStat.synergy': 'practice',
};

/** How a placed sound fades with distance (WebAudio's inverse model: gain = ref / (ref + rolloff * (d - ref)), held from max). */
export interface SpatialProfile { readonly ref: number; readonly rolloff: number; readonly max: number }

/** Three reaches: a small sound is found close, a telegraph is heard across a room, a heavy one across an arena. */
export const SPATIAL_PROFILES = {
  near: { ref: 1.5, rolloff: 1.4, max: 18 },
  room: { ref: 3, rolloff: 1.1, max: 30 },
  heavy: { ref: 5, rolloff: 0.9, max: 40 },
} as const satisfies Record<string, SpatialProfile>;
export type SpatialReach = keyof typeof SPATIAL_PROFILES;

/** Every spatial cue kind (spatial.cue, the omen, breach, slam, motif and creature voices) and its reach. */
export const SPATIAL_KIND: Readonly<Record<string, SpatialReach>> = {
  line: 'room', ring: 'room', field: 'room', pull: 'room', sweep: 'room', bolt: 'near', leap: 'near', hide: 'near',
  'noise-buzz': 'room', chirp: 'near', phase: 'room', windup: 'room', quake: 'heavy', falter: 'room', strike: 'heavy',
  'goat-scrape':'room', 'goat-charge':'room', 'goat-hoof':'near', 'goat-impact':'room', 'eagle-windup':'room', 'eagle-gust':'room', 'eagle-dive-tell':'room', 'eagle-dive':'room',
  omen: 'room', breach: 'room', slam: 'heavy', motif: 'near', creature: 'near', creatureJoy: 'near', boss: 'heavy', wormCut: 'room', sandSettle: 'near',
  wardenStompWindup: 'heavy', wardenMaulWindup: 'heavy',
};

/** The gain of a placed sound at distance `d` under a profile (the inverse model; clamped at `max`, as WebAudio does). */
export function spatialGain(p: SpatialProfile, d: number): number {
  const x = Math.min(Math.max(d, p.ref), p.max);
  return p.ref / (p.ref + p.rolloff * (x - p.ref));
}

/** A boss's own voice (windup, strike, defeat): a root note, its timbre, the band of its grit (noise) and the interval
 *  of its second voice. Each one is chosen for what the boss is (AUDIO.md, "Bosses"). */
export interface BossVoice { readonly root: number; readonly wave: OscillatorType; readonly grit: number; readonly ratio: number }

export const BOSS_VOICE: Readonly<Record<string, BossVoice>> = {
  resistance: { root: 82, wave: 'sawtooth', grit: 300, ratio: 1.5 },          // a stubborn push: a fifth that leans
  inertia: { root: 55, wave: 'sine', grit: 120, ratio: 1.01 },                 // heavy and slow: two near tones that beat
  insatiable: { root: 98, wave: 'square', grit: 600, ratio: 1.19 },            // a gulp: a minor third, hollow
  overwhelm: { root: 73, wave: 'sawtooth', grit: 900, ratio: 1.414 },          // too much at once: a tritone
  hoard: { root: 147, wave: 'triangle', grit: 2400, ratio: 1.335 },            // clinking: a fourth over a metal hiss
  downpour: { root: 110, wave: 'sine', grit: 3200, ratio: 0.75 },              // rain: a falling fourth under a hiss
  'threshold-guardian': { root: 65, wave: 'triangle', grit: 200, ratio: 2 },   // a gate of stone: a bare octave
  verdict: { root: 131, wave: 'square', grit: 1500, ratio: 1.5 },              // a gavel: a hard fifth
  grudge: { root: 92, wave: 'sawtooth', grit: 450, ratio: 1.059 },             // cold and grinding: a minor second
  'old-rule': { root: 87, wave: 'triangle', grit: 250, ratio: 1.5 },           // an old organ: an open fifth
  furnace: { root: 62, wave: 'sawtooth', grit: 700, ratio: 1.26 },             // a roar of fire: a major third, rough
  impostor: { root: 123, wave: 'sine', grit: 1100, ratio: 1.03 },              // a borrowed voice: a wavering unison
  'many-faces': { root: 104, wave: 'triangle', grit: 1300, ratio: 1.26 },      // many voices: a chorus third
  shadow: { root: 69, wave: 'sine', grit: 180, ratio: 0.5 },                   // your own voice, an octave under
};

/** A motif: a short signature of notes (semitones from `root`, one every `gap` seconds) on one timbre. */
export interface Motif { readonly root: number; readonly wave: OscillatorType; readonly steps: readonly number[]; readonly gap: number }

/** Each projection's motif, heard while it is near (AUDIO.md, "Motifs"). The shape says the pattern. */
export const PROJECTION_MOTIF: Readonly<Record<string, Motif>> = {
  doubt: { root: 523, wave: 'sine', steps: [0, 1, -1], gap: 0.1 },                 // a wavering question
  critic: { root: 330, wave: 'sawtooth', steps: [0, -5], gap: 0.12 },               // a sharp falling fourth
  panic: { root: 880, wave: 'square', steps: [0, 0, 0, 0], gap: 0.05 },             // a racing tick
  autopilot: { root: 392, wave: 'triangle', steps: [0, 7, 0, 7], gap: 0.12 },       // a machine's alternation
  craving: { root: 440, wave: 'sine', steps: [0, 3, 5], gap: 0.1 },                 // reaching up
  impulse: { root: 587, wave: 'square', steps: [0, 12], gap: 0.05 },                // a sudden jump
  avoidance: { root: 494, wave: 'sine', steps: [0, -2, -4], gap: 0.1 },             // slipping away
  procrastination: { root: 262, wave: 'triangle', steps: [0, 0, -2], gap: 0.2 },   // slow, then later
  'procrastination-b': { root: 330, wave: 'triangle', steps: [0, -2], gap: 0.22 },  // later
  'procrastination-c': { root: 392, wave: 'triangle', steps: [0], gap: 0.2 },       // later still
  distraction: { root: 659, wave: 'sine', steps: [0, 9, 4, 11], gap: 0.07 },        // scattered
  undertow: { root: 196, wave: 'sine', steps: [0, -1, -3], gap: 0.2 },              // pulling under
  rumination: { root: 349, wave: 'triangle', steps: [0, 2, 0, 2], gap: 0.14 },      // a loop
  scarcity: { root: 698, wave: 'square', steps: [0, 1], gap: 0.06 },                // tight
  resentment: { root: 233, wave: 'sawtooth', steps: [0, 6], gap: 0.18 },            // a held tritone
  gloom: { root: 220, wave: 'sine', steps: [0, -3, -7], gap: 0.19 },                // a minor descent
  'second-guessing': { root: 466, wave: 'sine', steps: [0, 2, -2], gap: 0.1 },      // back and forth
  alarm: { root: 932, wave: 'square', steps: [0, 5, 0, 5], gap: 0.06 },             // a siren
  backlog: { root: 174, wave: 'triangle', steps: [0, 0, 0], gap: 0.12 },            // knocks piling up
  noise: { root: 784, wave: 'sawtooth', steps: [0, 8, 3], gap: 0.04 },              // clutter
  perfectionism: { root: 523, wave: 'triangle', steps: [0, 4, 7, 12], gap: 0.09 },  // an exact arpeggio
  'not-yet': { root: 392, wave: 'sine', steps: [0, 5], gap: 0.3 },                  // held off, unresolved
  comparison: { root: 440, wave: 'sine', steps: [0, 0.5], gap: 0.1 },               // two tones almost the same
  'hall-of-mirrors': { root: 622, wave: 'sine', steps: [0, 7, 0, -5], gap: 0.08 },  // reflections
  paralysis: { root: 147, wave: 'sawtooth', steps: [0], gap: 0.5 },                 // one stuck note
  margin: { root: 294, wave: 'triangle', steps: [0, -12], gap: 0.15 },              // an edge, an octave down
  tribunal: { root: 196, wave: 'square', steps: [0, 0, -5], gap: 0.15 },            // two knocks and a fall
  dread: { root: 110, wave: 'sine', steps: [0, 1], gap: 0.3 },                     // a slow semitone
  reactivity: { root: 740, wave: 'square', steps: [0, 7], gap: 0.04 },              // a snap
  sulk: { root: 247, wave: 'sine', steps: [0, -2], gap: 0.3 },                      // a pout
  shoulds: { root: 440, wave: 'triangle', steps: [0, 0, 5], gap: 0.12 },            // "you should"
  dogma: { root: 165, wave: 'sawtooth', steps: [0, 7, 12], gap: 0.2 },              // rigid fifths
  burnout: { root: 311, wave: 'sawtooth', steps: [0, -4, -8], gap: 0.15 },          // fading down
  spark: { root: 1047, wave: 'sine', steps: [12, 7], gap: 0.05 },                   // a bright spark
  pretence: { root: 554, wave: 'sine', steps: [0, 4, 3], gap: 0.1 },                // major, then not
  shortcut: { root: 349, wave: 'triangle', steps: [0, 12, 24], gap: 0.03 },         // a skip
  numbness: { root: 131, wave: 'sine', steps: [0], gap: 0.4 },                      // dull
  cynicism: { root: 277, wave: 'square', steps: [0, -6], gap: 0.14 },               // a sneer
  isolation: { root: 330, wave: 'sine', steps: [0, 12], gap: 0.3 },                 // a far echo
  'what-if': { root: 415, wave: 'sine', steps: [0, 2, 4, 6], gap: 0.08 },           // a whole-tone question
};

/** Each friendly creature's idle voice, the same shape as a motif (AUDIO.md, "Creatures"). */
export const CREATURE_VOICE: Readonly<Record<string, Motif>> = {
  bubbler: { root: 660, wave: 'sine', steps: [0, 7], gap: 0.06 },
  chirper: { root: 1760, wave: 'sine', steps: [0, 5, 9], gap: 0.04 },
  cinderwalker: { root: 330, wave: 'triangle', steps: [0, -3], gap: 0.1 },
  delver: { root: 220, wave: 'triangle', steps: [0, -5], gap: 0.15 },
  drifter: { root: 880, wave: 'sine', steps: [0, 2], gap: 0.2 },
  ferryback: { root: 294, wave: 'sine', steps: [0, 4], gap: 0.25 },
  huddler: { root: 523, wave: 'sine', steps: [0, 0], gap: 0.1 },
  inkmite: { root: 1175, wave: 'square', steps: [0, 3], gap: 0.03 },
  leafling: { root: 988, wave: 'sine', steps: [0, 4, 7], gap: 0.06 },
  mossling: { root: 392, wave: 'triangle', steps: [0, 2], gap: 0.18 },
  rootling: { root: 262, wave: 'triangle', steps: [0, -2, 0], gap: 0.12 },
  'star-mite': { root: 1568, wave: 'sine', steps: [12, 19], gap: 0.05 },
  wonder: { root: 784, wave: 'sine', steps: [0, 4, 7, 11], gap: 0.08 },
};

/** A boss's motif while it is near: its voice two octaves up, root then its interval. */
export function bossMotif(v: BossVoice): Motif {
  return { root: v.root * 4, wave: v.wave, steps: [0, 12 * Math.log2(v.ratio)], gap: 0.16 };
}

/** The motif of any being: a projection's, a boss's (from its voice) or a creature's; null when it has none. */
export function motifOf(def: string): Motif | null {
  const boss = BOSS_VOICE[def];
  return PROJECTION_MOTIF[def] ?? (boss ? bossMotif(boss) : null) ?? CREATURE_VOICE[def] ?? null;
}

/** The frequency of a motif's i-th note. */
export const motifNote = (m: Motif, i: number) => m.root * Math.pow(2, m.steps[i] / 12);

/** When near beings may sing: within `range` blocks, one voice every `gap` seconds over all of them, each being at most once every `each` seconds. */
export interface VoiceRule { readonly range: number; readonly gap: number; readonly each: number }
export const MOTIF_RULE: VoiceRule = { range: 9, gap: 1.6, each: 7 };
export const CREATURE_RULE: VoiceRule = { range: 8, gap: 3, each: 12 };

/** What a voice scheduler remembers: when anyone last sang, and when each being did. */
export interface VoiceState { last: number; readonly each: Map<number, number> }
export const voiceState = (): VoiceState => ({ last: -Infinity, each: new Map() });

/** The nearest being that may sing now under `rule`, or null; a pick is written to `state`. Old entries are forgotten, so the map stays small. */
export function pickVoice<T extends { readonly id: number; readonly d: number }>(cands: readonly T[], now: number, state: VoiceState, rule: VoiceRule): T | null {
  for (const [id, at] of state.each) if (now - at >= rule.each) state.each.delete(id);
  if (now - state.last < rule.gap) return null;
  let best: T | null = null;
  for (const c of cands) if (c.d <= rule.range && !state.each.has(c.id) && (!best || c.d < best.d)) best = c;
  if (best) { state.last = now; state.each.set(best.id, now); }
  return best;
}

/** Entering a new floor (more dramatic than a step down): a low drop, then a struck chord one semitone lower for each
 *  floor, major near the top, minor in the middle circles and diminished in the deepest (the deeper, the darker). */
export function floorEnterVoice(depth: number): { root: number; steps: readonly number[]; drop: number } {
  const d = Math.max(0, Math.min(12, Math.round(depth)));
  const steps = d <= 4 ? [0, 4, 7] : d <= 8 ? [0, 3, 7] : [0, 3, 6];
  return { root: 392 * Math.pow(2, -d / 12), steps, drop: 58 - d * 1.5 };
}

/** The menu sounds. */
export type UiCue = 'move' | 'confirm' | 'back' | 'toggle';

/** The sound of a menu act (Game.act), or null for an act with its own sound (the restart's breath, the field of view tick) or none. */
export function uiCueFor(act: string): UiCue | null {
  if (act.startsWith('tab-')) return 'move';
  if (act === 'presence-offer-accept' || act.startsWith('presence-choice-')) return 'confirm';
  if (act === 'resume' || act === 'inventory' || act === 'presence-offer-decline') return 'back';
  return null;
}

/** A practice's stat changes, as the ticks that follow its fanfare: one rising tick per stat that went up and one falling
 *  per stat that went down, at most `STAT_TICKS` in all, ups first. */
export const STAT_TICKS = 4;
export function statTicks(changes: readonly { from: number; to: number }[]): ('up' | 'down')[] {
  const up = changes.filter(c => c.to > c.from).length, down = changes.filter(c => c.to < c.from).length;
  const out: ('up' | 'down')[] = [];
  for (let i = 0; i < up && out.length < STAT_TICKS; i++) out.push('up');
  for (let i = 0; i < down && out.length < STAT_TICKS; i++) out.push('down');
  return out;
}

/** The effects bus's level for the player's switch (src/audio/mix.ts): 1 heard, 0 muted. */
export const muteLevel = (muted: boolean) => (muted ? 0 : 1);
/** How fast the mute fades, per second (an exponential ease: about 0.25 s to silence, never a click). */
export const MUTE_RATE = 12;
/** One step of an exponential ease toward `target`. */
export const easeToward = (current: number, target: number, rate: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-rate * Math.max(0, dt)));

/** The voice budget (AUDIO.md, "Voice budget"): one event plays one voice, a voice holds at most this many
 *  oscillators and noise sources (three noises: an impact's transient, body and tail are each their own band), and the
 *  near beings' voices (motifs, creatures) keep to their schedulers. */
export const VOICE_BUDGET = { oscillators: 5, noises: 3, breaksPerFrame: 4 } as const;

// ---- Game feel (AUDIO.md, "Game feel"): every play varies a little, scales with its event, and a cue that fires again
// at once is quieter or dropped, so rapid events never stack into noise.

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** An event's size from 0 to 1: `x` from `lo` (0) to `hi` (1), clamped, so a small event is small and a huge one is capped. */
export const impactSize = (x: number, lo: number, hi: number) => (Number.isFinite(x) ? clamp01((x - lo) / (hi - lo)) : 0);

/** The splash: from the speed (blocks/s) the body meets the water at. A walk in (0) is a wade, a one-block hop (7.5) is
 *  about a third, a fall of seven blocks or more (20) is the biggest. */
export const SPLASH_SPEED = { lo: 1.5, hi: 20 } as const;
export const splashSize = (speed: number) => impactSize(Math.abs(speed), SPLASH_SPEED.lo, SPLASH_SPEED.hi);
/** Leaving the water: from the speed going up (a swim out is 5.2, a jump about 8). */
export const emergeSize = (vy: number) => impactSize(vy, 0, 9);
/** A hurt: from the damage (a half heart is 4, a heart 8): half a heart is the smallest, two hearts or more the biggest. */
export const hurtSize = (amount: number) => impactSize(amount, 4, 16);

export const DEEP_LANDING_SPEED = 18;
export function landingCue(speed: number): { deep: boolean; gain: number } {
  if (speed >= DEEP_LANDING_SPEED) return { deep: true, gain: 0.55 + 0.45 * impactSize(speed, DEEP_LANDING_SPEED, 28) };
  return { deep: false, gain: 0.45 + 0.55 * impactSize(speed, 2, 8.4) + 0.5 * impactSize(speed, 8.4, DEEP_LANDING_SPEED) };
}
export const thudGain = (speed: number) => Math.pow(Math.max(0.15, impactSize(speed, 2.5, 7.5)), 1.3);

/** The gain spread of one play: ±1.5 dB around 1, from one draw of the presentation stream (`r` in [0, 1)). */
export const GAIN_SPREAD_DB = 1.5;
export const variedGain = (r: number) => Math.pow(10, ((clamp01(r) * 2 - 1) * GAIN_SPREAD_DB) / 20);

/** How a cue that fires again soon is played: dropped within `gap` seconds of its last play, then quieter, back to full
 *  over `window` seconds (from `floor` of its level). */
export interface Retrigger { readonly gap: number; readonly window: number; readonly floor: number }

/** The level of a play `since` seconds after the cue's last play: 0 (dropped) inside the gap, 1 once the window is over. */
export function retriggerGain(since: number, r: Retrigger): number {
  if (!(since >= r.gap)) return 0;
  if (since >= r.window) return 1;
  return r.floor + (1 - r.floor) * (since - r.gap) / (r.window - r.gap);
}

/** The cues that can fire in quick runs (a stream of shots, mining, a chain of blasts, a pressed key that is refused). */
export const RETRIGGER: Readonly<Record<string, Retrigger>> = {
  'sfxWorld.creatureJoy': { gap: 0.2, window: 0.7, floor: 0.45 },
  'sfxWorld.noiseBuzz': { gap: 0.15, window: 0.45, floor: 0.4 },
  'sfxWorld.wormCut': { gap: 0.16, window: 0.58, floor: 0.5 },
  'sfxWorld.sandSettle': { gap: 0.18, window: 0.5, floor: 0.4 },
  'sfx3.buried': { gap: 0.14, window: 0.48, floor: 0.5 },
  // the shot: a short gap and a high floor, so a fast stream stays full and never stacks
  'sfx.shoot': { gap: 0.04, window: 0.22, floor: 0.7 },
  'sfx3.photoGone': { gap: 0.08, window: 0.4, floor: 0.6 },
  'sfx2.key': { gap: 0.06, window: 0.35, floor: 0.6 },
  'sfx3.heartPickup': { gap: 0.06, window: 0.35, floor: 0.6 },
  'sfx3.bombPickup': { gap: 0.06, window: 0.3, floor: 0.6 },
  'sfx.footstep': { gap: 0.16, window: 0.34, floor: 0.75 },
  'sfx.jump': { gap: 0.1, window: 0.4, floor: 0.6 },
  'sfx.land': { gap: 0.08, window: 0.35, floor: 0.6 },
  'sfx.thud': { gap: 0.1, window: 0.3, floor: 0.6 },
  'sfx.bounce': { gap: 0.03, window: 0.25, floor: 0.4 },
  'sfx.hit': { gap: 0.04, window: 0.3, floor: 0.6 },
  'sfx.break': { gap: 0.03, window: 0.25, floor: 0.6 },
  'sfx.kick': { gap: 0.05, window: 0.3, floor: 0.6 },
  'sfx.place': { gap: 0.05, window: 0.25, floor: 0.7 },
  'sfx.pickup': { gap: 0.04, window: 0.3, floor: 0.6 },
  'sfx.denied': { gap: 0.12, window: 0.5, floor: 0.5 },
  'sfx.mend': { gap: 0.04, window: 0.25, floor: 0.6 },
  'sfx.headbutt': { gap: 0.08, window: 0.3, floor: 0.6 },
  'sfx2.boom': { gap: 0.06, window: 0.5, floor: 0.55 },
  'sfx3.hurt': { gap: 0.08, window: 0.4, floor: 0.6 },
  'sfx3.splash': { gap: 0.15, window: 0.7, floor: 0.45 },
  'sfx3.emerge': { gap: 0.2, window: 0.7, floor: 0.45 },
  // the worm's rise (#648): a press each step at most; fast presses keep a full first rise and quieter echoes
  'sfx3.wormRise': { gap: 0.12, window: 0.6, floor: 0.5 },
  'sfx3.gulp': { gap: 0.1, window: 0.4, floor: 0.6 },
  'sfx3.catch': { gap: 0.06, window: 0.4, floor: 0.55 },
  'sfx3.hiss': { gap: 0.08, window: 0.5, floor: 0.5 },
  'sfxHeart.stoneHit': { gap: 0.08, window: 0.4, floor: 0.6 },
  'sfxHeart.reflect': { gap: 0.05, window: 0.3, floor: 0.6 },
};

const CHAKRA_ROOT_HZ = 196;
const CHAKRA_STEPS = [0, 2, 4, 5, 7, 9, 11] as const;

export function chakraPitch(step: number): number {
  const i = Math.min(CHAKRA_STEPS.length - 1, Math.max(0, Math.round(step)));
  return CHAKRA_ROOT_HZ * Math.pow(2, CHAKRA_STEPS[i] / 12);
}

export type HeartNotes = readonly [first: number, answer: number];
export const HEART_NOTES: Readonly<Record<HeartKind, HeartNotes>> = {
  red: [659, 1046.5],
  blue: [784, 1174.7],
  black: [440, 659.3],
  stone: [392, 587.3],
  blood: [466.2, 698.5],
  star: [987.8, 1568],
  berserker: [587.3, 880],
};
