// No sound may leave a loop running (issue #617): every oscillator and buffer source the effects build has a stop time
// after its start, however the cues overlap, retrigger, slow down, meet the mute or belong to a Sanctuary sitting. The
// offline stand-in for WebAudio (tests/helpers/offline-audio.ts) records each source's start and stop on the audio clock.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeContext, FakeNode, FakeParam } from './helpers/offline-audio';
import { seedFx } from '../src/core/fx';
import { CUE_FAMILY } from '../src/audio/cues';
import * as audio from '../src/audio/sfx';
import { setMuted } from '../src/audio/mix';
import { MeditationAudio } from '../src/audio/meditation';
import { SEQUENCE, SEQUENCE_IDS } from '../src/content/presences/meditations';

let ctx: FakeContext;

/** A node that passes its input on: the parts of the Sanctuary's bus that the stand-in does not model. */
class Through extends FakeNode { process(x: number) { return x; } }

beforeAll(() => {
  vi.stubGlobal('AudioContext', class extends FakeContext {
    constructor() { super(); ctx = this; }
    createDynamicsCompressor() {
      return Object.assign(new Through(this), { threshold: new FakeParam(0), ratio: new FakeParam(1), attack: new FakeParam(0), release: new FakeParam(0) });
    }
    createConvolver() { return Object.assign(new Through(this), { buffer: null as unknown }); }
    createOscillator() { return Object.assign(super.createOscillator(), { detune: new FakeParam(0) }); }
  });
  seedFx(617);
  audio.unlockAudio();
});

beforeEach(() => {
  ctx.currentTime = 1;
});

interface Timed { constructor: { name: string }; t0: number; t1: number }
const isSource = (n: FakeNode) => n.constructor.name === 'Osc' || n.constructor.name === 'BufSrc';

/** The sources built since `mark` that do not stop after they start. */
function unstoppedSince(mark: number, label: string): string[] {
  const bad: string[] = [];
  for (const n of ctx.nodes.slice(mark)) {
    if (!isSource(n)) continue;
    const s = n as unknown as Timed;
    if (!Number.isFinite(s.t1) || !(s.t1 > s.t0)) bad.push(`${label}: ${s.constructor.name} start ${s.t0} stop ${s.t1}`);
  }
  return bad;
}

/** Runs `play` and returns the sources it built that do not stop after they start. */
function unstopped(play: () => void, label = ''): string[] {
  const mark = ctx.nodes.length;
  play();
  return unstoppedSince(mark, label);
}

/** Arguments for the cues that take one; every other cue is called with none. */
const ARGS: Record<string, unknown[]> = {
  'sfx.shoot': ['negative'], 'sfx.footstep': ['stone'], 'sfx.hit': [2], 'sfx.break': [2], 'sfx3.bell': ['in'], 'sfx3.fov': [true],
  'sfx3.hiss': [true], 'sfx3.polarity': [true], 'sfx3.launch': [true], 'sfx3.splash': [20], 'sfx3.emerge': [8], 'sfx3.hurt': [0, 16],
  'sfx3.celestialBells': [[0, 0.4]], 'sfxWorld.floor': [12], 'sfxBoss.defeat': ['resistance'], 'sfxStat.changes': [[{ from: 0, to: 1 }]],
  'sfxWorld.wormCut': [0, 0, 0], 'sfxWorld.sandSettle': [0, 0, 0],
  'sfxUi.play': ['confirm'], 'sfxHeart.collected': ['stone'],
};

/** The function a cue's name points to ('sfx2.boom' → audio.sfx2.boom), called with its arguments. */
function cuePlay(name: string): () => void {
  const [group, fn] = name.split('.');
  const table = (audio as unknown as Record<string, Record<string, (...a: unknown[]) => void>>)[group];
  const f = table[fn];
  return () => f(...(ARGS[name] ?? []));
}

