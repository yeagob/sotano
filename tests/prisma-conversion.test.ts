import { describe, expect, it } from 'vitest';
import { Mesh, MeshBasicMaterial, Points, ShaderMaterial, Color, type BufferAttribute } from 'three';
import distraction from '../src/content/enemies/distraction';
import { ENEMIES } from '../src/content/enemies';
import { BOSSES } from '../src/content/bosses';
import { prismaDesign } from '../src/content/prisma';
import { buildModel } from '../src/entities/enemies';
import { PrismaConversion, prismaEase, prismaTarget } from '../src/render/prisma-conversion';
import { pal } from '../src/content/palette';
import type { RigInput } from '../src/render/rig';

const input: RigInput = { dt: 1/30, state: 'move', stage: 0, move: -1, act: 0, pulse: 0, speed: 1, health: .5, flash: 0, allied: false };
const advance = (n: number, from: number, to: number) => { for (let i=0;i<n;i++) from=prismaEase(from,to,1/60); return from; };

describe('Prisma conversion', () => {
  it('has a dedicated crystalline model for every canonical projection and boss', () => {
    expect(ENEMIES).toHaveLength(40);
    expect(BOSSES).toHaveLength(14);
    for (const def of [...ENEMIES, ...BOSSES]) expect(prismaDesign(def.id)?.model.length, def.id).toBeGreaterThan(0);
  });
  it('uses the upper hostile bar, continuity at conversion, and progressive regression after harm', () => {
    expect([100,125,150,175,200].map(hp=>prismaTarget('projection',hp,100))).toEqual([0,.25,.5,.75,1]);
    expect(prismaTarget('self',50,100)).toBe(1);
    expect(prismaTarget('self',25,100)).toBe(.5);
    expect(prismaTarget('self',75,100,100)).toBe(.75);
    expect(prismaTarget('projection',99,100)).toBe(0);
    const rising=advance(10,0,1), falling=advance(10,rising,0);
    expect(rising).toBeGreaterThan(0); expect(rising).toBeLessThan(1);
    expect(falling).toBeGreaterThan(0); expect(falling).toBeLessThan(rising);
    expect(advance(180,0,1)).toBe(1); expect(advance(180,1,0)).toBe(0);
  });
  it('keeps animated geometry and restores the original children across a complete reversal', () => {
    const a=buildModel(distraction,'black',false,true,72,true), b=buildModel(distraction,'black',false,true,72,true);
    const roots=[...a.group.children];
    const conversion=new PrismaConversion(a,b,pal('husk.distraction.hi'),distraction.size[0],distraction.size[1],false);
    for (let i=0;i<120;i++) {
      conversion.update(1/30,1,i/30,true,true);
      a.rig!.play(distraction.motion,{...input,prismaJoy:conversion.amount.value},null);
      b.rig!.mirrorPose(a.rig!,conversion.amount.value);
    }
    expect(conversion.amount.value).toBe(1);
    expect(conversion.allied.value).toBe(1);
    const sparks=b.group.children.find(o=>o instanceof Points) as Points;
    expect((sparks.material as ShaderMaterial).uniforms.uWhite!.value).toEqual(new Color(pal('cold.white')));
    expect((sparks.material as ShaderMaterial).uniforms.uTint!.value).toEqual(new Color(pal('husk.distraction.hi')));
    expect((sparks.material as ShaderMaterial).uniforms.uAlly!.value).toBe(1);
    expect(roots.every(child=>!child.visible)).toBe(true);
    expect(b.group.visible).toBe(true);
    const positions: BufferAttribute[]=[];
    b.group.traverse(o=>{ if(o instanceof Mesh && o.material instanceof MeshBasicMaterial)positions.push(o.geometry.getAttribute('position') as BufferAttribute); });
    expect(positions.some(p=>p.count>48)).toBe(true);
    conversion.update(1/30,.5,4,true,true);
    expect(conversion.allied.value).toBe(1);
    expect(conversion.amount.value).toBeLessThan(1);
    for(let i=0;i<120;i++)conversion.update(1/30,0,4+i/30,true);
    expect(conversion.amount.value).toBe(0);
    expect(conversion.allied.value).toBe(0);
    expect(b.group.visible).toBe(false); expect(roots.every(child=>child.visible)).toBe(true);
    conversion.dispose();
  });
});
