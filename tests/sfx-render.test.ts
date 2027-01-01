// The effects rendered offline (tests/helpers/offline-audio.ts) and measured before the master's level: the splash's
// size and headroom, the retrigger rule and the level of each family (docs/design/built/feel/AUDIO.md, "Game feel").
// AUDIO_TABLE=<file> writes the peak and RMS of every cue (the audit table).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { FakeContext, measure, renderInto, type FakeNode, type FakeParam } from './helpers/offline-audio';
import { seedFx } from '../src/core/fx';
import { setMuted } from '../src/audio/mix';
import * as audio from '../src/audio/sfx';
import { SHOT_SPREAD, SHOT_VOICE } from '../src/audio/sfx';
import { HEART_KINDS } from '../src/content/heart-art';
import { CUE_FAMILY, chakraPitch, GAIN_SPREAD_DB, RETRIGGER, VOICE_BUDGET, landingCue, retriggerGain, splashSize, thudGain, variedGain } from '../src/audio/cues';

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
  ['sfx.shoot (positive)', () => audio.sfx.shoot('positive')], ['sfx.shoot (negative)', () => audio.sfx.shoot('negative')], ['sfx.hit', () => audio.sfx.hit(1)], ['sfx.break', () => audio.sfx.break(1)],
  ['sfx.jump', () => audio.sfx.jump()], ['sfx.land (hop)', () => audio.sfx.land(8.4)], ['sfx.land (floor)', () => audio.sfx.land(29)],
  ['sfx.thud (wood)', () => audio.sfx.thud(true, 8)], ['sfx.thud (stone)', () => audio.sfx.thud(false, 8)],
  ['sfx.pickup', () => audio.sfx.pickup()], ['sfx.kick', () => audio.sfx.kick()], ['sfx.place', () => audio.sfx.place()],
  ['sfx.denied', () => audio.sfx.denied()], ['sfx.select', () => audio.sfx.select()], ['sfx.mend', () => audio.sfx.mend()],
  ['sfx.headbutt', () => audio.sfx.headbutt()],
  ['sfx.footstep', () => audio.sfx.footstep('stone')],
  ...Object.keys(audio.sfx2).map(k => [`sfx2.${k}`, () => (audio.sfx2 as Record<string, () => void>)[k]()] as [string, () => void]),
  ['sfx3.bell', () => audio.sfx3.bell('rest')], ['sfx3.hurt', () => audio.sfx3.hurt(0)], ['sfx3.heal', () => audio.sfx3.heal()], ['sfx3.heartPickup', () => audio.sfx3.heartPickup()],
  ['sfx3.bombPickup', () => audio.sfx3.bombPickup()], ['sfx3.phaseStart', () => audio.sfx3.phaseStart()], ['sfx3.phaseTick', () => audio.sfx3.phaseTick()],
  ['sfx3.fuse', () => audio.sfx3.fuse()], ['sfx3.spawn', () => audio.sfx3.spawn()], ['sfx3.dissolve', () => audio.sfx3.dissolve()],
  ['sfx3.seal', () => audio.sfx3.seal()], ['sfx3.clear', () => audio.sfx3.clear()], ['sfx3.rumble', () => audio.sfx3.rumble()],
  ['sfx3.tremor', () => audio.sfx3.tremor()], ['sfx3.polarity', () => audio.sfx3.polarity(false)], ['sfx3.dash', () => audio.sfx3.dash()],
  ['sfx3.launch', () => audio.sfx3.launch(false)], ['sfx3.loveBoom', () => audio.sfx3.loveBoom()], ['sfx3.converted', () => audio.sfx3.converted()],
  ['sfx3.achievement', () => audio.sfx3.achievement()], ['sfx3.celestialBells', () => audio.sfx3.celestialBells([0])],
  ['sfx3.relapsed', () => audio.sfx3.relapsed()], ['sfx3.judge', () => audio.sfx3.judge()], ['sfx3.death', () => audio.sfx3.death()],
  ['sfx3.rareBreath', () => audio.sfx3.rareBreath()], ['sfx3.rareRoots', () => audio.sfx3.rareRoots()], ['sfx3.rareWonder', () => audio.sfx3.rareWonder()],
  ['sfx3.reveal', () => audio.sfx3.reveal()], ['sfx3.hiss', () => audio.sfx3.hiss(false)], ['sfx3.catch', () => audio.sfx3.catch()],
  ['sfx3.splash (walk in)', () => audio.sfx3.splash(0)], ['sfx3.splash (hop, 7.5)', () => audio.sfx3.splash(7.5)],
  ['sfx3.splash (fall, 20)', () => audio.sfx3.splash(20)], ['sfx3.emerge (swim out, 5.2)', () => audio.sfx3.emerge(5.2)], ['sfx3.gulp', () => audio.sfx3.gulp()], ['sfx3.creak', () => audio.sfx3.creak()], ['sfx3.wormRise', () => audio.sfx3.wormRise(2)],
  ['sfx3.spit', () => audio.sfx3.spit()], ['sfx3.restart', () => audio.sfx3.restart()], ['sfx3.fov', () => audio.sfx3.fov(true)],
  ['sfx3.shutter', () => audio.sfx3.shutter()], ['sfx3.photoGone', () => audio.sfx3.photoGone()],
  ...HEART_KINDS.map(k => [`sfxHeart.collected (${k})`, () => audio.sfxHeart.collected(k)] as [string, () => void]),
  ...Object.keys(audio.sfxHeart).filter(k => k !== 'collected').map(k => [`sfxHeart.${k}`, () => (audio.sfxHeart as unknown as Record<string, () => void>)[k]()] as [string, () => void]),
  ...Object.keys(audio.sfxKairos).map(k => [`sfxKairos.${k}`, () => (audio.sfxKairos as Record<string, () => void>)[k]()] as [string, () => void]),
  ['sfxWorld.ascend', () => audio.sfxWorld.ascend()],
  ['sfxWorld.creatureJoy', () => audio.sfxWorld.creatureJoy(0, 0, 0)],
  ['sfxWorld.noiseBuzz', () => audio.sfxWorld.noiseBuzz(0, 0, 0)],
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

