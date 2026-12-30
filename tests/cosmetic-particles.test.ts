import { Color, Group, PerspectiveCamera, Scene } from 'three';
import { describe, expect, it } from 'vitest';
import { pal } from '../src/content/palette';
import { CosmeticParticles } from '../src/render/cosmetic-particles';
import { COSMETIC_PARTICLE_CAPS, distributeParticles, MAX_COSMETIC_PARTICLES, particleRung, remainingCosmetics } from '../src/render/particle-budget';
import { Particles, type MoteSpec } from '../src/render/particles';

const front = () => {
  const view = new PerspectiveCamera(60, 16 / 9, .05, 80);
  view.position.set(0, 1, 5);
  view.lookAt(0, .6, 0);
  return view;
};
const drift: MoteSpec = { x: 0, y: .5, z: 0, vx: 0, vy: .05, vz: 0, size: .05, life: .8, color: pal('light.hot'), calm: true };

describe('cosmetic particle budget', () => {
  it('scales with the effective rung and never borrows an occupied protected slot', () => {
    expect(COSMETIC_PARTICLE_CAPS.map((_, i) => remainingCosmetics(particleRung(i), 1020, 45))).toEqual([416, 224, 112, 56]);
    expect(remainingCosmetics(0, 1020, 1000)).toBe(20);
    expect(remainingCosmetics(0, 1020, 1020)).toBe(0);
    expect(remainingCosmetics(3, 1020, 232)).toBe(28);
    expect(remainingCosmetics(3, 1020, 400)).toBe(0);
    expect(remainingCosmetics(2, 1020, 1021)).toBe(0);
    expect(particleRung(500)).toBe(3);
    expect(particleRung(1.7)).toBe(1);
    expect(particleRung(NaN)).toBe(0);
  });

  it('gives every active source a fair first share, redistributes unused offers and rotates a scarce remainder', () => {
    const out: number[] = [];
    expect(distributeParticles([2, 15, 20, 1], 17, 0, out)).toBe(17);
    expect(out).toEqual([2, 7, 7, 1]);
    expect(distributeParticles([9, 9, 9, 9], 3, 0, out)).toBe(3);
    expect(out).toEqual([1, 1, 1, 0]);
    distributeParticles([9, 9, 9, 9], 3, 1, out);
    expect(out).toEqual([0, 1, 1, 1]);
    distributeParticles([0, 2, 0, 1], 100000, 30, out);
    expect(out).toEqual([0, 2, 0, 1]);
  });
});

