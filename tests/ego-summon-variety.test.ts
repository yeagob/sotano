import {describe,expect,it} from 'vitest';
import {ENEMY_BY_ID} from '../src/content/enemies';
import {EGO_CAVE_PROJECTION_KINDS,egoSummonKind} from '../src/ego/native-projections';

const KINDS=EGO_CAVE_PROJECTION_KINDS.length;

describe('the Ego summons the full deep-cave roster',()=>{
  it('only uses registered projections from the cave, not bosses or presences',()=>{
    for(const id of EGO_CAVE_PROJECTION_KINDS){
      const def=ENEMY_BY_ID.get(id);
      expect(def,id).toBeDefined();
      expect(def?.kind??'projection',id).toBe('projection');
    }
  });
  it('fills each full set with every species and never repeats adjacent summons',()=>{
    const expected=new Set(EGO_CAVE_PROJECTION_KINDS);
    for(const seed of [0,42,52,200,999999]){
      const summons=Array.from({length:KINDS*4},(_,i)=>egoSummonKind(seed,i));
      for(let i=0;i<KINDS*4;i+=KINDS)expect(new Set(summons.slice(i,i+KINDS))).toEqual(expected);
      expect(summons.every((kind,i)=>i===0||kind!==summons[i-1])).toBe(true);
    }
  });
  it('makes a seeded reproducible first band with more than one possible permutation',()=>{
    const kinds=(seed:number)=>Array.from({length:KINDS},(_,i)=>egoSummonKind(seed,i)).join(',');
    expect(kinds(52)).toBe(kinds(52));
    expect(new Set([0,42,52,200].map(kinds)).size).toBeGreaterThan(1);
  });
});
