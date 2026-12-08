// The music level through a chakra opening and an achievement unlock (issue #618): the music bus must sit at MUSIC_LEVEL
// the whole time, and only the player's mute may move it. The Game needs WebGL, so this test plays the calls the game
// makes at the rite on the real audio modules, in the game's order: the keeper's track (game.ts achieved), the rite's
// begin and draw (beginRite, riteCues), the chakra's cues and the achievement's chime (presentAchievement). The music
// is a real segment of the shipped manifest, decoded by a fake AudioContext, and the bus is read from that context.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { FakeBuffer, FakeContext, type FakeNode, type FakeParam } from './helpers/offline-audio';
import { seedFx } from '../src/core/fx';
import * as sfx from '../src/audio/sfx';
import { MUSIC_LEVEL, MUTE_FADE, VOLUME_RAMP, music } from '../src/audio/music';
import { setMuted, setVolume } from '../src/audio/mix';
import { CHAKRAS, chakrasUnlockedIn } from '../src/content/chakras';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { ChakraCeremony } from '../src/game/chakra-ceremony';
import { loadMeta, type MetaStore } from '../src/game/meta';

const NOW = 1_700_000_000_000;
const TICK_MS = 50;

let ctx: FakeContext;
/** The music bus: a gain that reaches the speakers. */
type Bus = FakeNode & { gain: FakeParam };
let bus: Bus;

/** Runs the fake clocks forward: the AudioContext's time and the timers that wait on it move together. */
async function advance(ms: number) {
  for (let done = 0; done < ms; done += TICK_MS) {
    ctx.currentTime += TICK_MS / 1000;
    await vi.advanceTimersByTimeAsync(TICK_MS);
  }
}

/** The nodes that reach the speakers: the effects' output and the music bus (the only two, before and after a rite). */
const toSpeakers = () => ctx.nodes.filter(n => n.outs.includes(ctx.destination)).length;

/** A music source that has been started (a segment is playing or was scheduled to play). */
const musicStarted = () => ctx.nodes.filter(n => 'buffer' in n && (n as unknown as { t0: number }).t0 < Infinity).length;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  seedFx(618);
  const manifest = JSON.parse(readFileSync(join(process.cwd(), 'public/audio/music/manifest.json'), 'utf8'));
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.endsWith('manifest.json')) return { ok: true, json: async () => manifest };
    return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) };
  });
  class Ctx extends FakeContext {
    constructor() { super(); ctx = this; }
    // every segment is decoded as 30 s of silence: the test is about levels, not the audio
    decodeAudioData(_data: ArrayBuffer) { return Promise.resolve(new FakeBuffer(1, 30 * 48000, 48000)); }
  }
  vi.stubGlobal('AudioContext', Ctx);
  sfx.unlockAudio();
  const mark = ctx.nodes.length;
  music.runStart();
  bus = ctx.nodes.slice(mark).find(n => n.outs.includes(ctx.destination)) as Bus;
  expect(bus).toBeDefined();
});

afterEach(() => {
  setMuted('music', false);
  setVolume('general', 100);
  setVolume('music', 100);
  setVolume('sfx', 100);
});

describe('the music level through a chakra opening and an achievement', () => {
  it('keeps the music bus at its level while a segment plays, a chakra opens and its achievement is unlocked', async () => {
    await advance(3000);
    expect(musicStarted()).toBeGreaterThan(0);
    const levelBefore = bus.gain.at(ctx.currentTime);
    const writesBefore = bus.gain.events.length;
    const speakersBefore = toSpeakers();
    expect(levelBefore).toBe(MUSIC_LEVEL);

    // the game's achieved(): the keeper tracks the synergy that opens the root chakra and queues its card
    const store: MetaStore = { read: () => null, write: () => {} };
    const keeper = new AchievementKeeper(loadMeta(store), store);
    const fresh = keeper.track('synergyOn', { synergy: 'chakra_root' }, NOW);
    expect(fresh.map(n => n.id)).toEqual(['chakra.root']);

    // the rite: beginRite opens the chakra with its sound, then the wall is drawn (riteCues 'draw' plays the line)
    const rite = new ChakraCeremony();
    rite.add(chakrasUnlockedIn(fresh.map(n => n.id)));
    rite.begin({ far: false, wall: false, drop: false });
    sfx.sfx3.chakraOpen(CHAKRAS.indexOf('root'));
    await advance(400);
    sfx.sfx3.chakraLine(CHAKRAS.indexOf('root'));
    await advance(1200);

    // presentAchievement: the card's chime, then the notice is confirmed on the calm frame
    sfx.sfx3.achievement();
    keeper.confirm(keeper.peek()!);
    await advance(1000);

    expect(bus.gain.value).toBe(MUSIC_LEVEL);
    expect(bus.gain.at(ctx.currentTime)).toBe(MUSIC_LEVEL);
    // no write reached the music bus during the rite, and no second node reaches the speakers
    expect(bus.gain.events.length).toBe(writesBefore);
    expect(toSpeakers()).toBe(speakersBefore);
  });

  it('moves the music bus only when the player mutes or unmutes music', async () => {
    setMuted('music', true);
    await advance(MUTE_FADE * 1000 + 100);
    expect(bus.gain.at(ctx.currentTime)).toBe(0);
    setMuted('music', false);
    await advance(MUTE_FADE * 1000 + 100);
    expect(bus.gain.at(ctx.currentTime)).toBe(MUSIC_LEVEL);
  });

  it('follows the music and general volumes on the bus, in a quick ramp', async () => {
    setVolume('music', 50);
    await advance(VOLUME_RAMP * 1000 + 100);
    expect(bus.gain.at(ctx.currentTime)).toBeCloseTo(MUSIC_LEVEL * 0.5, 6);
    setVolume('general', 50);
    await advance(VOLUME_RAMP * 1000 + 100);
    expect(bus.gain.at(ctx.currentTime)).toBeCloseTo(MUSIC_LEVEL * 0.25, 6);
    setVolume('general', 100);
    setVolume('music', 100);
    await advance(VOLUME_RAMP * 1000 + 100);
    expect(bus.gain.at(ctx.currentTime)).toBe(MUSIC_LEVEL);
  });

  it('follows the effects and general volumes on the effects output, which the music never touches', async () => {
    // the effects' output: the one node that reaches the speakers and is not the music bus
    const out = ctx.nodes.find(n => n.outs.includes(ctx.destination) && n !== bus) as FakeNode & { gain: FakeParam };
    const ease = async () => { for (let i = 0; i < 60; i++) sfx.easeMaster(0.05); };
    const writesBefore = bus.gain.events.length;
    setVolume('sfx', 50);
    await ease();
    expect(out.gain.value).toBeCloseTo(0.5, 2);
    setVolume('general', 20);
    await ease();
    expect(out.gain.value).toBeCloseTo(0.1, 2);
    setVolume('sfx', 100);
    setVolume('general', 100);
    await ease();
    expect(out.gain.value).toBeCloseTo(1, 2);
    expect(bus.gain.events.length).toBeGreaterThan(writesBefore);
  });
});
