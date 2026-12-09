
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SOLAR_PLASMA, plasmaGeometry, prominenceFire, rollingFire, surfaceFire } from '../src/sky/render/sun-plasma';
import { SunView } from '../src/sky/render/sun';

describe('the Cielo Sun’s procedural flames', () => {
  it('reveals staged envelopes from altitude, reversible even after a rapid jump or backtrack', () => {
    const at = (eye: number) => [rollingFire(eye), prominenceFire(eye, 180), surfaceFire(eye)];
    expect(at(626)).toEqual([0, 0, 0]);
    expect(at(920)).toEqual([1, 1, 1]);
    expect(prominenceFire(917, 35)).toBe(0);
    expect(prominenceFire(917, 72)).toBeGreaterThan(0);
    for (let y = 618; y <= 930; y += 0.25) {
      at(y).forEach((value, i) => {
        expect(at(y + 0.25)[i]).toBeGreaterThanOrEqual(value);
        expect(at(y + 0.25)[i] - value).toBeLessThan(.008);
      });
    }
    const root = new THREE.Group();
    const sun = new SunView(root, { x: 0, y: 964, z: 0, r: 30 });
    const sample = (y: number) => {
      sun.update({ x: 0, y, z: 125 }, 0);
      const m = root.getObjectByName('solar-plasma-ribbons') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
      const u = m.material.uniforms;
      return [u.uRolling.value, u.uProminence.value, m.visible];
    };
    const middle = sample(763);
    expect(sample(922)).not.toEqual(middle); // two distant snapshots, no catch-up by animation
    expect(sample(763)).toEqual(middle);
    expect(sample(626)).toEqual([0, 0, false]);
    sun.dispose();
  });

  it('preallocates stable tapered strip data for a small, single-pass corona; periods stay slow', () => {
    const { tongues, arches, segments, minPeriod, maxPeriod, maxRadius } = SOLAR_PLASMA;
    const g = plasmaGeometry(), same = plasmaGeometry();
    expect(g.index!.count / 3).toBe((tongues + arches) * segments * 2);
    expect(g.index!.count / 3).toBeLessThanOrEqual(650);
    expect(g.boundingSphere!.radius).toBe(maxRadius);
    const seeds = g.getAttribute('ribbonSeed');
    expect(seeds.array).toEqual(same.getAttribute('ribbonSeed').array);
    for (let i = 0; i < seeds.count; i++) {
      const rate = seeds.getZ(i), period = 2 * Math.PI / rate;
      expect(period).toBeGreaterThanOrEqual(minPeriod - 1e-5);
      expect(period).toBeLessThanOrEqual(maxPeriod + 1e-5);
    }
    g.dispose();
    same.dispose();
  });

  it('keeps low fire hidden, clips with the level, and freezes motion without hiding the Sun', () => {
    const root = new THREE.Group();
    let reduced = false;
    const view = new SunView(root, { x: 0, y: 964, z: 0, r: 30 }, () => reduced);
    const corona = root.getObjectByName('solar-plasma-ribbons') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    const surface = root.getObjectByName('solar-plasma-convection') as THREE.Mesh<THREE.CircleGeometry, THREE.ShaderMaterial>;
    const u = corona.material.uniforms;
    const eye = { x: 0, y: 835, z: 85 };
    view.update({ x: 0, y: 626, z: 85 }, .016);
    expect(corona.visible).toBe(false);
    expect(surface.visible).toBe(false);
    for (const mesh of [corona, surface]) {
      expect(mesh.material.depthTest).toBe(true);
      expect(mesh.material.depthWrite).toBe(false);
    }
    view.update(eye, .014);
    view.update(eye, 0);
    expect(u.uTime.value).toBeCloseTo(.014);
    view.update(eye, Number.NaN);
    view.update(eye, Number.POSITIVE_INFINITY);
    view.update(eye, -2);
    expect(u.uTime.value).toBeCloseTo(.014);
    view.update(eye, 10); // no visual fast-forward after an unusually long frame
    expect(u.uTime.value).toBeCloseTo(.064);
    const intensity = u.uProminence.value;
    reduced = true;
    view.update(eye, .04);
    expect(u.uTime.value).toBeCloseTo(.064);
    expect(u.uProminence.value).toBeLessThan(intensity);
    expect(corona.visible).toBe(true);
    expect(surface.visible).toBe(true);
    // The true solar threshold's existing view contract remains: when inside the sphere, no billboard face.
    view.update({ x: 0, y: 964, z: 5 }, .014);
    expect(corona.parent!.visible).toBe(false);
    expect(surface.parent!.visible).toBe(false);
    view.dispose();
    expect(root.children).toHaveLength(0);
  });
});
