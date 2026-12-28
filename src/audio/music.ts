// The music player (issue #217, docs/design/built/feel/music/README.md, the sotano-music skill). It plays the planner's
// cues (music-plan.ts) on its own bus, straight to the speakers: the effects' master (sfx.ts) never touches it, and it
// never touches the effects. Segments are fetched one at a time when a cue needs them (never at boot), decoded, and at
// most DECODED_CAP of them stay in memory. Clocks are the AudioContext's, so a suspended context or a hidden tab only
// stretches a silence, never skips one. Mute (mix.ts) fades the bus; the music keeps its place underneath.

import { soundFx } from '../core/fx';
import { zoneMusic, type ZoneId } from '../content/music/zones';
import { busShare, isMuted, onMixChange } from './mix';
import { MusicPlanner, type Cue, type Mood, type Plan, type Segment, type Situation } from './music-plan';
import { audioContext } from './sfx';
import { IlluminationPlayer } from './illumination-score';
import { RequiemPlayer } from './requiem';
import type { SongMode } from './song-chain';

/** The music bus level (the effects' master sits at 0.35). */
export const MUSIC_LEVEL = 0.32;
/** The bus level now: the music level times the player's general and music volumes (mix.ts). */
export const musicLevel = (): number => MUSIC_LEVEL * busShare('music');
/** Fades of the mute switch and of a stop, in seconds. */
export const MUTE_FADE = 1.2;
/** A change of the volume sliders: quick enough to follow a drag, never a click. */
export const VOLUME_RAMP = 0.15;
export const STOP_FADE = 1.5;
export const OUTER_RELEASE_SECONDS = .4;
/** Decoded segments kept in memory (a 30 s stereo buffer is about 10 MB). */
export const DECODED_CAP = 3;
/** Seconds a new place must hold before its music takes over (a doorway is not a journey). */
export const PLACE_SETTLE = 2;
/** Retry period while the audio is still locked or the manifest is loading. */
const RETRY_MS = 500;

type Kind = Situation['kind'] | 'outer-boss' | 'boss-resume';
interface Voice { src: AudioBufferSourceNode; gain: GainNode; cue: Cue }

const base = () => `${import.meta.env?.BASE_URL ?? '/'}audio/music/`;

let ctx: AudioContext | null = null;
let bus: GainNode | null = null;
let planner: MusicPlanner | null = null;
let manifest: Promise<void> | null = null;
let voice: Voice | null = null;
let mood: Mood = 'ambient';
let zone: ZoneId = 'landing';
let candidate: { id: ZoneId; since: number } | null = null;
let meditating = false;
let firstBossDone = false;
let dungeonBossActive = false;
let outerEpic = false;
let outerOwnsBoss = false;
let outerRelease = 0;
/** The audio-clock tails already being faded and the barrier left by releasing an outer boss. */
let bossTailUntil = 0;
let bossReentryAfter = 0;
/** Bumped by every new plan: a timer or a fetch of an older plan does nothing. */
let gen = 0;
let pending: Exclude<Kind, 'next' | 'enter'> | null = null;
/** A cue that could not start while muted: the next one is asked for on unmute. */
let heldByMute = false;
let retry: ReturnType<typeof setTimeout> | null = null;
const decoded = new Map<string, AudioBuffer>();
const loading = new Map<string, Promise<AudioBuffer>>();
export type Hold = 'pause' | 'blur' | 'hidden';
const holds = new Set<Hold>();
let frozen = false;
let ending = false;
let dreaming = false;
let journey: { media:HTMLAudioElement; gain:GainNode; source:MediaElementAudioSourceNode } | null = null;
let requiem: RequiemPlayer | null = null;
let climbedOn: number | null = null;
function startRequiem(mode: SongMode): boolean {
  if (requiem?.mode === mode) return true;
  if (dreaming || ending || meditating || !outputReady() || !ctx || ctx.state !== 'running' || !bus) return false;
  endRequiem(STOP_FADE, false);
  endJourney(false);
  gen++; pending = null; heldByMute = false;
  dungeonBossActive = outerOwnsBoss = false;
  outerRelease++;
  fadeOut(STOP_FADE);
  mood = 'ambient';
  requiem = new RequiemPlayer(ctx, bus, mode);
  return true;
}
function endRequiem(seconds: number, resume: boolean) {
  climbedOn = null;
  if (!requiem) return;
  requiem.stop(seconds);
  requiem = null;
  if (resume && !meditating && !ending) { mood = 'ambient'; ask('enter'); }
}
function endJourney(resume:boolean) {
  const j=journey; if (!j || !ctx) return;
  journey=null; const t=now();
  j.gain.gain.cancelScheduledValues(t); j.gain.gain.setValueAtTime(j.gain.gain.value,t);
  j.gain.gain.linearRampToValueAtTime(0,t+STOP_FADE);
  when(t+STOP_FADE,()=>true,()=>{j.media.pause(); j.source.disconnect(); j.gain.disconnect(); j.media.removeAttribute('src'); j.media.load();});
  if(resume && !meditating && !ending) {mood='ambient'; ask('enter');}
}
function startJourney() {
  if (journey) return true; // Another departure while the full track is still playing must not restart it.
  if (dreaming || requiem || ending || meditating || dungeonBossActive || outerEpic || outerOwnsBoss || !outputReady() || !ctx || !bus) return false;
  gen++; pending=null; heldByMute=false; fadeOut(STOP_FADE);
  const media=new Audio(), source=ctx.createMediaElementSource(media), gain=ctx.createGain();
  media.preload='none'; media.loop=false;
  media.src=`${import.meta.env?.BASE_URL ?? '/'}audio/journeys/something-on-the-horizon.mp3`;
  source.connect(gain).connect(bus);
  const t=now(); gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+STOP_FADE);
  const item={media,gain,source}; journey=item;
  media.onended=()=>{if(journey!==item)return;endJourney(true);};
  media.onerror=()=>{if(journey===item)endJourney(true);};
  if(holds.size===0) void media.play().catch(()=>{if(journey===item)endJourney(true);});
  return true;
}