describe('no loop outlives its stop', () => {
  it('every cue in the design table, played overlapping (3 ms apart), stops every source it builds', () => {
    const bad: string[] = [];
    for (const name of Object.keys(CUE_FAMILY)) {
      bad.push(...unstopped(cuePlay(name), name));
      ctx.currentTime += 0.003;
    }
    expect(bad).toEqual([]);
  });

  it('the placed sounds, the boss voices, the motifs and the creatures stop too, overlapping', () => {
    const plays: [string, () => void][] = [
      ['omen', () => audio.spatial.omenHum(0, 0, 0, 'wall')], ['breach', () => audio.spatial.breach(0, 0, 0)],
      ['slam', () => audio.spatial.slam(0, 0, 0)], ['swell', () => audio.spatial.swell()],
      ['motif', () => audio.spatial.motif('doubt', 0, 0, 0)], ['creature', () => audio.spatial.creature('bubbler', 0, 0, 0)],
      ['boss windup', () => audio.spatial.cue('windup', 0, 0, 0, 'resistance')], ['boss strike', () => audio.spatial.cue('strike', 0, 0, 0, 'resistance')],
      ['boss motif', () => audio.spatial.motif('shadow', 0, 0, 0)],
    ];
    for (const kind of ['line', 'ring', 'field', 'pull', 'sweep', 'bolt', 'leap', 'hide', 'chirp', 'phase', 'windup', 'quake', 'falter', 'omen'])
      plays.push([`cue ${kind}`, () => audio.spatial.cue(kind, 0, 0, 0)]);
    const bad: string[] = [];
    for (const [name, play] of plays) {
      bad.push(...unstopped(play, name));
      ctx.currentTime += 0.003;
    }
    expect(bad).toEqual([]);
  });

  it('a fast stream of one cue (the retrigger rule drops and quiets the repeats) leaves no source running', () => {
    const bad: string[] = [];
    for (let i = 0; i < 300; i++) {
      ctx.currentTime += 0.004;
      bad.push(...unstopped(() => audio.sfx.shoot(i % 2 ? 'positive' : 'negative'), `shot ${i}`));
      bad.push(...unstopped(() => audio.sfx.hit(i % 4), `hit ${i}`));
    }
    expect(bad).toEqual([]);
  });

  it('the world running slowed stretches every voice, and each one still stops', () => {
    audio.setWorldTimeScale(0.5);
    try {
      const bad: string[] = [];
      for (const name of Object.keys(CUE_FAMILY)) {
        bad.push(...unstopped(cuePlay(name), `slowed ${name}`));
        ctx.currentTime += 0.003;
      }
      // the tremor's noise is 2.8 s: the slow stretches it past the three-second loop, which must stop too
      bad.push(...unstopped(() => audio.sfx3.tremor(), 'slowed tremor'));
      expect(bad).toEqual([]);
    } finally {
      audio.setWorldTimeScale(1);
    }
  });

  it('a Sanctuary sitting stops its drone, pad, LFOs and noise bed with the sitting, in every texture', () => {
    const bad: string[] = [];
    for (const id of SEQUENCE_IDS) {
      const med = new MeditationAudio();
      const mark = ctx.nodes.length;
      ctx.currentTime += 1;
      med.start(SEQUENCE[id], 0.5);
      med.tick(1);
      ctx.currentTime += 2;
      med.start(SEQUENCE[id]); // a second sitting releases the first
      ctx.currentTime += 1;
      med.end();
      bad.push(...unstoppedSince(mark, `${id} sitting then end`));
      ctx.currentTime += 1;
      const stopMark = ctx.nodes.length;
      med.start(SEQUENCE[id]);
      med.stop();
      bad.push(...unstoppedSince(stopMark, `${id} sitting then stop`));
    }
    // not vacuous: the sittings built drones, pads, bells and (for the textured ones) noise beds
    expect(ctx.nodes.filter(n => n.constructor.name === 'BufSrc').length).toBeGreaterThan(0);
    expect(ctx.nodes.filter(isSource).length).toBeGreaterThan(200);
    expect(bad).toEqual([]);
  });

  it('a muted and faded effects bus builds no new voice, so nothing is left running', () => {
    setMuted('sfx', true);
    try {
      for (let i = 0; i < 4; i++) audio.easeMaster(1);
      const mark = ctx.nodes.length;
      audio.sfx.shoot();
      audio.sfx3.splash(20);
      audio.spatial.cue('strike', 0, 0, 0, 'resistance');
      expect(ctx.nodes.slice(mark).filter(isSource)).toEqual([]);
    } finally {
      setMuted('sfx', false);
    }
  });
});
