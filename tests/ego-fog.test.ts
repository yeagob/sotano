import {expect,it} from 'vitest';
import {pal} from '../src/content/palette';
import {EGO_CAVE_FOG} from '../src/world/ego-cave';

it('keeps the first few blocks readable while the longer black gradient begins nearby',()=>{
  const {near,far,token}=EGO_CAVE_FOG;
  const opacity=(distance:number)=>{
    const t=Math.max(0,Math.min(1,(distance-near)/(far-near)));
    return t*t*(3-2*t);
  };
  expect(pal(token)).toBe(0);
  expect(opacity(2)).toBeGreaterThan(0);
  expect(opacity(5)).toBeLessThan(.03);
  expect(opacity(24)).toBeGreaterThan(.46);
  expect(opacity(24)).toBeLessThan(.54);
  expect(opacity(50)).toBe(1);
});
