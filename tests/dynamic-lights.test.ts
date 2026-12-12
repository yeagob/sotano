import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  BURST_LIFE, BURST_RISE, burstEnvelope, CANDIDATE_CAP, DynamicLights, LIGHT_SLOTS, LightCandidates, createLightSlots, selectLights,
} from '../src/render/dynamic-lights';
import { Intents, intentFromStats, type IntentHooks } from '../src/combat/intents';
import { BASE_STATS } from '../src/core/stats';
import { pal } from '../src/content/palette';

/** A small deterministic generator, so every run of these tests picks the same candidates. */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fill(c: LightCandidates, n: number, seed = 7) {
  const rnd = lcg(seed);
  for (let i = 0; i < n; i++) {
    c.add(rnd() * 40 - 20, rnd() * 6, rnd() * 40 - 20, 3, 0xF2C14E, 0.1 + rnd() * 0.9);
  }
}

describe('dynamic lights: selection', () => {
  it('keeps at most the eight slots, however many candidates offer', () => {
    const c = new LightCandidates();
    fill(c, 200);
    const slots = createLightSlots();
    expect(selectLights(c, 0, 0, 0, slots)).toBe(LIGHT_SLOTS);
    expect(LIGHT_SLOTS).toBe(8);
  });

  it('picks the same sources a brute-force sort by energy over (1 + distance squared) would pick, in that order', () => {
    for (const seed of [1, 2, 3, 99]) {
      const c = new LightCandidates();
      fill(c, 200, seed);
      const ex = 3.5, ey = 1.25, ez = -2;
      const scored = Array.from({ length: c.count }, (_, i) => {
        const dx = c.x[i]! - ex, dy = c.y[i]! - ey, dz = c.z[i]! - ez;
        return { i, s: c.energy[i]! / (1 + dx * dx + dy * dy + dz * dz) };
      }).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, LIGHT_SLOTS);
      const slots = createLightSlots();
      selectLights(c, ex, ey, ez, slots);
      for (let k = 0; k < LIGHT_SLOTS; k++) {
        const i = scored[k]!.i;
        expect(slots.pos[k * 4]).toBeCloseTo(c.x[i]!, 5);
        expect(slots.pos[k * 4 + 2]).toBeCloseTo(c.z[i]!, 5);
        expect(slots.col[k * 4 + 3]).toBeCloseTo(c.energy[i]!, 5);
      }
    }
  });

  it('weighs energy against distance: a near faint source can lose to a strong one a little farther, and a far one never wins alone', () => {
    const c = new LightCandidates();
    c.add(1, 0, 0, 3, 0xffffff, 0.2); // near, faint: score 0.2 / 2 = 0.1
    c.add(6, 0, 0, 3, 0xffffff, 0.9); // farther, strong: score 0.9 / 37 = 0.024
    c.add(90, 0, 0, 3, 0xffffff, 1);  // very far: score 1 / 8101 = 0.00012
    const slots = createLightSlots();
    expect(selectLights(c, 0, 0, 0, slots)).toBe(3);
    expect(slots.pos[0]).toBe(1);
    expect(slots.pos[4]).toBe(6);
    expect(slots.pos[8]).toBe(90);
  });

  it('skips sources with no energy and reports how many carry a light', () => {
    const c = new LightCandidates();
    c.add(0, 0, 0, 3, 0xffffff, 0);
    c.add(1, 0, 0, 3, 0xffffff, 0.5);
    c.add(2, 0, 0, 3, 0xffffff, 0);
    const slots = createLightSlots();
    expect(selectLights(c, 0, 0, 0, slots)).toBe(1);
    expect(slots.pos[0]).toBe(1);
    expect(slots.col[3]).toBe(0.5);
  });

  it('zeroes every slot a frame does not use, so a light from an earlier frame never lingers', () => {
    const slots = createLightSlots();
    const big = new LightCandidates();
    fill(big, 30);
    selectLights(big, 0, 0, 0, slots);
    expect(slots.col.some(v => v > 0)).toBe(true);
    const small = new LightCandidates();
    small.add(5, 5, 5, 3, 0xffffff, 0.4);
    expect(selectLights(small, 0, 0, 0, slots)).toBe(1);
    for (let k = 1; k < LIGHT_SLOTS; k++) {
      expect(slots.col[k * 4 + 3]).toBe(0);
      expect(slots.pos[k * 4 + 3]).toBe(0);
    }
    const none = new LightCandidates();
    expect(selectLights(none, 0, 0, 0, slots)).toBe(0);
    expect(slots.col.every(v => v === 0)).toBe(true);
  });

  it('keeps the order candidates were added in for equal scores (stable and deterministic)', () => {
    const c = new LightCandidates();
    for (let i = 0; i < 12; i++) c.add(10, 0, 0, 3, 0xffffff, 0.5);
    const a = createLightSlots(), b = createLightSlots();
    expect(selectLights(c, 0, 0, 0, a)).toBe(LIGHT_SLOTS);
    expect(selectLights(c, 0, 0, 0, b)).toBe(LIGHT_SLOTS);
    expect(Array.from(a.col)).toEqual(Array.from(b.col));
  });

  it('writes into the slot arrays it is given, and takes a smaller limit when asked', () => {
    const c = new LightCandidates();
    fill(c, 50);
    const slots = createLightSlots();
    const pos = slots.pos, col = slots.col;
    expect(selectLights(c, 0, 0, 0, slots, 3)).toBe(3);
    expect(slots.pos).toBe(pos);
    expect(slots.col).toBe(col);
    for (let k = 3; k < LIGHT_SLOTS; k++) expect(slots.col[k * 4 + 3]).toBe(0);
    expect(selectLights(c, 0, 0, 0, slots, 0)).toBe(0);
    expect(slots.col.every(v => v === 0)).toBe(true);
  });
});

