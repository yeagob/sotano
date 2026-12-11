import {describe,expect,it} from 'vitest';
import {track,type AchievementState} from '../src/game/achievements';

const blank:AchievementState={achievements:{},counts:{}};
const now=4400;
const ids=(r:ReturnType<typeof track>)=>r.unlocked.map(d=>d.id);

describe('the Ego puzzle achievement',()=>{
  it('is distinct from opening the tenth floor',()=>{
    const opened=track(blank,'egoForgiven',{},now);
    expect(ids(opened)).toEqual(['ego.forgiven']);
    expect(opened.state.achievements['ego.only-love-is-real']).toBeUndefined();
  });
  it('does not award for switching polarity without resolving the charge or for reaching the shared ending',()=>{
    expect(ids(track(blank,'polarityChange',{from:'negative',to:'positive'},now))).toEqual([]);
    expect(ids(track(blank,'illumination',{friends:5},now))).toEqual(['sun.illumination']);
  });
  it('awards once at the successful positive brake, independently of the Sun ending',()=>{
    const solved=track(blank,'egoResolved',{},now);
    expect(ids(solved)).toEqual(['ego.only-love-is-real']);
    expect(solved.state.achievements['sun.illumination']).toBeUndefined();
    expect(ids(track(solved.state,'egoResolved',{},now+1))).toEqual([]);
    expect(ids(track(solved.state,'illumination',{friends:0},now+2))).toEqual(['sun.illumination']);
  });
});
