import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { WebGLAttributes } from 'three/src/renderers/webgl/WebGLAttributes.js';
import { MAT } from '../src/content/materials';
import { tileFor } from '../src/content/tiles';
import { seedFx } from '../src/core/fx';
import { DebrisSystem } from '../src/physics/debris';
import { CutHalves, DebrisView } from '../src/render/debris-view';
import { OuterWindView } from '../src/render/outer-wind';
import { Particles } from '../src/render/particles';

const flags = vi.hoisted(() => ({ qualityUploads: true }));
vi.mock('../src/render/quality-flags', () => flags);

function uploadProbe() {
  let bytes = 0;
  const gl = {
    createBuffer: () => ({}), bindBuffer() {},
    bufferData(_target: number, data: Float32Array) { bytes += data.byteLength; },
    bufferSubData(_target: number, offset: number, data: Float32Array, start = 0, count = data.length) {
      expect([offset, start]).toEqual([0, 0]);
      bytes += count * data.BYTES_PER_ELEMENT;
    },
  } as unknown as WebGL2RenderingContext;
  const gpu = new WebGLAttributes(gl);
  return (...meshes: THREE.InstancedMesh[]) => {
    bytes = 0;
    for (const mesh of meshes) {
      if (!mesh.visible) continue;
      gpu.update(mesh.instanceMatrix, gl.ARRAY_BUFFER);
      if (mesh.instanceColor) gpu.update(mesh.instanceColor, gl.ARRAY_BUFFER);
      const tile = mesh.geometry.getAttribute('instTile');
      if (tile) gpu.update(tile, gl.ARRAY_BUFFER);
    }
    return bytes;
  };
}

beforeEach(() => {
  flags.qualityUploads = true;
  seedFx(1341);
});

describe('packed instance updates', () => {
  it.each([false, true])('preserves every particle and heart and writes only needed components with parity=%s', parity => {
    flags.qualityUploads = parity;
    const scene = new THREE.Scene(), particles = new Particles(scene, 900, 120);
    const meshes = scene.children as THREE.InstancedMesh[];
    const upload = uploadProbe();
    const capacityBytes = (900 + 120) * 19 * 4;
    particles.burst(0, 0, 0, 1, 10);
    particles.hearts(0, 0, 0, 2, 2);
    particles.update(0);
    expect(upload(...meshes)).toBe(capacityBytes);
    particles.update(.016);
    expect(meshes.map(m => m.count)).toEqual([10, 2]);
    expect(upload(...meshes)).toBe(parity ? 912 : capacityBytes);
    particles.update(2);
    expect(meshes.map(m => m.count)).toEqual([0, 0]);
    expect(upload(...meshes)).toBe(parity ? 0 : capacityBytes);
    particles.burst(0, 0, 0, 1, 900);
    particles.update(0);
    expect(upload(...meshes)).toBe(parity ? 900 * 19 * 4 : capacityBytes);
    particles.update(2);
    particles.burst(0, 0, 0, 1, 3);
    particles.update(0);
    particles.burst(0, 0, 0, 1, 4);
    particles.update(.01);
    expect(upload(...meshes)).toBe(parity ? 7 * 19 * 4 : capacityBytes);
    expect(uploadProbe()(...meshes)).toBe(parity ? 900 * 19 * 4 : capacityBytes);
    particles.dispose();
  });

  it.each([false, true])('reuses and compacts debris slots with parity=%s', parity => {
    flags.qualityUploads = parity;
    const scene = new THREE.Scene(), view = new DebrisView(scene, new THREE.Texture(), 2000);
    const sys = new DebrisSystem(2000, () => false, () => {});
    const mesh = scene.children[0] as THREE.InstancedMesh;
    const upload = uploadProbe();
    const first = sys.spawn(MAT.stone, 0, 1, 0);
    sys.spawn(MAT.sand, 7, 0, 0);
    view.update(sys);
    expect(upload(mesh)).toBe(136000);
    sys.remove(first);
    view.update(sys);
    expect(mesh.count).toBe(1);
    expect(mesh.instanceMatrix.getComponent(0, 12)).toBe(7);
    expect(mesh.geometry.getAttribute('instTile').getX(0)).toBe(tileFor(MAT.sand, 2));
    expect(upload(mesh)).toBe(parity ? 68 : 136000);
    view.dispose();
  });

  it('uploads both sliced halves with matching tile ranges', () => {
    const scene = new THREE.Scene(), view = new CutHalves(scene, new THREE.Texture());
    const mesh = scene.children[0] as THREE.InstancedMesh;
    const upload = uploadProbe();
    view.cut(MAT.stone, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), 1);
    view.update(.016);
    upload(mesh);
    view.update(.016);
    expect(mesh.count).toBe(2);
    expect(upload(mesh)).toBe(136);
  });
});

describe('outer wind limits', () => {
  it.each([false, true])('keeps original phases and never increases the baseline for coarse=%s', coarse => {
    const scene = new THREE.Scene(), wind = new OuterWindView(scene);
    const mesh = scene.children[0] as THREE.InstancedMesh;
    const eye = new THREE.Vector3(1, 2, 3);
    const draw = (time: number, limit?: number) => {
      wind.update(eye, 1341, time, 1, 1, false, coarse, limit);
      return Array.from({ length: mesh.count }, (_, i) => {
        const m = new THREE.Matrix4();
        mesh.getMatrixAt(i, m);
        return m.toArray().join(',');
      });
    };
    for (const time of [0, .4, 2.89, 3.1, 7.2]) {
      const full = draw(time), half = draw(time, 12), minimum = draw(time, 6);
      expect(draw(time, 24)).toEqual(full);
      expect(full.length).toBeLessThanOrEqual(coarse ? 12 : 24);
      if (coarse) expect(half).toEqual(full);
      else expect(half.length).toBeLessThan(full.length);
      expect(half.length).toBeLessThanOrEqual(12);
      expect(minimum.length).toBeGreaterThan(0);
      expect(minimum.length).toBeLessThanOrEqual(6);
      expect(full).toEqual(expect.arrayContaining(half));
      expect(half).toEqual(expect.arrayContaining(minimum));
    }
    wind.update(eye, 1341, 0, 1, 1, true, coarse, 6);
    expect(mesh.visible).toBe(false);
    wind.update(eye, 1341, 0, 1, 0, false, coarse, 24);
    expect(mesh.visible).toBe(false);
    wind.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
