import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Enemies, type EnemyHost } from '../src/entities/enemies';
import { birthHp } from '../src/enemies/types';
import { GROWTH_MAX, setScale, transcendProgress } from '../src/entities/growth';
import { CREATURES } from '../src/content/creatures';
import type { Actor } from '../src/entities/actors';
import { TouchRouter } from '../src/combat/touch-router';
import { BLOOM_SECONDS, HOLD_SECONDS, TRANSCEND_SECONDS, Transcendence, loadForm } from '../src/render/transcendence';
import { CosmeticParticles } from '../src/render/cosmetic-particles';
import { HabitatLife } from '../src/game/habitat-life';
import type { MoteSpec } from '../src/render/particles';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try { ({ Game } = await import('../src/game/game')); } finally { vi.unstubAllGlobals(); }
}, 60000);

const host = (motes: MoteSpec[] = []): EnemyHost => ({
  draw: () => 0.5, solid: (_x: number, y: number) => y < 0, worldVersion: () => 1, actors: () => [] as Actor[], actor: () => undefined,
  room: () => ({ id: 0, x0: 0, y0: 0, z0: 0, w: 13, d: 7, hx: 0, hz: 0 }), elemVersion: () => 0, pickupsIn: () => [],
  hazard: () => null, contact: () => {}, practices: () => [], health: () => 48, bombs: () => 0, placeBomb: () => {},
  projectileHit: () => {}, projectileBlock: () => false, smash: () => false, burst: () => {}, died: vi.fn(), particles: () => {},
  hurtActor: () => {}, affectActor: () => {}, arena: () => {}, summon: () => {}, cue: vi.fn(), quake: () => {}, drop: () => {},
  suffocate: () => {}, mote: (m: MoteSpec) => { motes.push(m); },
} as unknown as EnemyHost);

const being = (en: Enemies, def = CREATURES[0]!, id = 9) => {
  const e = en.spawn(def, id, 0, 3, 0.01, 3, birthHp(def), def.speed, 0, new Set(['creature']));
  e.faction = 'neutral'; e.spawning = 0; e.hold = 1e6;
  return e;
};

const wiring = (en: Enemies) => Object.assign(Object.create(Game.prototype), {
  router: new TouchRouter(), enemies: en, particles: { burst() {} }, player: { id: 0 },
  rooms: new Map(), actors: { remove: vi.fn() }, contacts: { forget: vi.fn() }, projectionSeq: new Map(),
  bus: { off: vi.fn() }, damageActor: vi.fn(() => true), habitats: { isTreeMember: () => false, release: vi.fn() }, dropCreatureGrowthGift: vi.fn(),
});

const love = (g: { intentTouch: (...a: unknown[]) => boolean }, id: number) => g.intentTouch(id, 4, 0, 0, 'intent', 'intent', 'positive', true);

