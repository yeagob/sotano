// One realm in memory (docs/architecture/REALMS.md, the sotano-realms skill): the loader releases the live realm before it
// builds the next, behind the spinner. A round trip dungeon → dimension → dungeon, ten times, must not grow the count of
// geometries, textures, frames (DOM), message listeners or sound contexts.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DIMENSION_MESSAGE } from '../src/dimension/bridge';
import { DimensionRealm, type DimensionPage } from '../src/realms/dimension';
import { RealmLoader, type LiveRealm } from '../src/realms/loader';

/** Everything the fakes made and have not let go. */
function ledger() {
  const live = { geometries: 0, textures: 0, frames: 0, listeners: 0, audio: 0 };
  const geometry = () => {
    const g = new THREE.BoxGeometry(1, 1, 1);
    live.geometries++;
    g.addEventListener('dispose', () => { live.geometries--; });
    return g;
  };
  const texture = () => {
    const t = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    live.textures++;
    t.addEventListener('dispose', () => { live.textures--; });
    return t;
  };
  return { live, geometry, texture };
}

/** The run's world as the loader sees it: its chunk meshes are geometries it builds again from its voxels. */
function world(l: ReturnType<typeof ledger>, chunks = 40): LiveRealm {
  const made = Array.from({ length: chunks }, () => l.geometry());
  const atlas = l.texture();
  return { kind: 'dungeon', release: () => { for (const g of made) g.dispose(); atlas.dispose(); } };
}

/** A page whose frames are counted, with the dimension inside each frame: it says ready, then whatever the test asks. */
function page(l: ReturnType<typeof ledger>) {
  const listeners = new Set<(data: unknown, from: unknown) => void>();
  const frames: { source: object; say: (event: string) => void }[] = [];
  const p: DimensionPage = {
    mount() {
      l.live.frames++;
      l.live.audio++; // the dimension's own sound lives in its page
      const source = {};
      const frame = { source, say: (event: string) => { for (const fn of [...listeners]) fn({ type: DIMENSION_MESSAGE, event }, source); } };
      frames.push(frame);
      queueMicrotask(() => frame.say('ready'));
      return { source, remove: () => { l.live.frames--; l.live.audio--; frames.splice(frames.indexOf(frame), 1); } };
    },
    listen(fn) {
      listeners.add(fn);
      l.live.listeners++;
      return () => { listeners.delete(fn); l.live.listeners--; };
    },
  };
  return { p, frames };
}

const spinner = () => { const s = { shown: 0, visible: false, show() { s.shown++; s.visible = true; }, hide() { s.visible = false; } }; return s; };

describe('the realm loader: one realm in memory', () => {
  it('a round trip dungeon → dimension → dungeon, ten times, grows nothing', async () => {
    const l = ledger();
    const sp = spinner();
    const loader = new RealmLoader(sp);
    loader.adopt(world(l));
    const { p, frames } = page(l);
    const base = { ...l.live };
    let completes = 0;
    for (let i = 0; i < 10; i++) {
      const left = new Promise<void>(resolve => {
        void loader.enter(() => DimensionRealm.open(p, { complete: () => { completes++; }, leave: () => resolve() }));
      });
      await new Promise(r => setTimeout(r, 0));
      // inside the dimension: the world's geometries and textures are gone, one frame stands
      expect(loader.kind).toBe('dimension');
      expect(l.live.geometries).toBe(0);
      expect(l.live.textures).toBe(0);
      expect(l.live.frames).toBe(1);
      frames[0].say('complete');
      frames[0].say('leave');
      await left;
      await loader.enter(() => world(l));
      expect(loader.kind).toBe('dungeon');
      expect(l.live).toEqual(base);
      expect(sp.visible).toBe(false);
    }
    expect(completes).toBe(10);
    expect(sp.shown).toBe(20);
  });

  it('releases the live realm before it builds the next, with the spinner up while it builds', async () => {
    const order: string[] = [];
    const sp = { show: () => order.push('spinner on'), hide: () => order.push('spinner off') };
    const loader = new RealmLoader(sp, { kind: 'dungeon', release: () => order.push('release dungeon') });
    await loader.enter(() => { order.push('build dimension'); return { kind: 'dimension', release: () => order.push('release dimension') }; });
    expect(order).toEqual(['spinner on', 'release dungeon', 'build dimension', 'spinner off']);
  });

  it('a dimension that never says it is ready is removed, and the loader reports it', async () => {
    const l = ledger();
    const timers: (() => void)[] = [];
    const silent: DimensionPage = {
      mount: () => { l.live.frames++; return { source: {}, remove: () => { l.live.frames--; } }; },
      listen: () => { l.live.listeners++; return () => { l.live.listeners--; }; },
    };
    const loader = new RealmLoader(spinner());
    const opening = loader.enter(() => DimensionRealm.open(silent, { complete: () => {}, leave: () => {} }, 10, fn => timers.push(fn)));
    expect(l.live.frames).toBe(1);
    timers[0]();
    await expect(opening).rejects.toThrow();
    expect(l.live).toEqual({ geometries: 0, textures: 0, frames: 0, listeners: 0, audio: 0 });
    expect(loader.busy).toBe(false);
  });

  it('only its own frame speaks for the dimension, and nothing is heard once it is released', async () => {
    const l = ledger();
    let deliver: ((data: unknown, from: unknown) => void) | null = null;
    const source = {};
    const pg: DimensionPage = {
      mount: () => { l.live.frames++; queueMicrotask(() => deliver!({ type: DIMENSION_MESSAGE, event: 'ready' }, source)); return { source, remove: () => { l.live.frames--; } }; },
      listen: fn => { deliver = fn; l.live.listeners++; return () => { deliver = null; l.live.listeners--; }; },
    };
    let leaves = 0;
    const realm = await DimensionRealm.open(pg, { complete: () => {}, leave: () => { leaves++; } });
    deliver!({ type: DIMENSION_MESSAGE, event: 'leave' }, {});
    deliver!({ type: 'other', event: 'leave' }, source);
    expect(leaves).toBe(0);
    const say = deliver!;
    say({ type: DIMENSION_MESSAGE, event: 'leave' }, source);
    expect(leaves).toBe(1);
    realm.release();
    say({ type: DIMENSION_MESSAGE, event: 'leave' }, source);
    expect(leaves).toBe(1);
    expect(l.live.frames).toBe(0);
    expect(l.live.listeners).toBe(0);
  });
});

