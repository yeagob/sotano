import { describe, expect, it } from 'vitest';
import { Mesh, MeshBasicMaterial, type BufferAttribute } from 'three';
import { buildModel } from '../src/entities/enemies';
import { ENEMIES } from '../src/content/enemies';
import { BOSSES } from '../src/content/bosses';
import { CREATURES } from '../src/content/creatures';
import type { RigInput } from '../src/render/rig';
import { isEye } from '../src/render/face';
import type { EnemyDef } from '../src/enemies/types';

const rest: RigInput = { dt: 1 / 30, state: 'move', stage: 0, move: -1, act: 0, pulse: 0, speed: 0, health: 0.5, flash: 0, allied: false };
const light = [...ENEMIES, ...BOSSES, ...CREATURES].filter(d => d.surface === '01L');
const lit = (def: EnemyDef) => {
  const view = buildModel({ ...def, motion: undefined }, 'black', true, true);
  const spots: BufferAttribute[] = [];
  view.group.traverse(o => { if (o instanceof Mesh && o.material instanceof MeshBasicMaterial) spots.push(o.geometry.getAttribute('position') as BufferAttribute); });
  const read = () => spots.flatMap(s => Array.from(s.array));
  const run = (seconds: number, input: Partial<RigInput>) => { for (let t = 0; t < seconds; t += rest.dt) view.rig!.play(undefined, { ...rest, ...input }, null); return read(); };
  return { view, read, run };
};
const moved = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

describe('the 01L faces', () => {
  it.each(light.filter(d => d.model.some(isEye)).map(d => [d.id, d] as const))('%s blinks, looks away and changes with its fight', (_, def) => {
    const { view, read, run } = lit(def);
    const authored = read();
    expect(moved(authored, run(0.04, {}))).toBeLessThan(0.02);
    let most = 0;
    for (let i = 0; i < 60; i++) most = Math.max(most, moved(authored, run(0.2, {})));
    expect(most).toBeGreaterThan(0.01);
    const furious = run(2, { health: 0.1 });
    expect(view.rig!.mood).toBe('furious');
    const soft = run(2, { health: 0.9 });
    expect(view.rig!.mood).toBe('soft');
    expect(moved(furious, soft)).toBeGreaterThan(0.005);
  });

  it.each(CREATURES.map(d => [d.id, d] as const))('%s smiles at positive intentions and immediately switches polarity', (_, def) => {
    const { view, run } = lit(def);
    const rig = view.rig!;
    expect(def.model.some(isEye)).toBe(true);
    const neutral: Partial<RigInput> = { imagination: true, kin: 'peace', health: 0.5 };
    const calm = run(0.1, neutral);
    rig.reactToIntention(false);
    const harm = run(0.12, { ...neutral, flash: 0.15 });
    expect(rig.mood).toBe('hurt');
    rig.reactToIntention(true);
    const joy = run(0.2, { ...neutral, flash: 0.15, warm: true });
    expect(rig.mood).toBe('happy');
    expect(rig.hurt).toBe(0);
    expect(moved(harm, joy)).toBeGreaterThan(0.001);
    expect(moved(calm, joy)).toBeGreaterThan(0.001);
    // Repeated shots can reset the same flash value, without any health change.
    rig.reactToIntention(true);
    run(0.5, { ...neutral, flash: 0.15, warm: true });
    expect(rig.mood).toBe('happy');
    rig.reactToIntention(false);
    run(0.04, { ...neutral, flash: 0.15 });
    expect(rig.mood).toBe('hurt');
    run(1, { ...neutral, flash: 0 });
    expect(rig.mood).toBe('calm');
    // Environmental flashing is not a negative intention.
    run(0.04, { ...neutral, flash: 0.15 });
    expect(rig.mood).toBe('calm');
  });

  it('reads harm, love, attack and friendship from the fight', () => {
    const { view, run } = lit(light[0]!);
    run(0.1, {});
    run(0.04, { flash: 0.1, health: 0.4 });
    expect(view.rig!.mood).toBe('hurt');
    run(1, { health: 0.4 });
    run(0.04, { flash: 0.1, health: 0.45 });
    expect(view.rig!.mood).toBe('touched');
    run(1, { health: 0.45, pulse: 0.6 });
    expect(view.rig!.mood).toBe('attack');
    run(0.1, { allied: true });
    expect(view.rig!.mood).toBe('friend');
  });
});
