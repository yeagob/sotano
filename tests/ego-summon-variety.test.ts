import {describe,expect,it} from 'vitest';
import {ENEMY_BY_ID} from '../src/content/enemies';
import {EGO_CAVE_PROJECTION_KINDS,egoSummonKind} from '../src/ego/native-projections';

describe('the Ego summons the full deep-cave roster',()=>{
  it('only uses registered projections from the cave, not bosses or presences',()=>{
    for(const id of EGO_CAVE_PROJECTION_KINDS){
      const def=ENEMY_BY_ID.get(id);
      expect(def,id).toBeDefined();
      expect(def?.kind??'projection',id).toBe('projection');
    }
  });
  it('fills each set of eight with every species and never repeats adjacent summons',()=>{
    const expected=new Set(EGO_CAVE_PROJECTION_KINDS);
    for(const seed of [0,42,52,200,999999]){
      const summons=Array.from({length:32},(_,i)=>egoSummonKind(seed,i));
      for(let i=0;i<32;i+=8)expect(new Set(summons.slice(i,i+8))).toEqual(expected);
      expect(summons.every((kind,i)=>i===0||kind!==summons[i-1])).toBe(true);
    }
  });
  it('makes a seeded reproducible first band with more than one possible permutation',()=>{
    const kinds=(seed:number)=>Array.from({length:8},(_,i)=>egoSummonKind(seed,i)).join(',');
    expect(kinds(52)).toBe(kinds(52));
    expect(new Set([0,42,52,200].map(kinds)).size).toBeGreaterThan(1);
  });
});
