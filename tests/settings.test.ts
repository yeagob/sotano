import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  applyFov, brightnessOf, clampFov, clampLookSpeed, defaultBrightness, FOV_DEFAULT, FOV_MAX, FOV_MIN, FOV_STEP, LIGHT_DEFAULT, loadSettings, saveSettings,
  settingsStore, stepBrightness, stepFov, type Settings,
} from '../src/game/settings';
import { BRIGHTNESS_MAX, BRIGHTNESS_MIN } from '../src/render/brightness';
import type { MetaStore } from '../src/game/meta';
import { BINDING, DEVICES, contextsFor } from '../src/input/bindings';
import { EYE, Player } from '../src/entities/player';

function memory(initial: string | null = null): MetaStore & { value: string | null } {
  const m = {
    value: initial,
    read() { return m.value; },
    write(s: string) { m.value = s; },
  };
  return m;
}

describe('field of view range', () => {
  it('stays within the ledger range of 70 to 100 degrees, with the old camera angle as the default', () => {
    expect(FOV_MIN).toBe(70);
    expect(FOV_MAX).toBe(100);
    expect(FOV_DEFAULT).toBe(75);
    expect(FOV_DEFAULT).toBeGreaterThanOrEqual(FOV_MIN);
    expect(FOV_DEFAULT).toBeLessThanOrEqual(FOV_MAX);
  });

  it('clamps to the ends and snaps to the step', () => {
    expect(clampFov(10)).toBe(FOV_MIN);
    expect(clampFov(500)).toBe(FOV_MAX);
    expect(clampFov(81)).toBe(80);
    expect(clampFov(83)).toBe(85);
    for (let v = FOV_MIN; v <= FOV_MAX; v += FOV_STEP) expect(clampFov(v)).toBe(v);
  });

  it('reads anything that is not a finite number as the default', () => {
    for (const v of [NaN, Infinity, -Infinity, '90', null, undefined]) expect(clampFov(v as number)).toBe(FOV_DEFAULT);
  });

  it('steps one notch at a time and stops at the ends', () => {
    expect(stepFov(75, 1)).toBe(80);
    expect(stepFov(75, -1)).toBe(70);
    expect(stepFov(75, 3)).toBe(80);
    expect(stepFov(FOV_MAX, 1)).toBe(FOV_MAX);
    expect(stepFov(FOV_MIN, -1)).toBe(FOV_MIN);
    expect(stepFov(80, 0)).toBe(80);
  });
});

/** The whole record at its defaults: the field of view and both light switches on. */
const DEFAULT: Settings = { v: 1, fov: FOV_DEFAULT, practiceLight: LIGHT_DEFAULT, intentionLight: LIGHT_DEFAULT, torchLight: LIGHT_DEFAULT, objectLight: LIGHT_DEFAULT, pickupPreview: true };

describe('field of view persistence', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads the default when nothing was saved', () => {
    expect(loadSettings(memory())).toEqual(DEFAULT);
  });

  it('round-trips the chosen field of view', () => {
    const store = memory();
    saveSettings({ ...DEFAULT, fov: 95 }, store);
    expect(loadSettings(store)).toEqual({ ...DEFAULT, fov: 95 });
  });

  it('clamps a stored value out of range and never saves one', () => {
    expect(loadSettings(memory(JSON.stringify({ v: 1, fov: 170 }))).fov).toBe(FOV_MAX);
    expect(loadSettings(memory(JSON.stringify({ v: 1, fov: 'wide' }))).fov).toBe(FOV_DEFAULT);
    const store = memory();
    saveSettings({ ...DEFAULT, fov: 20 }, store);
    expect(JSON.parse(store.value!)).toEqual({ ...DEFAULT, fov: FOV_MIN });
  });

  it('reads broken, foreign or newer records as the default', () => {
    for (const raw of ['{not json', '', 'null', '42', '[]', JSON.stringify({ v: 2, fov: 90 }), JSON.stringify({ fov: 90 })]) {
      expect(loadSettings(memory(raw))).toEqual(DEFAULT);
    }
  });

  it('never throws when the store refuses', () => {
    const throwing: MetaStore = { read() { throw new Error('blocked'); }, write() { throw new Error('quota'); } };
    expect(loadSettings(throwing)).toEqual(DEFAULT);
    expect(() => saveSettings({ ...DEFAULT, fov: 90 }, throwing)).not.toThrow();
  });

  it('keeps the record under the-roots.settings in localStorage, apart from the meta record', () => {
    const items = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => items.get(k) ?? null,
      setItem: (k: string, v: string) => { items.set(k, v); },
    });
    saveSettings({ ...DEFAULT, fov: 90 });
    expect(JSON.parse(items.get('the-roots.settings') ?? 'null')).toEqual({ ...DEFAULT, fov: 90 });
    expect(items.has('the-roots.meta')).toBe(false);
    expect(loadSettings()).toEqual({ ...DEFAULT, fov: 90 });
    expect(loadSettings(settingsStore)).toEqual({ ...DEFAULT, fov: 90 });
  });

  it('reads the default when there is no localStorage at all', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadSettings()).toEqual(DEFAULT);
    expect(() => saveSettings({ ...DEFAULT, fov: 90 })).not.toThrow();
  });
});

