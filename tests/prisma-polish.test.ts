import { describe, expect, it } from 'vitest';
import { BOSSES } from '../src/content/bosses';
import { ENEMIES } from '../src/content/enemies';
import { prismaDesign } from '../src/content/prisma';
import { TX, type ModelPart } from '../src/enemies/types';
import { buildModel } from '../src/entities/enemies';
import { isEye } from '../src/render/face';
import { drawn, loose, shimmers } from './helpers/light-model';

const model = (id: string) => prismaDesign(id)!.model;
const front = (p: ModelPart) => p.pos[2] + p.size[2] / 2;

describe('Prisma model polish', () => {
  it('keeps the original full-crystal mesh budget with curved eyes enabled', () => {
    let calls = 0, triangles = 0;
    for (const def of [...ENEMIES, ...BOSSES]) {
      const variant = { ...def, model: model(def.id) };
      const cost = drawn(buildModel(variant, 'black', false, true, 73, true));
      calls += cost.calls;
      triangles += cost.triangles;
      expect(cost.calls, def.id).toBeLessThanOrEqual(def.kind === 'boss' ? 18 : 12);
      const inherited = new Set(shimmers(def));
      expect(shimmers(variant).filter(pair => !inherited.has(pair)), def.id).toEqual([]);
    }
    // One instance per ID, without the room, halos or particles.
    expect(calls).toBeLessThanOrEqual(314);
    expect(triangles).toBeLessThanOrEqual(17214);
  });

  it('seats the chips on both split parcels and lifts the small lid off the eye', () => {
    for (const def of ENEMIES.filter(d => d.id.startsWith('procrastination-'))) {
      expect(loose({ ...def, model: model(def.id) }), def.id).toEqual([]);
    }
    const parts = model('procrastination-b');
    const lid = parts.find(p => p.rot && !p.joint)!;
    const low = lid.pos[1] - (lid.size[1] + lid.size[0] * Math.abs(Math.sin(lid.rot![2]))) / 2;
    for (const eye of parts.filter(isEye)) expect(low).toBeGreaterThan(eye.pos[1] + eye.size[1] / 2);
  });

  it('leaves both eyes visible when Insatiable lifts its jaw', () => {
    const parts = model('insatiable');
    const jaw = Math.max(...parts.filter(p => p.joint === 'jaw').map(front));
    const eyes = parts.filter(isEye);
    expect(eyes).toHaveLength(2);
    for (const eye of eyes) {
      const socket = parts.find(p => p.inlay && p.pos[0] === eye.pos[0])!;
      expect(front(socket)).toBeGreaterThan(jaw + .1 * TX);
      expect(front(eye)).toBeGreaterThan(front(socket));
      expect(eye.pos[2] - eye.size[2] / 2).toBeLessThan(front(socket));
    }
  });
});