describe('one cosmetic pool for a scene', () => {
  it('reuses one material and one geometry through crowd spikes, rung recovery and branch visibility', () => {
    const scene = new Scene(), pool = new CosmeticParticles(scene), camera = front();
    const world = new Group();
    scene.add(world);
    const emitters = Array.from({ length: 14 }, (_, i) => {
      const unit = new Group();
      unit.position.set((i % 7 - 3) * .28, 0, i < 7 ? 0 : -1);
      world.add(unit);
      const e = pool.register(unit, pal('husk.distraction.hi'), .7, 1.4, i < 2);
      e.show(1, 0, true);
      return e;
    });
    const pos = pool.points.geometry.getAttribute('position'), material = pool.points.material;
    pool.present(camera, 540, 224);
    expect(pool.count).toBe(224);
    expect(emitters.map(e => e.assigned)).toEqual(Array(14).fill(16));
    pool.present(camera, 540, 56);
    expect(pool.count).toBe(56);
    expect(emitters.map(e => e.assigned)).toEqual(Array(14).fill(4));
    pool.present(camera, 540, MAX_COSMETIC_PARTICLES);
    expect(pool.count).toBe(56);
    pool.tick(.12);
    pool.present(camera, 540, MAX_COSMETIC_PARTICLES);
    expect(pool.count).toBeGreaterThan(56);
    expect(pool.count).toBeLessThan(MAX_COSMETIC_PARTICLES);
    pool.tick(.7);
    pool.present(camera, 540, MAX_COSMETIC_PARTICLES);
    expect(pool.count).toBe(MAX_COSMETIC_PARTICLES);
    expect(pool.requested).toBe(512);
    expect(pool.points.geometry.getAttribute('position')).toBe(pos);
    expect(pool.points.material).toBe(material);
    expect(scene.getObjectsByProperty('type', 'Points')).toEqual([pool.points]);
    world.visible = false;
    pool.present(camera, 540, 224);
    expect(pool.count).toBe(0);
    expect(pool.points.visible).toBe(false);
    world.visible = true;
    emitters.forEach(e => e.dispose());
    pool.present(camera, 540, 224);
    expect(pool.emitterCount).toBe(0);
    expect(pool.count).toBe(0);
    pool.dispose();
    expect(scene.getObjectsByProperty('type', 'Points')).toEqual([]);
  });

  it('shares the same cap across persistent Prisma and transient motion, recycling slots without starvation', () => {
    const scene = new Scene(), pool = new CosmeticParticles(scene), camera = front();
    const e = pool.register(scene, pal('husk.distraction.hi'), .6, 1, false);
    e.show(1, .2, true);
    for (let id = 1; id <= 24; id++) for (let j = 0; j < 50; j++) pool.mote(id, drift);
    expect(pool.live).toBe(MAX_COSMETIC_PARTICLES);
    expect(pool.mote(25, drift)).toBe(true);
    expect(pool.live).toBe(MAX_COSMETIC_PARTICLES);
    pool.present(camera, 390, 52);
    expect(pool.count).toBe(52);
    expect(e.assigned).toBeGreaterThanOrEqual(2);
    expect(e.assigned).toBeLessThanOrEqual(3);
    pool.tick(1);
    expect(pool.live).toBe(0);
    pool.present(camera, 390, 52);
    expect(pool.count).toBe(34);
    expect(pool.mote(2, drift)).toBe(true);
    pool.present(camera, 390, 0);
    expect(pool.count).toBe(0);
    expect(e.assigned).toBe(0);
    pool.clear();
    pool.present(camera, 390, 52);
    expect(pool.count).toBe(0);
    expect(pool.live).toBe(0);
    expect(pool.emitterCount).toBe(1);
  });

  it('culls hidden, distant and behind-camera emitters without starving those in view', () => {
    const scene = new Scene(), pool = new CosmeticParticles(scene), camera = front();
    const shown = new Group(), hidden = new Group(), distant = new Group(), behind = new Group();
    scene.add(shown, hidden, distant, behind);
    hidden.visible = false; distant.position.set(30, 0, 0); behind.position.set(0, 0, 9);
    const handles = [shown, hidden, distant, behind].map(g => pool.register(g, pal('husk.distraction.hi'), .4, .67, false));
    handles.forEach(e => e.show(1, 0, true));
    pool.present(camera, 540, 20);
    expect(handles.map(e => e.assigned)).toEqual([20, 0, 0, 0]);
    handles[0]!.show(.5, 1, true);
    pool.present(camera, 540, 20);
    expect(handles.map(e => e.assigned)).toEqual([17, 0, 0, 0]);
  });

  it('leaves protected cubes and hearts untouched under saturation and reduced motion', () => {
    const scene = new Scene(), particles = new Particles(scene, 30, 12), camera = front();
    expect(scene.getObjectsByProperty('type', 'Points')).toEqual([]);
    const before = particles.cosmetics.points;
    const e = particles.cosmetics.register(scene, pal('husk.distraction.hi'), .6, 1, true);
    e.show(1, .2, true);
    particles.burst(0, 0, 0, pal('cold.body'), 30);
    particles.hearts(0, 0, 0, pal('light.hot'), 12);
    particles.update(0);
    expect(particles.heartCount).toBe(12);
    expect(particles.cosmeticLimit).toBe(0);
    particles.presentCosmetics(camera, 540, false);
    expect(particles.cosmetics.count).toBe(0);
    const [cubes, hearts] = scene.children.filter(o => 'isInstancedMesh' in o);
    expect(cubes).toMatchObject({ count: 30 });
    expect(hearts).toMatchObject({ count: 12 });
    particles.update(2);
    expect(particles.cosmeticLimit).toBe(42);
    particles.presentCosmetics(camera, 540, true);
    expect(particles.cosmetics.count).toBe(0);
    particles.presentCosmetics(camera, 540, false);
    particles.update(.1);
    particles.presentCosmetics(camera, 540, false);
    expect(particles.cosmetics.count).toBe(42);
    expect(scene.getObjectsByProperty('type', 'Points')[0]).toBe(before);
  });
  it('recycles critical slots and clears streak state without shortening the returned burst duration', () => {
    const scene = new Scene(), particles = new Particles(scene, 2, 1);
    const stock = particles as unknown as { list: { color: number; len: number; life: number; stamp: number }[] };
    particles.mote({ ...drift, color: pal('cold.body'), len: 1, dir: { x: 0, y: 1, z: 0 } });
    particles.mote({ ...drift, color: pal('cold.dim') });
    const first = stock.list[0]!, second = stock.list[1];
    const originalStamp = first.stamp;
    const duration = particles.burst(0, 0, 0, pal('light.hot'), 1);
    expect(duration).toBeGreaterThanOrEqual(.35); expect(duration).toBeLessThanOrEqual(.75);
    expect(stock.list[0]).toBe(second);
    expect(stock.list[1]).toBe(first);
    expect(first.stamp).not.toBe(originalStamp);
    expect(stock.list[1]).toMatchObject({ color: pal('light.hot'), len: 0, life: duration });
    particles.update(2);
    expect(stock.list).toHaveLength(0);
    particles.mote(drift);
    expect(stock.list[0]).toBe(first);
  });

  it('reserves white star identity only for allies, including below the visible crystal range', () => {
    const scene = new Scene(), pool = new CosmeticParticles(scene), camera = front();
    const violet = pal('husk.distraction.hi');
    const before = pool.register(scene, violet, .6, 1, false);
    const friend = pool.register(scene, violet, .6, 1, false);
    const rgb = pool.points.geometry.getAttribute('moteColor');
    const read = (index: number) => [rgb.getX(index), rgb.getY(index), rgb.getZ(index)];
    const expected = (index: number, color: number) => {
      const actual = read(index), c = new Color(color);
      expect(actual[0]).toBeCloseTo(c.r); expect(actual[1]).toBeCloseTo(c.g); expect(actual[2]).toBeCloseTo(c.b);
    };
    before.show(.55, 2, true);
    friend.show(.015, 2, true, true);
    pool.present(camera, 540, 56);
    expect(friend.assigned).toBe(6);
    expect(before.assigned).toBe(19);
    expected(0, violet);
    expected(before.assigned, pal('cold.white'));
    expect(pool.points.geometry.getAttribute('moteForm').getY(before.assigned)).toBe(2);

    pool.present(camera, 540, 0, 40);
    expect(friend.assigned).toBe(1);
    expect(before.assigned).toBe(0);
    pool.present(camera, 540, 0, 0);
    expect(pool.count).toBe(0);
    pool.present(camera, 540, 56, 100, true);
    expect(friend.assigned).toBeGreaterThan(0);
    expect(before.assigned).toBe(0);
    friend.show(.015, 3, true, false);
    pool.present(camera, 540, 56, 100, true);
    expect(pool.count).toBe(0);
  });

});