describe('graphics switches persistence (practice and intention light)', () => {
  it('defaults both lights to on, and keeps the field of view as the record has always kept it', () => {
    expect(LIGHT_DEFAULT).toBe(true);
    expect(loadSettings(memory())).toEqual(DEFAULT);
  });

  it('reads an older record that has no light fields as both lights on, and keeps its field of view', () => {
    expect(loadSettings(memory(JSON.stringify({ v: 1, fov: 85 })))).toEqual({ ...DEFAULT, fov: 85 });
  });

  it('round-trips each switch on its own', () => {
    const store = memory();
    saveSettings({ ...DEFAULT, fov: 90, practiceLight: false }, store);
    expect(loadSettings(store)).toEqual({ ...DEFAULT, fov: 90, practiceLight: false, intentionLight: true });
    saveSettings({ ...DEFAULT, fov: 90, practiceLight: true, intentionLight: false }, store);
    expect(loadSettings(store)).toEqual({ ...DEFAULT, fov: 90, practiceLight: true, intentionLight: false });
  });

  it('reads a switch that is not a boolean as its default, and keeps the good fields', () => {
    expect(loadSettings(memory(JSON.stringify({ v: 1, fov: 90, practiceLight: 'no', intentionLight: false })))).toEqual({ ...DEFAULT, fov: 90, intentionLight: false });
    expect(loadSettings(memory(JSON.stringify({ v: 1, fov: 90, practiceLight: 0, intentionLight: null })))).toEqual({ ...DEFAULT, fov: 90 });
  });

  it('writes both switches as booleans, even when a caller leaves one out', () => {
    const store = memory();
    saveSettings({ v: 1, fov: 90 } as unknown as Settings, store);
    expect(JSON.parse(store.value!)).toEqual({ ...DEFAULT, fov: 90 });
  });
});

