import { BoxGeometry, Mesh, type Object3D } from 'three';
import { TX, type EnemyDef } from '../../src/enemies/types';
import type { Tier } from '../../src/enemies/tiers';
import { buildModel } from '../../src/entities/enemies';
import type { MoteSpec } from '../../src/render/particles';
import type { RigInput } from '../../src/render/rig';
import { intersects, solid } from './light-solids';

export type Beat = Partial<RigInput>;

export const STEP = 1 / 60;

export function emit(stage: number, every: number, seconds: number): Beat[] {
  const wait = Array.from({ length: 30 }, (_, i) => ({ state: 'move', stage, pulse: 0.5 * (i + 1) / 30 }));
  return [...wait, ...Array.from({ length: Math.round(seconds / STEP) }, (_, i) => ({ state: 'move', stage, pulse: 0.5 * i * STEP / every }))];
}

export const hold = (seconds: number, beat: Beat | ((share: number, time: number) => Beat)): Beat[] => {
  const n = Math.round(seconds / STEP);
  return Array.from({ length: n }, (_, i) => typeof beat === 'function' ? beat((i + 1) / n, i * STEP) : beat);
};

export function perform(def: EnemyDef, beats: Beat[], tier: Tier = 'black') {
  const view = buildModel(def, tier);
  const boxes: Mesh<BoxGeometry>[] = [];
  view.group.traverse(o => { if (o instanceof Mesh && o.geometry instanceof BoxGeometry) boxes.push(o as Mesh<BoxGeometry>); });
  const pivots = new Map<string, Object3D>();
  for (const [name, at] of Object.entries(def.joints!)) {
    pivots.set(name, view.group.children.find(o => !(o instanceof Mesh) && o.position.toArray().every((v, i) => Math.abs(v - at[i]) < 1e-9))!);
  }
  let live: MoteSpec[] = [], peak = 0, floor = Infinity;
  const loose = new Set<string>();
  const frames = beats.map((beat, i) => {
    let motes = 0;
    live = live.map(m => ({ ...m, life: m.life - STEP })).filter(m => m.life > 0);
    view.rig!.play(def.motion!, { dt: STEP, state: '', stage: 0, move: -1, act: 0, pulse: 0, speed: 0, health: 1, flash: 0, allied: false, ...beat },
      m => { live.push(m); motes++; });
    peak = Math.max(peak, live.length);
    if (i % 3 === 0) {
      view.group.updateMatrixWorld(true);
      const solids = boxes.map(solid);
      floor = Math.min(floor, ...solids.map(b => b.floor));
      for (const [name, pivot] of pivots) {
        const [own, others] = [true, false].map(mine => solids.filter((_, k) => (boxes[k].parent === pivot) === mine));
        if (!own.some(a => others.some(o => intersects(a, o)))) loose.add(name);
      }
    }
    const joint = Object.fromEntries([...pivots].map(([name, p]) => [name, {
      x: p.rotation.x, y: p.rotation.y, z: p.rotation.z, size: p.scale.y,
      lift: p.position.y / TX - def.joints![name]![1] / TX,
    }]));
    return { joint, motes };
  });
  return { frames, floor, loose: [...loose], peak, at: (seconds: number) => frames[Math.round(seconds / STEP)] };
}

function calls(def: EnemyDef) {
  let n = 0;
  buildModel(def, 'black', true, true).group.traverse(o => { if (o instanceof Mesh) n++; });
  return n;
}

export const extraCalls = (def: EnemyDef) => calls(def)
  - calls({ ...def, joints: undefined, motion: undefined, model: def.model.map(p => ({ ...p, joint: undefined })) });
