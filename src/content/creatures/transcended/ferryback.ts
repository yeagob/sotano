import { prism } from './art-a/prism';

export default function ferryback() {
  const { box, within, glint, follow, finish } = prism('light.hot');
  box([0,4,0],[13.7,3.7,9.7],'el.water.body');
  box([0,1.75,.25],[10.8,1,7.8],'limestone.hi',undefined,'polish');
  box([0,1.38,.2],[6.4,.5,4.8],'limestone.base',undefined,'polish');
  for (let i=0;i<4;i++) {
    const x = -4.95+i*3.3;
    box([x,4.45+i%2*.16,4.86],[3,2.2,.55],i%2?'el.water.body':'el.water.surface',[.12,0,0],'polish');
    box([x,2.95,4.8],[2.7,.8,.5],'el.water.foam',[-.1,0,0],'polish');
    box([x,4.4-i%2*.16,-4.86],[3,2.2,.55],i%2?'el.water.surface':'el.water.body',[-.12,0,0],'polish');
  }
  box([0,4.7,6.25],[6.8,2.85,3.9],'el.water.body',undefined,'polish');
  box([0,3.25,6.55],[5.9,1,3.95],'limestone.hi',undefined,'polish');
  box([0,3.76,8.36],[3.1,.26,.42],'ink.line',undefined,'ink');
  box([0,6.3,6.1],[3,.55,2.6],'el.water.surface',[.08,0,0],'polish');
  for (const s of [-1,1]) {
    for (let i=0;i<3;i++) box([s*6.84,4.4+i%2*.18,2.95-i*2.95],[.55,2.3,2.7],i%2?'el.water.surface':'el.water.body',[0,0,s*.12],'polish');
    box([s*.7,4.45,8.22],[.42,.38,.3],'ink.line',undefined,'ink');
    box([s*2.75,5,8],[2,2,1.5],'ink.void',undefined,'ink');
    follow('eye');
    box([s*2.75,4.83,8.72],[1.35,1.24,.42],'living.glow',undefined,'lamp');
    box([s*2.75-.32,5.14,8.94],[.5,.46,.24],'paper.hi',undefined,'pearl');
    follow();
    box([s*2.75,6.25,8],[2.75,.9,2.2],'el.water.surface',[0,0,-s*.05],'polish');
    box([s*2.75,6.74,7.8],[1.8,.36,1.4],'el.water.foam',[0,0,-s*.05],'polish');
    const front = within([s*8.5,3.75,2.5],[0,s*.4,-s*.2]);
    follow(s < 0 ? 'armL' : 'armR');
    front([0,0,0],[4.9,.62,2.9],'el.water.surface');
    follow();
    const back = within([s*7.75,3.5,-4],[0,s*.6,-s*.2]);
    back([0,0,0],[3.4,.62,2.4],'el.water.surface');
    for (const t of [-1,0,1]) {
      follow(s < 0 ? 'armL' : 'armR');
      front([s*.2,.14,t*.93],[4.4,.66,.62],'el.water.foam',[0,t*s*.05,0],'polish');
      front([s*2.32,0,t*.93],[.66,.86,.7],'light.hot',undefined,'lamp');
      follow();
      back([s*.15,.14,t*.76],[3,.66,.48],'el.water.foam',[0,t*s*.05,0],'polish');
    }
    for (let i=0;i<4;i++) {
      const z = -3+i*2;
      box([s*3.1,6.95+(i+(s>0?1:0))%2*.14,z],[5.7,1.9,1.82],i%2?'mat.bough.hi':'mat.bough.base',undefined,'polish');
      box([s*5.95,7.08,z],[.36,1.15,1.05],'mat.bough.dark',undefined,'polish');
      box([s*5.1,8,z+.05],[.42,.34,.42],'brass.hi',[0,.785,0],'polish');
    }
    box([s*3.1,6.7,0],[5.3,1.8,8.1],'mat.bough.dark');
  }
  box([0,6.7,0],[.42,2.1,7.7],'light.hot',undefined,'lamp');
  follow('lamp');
  const lamp = within([-5,8.25,-4.5],[0,0,0]);
  lamp([0,0,0],[.66,5.5,.66],'mat.bough.dark',undefined,'polish');
  lamp([0,-1.9,0],[1.05,.6,1.05],'brass.base',undefined,'polish');
  lamp([0,2.2,0],[1,.5,1],'brass.hi',undefined,'polish');
  lamp([-1.25,3,0],[3.5,.46,1.2],'brass.base',undefined,'polish');
  lamp([-1.9,3.18,0],[1.9,.42,1.5],'brass.hi',undefined,'polish');
  lamp([-.72,2.2,0],[.36,1.8,.4],'brass.base',[0,0,-.75],'polish');
  lamp([-2,1.75,0],[1.16,1.75,.96],'light.hot',undefined,'lamp');
  lamp([-2,1.75,0],[.66,1.4,1.3],'light.core',undefined,'lamp');
  for (const x of [-.68,.68]) for (const z of [-.56,.56]) lamp([-2+x,1.75,z],[.3,1.95,.3],'brass.hi',undefined,'polish');
  lamp([-2,.85,0],[1.75,.4,1.54],'brass.base',undefined,'polish');
  glint([-7,10,-3.7],6,.6,0);
  follow();
  glint([-9.2,11.7,-2.6],1.35,.8,2);
  glint([-4.9,12.6,-3.6],.8,.6);
  glint([8.8,7.6,3.5],1.35,.7,2);
  glint([6.9,9.7,-1.5],.85,.6);
  glint([-9.7,5.7,4.4],.9,.6);
  glint([1.8,9.6,2.2],.75,.5);
  glint([10.4,5.1,-3.4],.8,.55);
  return finish();
}
