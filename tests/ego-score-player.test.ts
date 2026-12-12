import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/audio/sfx',()=>({audioContext:()=>null,effectsOut:()=>null}));
import { EgoScoreDirector, EgoScorePlayer } from '../src/ego/score-player';

describe('the Ego sound arc follows the real encounter',()=>{
  it('only plays presence and quick motion in safe idle windows with bounded frequency',()=>{
    const emit=vi.fn(),d=new EgoScoreDirector(emit);
    d.combat(.1,'idle','sweep',4,.3,false);
    expect(emit.mock.calls.map(x=>x[0])).toEqual(['presence','sweep']);
    d.combat(.6,'idle','sweep',4,.3,false);
    expect(emit).toHaveBeenCalledTimes(2);
    d.combat(.7,'charge','sweep',8,.3,true);
    d.combat(.1,'taunt','sweep',8,.3,true);
    expect(emit).toHaveBeenCalledTimes(2);
    d.combat(.1,'idle','sweep',5,-.4,false);
    expect(emit).toHaveBeenCalledTimes(3);
    expect(emit).toHaveBeenLastCalledWith('sweep',-.4);
    d.combat(7,'idle','opening',0,0,false);
    expect(emit).toHaveBeenLastCalledWith('presence',0);
  });
  it('cues the three release steps once and drops stale suspended-frame cues',()=>{
    const emit=vi.fn(),d=new EgoScoreDirector(emit);
    for(const t of [0,.01,.71,.72,.73,1.85,1.86,2.4,2.79])d.release(t);
    expect(emit.mock.calls.map(x=>x[0])).toEqual(['unbind','lift','bloom']);
    d.reset();emit.mockClear();
    d.release(2.4);
    expect(emit).not.toHaveBeenCalled();
    d.reset();d.release(0);
    expect(emit).toHaveBeenCalledOnce();
  });
  it('never opens an audio context before the normal game unlock',()=>{
    expect(()=>new EgoScorePlayer().play('presence')).not.toThrow();
  });
});