let endingVoice: IlluminationPlayer | null = null;

function freeze() {
  const c = ctx;
  if (!c) return;
  if (holds.size > 0 && c.state === 'running') { frozen = true; void c.suspend(); }
  else if (holds.size === 0 && frozen) { frozen = false; if (c.state === 'suspended') void c.resume(); }
}

/** The game owns one shared audio context; the score uses this regular music output without fetching anything. */
function outputReady(): boolean {
  const c = audioContext();
  if (!c) return false;
  if (!bus || ctx !== c) {
    ctx = c;
    bus = c.createGain();
    bus.gain.value = isMuted('music') ? 0 : musicLevel();
    lastMuted = isMuted('music');
    bus.connect(c.destination);
    onMixChange(mixChanged);
    freeze();
  }
  return true;
}

/** The normal cues additionally need the segment manifest. The finale never waits on the network. */
function ready(): boolean {
  if (!outputReady()) return false;
  if (!manifest) {
    manifest = fetch(`${base()}manifest.json`).then(r => r.json()).then((m: { segments: Segment[] }) => {
      planner = new MusicPlanner(m.segments, soundFx.random);
    }).catch(() => { manifest = null; });
  }
  return !!planner;
}

/** Ask for `kind` now, or as soon as the audio and the manifest are ready. */
function ask(kind: Kind) {
  if (dreaming) {
    if (kind !== 'next' && kind !== 'enter') pending = kind;
    return;
  }
  if (journey || requiem || ending || (meditating && kind !== 'meditation-end')) return;
  if (!ready()) {
    if (kind !== 'next' && kind !== 'enter') pending = kind;
    // locked audio is retried by the next call (place() runs every frame); a manifest on its way, by a timer
    if (audioContext() && !retry) retry = setTimeout(() => { retry = null; if (pending) ask(pending); }, RETRY_MS);
    return;
  }
  pending = null;
  const current = zoneMusic(kind === 'meditation-end' ? 'sanctuary' : zone);
  // The recurring outer cue includes a non-boss port dive. Keep it on its original theme.
  const exteriorCue = kind === 'outer-boss' || (kind === 'next' && outerOwnsBoss && !dungeonBossActive);
  const z = exteriorCue ? { ...current, boss: { ...current.boss, pool: 'epic' as const } } : current;
  const s: Situation = (kind === 'outer-boss' || kind === 'boss-resume') ? { kind: 'boss', zone: z, first: true }
    : kind === 'boss' ? { kind, zone: z, first: !firstBossDone }
    : kind === 'next' ? { kind, zone: z, mood, steady: exteriorCue } : { kind, zone: z };
  const plan = planner!.plan(s);
  if (plan.kind === 'play') {
    if (kind === 'boss' || kind === 'boss-resume') { firstBossDone = true; outerOwnsBoss = false; }
    if (kind === 'outer-boss') outerOwnsBoss = true;
  }
  apply(plan);
}