/** The mean of a few plays (the level spread is ±1.5 dB a play). The sound stream is reseeded first, so every size
 *  compared gets the same draws and only its size tells them apart (the comparison never rests on the seed's luck). */
function mean(play: () => void, n = 6) {
  seedFx(217);
  let peak = 0, rms = 0, length = 0;
  for (let i = 0; i < n; i++) { const m = render(play); peak += m.peak / n; rms += m.rms / n; length = Math.max(length, m.length); }
  return { peak, rms, length };
}

describe('the landing and the thrown block', () => {
  it('a fall to another floor is far heavier than a hop, and both grow with the speed', () => {
    expect(landingCue(8.4)).toEqual({ deep: false, gain: 1 });
    expect(landingCue(2.5).gain).toBeLessThan(landingCue(8.4).gain);
    expect(landingCue(29)).toEqual({ deep: true, gain: 1 });
    expect(mean(() => audio.sfx.land(29)).rms).toBeGreaterThan(mean(() => audio.sfx.land(8.4)).rms + 3);
  });

  it('a thrown block is louder the harder it hits', () => {
    expect(thudGain(8)).toBe(1);
    expect(thudGain(4)).toBeLessThan(0.5);
    expect(mean(() => audio.sfx.thud(true, 8)).rms).toBeGreaterThan(mean(() => audio.sfx.thud(true, 4)).rms + 3);
  });
});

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

/** One play with what it built: the rendered buffer, its measures and the oscillators and noise sources it created. */
function take(play: () => void, seconds = 2) {
  clock += 10;
  ctx.currentTime = clock;
  const mark = ctx.nodes.length;
  play();
  const fresh = ctx.nodes.slice(mark), buf = renderInto(ctx, master, mark, seconds);
  return { buf, m: measure(buf), oscs: fresh.filter(n => n.constructor.name === 'Osc'), noises: fresh.filter(n => n.constructor.name === 'BufSrc') };
}

/** Brightness: the RMS of the signal's slope over its RMS (grows with the mean frequency of what sounds). */
function brightness(buf: Float32Array) {
  let e = 0, d = 0;
  for (let i = 1; i < buf.length; i++) { e += buf[i] * buf[i]; d += (buf[i] - buf[i - 1]) ** 2; }
  return Math.sqrt(d / Math.max(1e-12, e));
}

describe('creature growth joy', () => {
  it('is short, bright, audible and within the layered voice budget', () => {
    const cue = take(() => audio.sfxWorld.creatureJoy(0, 0, 0));
    expect(cue.m.peak).toBeGreaterThan(-30);
    expect(cue.m.peak).toBeLessThan(-6);
    expect(cue.m.length).toBeLessThan(0.5);
    expect(cue.oscs.length).toBeLessThanOrEqual(VOICE_BUDGET.oscillators);
    expect(cue.noises.length).toBeLessThanOrEqual(VOICE_BUDGET.noises);
    expect(cue.oscs.length).toBeGreaterThan(1);
    expect(cue.noises.length).toBeGreaterThan(0);
    expect(RETRIGGER['sfxWorld.creatureJoy']).toBeDefined();
  });
});