it('applies the adapter’s effective QA rung, not its saved ceiling', async () => {
  const { QualityAdapter } = await import('../src/render/quality-adapter');
  const scene = new Scene(), particles = new Particles(scene, 900), camera = front();
  const e = particles.cosmetics.register(scene, pal('husk.distraction.hi'), .6, 1, true);
  const other = particles.cosmetics.register(scene, pal('husk.distraction.hi'), .6, 1, true);
  e.show(1, .2, true, true); other.show(1, .2, true, true);
  const gl = { drawingBufferWidth: 0, drawingBufferHeight: 0, isContextLost: () => false };
  const renderer = { getContext: () => gl, setDrawingBufferSize: (w: number, h: number, r: number) => {
    gl.drawingBufferWidth = Math.floor(w * r); gl.drawingBufferHeight = Math.floor(h * r);
  } };
  const q = new QualityAdapter(renderer as unknown as import('three').WebGLRenderer,
    (_auto, _ceiling, _percent, applied) => particles.setCosmeticRung(applied), false);
  q.resize(960, 540, 1);
  particles.presentCosmetics(camera, 540, false);
  expect(particles.cosmetics.count).toBe(104);
  q.policy.decor = 3;
  q.begin();
  q.prepare('play', 1);
  expect(q.policy.ceiling).toBe(0);
  expect(q.decor).toBe(3);
  particles.presentCosmetics(camera, 540, false);
  expect(particles.cosmetics.count).toBe(56);
  q.policy.decor = 0;
  q.begin();
  q.prepare('play', 1);
  particles.presentCosmetics(camera, 540, false);
  particles.update(.4);
  particles.presentCosmetics(camera, 540, false);
  expect(particles.cosmetics.count).toBe(104);
});
