import { describe, expect, it } from 'vitest';
import { BoxGeometry, type BufferGeometry, Mesh, type MeshLambertMaterial } from 'three';
import resistance from '../src/content/bosses/resistance';
import { pal } from '../src/content/palette';
import { TX } from '../src/enemies/types';
import { allyColor } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { coincident, intersects, solid } from './fixtures/light-solids';
import { extraCalls, hold, perform } from './fixtures/boss-motion';
import entry from '../tools/creature-viewer/entries/bosses/resistance';

describe('01L Resistance', () => {
  it.each(['black', 'yellow', 'red'] as const)('keeps every %s joint seated and every plane clear through the stride', tier => {
    const view = buildModel(resistance, tier);
    const meshes: Mesh<BoxGeometry>[] = [];
    view.group.traverse(m => {
      if (m instanceof Mesh && m.geometry instanceof BoxGeometry) meshes.push(m);
    });
    expect(meshes).toHaveLength(20 + (tier === 'black' ? 0 : tier === 'yellow' ? 2 : 3));
    for (let i = -20; i <= 20; i++) {
      view.parts.get('legL')![0].rotation.x = i / 40;
      view.parts.get('legR')![0].rotation.x = -i / 40;
      view.group.updateMatrixWorld(true);
      const boxes = meshes.map(solid);
      const floor = Math.min(...boxes.map(b => b.floor));
      expect(floor).toBeGreaterThanOrEqual(0);
      if (!i) expect(floor).toBeLessThanOrEqual(0.2 + 1e-6);
      const links = boxes.map(() => new Set<number>());
      for (const [j, b] of boxes.entries()) for (let k = 0; k < j; k++) {
        if (coincident(b, boxes[k])) throw Error('faces within 0.24 texel at stride ' + i + ': ' + j + '/' + k);
        if (intersects(b, boxes[k])) { links[k].add(j); links[j].add(k); }
      }
      const connected = new Set([0]);
      for (const j of connected) for (const k of links[j]) connected.add(k);
      expect(connected.size).toBe(boxes.length);
    }
  });

  it('binds the 01L surface and packs only the rigid body', () => {
    expect(resistance.surface).toBe('01L');
    const v = buildModel(resistance, 'black', true, true);
    const meshes = v.group.children.filter(m => m instanceof Mesh) as Mesh<BufferGeometry>[];
    const packed = meshes.filter(m => (m.material as MeshLambertMaterial).vertexColors);
    expect(packed).toHaveLength(1);
    let draws = 0, triangles = 0;
    v.group.traverse(m => {
      if (m instanceof Mesh) { draws++; triangles += m.geometry.getIndex()!.count / 3; }
    });
    expect(draws).toBe(13);
    expect(triangles).toBeLessThanOrEqual(232);
    expect(v.halos).toHaveLength(2);
    expect(v.tells).toHaveLength(2);
    expect(['legL', 'legR', 'core', 'tell'].map(k => v.parts.get(k)?.length)).toEqual([1, 1, 1, 2]);
    for (const k of ['legL', 'legR']) {
      const leg = v.parts.get(k)![0];
      expect(leg.position.y).toBeCloseTo(9 * TX);
      expect(leg.children).toHaveLength(1);
    }
    for (const { mat } of v.paints) expect(mat.polygonOffset).toBe(false);
    const colours = () => Array.from(packed[0].geometry.getAttribute('color').array);
    const hostile = colours();
    const lights = v.paints.filter(p => !p.frosts).map(p => p.mat.color.getHex());
    paintAllied(v, false, true);
    expect(colours()).not.toEqual(hostile);
    expect(v.paints.filter(p => !p.frosts).map(p => p.mat.color.getHex())).toEqual(lights);
    paintAllied(v, true, false);
    expect(colours()).not.toEqual(hostile);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  });

  it('keeps both lens sections inside the sockets and clear of the lintel', () => {
    const eyes = resistance.model.filter(p => p.name === 'tell');
    expect(eyes).toHaveLength(2);
    for (const eye of eyes) {
      const mask = resistance.model.find(p => p.inlay && p.pos[0] === eye.pos[0])!;
      expect(eye.pos[2]).toBe(mask.pos[2] + mask.size[2] / 2);
      expect(eye.size).toEqual([2 * TX, 2 * TX, 0.5 * TX]);
      for (const k of [0, 1]) expect((mask.size[k] - eye.size[k]) / 2 -
        Math.abs(mask.pos[k] - eye.pos[k])).toBeGreaterThanOrEqual(0.5 * TX);
      expect(mask.pos[1] + mask.size[1] / 2).toBeLessThan(23.25 * TX);
    }
  });

  it('keeps the original body, both signals and the walking and warning beats in the comparison', () => {
    expect(resistance.size).toEqual([0.9, 2.6]);
    expect(entry.before).toHaveLength(8);
    for (const model of [entry.before, resistance.model]) {
      const v = buildModel({ ...resistance, model }, 'black', true, true);
      expect(v.halos).toHaveLength(2);
      expect(v.parts.get('tell')).toHaveLength(2);
      const left = v.parts.get('legL')![0], right = v.parts.get('legR')![0];
      entry.pose(v, 5 * Math.PI / 18, true);
      expect(left.rotation.x).toBeCloseTo(0.5);
      expect(right.rotation.x).toBeCloseTo(-0.5);
      expect(entry.pose(v, 0.425, true).state).toBe('windup');
      expect(left.rotation.x).toBe(0);
      expect(v.group.scale.x).toBeCloseTo(1.175);
      const seam = v.tells.findIndex((_, i) => v.tellBase[i].getHex() === pal('el.water.surface'));
      if (model === resistance.model) {
        expect(v.tells[seam].color.b).toBeGreaterThan(v.tellBase[seam].b);
        paintAllied(v, true, true);
        entry.pose(v, 0, false);
        expect(v.tells[seam].color.getHex()).toBe(allyColor(pal('el.water.surface')));
        paintAllied(v, false, false);
      }
      entry.pose(v, 0.95, true);
      expect(v.group.scale.y).toBeCloseTo(1.12);
      entry.pose(v, 2, true);
      expect(v.group.scale.toArray()).toEqual([1, 1, 1]);
      expect(v.tells.map(t => t.color)).toEqual(v.tellBase);
    }
  });
});

it('lifts the lintel and drops it on the strike while the lock turns', () => {
  const slam = perform(resistance, [...hold(0.5, p => ({ state: 'windup', pulse: p })), ...hold(0.6, { state: 'act', pulse: 0.6, speed: 11 }), ...hold(0.8, { state: 'recover' }), ...hold(4, { state: 'move', pulse: 0.1 })]);
  expect(slam.at(0.45).joint.lintel.x).toBeLessThan(-0.25);
  expect(slam.at(0.45).joint.lock.z).toBeLessThan(-1);
  expect(slam.at(1.6).joint.lintel.x).toBeCloseTo(0, 1);
  expect(slam.frames.slice(60, 75).some(f => f.motes)).toBe(true);
  expect(slam.floor).toBeGreaterThanOrEqual(-1e-6);
  expect(slam.loose).toEqual([]);
  expect(slam.peak).toBeLessThanOrEqual(8);
  expect(extraCalls(resistance)).toBe(2);
});