describe('adaptive graphics preferences', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  async function qaSettings() {
    vi.stubGlobal('location', { search: '?test&quality=qa' });
    vi.resetModules();
    return import('../src/game/settings');
  }

  it('defaults to Auto and Full only in QA and migrates old records without a write', async () => {
    const qa = await qaSettings();
    for (const raw of [null, JSON.stringify({ v: 1, fov: 85 })]) {
      const store = memory(raw);
      expect(loadSettings(store)).toEqual({ ...DEFAULT, fov: raw ? 85 : 75 });
      expect(qa.loadSettings(store)).toEqual({ ...DEFAULT, fov: raw ? 85 : 75, adaptiveQuality: true, graphicsProfile: 0 });
      expect(store.value).toBe(raw);
    }
  });

  it('preserves manual quality and absent brightness across unrelated edits inside and outside QA', async () => {
    const qa = await qaSettings();
    const store = memory();
    for (const graphicsProfile of [0, 1, 2, 3]) {
      qa.saveSettings({ ...DEFAULT, adaptiveQuality: false, graphicsProfile }, store);
      qa.saveSettings({ ...DEFAULT, fov: 90, torchLight: false }, store);
      const ordinary = loadSettings(store);
      expect(ordinary).toEqual({ ...DEFAULT, fov: 90, torchLight: false });
      saveSettings({ ...ordinary, pickupPreview: false }, store);
      expect(qa.loadSettings(store)).toEqual({ ...ordinary, pickupPreview: false, adaptiveQuality: false, graphicsProfile });
      qa.saveSettings({ ...qa.loadSettings(store), brightness: 10 }, store);
      expect(qa.loadSettings(store)).toMatchObject({ brightness: 10, adaptiveQuality: false, graphicsProfile });
    }
  });

  it('validates the profile independently from the switch and other graphics choices', async () => {
    const qa = await qaSettings();
    for (const invalid of [-1, 4, 1.5, '1', false, null]) {
      const store = memory(JSON.stringify({ v: 1, adaptiveQuality: false, graphicsProfile: invalid, brightness: 0 }));
      expect(qa.loadSettings(store)).toMatchObject({ adaptiveQuality: false, graphicsProfile: 0, brightness: 0 });
    }
    expect(qa.loadSettings(memory('{"v":1,"adaptiveQuality":"false","graphicsProfile":3}')))
      .toMatchObject({ adaptiveQuality: true, graphicsProfile: 3 });
  });

  it('distinguishes the chosen ceiling from actual detail, including floor limits in Spanish', async () => {
    await qaSettings();
    const { Hud } = await import('../src/game/hud');
    const { setLocale } = await import('../src/i18n');
    const fields = new Map<string, { textContent: string; hidden: boolean; setAttribute: ReturnType<typeof vi.fn> }>();
    for (const id of ['auto', 'label', 'profile', 'hint', 'effective', 'floor', 'controls']) {
      fields.set('quality-' + id, { textContent: '', hidden: true, setAttribute: vi.fn() });
    }
    vi.stubGlobal('document', { getElementById: (id: string) => fields.get(id) });
    const hud = Object.assign(Object.create(Hud.prototype), { qualityShown: {} });
    hud.setQuality(true, 0, 90, 2);
    expect(fields.get('quality-controls')!.hidden).toBe(false);
    expect(fields.get('quality-auto')!.setAttribute).toHaveBeenCalledWith('aria-checked', 'true');
    expect(fields.get('quality-label')!.textContent).toBe('Maximum quality');
    expect(fields.get('quality-profile')!.textContent).toBe('Full');
    expect(fields.get('quality-effective')!.textContent).toMatch(/90%.*Performance/);
    expect(fields.get('quality-floor')!.hidden).toBe(true);
    setLocale('es');
    hud.setQuality(false, 3, 90, 3);
    expect(fields.get('quality-auto')!.setAttribute).toHaveBeenCalledWith('aria-checked', 'false');
    expect(fields.get('quality-label')!.textContent).toBe('Calidad');
    expect(fields.get('quality-profile')!.textContent).toBe('Mínima');
    expect(fields.get('quality-effective')!.textContent).toMatch(/90 %.*Mínima/);
    expect(fields.get('quality-floor')!.hidden).toBe(false);
  });

  it('guards an unsupported record even if another tab replaced it after loading', async () => {
    const qa = await qaSettings();
    for (const raw of ['{"v":2,"future":true}', '{"v":"1"}', '{}', 'null', '{']) {
      const store = memory();
      const before = qa.loadSettings(store);
      store.value = raw;
      qa.saveSettings({ ...before, adaptiveQuality: false }, store);
      saveSettings({ ...DEFAULT, fov: 85 }, store);
      expect(store.value).toBe(raw);
    }
  });
});

describe('the camera applies the field of view', () => {
  it('sets the vertical angle and rebuilds the projection', () => {
    const camera = new THREE.PerspectiveCamera(FOV_DEFAULT, 16 / 9, 0.05, 200);
    const before = camera.projectionMatrix.clone();
    expect(applyFov(camera, 90)).toBe(90);
    expect(camera.fov).toBe(90);
    expect(camera.projectionMatrix.equals(before)).toBe(false);
    const fresh = new THREE.PerspectiveCamera(90, 16 / 9, 0.05, 200);
    expect(camera.projectionMatrix.elements).toEqual(fresh.projectionMatrix.elements);
  });

  it('clamps what it is given and keeps the aspect and clip planes', () => {
    const camera = new THREE.PerspectiveCamera(FOV_DEFAULT, 2, 0.05, 200);
    expect(applyFov(camera, 400)).toBe(FOV_MAX);
    expect(camera.fov).toBe(FOV_MAX);
    expect(camera.aspect).toBe(2);
    expect(camera.near).toBe(0.05);
    expect(camera.far).toBe(200);
  });

  it('keeps the near plane inside the player at the widest angle, so walls and ceilings never open', () => {
    const body = new Player().body;
    const clearance = Math.min(body.hw, body.h - EYE);
    const camera = new THREE.PerspectiveCamera(FOV_DEFAULT, 21 / 9, 0.05, 200);
    applyFov(camera, FOV_MAX);
    const halfH = camera.near * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfW = halfH * camera.aspect;
    expect(Math.hypot(camera.near, halfH, halfW)).toBeLessThan(clearance);
  });
});

