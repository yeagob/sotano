import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAT } from '../src/content/materials';
import { meshLayer } from '../src/world/elem-mesher';
import type { MeshRequest } from '../src/world/mesher.worker';
import { VoxelWorld, chunkKey } from '../src/world/world';

class PageWorker {
  static created: PageWorker[] = [];
  static online = true;
  posted: MeshRequest[] = [];
  terminated = false;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  private readonly loaded = PageWorker.online;
  constructor() { PageWorker.created.push(this); }
  postMessage(req: MeshRequest) { this.posted.push(req); }
  terminate() { this.terminated = true; }
  settle() {
    if (this.terminated) return;
    if (!this.loaded) { this.onerror?.(); return; }
    for (const req of this.posted.splice(0)) this.onmessage?.({ data: meshLayer(req) });
  }
}

let ChunkRenderer: typeof import('../src/render/chunks').ChunkRenderer;

beforeEach(async () => {
  PageWorker.created = [];
  PageWorker.online = true;
  vi.resetModules();
  vi.stubGlobal('Worker', PageWorker);
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) });
  ({ ChunkRenderer } = await import('../src/render/chunks'));
});
afterEach(() => { vi.unstubAllGlobals(); });

function run(x = 20) {
  const world = new VoxelWorld(48, 48, 48);
  world.dirty.clear(); world.elemDirty.clear();
  world.set(x, 20, 20, MAT.stone);
  const root = new THREE.Group();
  const chunks = new ChunkRenderer(world, root, new THREE.Texture(), 48);
  const draw = () => {
    for (let frame = 0; frame < 20 && chunks.busy; frame++) {
      chunks.update();
      for (const w of PageWorker.created) w.settle();
    }
  };
  return { world, root, chunks, draw };
}

describe('the walls of a new run', () => {
  it('are built when the mesher can no longer be downloaded after the first run', () => {
    const first = run();
    first.draw();
    expect(first.root.children.length).toBeGreaterThan(0);
    PageWorker.online = false;
    let previous = first;
    for (let i = 0; i < 3; i++) {
      previous.chunks.dispose();
      expect(previous.root.children).toHaveLength(0);
      const next = run();
      next.draw();
      expect(next.root.children.length).toBeGreaterThan(0);
      expect(next.chunks.busy).toBe(false);
      previous = next;
    }
    expect(PageWorker.created).toHaveLength(1);
  });

  it('are built on the page when the mesher never loads', () => {
    PageWorker.online = false;
    const { root, chunks, draw } = run();
    draw();
    expect(root.children.length).toBeGreaterThan(0);
    expect(chunks.busy).toBe(false);
  });

  it('never show a late reply meant for the previous run', () => {
    const first = run();
    first.chunks.update();
    const [worker] = PageWorker.created;
    const late = worker!.posted.splice(0).map(req => meshLayer(req));
    expect(late.length).toBeGreaterThan(0);
    first.chunks.dispose();
    const second = run();
    second.chunks.update();
    for (const data of late) worker!.onmessage?.({ data });
    expect(second.root.children).toHaveLength(0);
    expect(second.chunks.busy).toBe(true);
    second.draw();
    expect(second.root.children.length).toBeGreaterThan(0);
  });

  it('keeps separate meshers for two worlds alive at once', () => {
    const below = run(), above = run();
    below.draw();
    above.draw();
    expect(PageWorker.created).toHaveLength(2);
    expect(below.chunks.nativeBlockReady(1, 1, 1)).toBe(true);
    expect(above.world.dirty.has(chunkKey(1, 1, 1))).toBe(false);
  });
});