describe('dynamic lights: brightness (issue #906)', () => {
  it('scales every candidate’s energy by the emission, and chooses none at zero (the lights switched off)', () => {
    const c = new LightCandidates();
    c.add(1, 0, 0, 2, pal('light.gold'), 1);
    c.add(2, 0, 0, 2, pal('light.gold'), 0.5);
    const slots = createLightSlots();
    expect(selectLights(c, 0, 0, 0, slots, LIGHT_SLOTS, 0)).toBe(0);
    expect(selectLights(c, 0, 0, 0, slots, LIGHT_SLOTS, 0.5)).toBe(2);
    expect(slots.col[3]).toBeCloseTo(0.5, 6);
    expect(slots.col[7]).toBeCloseTo(0.25, 6);
  });

  it('pick takes the emission and leaves every slot dark at zero, and at one it is unchanged', () => {
    const dl = new DynamicLights();
    dl.candidates.add(0.5, 0, 0, 2, pal('light.gold'), 1);
    expect(dl.pick(0, 0, 0, 0)).toBe(0);
    expect(dl.slots.col[3]).toBe(0);
    dl.candidates.add(0.5, 0, 0, 2, pal('light.gold'), 1);
    expect(dl.pick(0, 0, 0)).toBe(1);
    expect(dl.slots.col[3]).toBeCloseTo(1, 6);
  });
});

