import { describe,it,expect } from 'vitest';
import { CardinalJourney } from '../src/audio/cardinal-journey';
describe('cardinal journey',()=>{
 for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]) it('plays only after walking out past 50',()=>{
  const j=new CardinalJourney();let events:string[]=[];
  for(let n=0;n<68;n++){const e=j.sample(x*n,z*n,0,0,true,n*250);if(e)events.push(e)}
  expect(events).toEqual(['start']);
  for(let n=68;n>55;n--){const e=j.sample(x*n,z*n,0,0,true,(136-n)*250);if(e)events.push(e)}
  expect(events).toEqual(['start','stop']);
 });
 it('never begins from a far save, a teleport or tangential walk',()=>{
  const j=new CardinalJourney();let events:string[]=[];
  for(let n=0;n<200;n++){const e=j.sample(100,n*.25,0,0,true,n*250);if(e)events.push(e)}
  expect(events).toEqual([]);
  j.sample(0,0,0,0,true,50100);j.sample(100,0,0,0,true,50350);
  expect(j.sample(101,0,0,0,true,50600)).toBeNull();
 });

 it('does not start while travelling high in the tree',()=>{
  const j=new CardinalJourney();let events:string[]=[];
  for(let n=0;n<68;n++){const e=j.sample(n,0,0,0,true,n*250,n<40);if(e)events.push(e)}
  expect(events).toEqual([]);
 });
});