describe('the sky and the dungeon: the realm left is released (owner, 2026-11-28)', () => {
  /** A voxel realm: chunk meshes the renderer rebuilds from its voxels, and models under its root (pickups, projections,
   *  the sky's views) that hold geometry, materials and a texture. The ledger counts what is loaded on the GPU: a resource
   *  is loaded once drawn and unloaded when disposed (three.js uploads it again the next time it is drawn). */
  function voxelRealm(kind: 'dungeon' | 'sky', loaded: Set<object>, models = 12, chunks = 30) {
    const root = new THREE.Group();
    const tex = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    for (let i = 0; i < models; i++) root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ map: tex })));
    let meshes = 0, held = false;
    const draw = () => {
      if (!root.visible) return;
      root.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) { loaded.add(m.geometry); loaded.add(m.material as object); loaded.add(tex); } });
    };
    for (const r of [root]) r.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.geometry) return;
      m.geometry.addEventListener('dispose', () => loaded.delete(m.geometry));
      (m.material as THREE.Material).addEventListener('dispose', () => loaded.delete(m.material as object));
    });
    tex.addEventListener('dispose', () => loaded.delete(tex));
    const set = {
      kind, root,
      chunks: {
        releaseMeshes: () => { meshes = 0; held = true; },
        remeshAll: () => { held = false; meshes = chunks; },
        get busy() { return held; },
      },
    };
    meshes = chunks;
    return { set, draw, meshes: () => meshes };
  }

  it('ten round trips dungeon → sky → dungeon leave only the current realm loaded, and the counts come back', async () => {
    const { swapRealm } = await import('../src/sky/realm');
    const { releaseRealm, restoreRealm } = await import('../src/realms/release');
    const loaded = new Set<object>();
    const dungeon = voxelRealm('dungeon', loaded), sky = voxelRealm('sky', loaded, 20, 50);
    let fields: any = dungeon.set;
    const host = { install: (s: any) => { fields = s; }, current: () => fields, clearTransient: () => {}, hooks: () => {} };
    const released = new Set<object>();
    // the game's passRealm: swap, release the set left, restore the set entered if it was released
    const pass = (incoming: any) => {
      const left = swapRealm(host as any, incoming, dungeon.set.root as THREE.Group, sky.set.root as THREE.Group);
      releaseRealm(left as any); released.add(left.chunks);
      if (released.has(incoming.chunks)) { released.delete(incoming.chunks); restoreRealm(incoming); }
      dungeon.draw(); sky.draw();
    };
    dungeon.draw();
    const inDungeon = loaded.size;
    for (let i = 0; i < 10; i++) {
      pass(sky.set);
      expect(dungeon.meshes()).toBe(0);
      expect(sky.meshes()).toBe(50);
      expect(loaded.size).toBe(20 * 2 + 1);
      pass(dungeon.set);
      expect(sky.meshes()).toBe(0);
      expect(dungeon.meshes()).toBe(30);
      expect(loaded.size).toBe(inDungeon);
    }
  });
});
