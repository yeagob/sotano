import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { pal } from '../src/content/palette';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { buildModel } from '../src/entities/enemies';
import { EYE_GLOW_FORWARD, EYE_GLOW_OPACITY, EYE_GLOW_SIZE, eyeGlowMaterial, seatedEyeGlowMaterial, hasEyeGlow } from '../src/render/eye-glow';
import type { ModelPart } from '../src/enemies/types';
import type { EnemyDef } from '../src/enemies/types';

const part = (over: Partial<ModelPart>): ModelPart => ({ size: [1, 1, 1], pos: [0, 0, 0], color: pal('cold.white'), ...over });

describe('eye glow: which parts get a halo', () => {
  it('gives a cold glowing eye, telegraph or core a halo', () => {
    expect(hasEyeGlow(part({ glow: true, name: 'eye' }))).toBe(true);
    expect(hasEyeGlow(part({ glow: true, name: 'tell' }))).toBe(true);
    expect(hasEyeGlow(part({ glow: true, name: 'core', color: pal('cold.dim') }))).toBe(true);
  });

  it('never gives a halo to a warm light (a captive core is the player\'s light, not a projection\'s)', () => {
    expect(hasEyeGlow(part({ glow: true, name: 'core', color: pal('captive.smoulder') }))).toBe(false);
    expect(hasEyeGlow(part({ glow: true, name: 'eye', color: pal('light.hot') }))).toBe(false);
  });

  it('gives no halo to a body, an inlay, an unnamed light or a glowing part with another name', () => {
    expect(hasEyeGlow(part({ name: 'head', color: pal('husk.doubt.hi') }))).toBe(false);
    expect(hasEyeGlow(part({ glow: false, name: 'eye' }))).toBe(false);
    expect(hasEyeGlow(part({ glow: true }))).toBe(false);
    expect(hasEyeGlow(part({ glow: true, name: 'lamp' }))).toBe(false);
  });

  it('gives every shipped projection one halo per cold eye, and never a warm one', () => {
    let eyes = 0;
    for (const def of ENEMY_BY_ID.values()) {
      const cold = (def.model ?? []).filter(hasEyeGlow).length;
      const v = buildModel(def as EnemyDef, 'black', true);
      expect(v.halos.length, def.id).toBe(cold);
      eyes += cold;
    }
    expect(eyes).toBeGreaterThan(0);
  });

  it('is off unless asked: a friend or a companion built without the flag has no halo', () => {
    const def = [...ENEMY_BY_ID.values()].find(d => (d.model ?? []).some(hasEyeGlow))!;
    expect(buildModel(def as EnemyDef).halos).toHaveLength(0);
  });
});

describe('eye glow: the halo itself', () => {
  it('seats the halo only on 01L models, with the same look', () => {
    const hex = pal('cold.white'), stock = eyeGlowMaterial(hex), seated = seatedEyeGlowMaterial(hex);
    expect(seated).not.toBe(stock);
    expect(seated.opacity).toBe(stock.opacity);
    expect(seated.map).toBe(stock.map);
    const shader = { vertexShader: THREE.ShaderLib.sprite.vertexShader };
    seated.onBeforeCompile(shader as never, null as never);
    expect(shader.vertexShader).toContain('gl_Position.z = max(');
    for (const def of ENEMY_BY_ID.values())
      for (const h of buildModel(def as EnemyDef, 'black', true).halos)
        if (h.material.color.getHex() === hex) expect(h.material, def.id).toBe((def as EnemyDef).surface ? seated : stock);
  });

  it('is a faint, small, additive sprite child of its eye, in front of it', () => {
    const def = [...ENEMY_BY_ID.values()].find(d => (d.model ?? []).some(hasEyeGlow))!;
    const v = buildModel(def as EnemyDef, 'black', true);
    const h = v.halos[0]!;
    expect(h).toBeInstanceOf(THREE.Sprite);
    expect(h.parent).toBeInstanceOf(THREE.Mesh);
    expect(h.scale.x).toBe(EYE_GLOW_SIZE);
    expect(h.position.z).toBe(EYE_GLOW_FORWARD);
    const m = h.material as THREE.SpriteMaterial;
    expect(m.blending).toBe(THREE.AdditiveBlending);
    expect(m.depthWrite).toBe(false);
    expect(m.opacity).toBe(EYE_GLOW_OPACITY);
    expect(EYE_GLOW_OPACITY).toBeLessThanOrEqual(0.25);
    expect(m.color.equals(new THREE.Color(pal('cold.white')))).toBe(true);
  });

  it('shares one material per colour, across every eye and every view (no per-eye allocation)', () => {
    expect(eyeGlowMaterial(pal('cold.white'))).toBe(eyeGlowMaterial(pal('cold.white')));
    const def = [...ENEMY_BY_ID.values()].find(d => (d.model ?? []).some(hasEyeGlow))!;
    const a = buildModel(def as EnemyDef, 'black', true).halos;
    const b = buildModel(def as EnemyDef, 'red', true).halos;
    expect(a.length).toBeGreaterThan(0);
    const shared = (def as EnemyDef).surface ? seatedEyeGlowMaterial : eyeGlowMaterial;
    for (const h of [...a, ...b]) expect(h.material).toBe(shared(pal('cold.white')));
  });

  it('leaves the eye\'s own material untouched: still the unlit cold token, never darkened', () => {
    const def = [...ENEMY_BY_ID.values()].find(d => (d.model ?? []).some(hasEyeGlow))!;
    const v = buildModel(def as EnemyDef, 'black', true);
    const eye = v.halos[0]!.parent as THREE.Mesh;
    const m = eye.material as THREE.MeshBasicMaterial;
    const part = def.model!.find(hasEyeGlow)!;
    expect(m).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(m.color.getHex()).toBe(new THREE.Color(part.color).getHex());
  });
});