describe('the shot, the practice, the bomb and the key (redesigned)', () => {
  const LIMITS: [string, () => void, number][] = [
    ['shot, positive', () => audio.sfx.shoot('positive'), 0.3], ['shot, negative', () => audio.sfx.shoot('negative'), 0.3],
    ['practice', () => audio.sfx2.item(), 1.2], ['bomb', () => audio.sfx3.bombPickup(), 0.5], ['heart', () => audio.sfx3.heartPickup(), 0.65], ['key', () => audio.sfx2.key(), 0.8],
  ];

  it('each is layered within the voice budget, peaks under -6 dB before the master and keeps to its length', () => {
    for (const [name, play, max] of LIMITS) {
      for (let i = 0; i < 6; i++) {
        const t = take(play);
        expect(t.m.peak, name).toBeLessThan(-6);
        expect(t.m.peak, name).toBeGreaterThan(-24);
        expect(t.m.length, name).toBeLessThan(max);
        expect(t.oscs.length, name).toBeGreaterThanOrEqual(name === 'bomb' ? 2 : 3);
        expect(t.oscs.length, name).toBeLessThanOrEqual(VOICE_BUDGET.oscillators);
        expect(t.noises.length, name).toBeGreaterThanOrEqual(name === 'bomb' ? 0 : 1);
        expect(t.noises.length, name).toBeLessThanOrEqual(VOICE_BUDGET.noises);
      }
    }
  });

  it('the approved bomb cue is the previous healing sound, sample for sample', () => {
    const formerHeart = take(audio.sfx3.heal, 0.6);
    const bomb = take(audio.sfx3.bombPickup, 0.6);
    expect(bomb.oscs).toHaveLength(2);
    expect(bomb.noises).toHaveLength(0);
    // The sample clocks differ, hence the tiny floating-point tolerance.
    for (let i = 0; i < bomb.buf.length; i++) expect(Math.abs(bomb.buf[i] - formerHeart.buf[i])).toBeLessThan(1e-5);
  });

  it('every heart opens with the approved heart cue, and its own signature only follows it', () => {
    const approved = take(audio.sfx3.heartPickup, 0.3).oscs.length;
    for (const kind of HEART_KINDS) {
      const before = ctx.nodes.length;
      const t = take(() => audio.sfxHeart.collected(kind), 1.5);
      expect(ctx.nodes.length, kind).toBeGreaterThan(before);
      const starts = t.oscs.map(o => (o as unknown as { frequency: FakeParam }).frequency.events[0].time - ctx.currentTime);
      expect(starts.filter(at => at < 0.3), kind).toHaveLength(approved);
      expect(starts.length > approved, kind).toBe(kind !== 'red' && kind !== 'berserker');
      expect(t.m.peak, kind).toBeLessThan(-6);
    }
  });

  it('suppresses rapid repeats and creates no pickup voice when effects are muted', () => {
    const pickups = [audio.sfx3.bombPickup, audio.sfx3.heartPickup];
    for (const play of pickups) {
      take(play, 0.7);
      const mark = ctx.nodes.length;
      play();
      expect(ctx.nodes.length).toBe(mark);
    }
    try {
      setMuted('sfx', true);
      audio.easeMaster(10);
      for (const play of pickups) {
        const t = take(play, 0.7);
        expect(t.oscs).toHaveLength(0);
        expect(t.noises).toHaveLength(0);
      }
    } finally {
      setMuted('sfx', false);
      audio.easeMaster(10);
    }
  });

  it('a positive shot is brighter and shorter than a negative one, of the same family', () => {
    let pos = 0, neg = 0, posLen = 0, negLen = 0;
    for (let i = 0; i < 8; i++) {
      const p = take(() => audio.sfx.shoot('positive')), n = take(() => audio.sfx.shoot('negative'));
      pos += brightness(p.buf) / 8; neg += brightness(n.buf) / 8; posLen += p.m.length / 8; negLen += n.m.length / 8;
      expect(p.oscs.length).toBe(n.oscs.length);
      expect(p.noises.length).toBe(n.noises.length);
    }
    expect(pos).toBeGreaterThan(neg * 1.1);
    expect(negLen).toBeGreaterThan(posLen);
    // the body's note: C5 for positive, A4 (a minor third under) for negative
    expect(SHOT_VOICE.positive.root / SHOT_VOICE.negative.root).toBeCloseTo(Math.pow(2, 3 / 12), 2);
    // positive lifts at its end, negative sinks
    expect(SHOT_VOICE.positive.end).toBeGreaterThan(1);
    expect(SHOT_VOICE.negative.end).toBeLessThan(1);
  });

  it('no two shots are the same, and every one stays near its note', () => {
    for (const pol of ['positive', 'negative'] as const) {
      const notes: number[] = [];
      let last: Float32Array | null = null;
      for (let i = 0; i < 16; i++) {
        const t = take(() => audio.sfx.shoot(pol), 0.4);
        if (last) {
          let diff = 0;
          for (let j = 0; j < t.buf.length; j++) diff = Math.max(diff, Math.abs(t.buf[j] - last[j]));
          expect(diff, pol).toBeGreaterThan(1e-3);
        }
        last = t.buf;
        // the body is the first oscillator; its second pitch point is the note it settles on
        notes.push((t.oscs[0] as unknown as { frequency: { events: { value: number }[] } }).frequency.events[1].value);
      }
      const root = SHOT_VOICE[pol].root, spread = SHOT_SPREAD.pitch;
      for (const f of notes) expect(Math.abs(f / root - 1)).toBeLessThanOrEqual(spread + 1e-9);
      expect(Math.max(...notes) - Math.min(...notes)).toBeGreaterThan(root * spread * 0.3);
      // it lives around its note and does not wander: the mean stays within a third of the spread
      expect(Math.abs(notes.reduce((a, b) => a + b, 0) / notes.length / root - 1)).toBeLessThan(spread / 3);
    }
  });

  it('the shot is fed the intention the player holds', () => {
    expect(readFileSync(join(__dirname, '..', 'src/game/game.ts'), 'utf8')).toContain('sfx.shoot(this.polarity)');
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

describe('the reveal ceremony\'s cues (#362)', () => {
  it('each makes a sound with a ringing tail, none clips, and the bowl sits higher for the crown than for the root', () => {
    const cues: [string, () => void][] = [
      ['sfx3.chakraOpen', () => audio.sfx3.chakraOpen(0)], ['sfx3.chakraLine', () => audio.sfx3.chakraLine(3)], ['sfx3.serpentLand', () => audio.sfx3.serpentLand()],
    ];
    for (const [name, play] of cues) {
      const m = render(play);
      expect(m.peak, name).toBeGreaterThan(-40);
      expect(m.peak, name).toBeLessThan(-6);
      expect(m.length, name).toBeGreaterThan(1);
    }
    expect(chakraPitch(6)).toBeGreaterThan(chakraPitch(0));
    expect(chakraPitch(0)).toBe(196);
  });
});

describe('the desert mouth, landing grains and solid breath', () => {
  it('renders three distinct audible cues well below the tremor, with bounded retrigger', () => {
    seedFx(661);
    const cut = () => audio.sfxWorld.wormCut(0, 0, 0);
    const fall = () => audio.sfxWorld.sandSettle(0, 0, 0);
    const choked = () => audio.sfx3.buried();
    const measured = [render(cut), render(fall), render(choked)];
    for (const m of measured) { expect(m.peak).toBeGreaterThan(-35); expect(m.peak).toBeLessThan(-6); }
    expect(measured[0].length).toBeGreaterThan(measured[1].length);
    expect(measured[2].peak).toBeLessThan(measured[0].peak);
    render(cut);
    const before = ctx.nodes.length;
    ctx.currentTime += .02; cut();
    expect(ctx.nodes.length).toBe(before);
  });

  it('the tame worm\'s rise (#648) is heard, stays under the tremor, has a tail, and does not stack on fast presses', () => {
    seedFx(648);
    const rise = render(() => audio.sfx3.wormRise(1)), tremor = render(() => audio.sfx3.tremor());
    expect(rise.peak).toBeGreaterThan(-35);
    expect(rise.peak).toBeLessThan(tremor.peak);
    expect(rise.length).toBeGreaterThan(0.4);
    render(() => audio.sfx3.wormRise(2));
    const before = ctx.nodes.length;
    ctx.currentTime += .02; audio.sfx3.wormRise(3);
    expect(ctx.nodes.length).toBe(before);
  });
});