function apply(plan: Plan) {
  if (plan.kind === 'keep') return;
  const g = ++gen;
  if (plan.kind === 'quiet') {
    fadeOut(plan.fadeOut);
    mood = 'ambient';
    at(now() + plan.wait, g, () => ask('next'));
    return;
  }
  const cue = plan.cue;
  mood = cue.mood;
  // the music playing gives way: over the new fade when it comes at once, over a stop fade before a silence
  if (!cue.steady) fadeOut(cue.silence > 0 ? STOP_FADE : Math.max(cue.fadeIn, 0.8));
  const delayUntil = cue.mood === 'boss' ? bossReentryAfter : 0;
  at(Math.max(now() + cue.silence, delayUntil), g, () => void start(cue, g, delayUntil));
}

async function start(cue: Cue, g: number, notBefore: number) {
  if (isMuted('music')) { heldByMute = true; return; }
  let buffer: AudioBuffer;
  try { buffer = await load(cue.segment); } catch { if (g === gen) at(now() + 10, g, () => ask('next')); return; }
  if (g !== gen || !ctx || !bus) return;
  const t = Math.max(now(), notBefore), offset = Math.min(cue.offset, Math.max(0, buffer.duration - 1));
  const play = buffer.duration - offset, fadeIn = Math.min(cue.fadeIn, play / 3), tail = Math.min(cue.fadeOut, play / 3);
  const src = ctx.createBufferSource(), gain = ctx.createGain();
  src.buffer = buffer;
  if (cue.steady) { fadeOut(fadeIn, true); evenPower(gain.gain, t, fadeIn, 1, true); }
  else {
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(1, t + fadeIn);
  }
  gain.gain.setValueAtTime(1, t + play - tail);
  gain.gain.linearRampToValueAtTime(0, t + play);
  src.connect(gain).connect(bus);
  src.start(t, offset);
  src.stop(t + play + 0.05);
  src.onended = () => { src.disconnect(); gain.disconnect(); if (voice?.src === src) voice = null; };
  voice = { src, gain, cue };
  // the next extract is planned as this one starts to fade, so a fight's music runs on without a gap
  at(t + play - tail, g, () => ask('next'));
  if (outerOwnsBoss && planner) {
    const next = planner.following(planner.pool('epic'));
    if (next) at(t + play / 2, g, () => { void load(next).catch(() => {}); });
  }
}

function evenPower(param: AudioParam, t: number, seconds: number, level: number, rising: boolean) {
  param.setValueAtTime(rising ? 0 : level, t);
  for (let i = 1; i <= 8; i++) {
    const a = i / 8 * Math.PI / 2;
    param.linearRampToValueAtTime(level * (rising ? Math.sin(a) : Math.cos(a)), t + seconds * i / 8);
  }
}

function fadeOut(seconds: number, even = false) {
  const v = voice;
  if (!v || !ctx) return;
  voice = null;
  const t = now(), g = v.gain.gain;
  const level = g.value;
  g.cancelScheduledValues(t);
  if (even) evenPower(g, t, seconds, level, false);
  else { g.setValueAtTime(level, t); g.linearRampToValueAtTime(0, t + seconds); }
  const stop = t + seconds + 0.05;
  if (v.cue.mood === 'boss') bossTailUntil = Math.max(bossTailUntil, stop);
  try { v.src.stop(stop); } catch { /* already stopped */ }
}

/** Decoded segments, the oldest evicted past DECODED_CAP. */
function load(seg: Segment): Promise<AudioBuffer> {
  const hit = decoded.get(seg.id);
  if (hit) { decoded.delete(seg.id); decoded.set(seg.id, hit); return Promise.resolve(hit); }
  let p = loading.get(seg.id);
  if (!p) {
    const c = ctx!;
    p = fetch(`${base()}${seg.file}`).then(r => { if (!r.ok) throw new Error(`${seg.file}: ${r.status}`); return r.arrayBuffer(); })
      .then(b => c.decodeAudioData(b))
      .then(buf => {
        decoded.set(seg.id, buf);
        while (decoded.size > DECODED_CAP) decoded.delete(decoded.keys().next().value!);
        return buf;
      })
      .finally(() => loading.delete(seg.id));
    loading.set(seg.id, p);
  }
  return p;
}