describe('dynamic lights: candidates', () => {
  it('refuses a source with no energy or no radius, and any source past the cap', () => {
    const c = new LightCandidates(2);
    expect(c.add(0, 0, 0, 3, 0xffffff, 0)).toBe(false);
    expect(c.add(0, 0, 0, 0, 0xffffff, 1)).toBe(false);
    expect(c.add(0, 0, 0, 3, 0xffffff, 1)).toBe(true);
    expect(c.add(1, 0, 0, 3, 0xffffff, 1)).toBe(true);
    expect(c.add(2, 0, 0, 3, 0xffffff, 1)).toBe(false);
    expect(c.count).toBe(2);
    c.clear();
    expect(c.count).toBe(0);
  });

  it('keeps the colour as linear RGB, the space the shader works in', () => {
    const c = new LightCandidates();
    c.add(0, 0, 0, 3, pal('light.gold'), 1);
    const want = new THREE.Color().setHex(pal('light.gold'));
    expect(c.r[0]).toBeCloseTo(want.r, 6);
    expect(c.g[0]).toBeCloseTo(want.g, 6);
    expect(c.b[0]).toBeCloseTo(want.b, 6);
  });

  it('holds the default capacity the game needs (intentions cap at 200 and practices add more)', () => {
    expect(CANDIDATE_CAP).toBeGreaterThanOrEqual(512);
  });

  it('pick chooses for the eye and empties the candidates for the next frame', () => {
    const lights = new DynamicLights();
    lights.candidates.add(1, 0, 0, 3, 0xffffff, 0.5);
    expect(lights.pick(0, 0, 0)).toBe(1);
    expect(lights.candidates.count).toBe(0);
    expect(lights.slots.col[3]).toBe(0.5);
  });
});

/** A previous patch of the same shape as the umbral study: it edits the colour step and adds a uniform. */
function earlier(material: THREE.Material) {
  const previous = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '/earlier-1';
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    shader.uniforms.earlierValue = { value: 1 };
    shader.fragmentShader = 'uniform float earlierValue;\n' + shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.rgb *= 0.5;');
  };
}

function compile(material: THREE.Material, template: { vertexShader: string; fragmentShader: string }) {
  const shader = { vertexShader: template.vertexShader, fragmentShader: template.fragmentShader, uniforms: {} as Record<string, { value: unknown }> };
  material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return shader;
}

describe('dynamic lights: the shader patch composes with other patches', () => {
  it('chains after an earlier patch in either order, keeps both cache keys and both edits', () => {
    for (const order of ['earlier-first', 'lights-first'] as const) {
      const lights = new DynamicLights();
      const material = new THREE.MeshBasicMaterial({ vertexColors: true });
      if (order === 'earlier-first') { earlier(material); lights.attach(material); }
      else { lights.attach(material); earlier(material); }
      expect(material.customProgramCacheKey()).toContain('/earlier-1');
      expect(material.customProgramCacheKey()).toContain('/dynamic-lights-1');
      const shader = compile(material, { vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader });
      const frag = shader.fragmentShader as unknown as string;
      expect(frag).toContain('uniform float earlierValue;');
      expect(frag).toContain('diffuseColor.rgb *= 0.5;');
      expect(frag).toContain('uniform vec4 dynamicLightPos[' + LIGHT_SLOTS + '];');
      expect(frag).toContain('uniform vec4 dynamicLightCol[' + LIGHT_SLOTS + '];');
      expect(shader.uniforms.earlierValue).toBeDefined();
      expect(shader.uniforms.dynamicLightPos).toBeDefined();
      expect(shader.uniforms.dynamicLightCol).toBeDefined();
    }
  });

  it('adds the term after the outgoing colour is set and before the opaque step, so no darkening reaches it', () => {
    const lights = new DynamicLights();
    const material = new THREE.MeshBasicMaterial({ vertexColors: true });
    lights.attach(material);
    const frag = compile(material, { vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader }).fragmentShader as unknown as string;
    const declared = frag.indexOf('vec3 outgoingLight');
    const term = frag.indexOf('for (int i = 0; i < ' + LIGHT_SLOTS + '; i++)');
    const opaque = frag.indexOf('#include <opaque_fragment>');
    expect(declared).toBeGreaterThan(0);
    expect(term).toBeGreaterThan(declared);
    expect(opaque).toBeGreaterThan(term);
    expect(frag).toContain('outgoingLight += light.rgb');
  });

  it('works on the lambert template the doors use, with the same term', () => {
    const lights = new DynamicLights();
    const material = new THREE.MeshLambertMaterial();
    lights.attach(material);
    const shader = compile(material, { vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader });
    const frag = shader.fragmentShader as unknown as string;
    expect(frag).toContain('outgoingLight += light.rgb');
    expect(frag.indexOf('outgoingLight += light.rgb')).toBeLessThan(frag.indexOf('#include <opaque_fragment>'));
  });

  it('leaves a shader alone when its template has no place to hook (no begin_vertex or opaque step)', () => {
    const lights = new DynamicLights();
    const material = new THREE.MeshBasicMaterial();
    lights.attach(material);
    const shader = compile(material, { vertexShader: 'void main() {}', fragmentShader: 'void main() {}' });
    expect(shader.fragmentShader).toBe('void main() {}');
    expect(shader.uniforms.dynamicLightPos).toBeUndefined();
  });

  it('shares one pair of uniform arrays between every material it is attached to', () => {
    const lights = new DynamicLights();
    const a = new THREE.MeshBasicMaterial(), b = new THREE.MeshLambertMaterial();
    lights.attach(a); lights.attach(b);
    const sa = compile(a, { vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader });
    const sb = compile(b, { vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader });
    expect(sa.uniforms.dynamicLightPos!.value).toBe(lights.slots.pos);
    expect(sb.uniforms.dynamicLightCol!.value).toBe(lights.slots.col);
  });
});

