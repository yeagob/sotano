import { prism } from './art-a/prism';

export default function drifter() {
  const { box, within, glint, follow, finish } = prism('light.hot');
  const quarter = Math.PI/4;
  box([0,2,0],[9.6,.9,9.6],'copper.hi',[0,quarter,0]);
  box([0,1.5,0],[6.8,.55,6.8],'copper.base',[0,quarter,0],'polish');
  box([0,2,0],[14.3,2.05,.5],'copper.dark');
  box([0,2,-.75],[.5,2.3,12.3],'copper.dark');
  box([0,3.18,-3],[.34,.36,5.6],'light.hot',undefined,'lamp');
  box([0,3.45,0],[2.9,1.2,2.9],'copper.hi',[0,quarter,0],'polish');
  box([0,4.05,0],[1.75,.42,1.75],'sky.horizon',[0,quarter,0],'polish');
  box([0,4.22,0],[.82,.5,.82],'light.hot',[0,quarter,0],'lamp');
  for (const s of [-1,1]) {
    const sail = within([s*3.35,2,0],[0,quarter,0]);
    sail([0,0,0],[4.15,1.65,4.15],'sky.horizon',undefined,'polish');
    sail([0,.72,0],[3,.5,3],'copper.hi',undefined,'polish');
    sail([0,.93,0],[1.85,.5,1.85],'ink.line');
    sail([0,1.05,0],[1.15,.55,1.15],'light.hot',undefined,'lamp');
    sail([0,-.74,0],[2.6,.5,2.6],'copper.base',undefined,'polish');
    for (const t of [-1,1]) {
      box([s*3.45,2.72,t*2.98],[4.35,.42,.42],'copper.dark',[0,t*s*quarter,0],'polish');
      box([s*2.2,2.35,t*4.4],[.8,.7,.8],'light.hot',[0,quarter,0],'lamp');
      box([s*4.4,2.35,t*2.2],[.9,.75,.9],'copper.base',[0,quarter,0],'polish');
    }
    follow('tips');
    const tip = within([s*7.5,2.75,-.25],[0,quarter,s*.45]);
    tip([0,0,0],[2.4,.62,2.4],'copper.base');
    tip([0,.12,0],[1.55,.66,1.55],'sky.horizon',undefined,'polish');
    tip([s*.72,.08,-s*.72],[.82,.86,.82],'light.hot',undefined,'lamp');
    follow();
    const eye = within([s*1.5,3,6.5],[0,s*quarter,0]);
    eye([0,0,0],[1.95,1.75,.75],'ink.void',undefined,'ink');
    follow('eye');
    eye([s*.05,0,.35],[1.22,1.24,.42],'living.glow',undefined,'lamp');
    eye([s*.05-.27,.32,.55],[.44,.44,.24],'paper.hi',undefined,'pearl');
    follow();
    eye([0,.98,0],[2.1,.46,.95],'copper.base',[.12,0,0],'polish');
    box([s*1.42,1.75,5.75],[1.8,.55,1.8],'copper.base',[0,quarter,0],'polish');
  }
  box([0,3,5],[3.85,2.35,3.85],'copper.hi',[0,quarter,0],'polish');
  box([0,4.28,4.8],[2.6,.45,2.6],'sky.horizon',[0,quarter,0],'polish');
  box([0,4.5,4.8],[1.2,.42,1.2],'copper.base',[0,quarter,0],'polish');
  box([0,2.1,7.25],[.95,.4,.6],'copper.dark',undefined,'polish');
  follow('tail');
  const near = within([.5,2.25,-8.25],[.2,-.3,0]);
  near([0,0,0],[.5,.5,4],'copper.dark',undefined,'polish');
  const far = within([.5,3,-11.5],[.3,.4,0]);
  far([0,0,0],[.5,.5,4],'copper.dark',undefined,'polish');
  const bow = within([1,2.75,-9.75],[0,0,.4]);
  bow([0,0,0],[3.4,1.3,.55],'sky.horizon',undefined,'polish');
  for (const s of [-1,1]) {
    bow([s*1.15,0,0],[1.05,1.65,.75],'living.glow',[0,0,s*.12],'lamp');
    bow([s*.55,0,0],[.36,1.45,.86],'copper.base',undefined,'polish');
  }
  bow([0,0,0],[.72,.72,.95],'copper.hi',[0,0,quarter],'polish');
  const end = within([-.25,3.75,-13.25],[0,0,-.5]);
  end([0,0,0],[2.95,1.1,.55],'sky.horizon',undefined,'polish');
  for (const s of [-1,1]) end([s*1.05,0,0],[.85,1.35,.75],'light.hot',[0,0,-s*.12],'lamp');
  end([0,0,0],[.62,.62,.92],'copper.base',[0,0,quarter],'polish');
  follow();
  glint([0,4.6,0],2.9,.4,0);
  for (const s of [-1,1]) {
    follow('tips');
    glint([s*8.2,3.2,-.3],2.7,.4,0);
    follow();
    glint([s*6.6,4.8+s*.7,3.4],1.3,.78,2);
    glint([s*5.7,1.3-s*.4,-4.2],.8,.6);
    glint([s*2.9,4.8,-7.4-s*1.4],1,.6,2);
  }
  return finish();
}