const now = () => ctx?.currentTime ?? 0;

/** Runs `fn` when the AudioContext's clock reaches `t`, if no newer plan came meanwhile. A suspended context stops its
 *  clock, and a hidden tab slows timers: the timer simply checks again until the music's own time has come. */
function at(t: number, g: number, fn: () => void) {
  when(t, () => g === gen, fn);
}

function when(t: number, valid: () => boolean, fn: () => void) {
  const tick = () => {
    if (!valid()) return;
    const left = t - now();
    if (left > 0.02) { setTimeout(tick, Math.max(250, left * 1000)); return; }
    fn();
  };
  setTimeout(tick, Math.max(0, (t - now()) * 1000));
}

let lastMuted = isMuted('music');
function mixChanged() {
  if (!bus || !ctx) return;
  const muted = isMuted('music'), t = now(), g = bus.gain;
  // a mute fades over MUTE_FADE; a volume slider moves quickly, so a drag is followed
  const ramp = muted !== lastMuted ? MUTE_FADE : VOLUME_RAMP;
  lastMuted = muted;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(muted ? 0 : musicLevel(), t + ramp);
  if (!muted && heldByMute) { heldByMute = false; if (!voice && !meditating) ask('next'); }
}

/** The music player's API: the game calls these from the moments that know (game.ts, meditation-view.ts). */
export const music = {
  /** A new run begins (the landing's play or a new run). The first boss of the run will always play. */
  runStart() {
    endRequiem(STOP_FADE, false);
    endJourney(false);
    music.endIllumination();
    firstBossDone = false;
    dungeonBossActive = false;
    outerEpic = false;
    outerOwnsBoss = false;
    outerRelease++;
    meditating = false;
    mood = 'ambient';
    ask('run-start');
  },
  dreamStart() {
    endRequiem(STOP_FADE, false);
    endJourney(false);
    dreaming = true;
    gen++;
    heldByMute = false;
    fadeOut(STOP_FADE);
    mood = 'ambient';
  },
  dreamEnd() {
    if (!dreaming) return;
    dreaming = false;
    const due = pending ?? 'run-start';
    pending = null;
    ask(due);
  },
  get inDream() { return dreaming; },
  output(): AudioNode | null {
    return outputReady() ? bus : null;
  },
  /** Surface travel: one uncut song, even if the player walks home. */
  journey(event: 'start' | 'stop'): boolean {
    if (event === 'start') return startJourney();
    endJourney(true);
    return true;
  },
  cave(on: boolean, level = 1) {
    if (on) { if (startRequiem('loop')) { requiem!.level(level, 0.6); requiem!.update(); } }
    else if (requiem?.mode === 'loop') endRequiem(STOP_FADE, false);
  },
  climb(checkpoint: number | null) {
    if (!startRequiem('climb')) return;
    if (checkpoint !== null && checkpoint !== climbedOn) requiem!.reach(checkpoint);
    climbedOn = checkpoint;
    requiem!.update();
  },
  climbLeave() { if (requiem?.mode === 'climb') endRequiem(STOP_FADE, true); },
  songLevel(level: number, seconds: number) { requiem?.level(level, seconds); },
  /** A stitched-in scene, not a zone. Invalidate queued cues without resetting the player's music settings. */
  illumination(elapsed: number, afterlightClock: number | null = null) {
    endRequiem(1.9, false);
    endJourney(false);
    if (!ending) {
      ending = true;
      dungeonBossActive = false;
      outerOwnsBoss = false;
      outerRelease++;
      gen++;
      pending = null;
      heldByMute = false;
      if (retry) clearTimeout(retry);
      retry = null;
      fadeOut(1.9);
    }
    const afterlight = afterlightClock !== null;
    if (endingVoice && endingVoice.afterlight !== afterlight) {
      endingVoice.stop();
      endingVoice = null;
    }
    if (!endingVoice && outputReady() && ctx?.state === 'running') endingVoice = new IlluminationPlayer(ctx, bus!, afterlight);
    endingVoice?.advance(afterlightClock ?? elapsed);
  },
  endIllumination() {
    ending = false;
    endingVoice?.stop();
    endingVoice = null;
  },
  /** A room seals with projections in it (or a challenge room starts). */
  combat() { if (!journey && mood === 'ambient') ask('combat'); },
  /** A boss room seals with its boss. */
  boss() {
    endRequiem(STOP_FADE, false);
    endJourney(false);
    dungeonBossActive = true;
    // A real dungeon boss takes over an already-playing copy of the same theme without restarting it.
    if (outerOwnsBoss) { outerOwnsBoss = false; firstBossDone = true; }
    else if (mood !== 'boss') ask('boss');
  },
  /** The same cue for the three recurring outer encounters. Not a dungeon first-boss roll or reset. */
  outerEpic(on: boolean, immediate = false) {
    if (outerEpic === on && !(immediate && outerOwnsBoss)) return;
    outerEpic = on;
    const release = ++outerRelease;
    if (on) {
      endJourney(false);
      // A genuine dungeon boss that is waiting for the manifest also has first claim.
      if (!dungeonBossActive && mood !== 'boss') ask('outer-boss');
      return;
    }
    if (pending === 'outer-boss') pending = null;
    if (!outerOwnsBoss) return;
    const finish = () => {
      if (!outerOwnsBoss) return; // the regular boss or a cinematic took ownership instead
      outerOwnsBoss = false;
      if (meditating || ending || mood !== 'boss') return;
      ask('fight-end');
      bossReentryAfter = Math.max(bossReentryAfter, bossTailUntil);
    };
    if (immediate) finish();
    else when(now() + OUTER_RELEASE_SECONDS, () => release === outerRelease, finish);
  },
  /** The fight is over (the room cleared, the boss overcome). */
  fightEnd(source: 'room' | 'boss' = 'room') {
    // A room or challenge may clear while the dungeon boss still lives.
    if (source === 'boss') {
      dungeonBossActive = false;
      if (pending === 'boss' || pending === 'boss-resume') pending = null;
    } else if (dungeonBossActive) return;
    if (outerEpic || outerOwnsBoss) {
      if (source === 'boss' && outerEpic) {
        if (mood === 'boss') outerOwnsBoss = true;
        else ask('outer-boss'); // a live outdoor claim may now replace the cancelled pending dungeon cue
      }
      return;
    }
    if (mood !== 'ambient') ask('fight-end');
    else if (pending === 'combat' || pending === 'boss' || pending === 'boss-resume') pending = null;
  },
  /** The player's place, every frame or so (place.ts). A new place with another pool takes over once it has settled. */
  place(id: ZoneId, nowMs: number) {
    if (pending && !retry) ask(pending);
    if (id === zone) { candidate = null; return; }
    if (!candidate || candidate.id !== id) { candidate = { id, since: nowMs }; return; }
    if (nowMs - candidate.since < PLACE_SETTLE * 1000) return;
    const before = zoneMusic(zone).ambient.pool;
    zone = id;
    candidate = null;
    if (mood === 'ambient' && !meditating && zoneMusic(id).ambient.pool !== before) ask('enter');
  },
  hold(reason: Hold, on: boolean) {
    if (on) holds.add(reason); else holds.delete(reason);
    if(journey) { if(holds.size) journey.media.pause(); else void journey.media.play().catch(()=>{}); }
    freeze();
  },
  /** The Sanctuary opens: the music stops. */
  meditationOpen() {
    endRequiem(STOP_FADE, false);
    endJourney(false);
    meditating = true;
    outerOwnsBoss = false;
    outerRelease++;
    gen++;
    pending = null;
    fadeOut(STOP_FADE);
    bossReentryAfter = Math.max(bossReentryAfter, bossTailUntil);
    mood = 'ambient';
  },
  /** The Sanctuary closes: the music comes back later, unannounced, at a random point. */
  meditationClose() {
    if (!meditating) return;
    meditating = false;
    ask(dungeonBossActive ? 'boss-resume' : outerEpic ? 'outer-boss' : 'meditation-end');
  },
};

if (typeof window !== 'undefined') {
  window.addEventListener('blur', () => music.hold('blur', true));
  window.addEventListener('focus', () => music.hold('blur', false));
  document.addEventListener('visibilitychange', () => music.hold('hidden', document.hidden));
}