const hooks: IntentHooks = {
  solid: () => false,
  hitBlock: () => false,
  tier: () => 0,
  debrisAt: () => -1,
  hitDebris: () => {},
  enemyAt: () => -1,
  hitEnemy: () => {},
  splash: () => {},
  hit: () => {},
  nearestBlock: () => null,
  nearestEnemy: () => null,
};

describe('dynamic lights: intentions', () => {
  it('lights a positive shot in flight in its own colour, a negative one not at all, fading in and out without a jump', () => {
    const intents = new Intents(new THREE.Scene(), hooks);
    intents.fire(intentFromStats(BASE_STATS, 'positive'), new THREE.Vector3(0, 2, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    intents.fire(intentFromStats(BASE_STATS, 'negative'), new THREE.Vector3(0, 2, 5), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    const energies: number[][] = [];
    const colours: number[] = [];
    const dt = 1 / 60;
    for (let f = 0; f <= 60 * 7; f++) {
      const frame: number[] = [];
      intents.lightsInto({ add: (_x, _y, _z, radius, colour, energy) => {
        expect(radius).toBe(3.5);
        frame.push(energy);
        if (!colours.includes(colour)) colours.push(colour);
        return true;
      } });
      energies.push(frame);
      intents.update(dt);
    }
    // a negative intention is not a light (owner, 2026-12-06): only the positive shot is added
    expect(colours).not.toContain(pal('light.ember'));
    expect(colours.length).toBe(1);
    // no light at launch, a light while flying, none once the shot has ended (6 s)
    expect(energies[0]!.length).toBe(0);
    expect(energies[60]!.length).toBe(1);
    expect(energies[60 * 7]!.length).toBe(0);
    // a shot never flashes: the energy changes by less than 0.05 between two frames
    for (let f = 1; f < energies.length; f++) {
      const a = energies[f - 1]!, b = energies[f]!;
      for (let k = 0; k < Math.min(a.length, b.length); k++) expect(Math.abs(b[k]! - a[k]!)).toBeLessThan(0.05);
    }
  });
});

describe('dynamic lights: the love explosion', () => {
  it('swells smoothly, peaks at 1, dies away by its life, and never jumps between two frames', () => {
    expect(burstEnvelope(-0.1)).toBe(0);
    expect(burstEnvelope(0)).toBe(0);
    expect(burstEnvelope(BURST_RISE)).toBeCloseTo(1, 6);
    expect(burstEnvelope(BURST_LIFE)).toBe(0);
    let last = 0;
    for (let t = 0; t <= BURST_LIFE + 0.1; t += 1 / 60) {
      const e = burstEnvelope(t);
      expect(e).toBeGreaterThanOrEqual(0);
      expect(e).toBeLessThanOrEqual(1);
      expect(Math.abs(e - last)).toBeLessThan(0.2); // a swell over 0.15 s, not a flash
      last = e;
    }
    expect(BURST_RISE).toBeGreaterThanOrEqual(0.1);
  });
});
