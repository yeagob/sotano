import { beforeAll, describe, expect, it, vi } from 'vitest';
import { FakeContext, measure, renderInto, type FakeNode } from './helpers/offline-audio';
import { seedFx } from '../src/core/fx';
import { sfx, unlockAudio } from '../src/audio/sfx';
import { CUE_FAMILY, RETRIGGER } from '../src/audio/cues';
import type { FootstepMaterial } from '../src/audio/footsteps';

let ctx: FakeContext, master: FakeNode;
beforeAll(() => {
  vi.stubGlobal('AudioContext', class extends FakeContext { constructor() { super(); ctx = this; } });
  seedFx(46378); unlockAudio();
  master = ctx.nodes.find(n => n.constructor.name === 'Gain')!;
});

describe('the seven soft footstep voices', () => {
  it('are registered, restrained, short, varied and within the common source budget', () => {
    expect(CUE_FAMILY['sfx.footstep']).toBe('world');
    expect(RETRIGGER['sfx.footstep'].gap).toBeGreaterThanOrEqual(.1);
    const signatures = new Set<number>();
    let t=10;
    for (const material of ['stone','earth','vegetation','wood','ice','cloud','metal'] as FootstepMaterial[]) {
      const measurements=[];
      for(let i=0;i<4;i++) {
        ctx.currentTime=t; t+=2;
        const mark=ctx.nodes.length; sfx.footstep(material);
        const nodes=ctx.nodes.slice(mark);
        expect(nodes.filter(n=>n.constructor.name==='Osc').length).toBe(1);
        expect(nodes.filter(n=>n.constructor.name==='BufferSrc').length).toBeLessThanOrEqual(2);
        const m=measure(renderInto(ctx,master,mark,.4));
        expect(m.peak).toBeGreaterThan(-45); expect(m.peak).toBeLessThan(-12);
        expect(m.length).toBeLessThan(.25); measurements.push(m.peak);
      }
      expect(new Set(measurements).size).toBeGreaterThan(1);
      signatures.add(Math.round(measurements.reduce((a,b)=>a+b)/measurements.length*10)/10);
    }
    expect(signatures.size).toBeGreaterThanOrEqual(5);
  });
});