describe('beings of imagination transcend (#1315)', () => {
  it.each(CREATURES.map(d => [d.id, d] as const))('%s keeps its size and hitbox through three impacts, gives its reward on the third and leaves on the fourth', (_, def) => {
    const h = host(), en = new Enemies(new THREE.Scene(), h), g = wiring(en), e = being(en, def);
    en.update(1 / 60);
    const view = en.viewOf(e.id)!;
    for (let n = 1; n <= 3; n++) {
      love(g, e.id);
      en.update(1);
      expect([e.body.hw, e.body.h]).toEqual([def.size[0], def.size[1]]);
      expect(view.group.scale.x).toBeCloseTo(1);
      expect(view.transcendence!.progress).toBeCloseTo(n / 3, 1);
      expect(g.dropCreatureGrowthGift).toHaveBeenCalledTimes(n === 3 ? 1 : 0);
      expect(e.alive).toBe(true);
    }
    love(g, e.id);
    expect(g.dropCreatureGrowthGift).toHaveBeenCalledTimes(1);
    expect(e.alive).toBe(false);
    expect(en.get(e.id)).toBeUndefined();
    expect(g.actors.remove).toHaveBeenCalledWith(e.id);
    expect(h.died).not.toHaveBeenCalled();
    expect(h.cue).toHaveBeenCalledTimes(1);
    en.update(BLOOM_SECONDS + HOLD_SECONDS - 0.01);
    expect(h.cue).toHaveBeenCalledTimes(1);
    expect(en.viewOf(e.id)).toBe(view);
    expect(view.transcendence!.progress).toBe(1);
    en.update(TRANSCEND_SECONDS);
    expect(en.viewOf(e.id)).toBeUndefined();
    expect(view.group.parent).toBeNull();
  });

  it('a step back after the full evolution cannot earn a second reward', () => {
    const en = new Enemies(new THREE.Scene(), host()), g = wiring(en), e = being(en);
    for (let n = 0; n < 3; n++) love(g, e.id);
    g.intentTouch(e.id, 4, 0, 0, 'cut', 'sword', 'negative', true);
    love(g, e.id);
    expect([e.alive, transcendProgress(e)]).toEqual([true, 1]);
    expect(g.dropCreatureGrowthGift).toHaveBeenCalledTimes(1);
    love(g, e.id);
    expect(e.alive).toBe(false);
  });

  it('rises as light, never grows', () => {
    const motes: MoteSpec[] = [], en = new Enemies(new THREE.Scene(), host(motes)), g = wiring(en), e = being(en);
    for (let n = 0; n < 4; n++) love(g, e.id);
    const view = en.viewOf(e.id)!, y = view.group.position.y;
    for (let t = 0; t < TRANSCEND_SECONDS - 0.1; t += 1 / 30) { en.update(1 / 30); expect(view.group.scale.x).toBeCloseTo(1); }
    expect(view.group.position.y).toBeGreaterThan(y + 0.5);
    expect(motes.length).toBeGreaterThan(20);
    expect(motes.length).toBeLessThan(80);
    expect(motes.every(m => m.vy > 0 && m.calm)).toBe(true);
  });

  it('a negative impact takes one step back and uncovers the hurt face', () => {
    const en = new Enemies(new THREE.Scene(), host()), g = wiring(en), e = being(en);
    for (let n = 0; n < 2; n++) love(g, e.id);
    en.update(2);
    const t = en.viewOf(e.id)!.transcendence!;
    expect(t.progress).toBeCloseTo(2 / 3, 2);
    g.intentTouch(e.id, 4, 0, 0, 'cut', 'sword', 'negative', true);
    en.creatureIntention(e, false);
    expect(transcendProgress(e)).toBeCloseTo(1 / 3);
    for (let k = 0; k < 18; k++) en.update(1 / 60);
    expect(t.progress).toBeLessThan(0.25);
    for (let k = 0; k < 120; k++) en.update(1 / 60);
    expect(t.progress).toBeCloseTo(1 / 3, 2);
  });

  it('a save at full growth keeps the evolved form at birth size, and one impact lets it go without a second gift', () => {
    const en = new Enemies(new THREE.Scene(), host()), g = wiring(en), e = being(en);
    setScale(e, GROWTH_MAX);
    e.tags.add('growth-gifted');
    expect(transcendProgress(e)).toBe(1);
    expect(e.body.hw).toBe(e.spec.size[0]);
    love(g, e.id);
    expect(e.alive).toBe(false);
    expect(g.dropCreatureGrowthGift).not.toHaveBeenCalled();
  });

  it('a habitat being that ascended comes back at its birth form with its gift spent', () => {
    const spawned: { scale: number; tags: Set<string> }[] = [], en = new Enemies(new THREE.Scene(), host());
    let id = 0;
    const life = new HabitatLife({
      spawn: (_f, _k, _a, _x, _y, _z, scale, tags) => { spawned.push({ scale, tags }); const e = being(en, CREATURES[0]!, ++id); e.tags = tags; setScale(e, scale); return e; },
      remove: e => en.dissolve(e), unhide: () => {},
    });
    life.add('t0', [{ key: '0:0', def: 'wonder', social: 'solo', ch: { song: 5 }, seed: 1, cx: 0, cz: 0, r: 3, y: 0, box: [-5, -5, 5, 5], stops: [], starts: [[0, 0, 0]] } as never]);
    life.restore([{ key: 't0:0:0:0', scale: 2.5, tags: ['creature', 'habitat', 'growth-gifted'] }]);
    life.update(0.01, 0, 0, 0);
    expect(spawned[0]!.scale).toBe(2.5);
    const e = en.get(1)!;
    en.ascend(e);
    life.release(e);
    expect(life.snapshot()[0]!.scale).toBe(1);
    life.update(0.01, 500, 0, 0);
    life.update(0.01, 0, 0, 0);
    expect(spawned[1]!.scale).toBe(1);
    expect(spawned[1]!.tags.has('growth-gifted')).toBe(true);
  });

  it('falls back to the birth form when a variant is missing', async () => {
    expect(await loadForm('not-a-being')).toBeNull();
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial()));
    const t = new Transcendence(group, 'x', 1, async () => null);
    await Promise.resolve(); await Promise.resolve();
    t.leave(BLOOM_SECONDS);
    expect(group.children[0]!.visible).toBe(true);
  });

  it('chains the form materials, swaps the bodies at the end and frees the form once', async () => {
    const group = new THREE.Group(), own = vi.fn(), dispose = vi.fn();
    const birth = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
    group.add(birth);
    const mat = new THREE.MeshBasicMaterial();
    mat.onBeforeCompile = own; mat.customProgramCacheKey = () => 'prisma';
    const form = new THREE.Group(); form.add(new THREE.Mesh(new THREE.BoxGeometry(), mat));
    const t = new Transcendence(group, 'x', 1, async () => () => ({ group: form, dispose }));
    await vi.waitFor(() => expect(form.parent).toBe(group));
    expect(mat.customProgramCacheKey()).toBe('prisma/transcend-form-1');
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader };
    mat.onBeforeCompile(shader as never, {} as never);
    expect(own).toHaveBeenCalledTimes(1);
    expect(shader.fragmentShader.match(/discard;/g)!.length).toBeGreaterThanOrEqual(2);
    expect(shader.fragmentShader).toContain('transcendEdge * 0.6');
    expect(form.visible).toBe(false);
    t.update(0.1, 0.5);
    expect([form.visible, birth.visible]).toEqual([true, true]);
    t.leave(BLOOM_SECONDS);
    expect([form.visible, birth.visible]).toEqual([true, false]);
    t.dispose(); t.dispose();
    expect(dispose).toHaveBeenCalledTimes(1);
  });

  it('a form that arrives after its being left is never built', async () => {
    const make = vi.fn();
    const t = new Transcendence(new THREE.Group(), 'x', 1, async () => make);
    t.dispose();
    await new Promise(r => setTimeout(r));
    expect(make).not.toHaveBeenCalled();
  });
});

