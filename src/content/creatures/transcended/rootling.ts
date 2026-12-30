import { prism } from './art-a/prism';

export default function rootling() {
  const { box, within, glint, follow, finish } = prism('mat.youngleaf.hi');
  box([0,3.75,0],[3.9,2.4,3.4],'mat.bough.dark');
  for (let i=0;i<3;i++) {
    box([-1.25+i*1.25,3.8-i%2*.2,1.66],[1.1,1.9,.5],'mat.bough.base',[0,0,.05-i*.05],'polish');
    box([-1.25+i*1.25,3.7+i%2*.2,-1.66],[1.1,1.9,.5],'mat.bough.base',[0,0,i*.05-.05],'polish');
  }
  for (const s of [-1,1]) {
    const z = -s*.25;
    box([s*1.93,3.75,0],[.46,1.8,2.4],'mat.bough.base',[0,0,s*.07],'polish');
    follow(s < 0 ? 'legL' : 'legR');
    box([s,1.7,z],[1.4,2.9,1.4],'mat.bough.base');
    box([s*1.08,2.05,z+.62],[1,1.6,.42],'mat.bough.hi',[0,0,s*.05],'polish');
    box([s,1.12,z],[1.66,.36,1.74],'living.glow',undefined,'lamp');
    box([s,.42,z+.1],[1.72,.76,1.7],'mat.bough.dark',undefined,'polish');
    for (const t of [-1,0,1]) box([s+t*.62,.29,z+.98],[.42,.44,.62],'mat.bough.hi',[0,t*.2,0],'polish');
    follow();
  }
  box([0,6.25,.5],[4.9,2.9,3.9],'mat.bough.base');
  for (const s of [-1,1]) {
    box([s*2.46,6.6,.95],[.5,1.6,1.6],'mat.bough.hi',[.1,0,s*.08],'polish');
    box([s*2.46,5.75,-.55],[.5,1.35,1.5],'mat.bough.dark',[-.08,0,s*.06],'polish');
    box([s*1.2,6.2,-1.45],[2.1,2.1,.5],s<0?'mat.bough.hi':'mat.bough.dark',[0,0,s*.06],'polish');
  }
  const brow = within([1,8,1.25],[0,0,.14]);
  brow([0,0,0],[2.9,.95,2.9],'mat.bough.hi',undefined,'polish');
  brow([.1,.42,.1],[1.8,.42,1.8],'living.hi',undefined,'polish');
  const horn = within([-3,7,-.25],[0,0,.5]);
  horn([0,0,0],[1.15,3.4,1.15],'mat.bough.hi',undefined,'polish');
  horn([0,.55,0],[1.38,.36,1.38],'mat.bough.dark');
  horn([0,1.62,0],[.78,.6,.78],'living.glow',undefined,'lamp');
  box([1,6.25,2.5],[2.5,2.5,1],'ink.void',undefined,'ink');
  follow('eye');
  box([1,6.45,2.98],[1.62,1.62,.42],'living.glow',undefined,'lamp');
  box([.6,6.88,3.18],[.6,.6,.26],'paper.hi',undefined,'pearl');
  follow();
  box([-1.5,6,2.5],[1.5,1.5,1],'ink.void',undefined,'ink');
  follow('eye');
  box([-1.5,6,2.98],[1.04,1.04,.42],'living.glow',undefined,'lamp');
  box([-1.74,6.26,3.18],[.38,.38,.26],'paper.hi',undefined,'pearl');
  follow();
  box([-1.5,6.98,2.35],[1.8,.5,1],'mat.bough.hi',[.1,0,.12],'polish');
  box([-1.5,7.75,-.5],[2.4,.95,2.5],'living.hi',undefined,'polish');
  box([-1.9,8.14,-.75],[1.3,.45,1.3],'mat.youngleaf.base',[0,.3,.08],'polish');
  follow('scent');
  const nose = within([-.25,4.5,3.25],[.12,0,0]);
  nose([0,0,0],[.9,.9,3.5],'mat.bough.hi',undefined,'polish');
  nose([0,0,.4],[1.14,1.12,.34],'mat.bough.dark');
  nose([0,0,-.5],[1.18,1.16,.34],'mat.bough.dark');
  const snout = within([-.25,5,5.25],[.6,0,0]);
  snout([0,0,0],[.7,2,.7],'mat.bough.hi',undefined,'polish');
  snout([0,.88,0],[.92,.5,.92],'living.glow',undefined,'lamp');
  box([.25,3.5,5],[.46,1.75,.46],'mat.bough.dark',[-.5,0,.3],'polish');
  follow();
  const tail = within([.5,3.25,-2.75],[-.4,-.2,0]);
  tail([0,0,0],[1.35,1.35,3],'mat.bough.base');
  tail([0,.55,-.1],[1,.5,2.1],'mat.bough.hi',undefined,'polish');
  tail([0,0,-1.42],[.86,.86,.6],'living.glow',undefined,'lamp');
  follow('scent');
  box([-.5,8.6,-.25],[.62,3,.62],'mat.youngleaf.base',[0,0,.12],'polish');
  const low = within([-2.1,9.7,-.25],[0,0,.3]);
  const high = within([1,10.75,-.25],[0,0,.5]);
  low([0,0,0],[2.95,.4,1.9],'mat.youngleaf.base');
  high([0,0,0],[3.45,.4,1.9],'mat.youngleaf.hi');
  for (const t of [-1,1]) {
    low([-.1,.1,t*.56],[2.5,.44,.72],'mat.youngleaf.hi',[0,t*.1,0],'polish');
    high([.1,.1,t*.56],[3,.44,.72],'mat.youngleaf.hi',[0,-t*.1,0],'polish');
  }
  low([0,.16,0],[3.05,.5,.24],'living.glow',undefined,'lamp');
  high([0,.16,0],[3.55,.5,.28],'living.glow',undefined,'lamp');
  glint([-.25,5.8,6],2.1,.42,0);
  glint([1.8,11.6,.2],2.7,.32,0);
  follow();
  glint([3.4,9.7,1.2],1.05,.78,2);
  glint([-4.3,9.1,.4],.7,.62);
  glint([3.5,4.4,1.8],.62,.55);
  glint([-3.3,3.6,.9],.9,.62,2);
  glint([-.6,12.3,-1],.6,.55);
  return finish();
}
