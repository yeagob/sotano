// The effects rendered offline (tests/helpers/offline-audio.ts) and measured before the master's level: the splash's
// size and headroom, the retrigger rule and the level of each family (docs/design/built/feel/AUDIO.md, "Game feel").
// AUDIO_TABLE=<file> writes the peak and RMS of every cue (the audit table).
import { writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { FakeContext, measure, renderInto, type FakeNode } from './helpers/offline-audio';
import { seedFx } from '../src/core/fx';
import * as audio from '../src/audio/sfx';
import { CUE_FAMILY, GAIN_SPREAD_DB, RETRIGGER, retriggerGain, splashSize, variedGain } from '../src/audio/cues';

let ctx: FakeContext;
let master: FakeNode;

beforeAll(() => {
  vi.stubGlobal('AudioContext', class extends FakeContext { constructor() { super(); ctx = this; } });
  seedFx(217);
  audio.unlockAudio();
  master = ctx.nodes.find(n => n.constructor.name === 'Gain')!;
});

/** Plays `play` at a fresh time (far from the last play, so no retrigger rule touches it) and measures it. */
let clock = 0;
function render(play: () => void, seconds = 3, gap = 10) {
  clock += gap;
  ctx.currentTime = clock;
  const mark = ctx.nodes.length;
  play();
  return measure(renderInto(ctx, master, mark, seconds));
}

const CUES: [string, () => void][] = [
  ['sfx.shoot', () => audio.sfx.shoot()], ['sfx.hit', () => audio.sfx.hit(1)], ['sfx.break', () => audio.sfx.break(1)],
  ['sfx.pickup', () => audio.sfx.pickup()], ['sfx.kick', () => audio.sfx.kick()], ['sfx.place', () => audio.sfx.place()],
  ['sfx.denied', () => audio.sfx.denied()], ['sfx.select', () => audio.sfx.select()], ['sfx.mend', () => audio.sfx.mend()],
  ['sfx.headbutt', () => audio.sfx.headbutt()],
  ...Object.keys(audio.sfx2).map(k => [`sfx2.${k}`, () => (audio.sfx2 as Record<string, () => void>)[k]()] as [string, () => void]),
  ['sfx3.bell', () => audio.sfx3.bell('rest')], ['sfx3.hurt', () => audio.sfx3.hurt(0)], ['sfx3.heal', () => audio.sfx3.heal()],
  ['sfx3.bombPickup', () => audio.sfx3.bombPickup()], ['sfx3.phaseStart', () => audio.sfx3.phaseStart()], ['sfx3.phaseTick', () => audio.sfx3.phaseTick()],
  ['sfx3.fuse', () => audio.sfx3.fuse()], ['sfx3.spawn', () => audio.sfx3.spawn()], ['sfx3.dissolve', () => audio.sfx3.dissolve()],
  ['sfx3.seal', () => audio.sfx3.seal()], ['sfx3.clear', () => audio.sfx3.clear()], ['sfx3.rumble', () => audio.sfx3.rumble()],
  ['sfx3.tremor', () => audio.sfx3.tremor()], ['sfx3.polarity', () => audio.sfx3.polarity(false)], ['sfx3.dash', () => audio.sfx3.dash()],
  ['sfx3.launch', () => audio.sfx3.launch(false)], ['sfx3.loveBoom', () => audio.sfx3.loveBoom()], ['sfx3.converted', () => audio.sfx3.converted()],
  ['sfx3.achievement', () => audio.sfx3.achievement()], ['sfx3.celestialBells', () => audio.sfx3.celestialBells([0])],
  ['sfx3.relapsed', () => audio.sfx3.relapsed()], ['sfx3.judge', () => audio.sfx3.judge()], ['sfx3.death', () => audio.sfx3.death()],
  ['sfx3.reveal', () => audio.sfx3.reveal()], ['sfx3.hiss', () => audio.sfx3.hiss(false)], ['sfx3.catch', () => audio.sfx3.catch()],
  ['sfx3.splash (walk in)', () => audio.sfx3.splash(0)], ['sfx3.splash (hop, 7.5)', () => audio.sfx3.splash(7.5)],
  ['sfx3.splash (fall, 20)', () => audio.sfx3.splash(20)], ['sfx3.emerge (swim out, 5.2)', () => audio.sfx3.emerge(5.2)], ['sfx3.gulp', () => audio.sfx3.gulp()], ['sfx3.creak', () => audio.sfx3.creak()],
  ['sfx3.spit', () => audio.sfx3.spit()], ['sfx3.restart', () => audio.sfx3.restart()], ['sfx3.fov', () => audio.sfx3.fov(true)],
  ...Object.keys(audio.sfxHeart).map(k => [`sfxHeart.${k}`, () => (audio.sfxHeart as Record<string, () => void>)[k]()] as [string, () => void]),
  ...Object.keys(audio.sfxKairos).map(k => [`sfxKairos.${k}`, () => (audio.sfxKairos as Record<string, () => void>)[k]()] as [string, () => void]),
  ['sfxBoss.defeat', () => audio.sfxBoss.defeat('resistance')], ['sfxWorld.floor', () => audio.sfxWorld.floor(6)],
  ['sfxUi.confirm', () => audio.sfxUi.play('confirm')], ['sfxStat.changes', () => audio.sfxStat.changes([{ from: 0, to: 1 }])],
  ['sfxStat.synergy', () => audio.sfxStat.synergy()],
  ['spatial.omen', () => audio.spatial.omenHum(0, 0, 0, 'floor')], ['spatial.breach', () => audio.spatial.breach(0, 0, 0)],
  ['spatial.slam', () => audio.spatial.slam(0, 0, 0)], ['spatial.swell', () => audio.spatial.swell()],
  ...['line', 'ring', 'field', 'pull', 'sweep', 'bolt', 'leap', 'hide', 'chirp', 'phase', 'windup', 'quake', 'falter']
    .map(k => [`cue.${k}`, () => audio.spatial.cue(k, 0, 0, 0)] as [string, () => void]),
  ['boss.resistance.windup', () => audio.spatial.cue('windup', 0, 0, 0, 'resistance')],
  ['boss.resistance.strike', () => audio.spatial.cue('strike', 0, 0, 0, 'resistance')],
  ['motif.doubt', () => audio.spatial.motif('doubt', 0, 0, 0)], ['creature.bubbler', () => audio.spatial.creature('bubbler', 0, 0, 0)],
];

describe('the cues rendered offline', () => {
  it('every cue makes a sound and none clips before the master', () => {
    const rows: string[] = [];
    for (const [name, play] of CUES) {
      const m = render(play);
      rows.push(`| ${name} | ${m.peak} | ${m.rms} | ${m.length.toFixed(2)} |`);
      expect(m.peak, name).toBeGreaterThan(-40);
      expect(m.peak, name).toBeLessThan(0);
    }
    if (process.env.AUDIO_TABLE) writeFileSync(process.env.AUDIO_TABLE, ['| Cue | Peak dB | RMS dB | Length s |', '|---|---|---|---|', ...rows].join('\n'));
  });
});

/** The mean of a few plays (the level spread is ±1.5 dB a play). */
function mean(play: () => void, n = 6) {
  let peak = 0, rms = 0, length = 0;
  for (let i = 0; i < n; i++) { const m = render(play); peak += m.peak / n; rms += m.rms / n; length = Math.max(length, m.length); }
  return { peak, rms, length };
}

describe('the splash', () => {
  it('grows with the speed the body meets the water at, and is capped', () => {
    const wade = mean(() => audio.sfx3.splash(0)), hop = mean(() => audio.sfx3.splash(7.5)), fall = mean(() => audio.sfx3.splash(20));
    const huge = mean(() => audio.sfx3.splash(200));
    expect(hop.rms).toBeGreaterThan(wade.rms + 2);
    // the fall's RMS is over its longer tail too, so its peak shows the step better
    expect(fall.rms).toBeGreaterThan(hop.rms + 2);
    expect(fall.peak).toBeGreaterThan(hop.peak + 3);
    expect(fall.length).toBeGreaterThan(wade.length);
    expect(Math.abs(huge.rms - fall.rms)).toBeLessThan(1.5);
    expect(splashSize(200)).toBe(1);
    expect(splashSize(-20)).toBe(1);
    expect(splashSize(0)).toBe(0);
    expect(splashSize(Number.NaN)).toBe(0);
  });

  it('is fuller than the old splash and keeps its headroom: under -5 dB before the master, under 1.2 s, no louder than a boss strike', () => {
    const fall = mean(() => audio.sfx3.splash(20)), strike = mean(() => audio.spatial.cue('strike', 0, 0, 0, 'resistance'));
    expect(fall.rms).toBeGreaterThan(-29); // the old splash measured -33.2 dB RMS and -13.4 dB peak on this renderer
    expect(fall.peak).toBeLessThan(-5);
    expect(fall.length).toBeLessThan(1.2);
    expect(fall.peak).toBeLessThan(strike.peak + 1);
  });

  it('a jump out of the water is lighter than a fall in', () => {
    expect(mean(() => audio.sfx3.emerge(8)).rms).toBeLessThan(mean(() => audio.sfx3.splash(20)).rms);
  });
});

describe('the game-feel layer', () => {
  it('spreads a play\'s level within ±1.5 dB', () => {
    const lo = Math.pow(10, -GAIN_SPREAD_DB / 20), hi = Math.pow(10, GAIN_SPREAD_DB / 20);
    for (let i = 0; i <= 100; i++) {
      const g = variedGain(i / 100);
      expect(g).toBeGreaterThanOrEqual(lo - 1e-9);
      expect(g).toBeLessThanOrEqual(hi + 1e-9);
    }
    expect(variedGain(0.5)).toBeCloseTo(1, 9);
    expect(variedGain(-3)).toBeCloseTo(lo, 9);
    expect(variedGain(7)).toBeCloseTo(hi, 9);
  });

  it('drops a cue fired again inside its gap, plays it quieter just after, and whole once the window is over', () => {
    for (const r of Object.values(RETRIGGER)) {
      expect(r.gap).toBeGreaterThan(0);
      expect(r.window).toBeGreaterThan(r.gap);
      expect(retriggerGain(0, r)).toBe(0);
      expect(retriggerGain(r.gap / 2, r)).toBe(0);
      expect(retriggerGain(r.gap, r)).toBeCloseTo(r.floor, 9);
      expect(retriggerGain((r.gap + r.window) / 2, r)).toBeGreaterThan(r.floor);
      expect(retriggerGain(r.window, r)).toBe(1);
      expect(retriggerGain(Infinity, r)).toBe(1);
    }
  });

  it('on the audio clock: a hit inside the gap makes no sound, one just after it is quieter', () => {
    const gap = RETRIGGER['sfx.hit'].gap;
    const first = mean(() => audio.sfx.hit(1));
    expect(render(() => audio.sfx.hit(1), 1, gap / 2).peak).toBe(-Infinity);
    // the second of a pair, `gap` after the first, measured alone: at the floor's level (0.6, about -4.4 dB)
    let soon = 0;
    for (let i = 0; i < 6; i++) {
      clock += 10;
      ctx.currentTime = clock;
      audio.sfx.hit(1);
      ctx.currentTime = clock + gap;
      const mark = ctx.nodes.length;
      audio.sfx.hit(1);
      soon += measure(renderInto(ctx, master, mark, 1)).peak / 6;
    }
    expect(soon).toBeLessThan(first.peak - 2);
  });

  it('every retrigger rule names a cue of the register', () => {
    for (const k of Object.keys(RETRIGGER)) expect(CUE_FAMILY[k], k).toBeDefined();
  });
});
