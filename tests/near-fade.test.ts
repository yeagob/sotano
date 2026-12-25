import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { fadeNearCamera, NEAR_FADE_END, NEAR_OPACITY, nearOpacity } from '../src/combat/near-fade';
import { Intents, intentFromStats, type IntentHooks } from '../src/combat/intents';
import { Beam, type WeaponHost } from '../src/combat/weapons';
import { BASE_STATS } from '../src/core/stats';

const compile = (material: THREE.Material) => {
  const shader = {
    vertexShader: THREE.ShaderLib.basic.vertexShader,
    fragmentShader: THREE.ShaderLib.basic.fragmentShader,
    uniforms: {},
  };
  material.onBeforeCompile(shader as never, null as never);
  return shader;
};

const expectFaded = (material: THREE.Material) => {
  const { vertexShader, fragmentShader } = compile(material);
  expect(material.transparent).toBe(true);
  expect(material.customProgramCacheKey()).toContain('near-fade');
  expect(vertexShader).toContain('vNearView = mvPosition.xyz;');
  expect(fragmentShader).toContain('diffuseColor.a *= mix(0.200, 1.0, smoothstep(0.0, 4.000, length(vNearView)));');
  expect(fragmentShader.indexOf('length(vNearView)')).toBeLessThan(fragmentShader.indexOf('#include <opaque_fragment>'));
};

describe('fired practices near the camera', () => {
  it('start at 20% opacity, are still below 100% at the third block and reach it at the fourth', () => {
    expect(NEAR_OPACITY).toBe(0.2);
    expect(NEAR_FADE_END).toBe(4);
    expect(nearOpacity(0)).toBeCloseTo(0.2);
    expect(nearOpacity(0.5)).toBeLessThan(0.25);
    expect(nearOpacity(3)).toBeLessThan(0.9);
    expect(nearOpacity(4)).toBe(1);
    expect(nearOpacity(30)).toBe(1);
    for (let d = 0; d < 4; d += 0.1) expect(nearOpacity(d + 0.1)).toBeGreaterThan(nearOpacity(d));
  });

  it('keeps an earlier shader patch and its cache key', () => {
    const material = new THREE.MeshBasicMaterial();
    material.customProgramCacheKey = () => 'earlier';
    material.onBeforeCompile = shader => { shader.uniforms.earlier = { value: 1 }; };
    fadeNearCamera(material);
    expect(material.customProgramCacheKey()).toBe('earlier|near-fade');
    expect(compile(material).uniforms).toHaveProperty('earlier');
  });

  it('covers the shell, core and halo of an intention and the wake and tips of the Helix of Life', () => {
    const scene = new THREE.Scene();
    const hooks: IntentHooks = {
      solid: () => false, hitBlock: () => false, tier: () => 0, debrisAt: () => -1, hitDebris() {}, enemyAt: () => -1,
      hitEnemy() {}, hit() {}, splash() {}, nearestBlock: () => null, nearestEnemy: () => null,
    };
    const intents = new Intents(scene, hooks);
    intents.fireLifeHelix(intentFromStats(BASE_STATS, 'negative'), new THREE.Vector3(), new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 0.2);
    intents.update(0.1);
    const meshes = scene.children.filter(o => o instanceof THREE.InstancedMesh);
    expect(meshes).toHaveLength(5);
    for (const mesh of meshes) expectFaded(mesh.material as THREE.Material);
  });

  it('covers every layer of the beam', () => {
    const beam = new Beam(new THREE.Scene(), { stats: () => BASE_STATS } as unknown as WeaponHost);
    const { mats, helixMats } = beam as unknown as Record<'mats' | 'helixMats', Record<string, THREE.Material>>;
    const layers = [...Object.values(mats), ...Object.values(helixMats)];
    expect(layers).toHaveLength(5);
    for (const material of layers) expectFaded(material);
  });
});