describe('brightness (issue #906): the default by device, the saved value wins, and old records', () => {
  it('starts at today’s light on a desktop and 15 % brighter on a touch device, through one pure function', () => {
    expect(defaultBrightness(false)).toBe(0);
    expect(defaultBrightness(true)).toBe(15);
  });

  it('uses the device default while nothing was saved, and the saved value once there is one', () => {
    expect(brightnessOf(loadSettings(memory()), false)).toBe(0);
    expect(brightnessOf(loadSettings(memory()), true)).toBe(15);
    expect(brightnessOf(loadSettings(memory(JSON.stringify({ v: 1, fov: 75, brightness: 20 }))), true)).toBe(20);
    expect(brightnessOf(loadSettings(memory(JSON.stringify({ v: 1, fov: 75, brightness: 20 }))), false)).toBe(20);
  });

  it('keeps a saved zero on a touch device: the saved value wins over the touch default', () => {
    expect(brightnessOf(loadSettings(memory(JSON.stringify({ v: 1, fov: 75, brightness: 0 }))), true)).toBe(0);
  });

  it('reads an old record without the field as no saved value, so the device default applies', () => {
    const old = loadSettings(memory(JSON.stringify({ v: 1, fov: 85, practiceLight: false })));
    expect(old.brightness).toBeUndefined();
    expect(old).toEqual({ ...DEFAULT, fov: 85, practiceLight: false });
    expect(brightnessOf(old, true)).toBe(15);
  });

  it('clamps a stored brightness to the range and reads a bad one as no saved value', () => {
    expect(loadSettings(memory(JSON.stringify({ v: 1, fov: 75, brightness: 80 }))).brightness).toBe(50);
    expect(loadSettings(memory(JSON.stringify({ v: 1, fov: 75, brightness: -90 }))).brightness).toBe(-50);
    expect(loadSettings(memory(JSON.stringify({ v: 1, fov: 75, brightness: 'bright' }))).brightness).toBeUndefined();
    expect(loadSettings(memory(JSON.stringify({ v: 1, fov: 75, brightness: null }))).brightness).toBeUndefined();
  });

  it('writes the brightness only once it was set, so a record with no change stays as it was', () => {
    const store = memory();
    saveSettings({ ...DEFAULT, fov: 90 }, store);
    expect(JSON.parse(store.value!)).not.toHaveProperty('brightness');
    saveSettings({ ...DEFAULT, fov: 90, brightness: -25 }, store);
    expect(JSON.parse(store.value!)).toEqual({ ...DEFAULT, fov: 90, brightness: -25 });
    expect(loadSettings(store).brightness).toBe(-25);
  });

  it('steps the bar one notch at a time and stops at the ends of the range', () => {
    expect(stepBrightness(0, 1)).toBe(5);
    expect(stepBrightness(15, -1)).toBe(10);
    expect(stepBrightness(BRIGHTNESS_MAX, 1)).toBe(BRIGHTNESS_MAX);
    expect(stepBrightness(BRIGHTNESS_MIN, -1)).toBe(BRIGHTNESS_MIN);
  });
});

describe('field of view controls', () => {
  it('left and right adjust it on the pause card on every device', () => {
    for (const d of DEVICES) expect(contextsFor(BINDING.navigate, d), d).toContain('paused');
  });
});


it('keeps pickup previews enabled for old settings and preserves an explicit opt-out', () => {
  const store = memory(JSON.stringify({ v: 1, fov: 80 }));
  expect(loadSettings(store).pickupPreview).toBe(true);
  saveSettings({ ...loadSettings(store), pickupPreview: false }, store);
  expect(loadSettings(store)).toMatchObject({ fov: 80, pickupPreview: false });
  expect(loadSettings(memory(JSON.stringify({ v: 1, pickupPreview: 'false' }))).pickupPreview).toBe(true);
});

it('keeps the auto-jump unset until the player chooses, so each device has its own default', () => {
  const store = memory();
  expect(loadSettings(store).autoJump).toBeUndefined();
  saveSettings(loadSettings(store), store);
  expect(JSON.parse(store.value!)).not.toHaveProperty('autoJump');
  for (const autoJump of [false, true]) {
    saveSettings({ ...loadSettings(store), autoJump }, store);
    expect(loadSettings(store).autoJump).toBe(autoJump);
  }
  expect(loadSettings(memory(JSON.stringify({ v: 1, autoJump: 'yes' }))).autoJump).toBeUndefined();
});

it('keeps the look sensitivity, clamped and on its step, and leaves older records at the default', () => {
  const store = memory();
  expect(clampLookSpeed(loadSettings(store).lookSpeed)).toBe(100);
  saveSettings({ ...loadSettings(store), lookSpeed: 134 }, store);
  expect(loadSettings(store).lookSpeed).toBe(130);
  expect(loadSettings(memory(JSON.stringify({ v: 1, lookSpeed: 999 }))).lookSpeed).toBe(200);
  expect(loadSettings(memory(JSON.stringify({ v: 1, lookSpeed: 'fast' }))).lookSpeed).toBeUndefined();
});
