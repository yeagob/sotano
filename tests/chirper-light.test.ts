import { expect, it } from 'vitest';
import { Mesh, Vector3 } from 'three';
import { OBB } from 'three/addons/math/OBB.js';
import chirper from '../src/content/creatures/chirper';
import { TX } from '../src/enemies/types';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/chirper';

it('keeps the active definition and neutral light signals', () => {
  expect(chirper).toMatchObject({
    id: 'chirper', kind: 'creature', behaviour: { name: 'chirp' }, hp: 3, speed: 0.8,
    size: [0.14, 0.2], contactDamage: 0, cost: 99, minFloor: 1, maxFloor: 2,
  });
  expect(entry.before).toHaveLength(6);
  expect(chirper.model).toHaveLength(19);
  const view = buildModel(chirper, 'black', true, true);
  expect(view.parts.get('tell')).toHaveLength(2);
  expect(view.halos).toHaveLength(0);
  const eyes = view.tells.map(m => m.color.getHex());
  paintAllied(view, false, true);
  expect(view.tells.map(m => m.color.getHex())).toEqual(eyes);
  paintAllied(view, false, false);
  expect(view.paints.every(p => !p.mat.transparent)).toBe(true);
});

it('inspects contact across poses', () => {
  const view = buildModel(chirper);
  const counts = new Map<string, number>();
  for (let frame = 0; frame < 360; frame++) {
    entry.pose(view, frame / 60, true);
    const boxes = chirper.model.map((p, i) => {
      const mesh = view.group.children[i] as Mesh;
      mesh.updateMatrix();
      return new OBB(new Vector3(), new Vector3(...p.size).multiplyScalar(0.5)).applyMatrix4(mesh.matrix);
    });
    boxes.forEach((box, i) => {
      for (let j = 0; j < i; j++) if (box.intersectsOBB(boxes[j])) {
        const key = j + '-' + i;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    });
  }
  console.log(TX, counts);
});
