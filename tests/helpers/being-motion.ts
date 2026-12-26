import { Box3, Mesh, type Object3D } from 'three';
import type { EnemyDef } from '../../src/enemies/types';
import { buildModel } from '../../src/entities/enemies';
import type { MoteSpec } from '../../src/render/particles';
import type { RigInput } from '../../src/render/rig';
import { lowest } from './light-model';

export function perform(def: EnemyDef, joint: string, input: Partial<RigInput> = {}, seconds = 30) {
  const view = buildModel(def, 'black', true, true);
  const pivot = view.group.children[Object.keys(def.joints!).indexOf(joint)] as Object3D;
  const fixed = view.group.children.filter((o): o is Mesh => o instanceof Mesh && o.geometry.getAttribute('position').count > 24)
    .map(o => new Box3().setFromObject(o));
  const alive: number[] = [], born: MoteSpec[] = [];
  const seen = { x: [0, 0], y: [0, 0], z: [0, 0], tall: [1, 1] };
  let low = Infinity, peak = 0, attached = true;
  for (let i = 0; i < seconds * 60; i++) {
    view.rig!.play(def.motion!, { dt: 1 / 60, state: 'move', stage: 0, move: -1, act: 0, pulse: 0, speed: 0, health: 1, flash: 0, allied: false, ...input },
      m => { born.push(m); alive.push(i / 60 + m.life); });
    peak = Math.max(peak, alive.filter(end => end > i / 60).length);
    for (const axis of ['x', 'y', 'z'] as const) seen[axis] = [Math.min(seen[axis][0], pivot.rotation[axis]), Math.max(seen[axis][1], pivot.rotation[axis])];
    seen.tall = [Math.min(seen.tall[0], pivot.scale.y), Math.max(seen.tall[1], pivot.scale.y)];
    if (i % 6) continue;
    low = Math.min(low, lowest(view));
    attached &&= fixed.some(box => box.intersectsBox(new Box3().setFromObject(pivot, true)));
  }
  return { ...seen, low, peak, attached, motes: born, every: seconds / born.length };
}