describe('living Prisma forms (#1378)', () => {
  const positions = (group: THREE.Object3D) => (group.children[0] as THREE.Mesh).geometry.getAttribute('position').array;

  it.each(CREATURES.map(d => [d.id, d] as const))('%s mirrors one clock, reacts at full growth and restores the original ascent mesh', async (_, def) => {
    const scene = new THREE.Scene(), pool = new CosmeticParticles(scene);
    const en = new Enemies(scene, { ...host(), cosmeticParticles: pool }), e = being(en, def);
    const make = (await loadForm(def.id))!, rest = make();
    const v = en.viewOf(e.id)!, play = vi.spyOn(v.rig!, 'play');
    setScale(e, GROWTH_MAX);
    en.update(1 / 60);
    await Promise.resolve();
    const form = v.transcendence!.form!;
    const advance = (n: number) => {
      for (let i = 0; i < n; i++) en.settle(e);
    };
    advance(60);
    expect(play).toHaveBeenCalledTimes(61);
    expect(v.transcendence!.progress).toBe(1);
    expect(form.group.children).toHaveLength(2);
    expect(pool.emitterCount).toBe(1);
    const before = positions(form.group).slice();
    en.creatureIntention(e, true);
    e.body.vx = 1.6;
    advance(10);
    const happy = positions(form.group).slice();
    expect(happy.some((x, i) => Math.abs(x - before[i]!) > .01)).toBe(true);
    en.creatureIntention(e, false);
    en.shrink(e);
    advance(8);
    expect(v.rig!.mood).toBe('hurt');
    expect(v.transcendence!.progress).toBeLessThan(.5);
    expect(positions(form.group).some((x, i) => Math.abs(x - happy[i]!) > .01)).toBe(true);
    advance(90);
    expect(v.transcendence!.progress).toBeCloseTo(2 / 3);
    en.grow(e);
    advance(60);
    expect(pool.emitterCount).toBe(1);
    en.ascend(e);
    expect(pool.emitterCount).toBe(0);
    expect(v.transcendence!.progress).toBe(1);
    for (const [i, mesh] of form.group.children.entries()) {
      const original = (rest.group.children[i] as THREE.Mesh).geometry;
      for (const [name, attribute] of Object.entries(original.attributes)) {
        const current = (mesh as THREE.Mesh).geometry.getAttribute(name);
        expect(current.array.every((x, j) => x === attribute.array[j]), name).toBe(true);
      }
    }
    rest.dispose();
    en.dispose();
    pool.dispose();
  });

  it('shares the cap, respects reduced motion, removes hidden, reversed and released emitters', async () => {
    const scene = new THREE.Scene(), pool = new CosmeticParticles(scene);
    const en = new Enemies(scene, { ...host(), cosmeticParticles: pool });
    const camera = new THREE.PerspectiveCamera(60, 16 / 9, .05, 80);
    camera.position.set(3, .5, 6);
    const actors = CREATURES.map((def, i) => being(en, def, i + 1));
    await Promise.all(actors.map(e => loadForm(e.def)));
    for (const e of actors) setScale(e, GROWTH_MAX);
    en.update(1 / 60);
    await Promise.resolve();
    for (const e of actors) for (let i = 0; i < 60; i++) en.settle(e);
    pool.present(camera, 540, 416);
    expect(pool.emitterCount).toBe(13);
    expect(pool.count).toBe(416);
    expect(pool.requested).toBe(13 * 34);
    pool.present(camera, 540, 56);
    expect(pool.count).toBe(56);
    pool.present(camera, 540, 56, 56, true);
    const geo = pool.points.geometry;
    expect(pool.requested).toBe(13 * 6);
    for (let i = 0; i < pool.count; i++) expect(geo.getAttribute('moteForm').getY(i)).toBe(2);
    en.hideRoom(0, true);
    expect(pool.emitterCount).toBe(0);
    en.hideRoom(0, false);
    for (const e of actors) en.settle(e);
    expect(pool.emitterCount).toBe(13);
    setScale(actors[0]!, 1);
    for (let i = 0; i < 60; i++) en.settle(actors[0]!);
    expect(pool.emitterCount).toBe(12);
    en.dissolve(actors[1]!);
    expect(pool.emitterCount).toBe(11);
    en.dispose();
    expect(pool.emitterCount).toBe(0);
    pool.dispose();
  });
});
