import { BoxGeometry, Mesh, Vector3 } from 'three';
import { TX, type EnemyDef } from '../../src/enemies/types';
import type { Tier } from '../../src/enemies/tiers';
import { buildModel } from '../../src/entities/enemies';
import type { MoteSpec } from '../../src/render/particles';
import type { RigInput } from '../../src/render/rig';
import { intersects, solid, type Solid } from './light-solids';

export type Beat = Partial<RigInput> & { for: number; ramp?: boolean };

const rest: RigInput = { dt: 1 / 60, state: 'move', stage: 0, move: -1, act: 0, pulse: 0, speed: 0, health: 1, flash: 0, allied: false };

export function act(def: EnemyDef, tier: Tier, beats: Beat[], check = 4, joint = Object.keys(def.joints!)[0]!) {
  const view = buildModel(def, tier), motes: MoteSpec[] = [];
  const pivot = view.group.children[Object.keys(def.joints!).indexOf(joint)]!;
  const frames: { beat: number; turn: [number, number, number]; grow: Vector3; at: Vector3 }[] = [];
  const loose = new Set<number>();
  const seats = () => {
    view.group.updateMatrixWorld(true);
    const boxes: Solid[] = [];
    view.group.traverse(m => { if (m instanceof Mesh && m.geometry instanceof BoxGeometry) boxes.push(solid(m)); });
    const seen = new Set([0]);
    for (const j of seen) boxes.forEach((s, k) => { if (!seen.has(k) && intersects(boxes[j]!, s)) seen.add(k); });
    return { floor: Math.min(...boxes.map(s => s.floor)), loose: boxes.map((_, k) => k).filter(k => !seen.has(k)) };
  };
  const authored = seats().loose;
  let floor = Infinity, n = 0, live = 0, peak = 0;
  const ends: number[] = [];
  beats.forEach((beat, b) => {
    const count = Math.round(beat.for * 60);
    for (let i = 1; i <= count; i++, n++) {
      const pulse = beat.ramp || beat.state === 'windup' || beat.state === 'aim' || beat.state === 'decide' ? i / count : beat.pulse ?? 0;
      view.rig!.play(def.motion!, { ...rest, ...beat, pulse }, m => { motes.push(m); ends.push(n / 60 + m.life); });
      live = ends.filter(end => end > n / 60).length;
      peak = Math.max(peak, live);
      frames.push({ beat: b, turn: [pivot.rotation.x, pivot.rotation.y, pivot.rotation.z], grow: pivot.scale.clone(), at: pivot.position.clone().divideScalar(TX) });
      if (n % check) continue;
      const now = seats();
      floor = Math.min(floor, now.floor);
      now.loose.forEach(k => { if (!authored.includes(k)) loose.add(k); });
    }
  });
  const at = (beat: number) => frames.filter(f => f.beat === beat);
  return { at, last: (beat: number) => at(beat).at(-1)!, motes, peak, floor, loose: [...loose] };
}

export function calls(def: EnemyDef) {
  const count = (d: EnemyDef) => {
    let total = 0;
    buildModel(d, 'black', false, true).group.traverse(m => { if (m instanceof Mesh) total++; });
    return total;
  };
  return count(def) - count({ ...def, joints: undefined, motion: undefined, model: def.model.map(({ joint: _, ...p }) => p) });
}
