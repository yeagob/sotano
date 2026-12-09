// The Sun of fire (docs/art/sky/totality.md §5, owner 2026-11-30): colours only from tokens, a fire ramp that keeps clear
// of the reserved colours, a ramp that still steps in value under deuteranopia, slow motion only (nothing under 2 s,
// no opacity pulse), the disc at the Sun's volume, and the corona's fade contract.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PALETTE, type PalToken } from '../src/content/palette';
import { SKY_TOTALITY_PALETTE } from '../src/content/palette/sky-totality';
import {
  CORONA_FULL_AT, CORONA_SHELLS, SUN_FIRE, SUN_PERIODS, SUN_REVEAL, SunView, coronaFade, sunRevealOpacity, sunRevealScale,
} from '../src/sky/render/sun';
import { SOLAR_PLASMA } from '../src/sky/render/sun-plasma';

// CIE76 after Machado 2009 (the maths of tests/art.test.ts)
type Rgb = [number, number, number];
const DEUTAN = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]];
const linear = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const toLinear = (hex: string): Rgb => [0, 2, 4].map(i => linear(parseInt(hex.slice(1 + i, 3 + i), 16))) as Rgb;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const deutan = ([r, g, b]: Rgb): Rgb => DEUTAN.map(m => clamp(m[0] * r + m[1] * g + m[2] * b)) as Rgb;
function lab([r, g, b]: Rgb): Rgb {
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const hex = (t: PalToken) => (PALETTE as Record<string, string>)[t];
const dE = (a: PalToken, b: PalToken) => {
  const p = lab(toLinear(hex(a))), q = lab(toLinear(hex(b)));
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};
const FIRE = Object.values(SUN_FIRE) as PalToken[];

describe('the Sun of fire: colour', () => {
  it('sun.ts has no hex literal', () => {
    const src = readFileSync(join(__dirname, '../src/sky/render/sun.ts'), 'utf8');
    expect(src.match(/0x[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{6}\b/g)).toBeNull();
  });

  it('every fire token is in the sky-totality part and in PALETTE', () => {
    for (const t of FIRE) {
      expect((SKY_TOTALITY_PALETTE as Record<string, string>)[t], t).toMatch(/^#[0-9A-F]{6}$/);
      expect(hex(t), t).toBe((SKY_TOTALITY_PALETTE as Record<string, string>)[t]);
    }
  });

  it('the fire keeps ΔE ≥ 20 from the gold, the light\'s core and ember, life and the attack red (normal vision)', () => {
    const reserved: PalToken[] = ['light.gold', 'light.core', 'light.ember', 'attack.red.base', 'attack.red.dim', 'life.heart', 'attack.warn.base'];
    for (const t of FIRE) for (const r of reserved) expect(dE(t, r), `${t} vs ${r}`).toBeGreaterThanOrEqual(20);
  });

  it('the ramp steps down in value, hottest first, also under deuteranopia (a bright disc and a softer halo)', () => {
    for (const sim of [(c: Rgb) => c, deutan]) {
      const L = FIRE.map(t => lab(sim(toLinear(hex(t))))[0]);
      for (let i = 1; i < L.length; i++) expect(L[i - 1] - L[i], `${FIRE[i - 1]} over ${FIRE[i]}`).toBeGreaterThanOrEqual(6);
    }
  });
});

describe('the Sun of fire: shape and motion', () => {
  const volume = { x: 0, y: 700, z: 0, r: 30 };

  it('grows continuously from a pinpoint, never snaps at the former 640 threshold, and reaches the unchanged size', () => {
    const { start, solid, full, point } = SUN_REVEAL;
    expect(sunRevealScale(start)).toBe(point);
    expect(sunRevealOpacity(start)).toBe(0);
    expect(sunRevealScale(624)).toBeLessThan(.03);
    expect(sunRevealScale(640)).toBeLessThan(.08);
    expect(sunRevealOpacity(solid)).toBe(1);
    expect(sunRevealScale(full)).toBe(1);
    expect(sunRevealScale(964)).toBe(1);
    for (let y = 600; y <= 800; y += .25) {
      expect(sunRevealScale(y + .25)).toBeGreaterThanOrEqual(sunRevealScale(y));
      expect(sunRevealScale(y + .25) - sunRevealScale(y)).toBeLessThan(.003);
      expect(sunRevealOpacity(y + .25)).toBeGreaterThanOrEqual(sunRevealOpacity(y));
    }
  });

  it('shrinks all art together without changing the far anchor, fades every layer, and reverses at the same altitudes', () => {
    const root = new THREE.Group(), vol = { x: 25, y: 964, z: 15, r: 30 };
    const view = new SunView(root, vol), anchor = root.children[0], art = anchor.children[0];
    const sample = (y: number) => {
      const eye = new THREE.Vector3(-12, y, -10);
      view.update(eye, 0);
      const mats = new Set<THREE.Material>();
      art.traverse(o => {
        if ((o as THREE.Mesh).isMesh) mats.add((o as THREE.Mesh).material as THREE.Material);
      });
      const distance = vol.y - y;
      if (distance > 150) {
        expect(anchor.position.distanceTo(eye)).toBeCloseTo(150);
        expect(anchor.position.clone().sub(eye).normalize().dot(new THREE.Vector3(vol.x, vol.y, vol.z).sub(eye).normalize())).toBeCloseTo(1);
      }
      return { visible: anchor.visible, scale: art.scale.x, opacity: [...mats].map(m => m.opacity) };
    };
    const hidden = sample(620), point = sample(628), mid = sample(700), full = sample(760);
    expect(hidden.visible).toBe(false);
    expect(hidden.opacity.every(o => o === 0)).toBe(true);
    expect(point.visible).toBe(true);
    expect(point.scale).toBeLessThan(.04);
    expect(point.opacity.length).toBeGreaterThan(7);
    expect(point.opacity.every((o, i) => o > 0 && o < full.opacity[i])).toBe(true);
    expect(mid.scale).toBeGreaterThan(point.scale);
    expect(full.scale).toBe(1);
    expect(sample(700)).toEqual(mid);
    expect(sample(628)).toEqual(point);
    expect(sample(620)).toEqual(hidden);
    expect(sample(964).scale).toBe(1);
    view.dispose();
  });

  it('every period of its motion is 2 s or longer (the 3 Hz rule, with room)', () => {
    const periods = [SUN_PERIODS.core, ...SUN_PERIODS.bloom, ...SUN_PERIODS.shells, SOLAR_PLASMA.minPeriod];
    expect(periods.length).toBeGreaterThanOrEqual(7);
    for (const p of periods) expect(p).toBeGreaterThanOrEqual(2);
  });

  it('no opacity pulses: at a fixed eye every material keeps its opacity over time', () => {
    const root = new THREE.Group();
    const view = new SunView(root, volume);
    const eye = { x: 0, y: 700, z: 120 };
    const opacities = () => {
      const out: number[] = [];
      root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) out.push((m.material as THREE.Material).opacity); });
      return out;
    };
    view.update(eye, 0);
    const first = opacities();
    for (let i = 0; i < 40; i++) {
      view.update(eye, 0.137);
      expect(opacities()).toEqual(first);
    }
    view.dispose();
  });

  it('the disc has the Sun\'s volume radius; the view stays small and leaves nothing behind', () => {
    const root = new THREE.Group();
    const view = new SunView(root, volume);
    const disc = root.children[0].children[0].children[0] as THREE.Mesh<THREE.SphereGeometry>;
    expect(disc.geometry.parameters.radius).toBe(volume.r);
    expect(disc.material).toBeInstanceOf(THREE.MeshBasicMaterial);
    // The full face (including two plasma layers) stays within a small fixed triangle budget.
    let extra = 0;
    disc.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m === disc) return;
      const g = m.geometry;
      extra += (g.index ? g.index.count : g.attributes.position.count) / 3;
    });
    expect(extra).toBeGreaterThan(50);
    expect(extra).toBeLessThanOrEqual(900);
    view.dispose();
    expect(root.children.length).toBe(0);
  });

  it('the face follows the eye and is hidden inside the Sun', () => {
    const root = new THREE.Group();
    const view = new SunView(root, volume);
    const face = root.children[0].children[0].children[0].children[0];
    view.update({ x: 0, y: 700, z: 100 }, 0.5);
    expect(face.visible).toBe(true);
    view.update({ x: 0, y: 700, z: 20 }, 0.5);
    expect(face.visible).toBe(false);
    view.dispose();
  });

  it('keeps the corona\'s fade: 0 at the disc\'s edge, 1 from CORONA_FULL_AT, and the shells at full there', () => {
    expect(coronaFade(volume.r, volume.r)).toBe(0);
    expect(coronaFade(CORONA_FULL_AT, volume.r)).toBe(1);
    expect(coronaFade(CORONA_FULL_AT + 100, volume.r)).toBe(1);
    const root = new THREE.Group();
    const view = new SunView(root, volume);
    const shells = root.children[0].children[0].children.slice(1) as THREE.Mesh[];
    expect(shells.length).toBe(CORONA_SHELLS.length);
    view.update({ x: 0, y: 700, z: CORONA_FULL_AT }, 3.3);
    expect(shells.map(s => (s.material as THREE.Material).opacity)).toEqual(CORONA_SHELLS.map(s => s.opacity));
    view.dispose();
  });
});
