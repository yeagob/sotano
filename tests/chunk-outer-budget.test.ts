import { Group, PerspectiveCamera, Texture } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChunkRenderer } from '../src/render/chunks';
import type { MeshRequest } from '../src/world/mesher.worker';
import type { VoxelSpace } from '../src/world/space';

class DelayedMesher {
  static current: DelayedMesher;
  readonly requests: MeshRequest[] = [];
  onmessage!: (event: { data: unknown }) => void;
  constructor() { DelayedMesher.current = this; }
  postMessage(req: MeshRequest) { this.requests.push(req); }
  reply(req: MeshRequest) {
    this.onmessage({ data: { key: req.key, layer: req.layer, version: req.version, indices: new Uint16Array() } });
  }
  terminate() {}
}

function load(emptyChunk?: VoxelSpace['emptyChunk']) {
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('Worker', DelayedMesher);
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) });
  const dirty = new Set<string>(), elemDirty = new Set<string>();
  const chunks: [number, number, number][] = [[0, 0, -1], [0, 0, -2], [0, 0, -3]];
  const world = {
    dirty, elemDirty, ncx: 2, ncy: 1, ncz: 2, outerChunksNear: () => chunks,
    outerChunk: (_x: number, z: number) => z < 0,
    emptyChunk,
    paddedChunk: (x: number, _y: number, z: number, elem = false) => {
      if (z < 0) now += 5; // a request prepares both layers before it posts to the worker
      return new Uint8Array([x + 1, z + 4, Number(elem)]);
    },
  } as unknown as VoxelSpace;
  const texture = new Texture();
  const renderer = new ChunkRenderer(world, new Group(), texture, 48, 3);
  renderer.streamOuter(0, -4);
  const worker = DelayedMesher.current;
  worker.requests.length = 0;
  return { renderer, worker, dirty, elemDirty, cleanup: () => { renderer.dispose(); texture.dispose(); } };
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('the outer terrain preparation budget', () => {
  it('lets costly chunks progress, keeps nearest ordering and still sends an interior edit', () => {
    const { renderer, worker, dirty, elemDirty, cleanup } = load();
    const first = '0,0,-1', second = '0,0,-2', third = '0,0,-3', inside = '0,0,0';
    dirty.add(inside); elemDirty.add(inside);
    renderer.update();
    expect(worker.requests.map(r => [r.layer, r.key])).toEqual([
      ['blocks', first], ['blocks', inside], ['elem', first], ['elem', inside],
    ]);
    expect([...dirty]).toEqual([second, third]);
    expect([...elemDirty]).toEqual([second, third]);
    expect(renderer.busy).toBe(true);
    // Change the first chunk again while its old mesh is still in flight; no duplicate, no lost edit.
    dirty.add(first);
    renderer.update();
    renderer.update();
    expect([...dirty]).toEqual([first]);
    expect([...elemDirty]).toEqual([]);
    expect(worker.requests.filter(r => r.layer === 'blocks').map(r => r.key)).toEqual([first, inside, second, third]);
    worker.requests.forEach(r => worker.reply(r));
    renderer.update();
    const refresh = worker.requests.at(-1)!;
    expect(refresh).toMatchObject({ key: first, layer: 'blocks', version: 2, padded: new Uint8Array([1, 3, 0]), elem: new Uint8Array([1, 3, 1]) });
    worker.reply(refresh);
    expect(renderer.busy).toBe(false);
    cleanup();
  });

  it('invalidates native coverage when a streamed empty row needs no worker reply', () => {
    const { renderer, worker, cleanup } = load(() => true);
    const before = renderer.mountainCoverageKey;
    expect(renderer.nativeBlockReady(0, 0, -1)).toBe(false);
    renderer.update();
    expect(worker.requests).toEqual([]);
    expect(renderer.nativeBlockReady(0, 0, -1)).toBe(true);
    expect(renderer.mountainCoverageKey).not.toBe(before);
    const after = renderer.mountainCoverageKey;
    renderer.update();
    expect(renderer.mountainCoverageKey).toBe(after);
    cleanup();
  });

  it('releases the Continue backdrop only after the same visible chunks have drained', () => {
    const { renderer, worker, cleanup } = load();
    const camera = new PerspectiveCamera(80, 1, .1, 120);
    camera.position.set(6, 6, 2);
    camera.lookAt(6, 6, -40);
    const all = ['0,0,-1', '0,0,-2', '0,0,-3'];
    for (const [i, key] of all.entries()) {
      expect(renderer.prepareBackdrop(camera, 96)).toBe(false);
      expect(worker.requests.slice(i * 2).map(r => r.key)).toEqual([key, key]);
      worker.requests.slice(i * 2).forEach(r => worker.reply(r));
    }
    expect(renderer.prepareBackdrop(camera, 96)).toBe(true);
    expect(worker.requests).toHaveLength(6);
    cleanup();
  });
});
