import { existsSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DREAM } from '../src/content/dream-intro';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { CROWN_AGAIN, CROWN_FIRST, CROWN_WHERE, EGO_RESOLVED_ACHIEVEMENT } from '../src/game/crown-welcome';
import { adoptMeta, defaultMeta, loadMeta, mergeMeta, resetMeta, type MetaStore } from '../src/game/meta';
import { CROWN_GREET, VigilKeeper } from '../src/game/vigil-keeper';
import { ACHIEVEMENTS } from '../src/content/achievements';
import { locales } from '../src/i18n';
import { crownWakeView } from '../src/world/crown-wake';

const SUN = 'sun.illumination';
const at = [119.5, 282, 90.5] as const;

function table(still = false) {
  const root = new THREE.Group();
  const eye = { x: at[0], y: at[1] + 1.62, z: at[2], yaw: 0, pitch: 0.04 };
  const keeper = new VigilKeeper({ root, solid: () => false, doors: () => undefined, eye: () => eye, still: () => still, fade: () => undefined });
  keeper.perch(at, 0);
  return { keeper, root, eye };
}

function record(...ids: string[]) {
  const meta = defaultMeta();
  for (const id of ids) meta.achievements[id] = 1;
  const store: MetaStore & { text: string } = { text: JSON.stringify(meta), read() { return this.text; }, write(s) { this.text = s; } };
  return { store, keeper: new AchievementKeeper(loadMeta(store), store) };
}

describe('who has transcended the Ego (#1382)', () => {
  it('needs the resolved Ego and the awakening, never one alone', () => {
    expect(record().keeper.transcended).toBe(false);
    expect(record(SUN).keeper.transcended).toBe(false);
    expect(record(EGO_RESOLVED_ACHIEVEMENT).keeper.transcended).toBe(false);
    expect(record('ego.forgiven', SUN).keeper.transcended).toBe(false);
    expect(record(EGO_RESOLVED_ACHIEVEMENT, SUN).keeper.transcended).toBe(true);
    expect(ACHIEVEMENTS.find(a => a.id === EGO_RESOLVED_ACHIEVEMENT)?.on).toBe('egoResolved');
  });

  it('is never read in the sandbox or a debug run', () => {
    const { keeper } = record(EGO_RESOLVED_ACHIEVEMENT, SUN);
    keeper.live = false;
    expect(keeper.transcended).toBe(false);
    keeper.live = true;
    keeper.debugRun = true;
    expect(keeper.transcended).toBe(false);
  });

  it('remembers the first welcome across sessions and tabs, and forgets it with the Roots', () => {
    const { store, keeper } = record(EGO_RESOLVED_ACHIEVEMENT, SUN);
    expect(keeper.crownWelcomed).toBe(false);
    keeper.recordCrownWelcome();
    expect(loadMeta(store).crownWelcomed).toBe(true);
    expect(mergeMeta(loadMeta(store), defaultMeta()).crownWelcomed).toBe(true);
    const other = defaultMeta();
    adoptMeta(other, loadMeta(store));
    expect(other.crownWelcomed).toBe(true);
    expect(resetMeta(other, store).crownWelcomed).toBeUndefined();
  });
});

describe('the welcome in the crown (#1382)', () => {
  for (const [name, script, known] of [['first', CROWN_FIRST, false], ['again', CROWN_AGAIN, true]] as const) for (const still of [false, true]) {
    it(`${name} says its lines, never jumps and ends in the eyes of the player (reduced motion: ${still})`, () => {
      const { keeper, root, eye } = table(still), said: string[] = [];
      expect(keeper.guide({ say: l => said.push(l), hush: () => undefined, done: () => said.push('done') }, known)).toBe(true);
      expect(keeper.view).toEqual(keeper.greeting);
      let last = keeper.view!, t = 0;
      for (; keeper.walking && t < 60; t += 1 / 30) {
        const v = keeper.view!;
        expect(Math.hypot(v.x - last.x, v.y - last.y, v.z - last.z)).toBeLessThan(0.12);
        expect(Math.abs(v.yaw - last.yaw)).toBeLessThan(0.03);
        expect(Math.hypot(v.x - at[0], v.z - at[2] + CROWN_GREET)).toBeLessThanOrEqual(CROWN_GREET + 0.01);
        last = v;
        keeper.step(1 / 30);
      }
      expect(t).toBeLessThan(script.seconds + 0.1);
      expect(Math.hypot(last.x - eye.x, last.y - eye.y, last.z - eye.z)).toBeLessThan(0.01);
      expect(last.pitch).toBeCloseTo(eye.pitch, 2);
      expect(said).toEqual([...script.stops.map(s => s.line), 'done']);
      expect(root.children).toHaveLength(0);
    });
  }

  it('speaks of the real world only the first time', () => {
    const real = 'presence.vigil.walk.crownReal';
    expect(CROWN_FIRST.stops[0]!.line).toBe(real);
    expect(CROWN_AGAIN.stops.map(s => s.line)).not.toContain(real);
  });

  it('leaves a breath between its lines, ends before the song, and has every voice', () => {
    for (const { stops, seconds } of [CROWN_FIRST, CROWN_AGAIN]) {
      stops.forEach((s, i) => expect((stops[i + 1]?.at ?? seconds) - s.at - s.for).toBeGreaterThan(0.69));
      expect(DREAM.walk + seconds).toBeLessThan(DREAM.song);
      for (const code of Object.keys(locales)) for (const line of [CROWN_WHERE, ...stops.map(s => s.line)]) expect(existsSync(`public/audio/intro/${code}/${line.split('.').pop()}.mp3`), `${code} ${line}`).toBe(true);
    }
  });
});

describe('where a run wakes in the crown', () => {
  it('stands on firm open ground, and gives up without it', () => {
    const tree = { cx: 119, cz: 74, base: 168 };
    const view = crownWakeView(tree, { firm: (_x, y) => y < 282, open: (_x, y) => y >= 282 })!;
    expect(view.at[1]).toBe(282);
    expect(crownWakeView(tree, { firm: () => false, open: () => true })).toBeNull();
  });
});
