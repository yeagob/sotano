import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { PRESENCES } from '../src/content/presences';
import { CREATURES } from '../src/content/creatures';
import { Enemies, buildModel, paintAllied, type EnemyHost } from '../src/entities/enemies';
import { attachBeingFacetLight } from '../src/render/being-facet-light';
import { DynamicLights } from '../src/render/dynamic-lights';
import { RoomLight } from '../src/render/room-light';

describe('the 01L beings keep their pigment in play, not a new world light', () => {
  const first = CREATURES[0]!;
  const spawn = (es: Enemies, def = first, id = 1) =>
    es.spawn(def, id, 0, 0, 0, 0, 3, 0.1, 0, new Set(['creature']));

  it('only grades the Lambert surfaces of the thirteen gameplay beings and the redesigned Presences', () => {
    const es = new Enemies(new THREE.Scene(), {} as EnemyHost);
    expect(CREATURES).toHaveLength(13);
    for (const [i, def] of CREATURES.entries()) {
      const view = es.viewOf(spawn(es, def, i + 1).id)!;
      expect(view.facetFinish?.value, def.id).toBe(1);
      expect(view.mats.length, def.id).toBeGreaterThan(0);
      expect(view.mats.every(m => m.customProgramCacheKey().includes('/imagination-facets-2')), def.id).toBe(true);
      for (const { mat } of view.paints) {
        if (mat instanceof THREE.MeshBasicMaterial) expect(mat.customProgramCacheKey()).not.toContain('imagination-facets');
      }
    }
    for (const [i, def] of [{ ...first, kind: 'boss' as const }, { ...first, kind: 'projection' as const }, ...PRESENCES.map(def => ({ ...def, surface: undefined }))].entries()) {
      const view = es.viewOf(spawn(es, def, 100 + i).id)!;
      expect(view.facetFinish).toBeUndefined();
      expect(view.mats.some(m => m.customProgramCacheKey().includes('imagination-facets'))).toBe(false);
    }
    for (const [i, def] of PRESENCES.entries()) {
      const view = es.viewOf(spawn(es, { ...def, surface: '01L' }, 200 + i).id)!;
      expect(view.facetFinish?.value, def.id).toBe(1);
      expect(view.mats.every(m => m.customProgramCacheKey().includes('/imagination-facets-')), def.id).toBe(true);
    }
    // A reference preview uses buildModel directly: the model, materials and mesh budget aren't redesigned.
    expect(buildModel(first).facetFinish).toBeUndefined();
  });

  it('bypasses the finish for frost and ally inversion and restores it without recompiling', () => {
    const es = new Enemies(new THREE.Scene(), {} as EnemyHost);
    const v = es.viewOf(spawn(es).id)!, key = v.mats[0]!.customProgramCacheKey();
    paintAllied(v, true, false); expect(v.facetFinish?.value).toBe(0);
    paintAllied(v, false, true); expect(v.facetFinish?.value).toBe(0);
    paintAllied(v, false, false); expect(v.facetFinish?.value).toBe(1);
    expect(v.mats[0]!.customProgramCacheKey()).toBe(key);
  });

  it('receives the original room and dynamic lights; the finish runs before colour conversion/fog', () => {
    const m = new THREE.MeshLambertMaterial(), lights = new DynamicLights(), sw = { value: 1 };
    attachBeingFacetLight(m, sw);
    const room = new RoomLight(200);
    room.attachObject(m); lights.attach(m);
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader,
      fragmentShader: THREE.ShaderLib.lambert.fragmentShader } as unknown as THREE.WebGLProgramParametersWithUniforms;
    m.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    expect(shader.uniforms.uBeingFacets).toBe(sw);
    expect(shader.uniforms.dynamicLightPos!.value).toBe(lights.slots.pos);
    expect(shader.uniforms.dynamicLightCol!.value).toBe(lights.slots.col);
    const parts = ['totalEmissiveRadiance *=', 'vec3 rlN =', 'vec3 dynamicNormal =', 'vec3 pigment =',
      'vec3 lit = gl_FragColor.rgb;', 'lit / (1.0 + 1.6 * lightPeak)', 'skin / (1.0 + peak)', '#include <tonemapping_fragment>', '#include <fog_fragment>'];
    let prior = -1;
    for (const part of parts) {
      const at = shader.fragmentShader.indexOf(part);
      expect(at, part).toBeGreaterThan(prior); prior = at;
    }
  });
});
