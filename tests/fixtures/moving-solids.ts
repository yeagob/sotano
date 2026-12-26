import { BoxGeometry, Mesh, Object3D } from 'three';
import { buildModel } from '../../src/entities/enemies';
import type { EnemyDef } from '../../src/enemies/types';
import type { Tier } from '../../src/enemies/tiers';
import type { RigInput } from '../../src/render/rig';
import type { MoteSpec } from '../../src/render/particles';
import { intersects, solid } from './light-solids';

const calm: RigInput = { dt: 1 / 60, state: 'move', stage: 0, move: -1, act: 0, pulse: 0.1, speed: 0, health: 1, flash: 0, allied: false };

export interface Shot extends Partial<RigInput> { seconds: number; to?: number; cue?: () => void }

export function film(def: EnemyDef, script: Shot[], tier: Tier = 'black') {
  const view = buildModel(def, tier), motes: MoteSpec[] = [], pivots = new Map<string, Object3D>();
  const order = Object.keys(def.joints ?? {});
  order.forEach((name, i) => pivots.set(name, view.group.children[i]!));
  const moving = def.model.filter(p => p.joint).length > 0;
  const extremes: Record<string, { turn: [number, number]; y: [number, number]; z: [number, number]; tall: [number, number]; spin: [number, number] }> = {};
  const loose = new Set<string>();
  let floor = Infinity, peak = 0, clock = 0;
  const born: { at: number; life: number }[] = [];
  for (const { seconds, to, cue, ...input } of script) {
    cue?.();
    const frames = Math.round(seconds * 60), from = input.pulse ?? calm.pulse;
    for (let i = 1; i <= frames; i++) {
      clock += 1 / 60;
      const pulse = to === undefined ? from : from + (to - from) * i / frames;
      view.rig!.play(def.motion!, { ...calm, ...input, pulse, act: input.state === 'act' ? i / 60 : 0 }, m => {
        motes.push(m); born.push({ at: clock, life: m.life });
      });
      peak = Math.max(peak, born.filter(b => clock - b.at < b.life).length);
      for (const [name, o] of pivots) {
        const spin = Math.abs(o.rotation.x) > Math.abs(o.rotation.z) ? o.rotation.x : o.rotation.z;
        const at = { spin: o.rotation.y, turn: spin, y: o.position.y * 16, z: o.position.z * 16, tall: o.scale.y };
        const seen = extremes[name] ??= { turn: [0, 0], y: [at.y, at.y], z: [at.z, at.z], tall: [1, 1], spin: [0, 0] };
        for (const key of ['turn', 'y', 'z', 'tall', 'spin'] as const) seen[key] = [Math.min(seen[key][0], at[key]), Math.max(seen[key][1], at[key])];
      }
      if (!moving || i % 2) continue;
      view.group.updateMatrixWorld(true);
      const still: ReturnType<typeof solid>[] = [], limbs = new Map<string, ReturnType<typeof solid>[]>();
      view.group.traverse(m => {
        if (!(m instanceof Mesh) || !(m.geometry instanceof BoxGeometry)) return;
        const name = [...pivots].find(([, o]) => o === m.parent)?.[0], box = solid(m);
        floor = Math.min(floor, box.floor);
        if (name) limbs.set(name, [...(limbs.get(name) ?? []), box]); else still.push(box);
      });
      for (const [name, boxes] of limbs) {
        const others = [...still, ...[...limbs].filter(([n]) => n !== name).flatMap(([, b]) => b)];
        if (!boxes.some(b => others.some(o => intersects(b, o)))) loose.add(name);
      }
    }
  }
  return { extremes, floor, loose: [...loose], motes, peak };
}

export function calls(def: EnemyDef) {
  let n = 0;
  buildModel(def, 'black', true, true).group.traverse(m => { if (m instanceof Mesh) n++; });
  return n;
}
