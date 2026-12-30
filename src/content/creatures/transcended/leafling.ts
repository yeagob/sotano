import { prism } from './art-a/prism';

export default function leafling() {
  const { box, within, glint, follow, finish } = prism('mat.youngleaf.hi');
  const quarter = Math.PI/4;
  box([0,3.25,0],[3.85,2.9,2.85],'mat.breathleaf.base');
  box([0,2,.1],[2.9,.7,2.3],'mat.breathleaf.hi',undefined,'polish');
  box([-.85,3.4,1.32],[1.2,1.9,.5],'mat.breathleaf.hi',[0,-.16,.12],'polish');
  box([.95,3,1.32],[1,1.6,.5],'mat.breathleaf.hi',[0,.16,-.12],'polish');
  box([0,3.3,-1.42],[2.7,2,.42],'mat.breathleaf.hi',undefined,'polish');
  box([0,3.25,1.55],[2,2,.95],'ink.void',[0,0,quarter],'ink');
  follow('eye');
  box([0,3.45,1.98],[1.3,1.3,.45],'living.glow',[0,0,quarter],'lamp');
  box([-.24,3.88,2.2],[.42,.42,.24],'paper.hi',undefined,'pearl');
  follow();
  box([0,4.75,-.25],[1.2,1.5,1.45],'mat.breathleaf.hi',undefined,'polish');
  for (const s of [-1,1]) {
    const y = s<0?1.25:1, z = s<0?0:.25;
    box([s*.75,y,z],[.7,1.45,.7],'mat.breathleaf.hi',undefined,'polish');
    box([s*.78,y-.68,z+.2],[1,.4,1.15],'mat.youngleaf.base',undefined,'polish');
    const hand = within([s*2.5,3.75,.5],[0,0,-s*.4]);
    hand([0,0,0],[.65,2.4,.65],'mat.breathleaf.hi',undefined,'polish');
    hand([0,-1,.05],[.9,.62,.9],'mat.youngleaf.hi',undefined,'polish');
    box([s*1.95,3.3,-.1],[.42,1.7,1.9],'mat.breathleaf.hi',[0,0,s*.1],'polish');
  }
  follow('leaf');
  const west = within([-2.25,5,-.5],[0,0,.3]);
  west([0,0,0],[4.9,.6,5.9],'mat.youngleaf.base');
  const east = within([2.25,5,.75],[0,0,-.3]);
  east([0,0,0],[4.9,.6,2.9],'mat.dryleaf.base');
  const rear = within([1.25,5,-2],[0,0,-.3]);
  rear([0,0,0],[2.4,.56,3.4],'mat.dryleaf.base');
  for (let i=0;i<4;i++) west([-.15,.2,-2.18+i*1.45],[4.5,.5,1.28],'mat.youngleaf.hi',[.07,.12,0],'polish');
  for (let i=0;i<2;i++) {
    east([.1,.2,-.7+i*1.4],[4.5,.5,1.24],'mat.dryleaf.hi',[.07,-.12,0],'polish');
    rear([.12,.2,-.95+i*1.5],[2.1,.5,1.28],'mat.dryleaf.hi',[.07,-.14,0],'polish');
  }
  west([0,.32,-.7],[4.1,.5,.26],'living.glow',[0,.12,0],'lamp');
  west([0,.32,.75],[4.1,.5,.26],'living.glow',[0,.12,0],'lamp');
  east([.1,.32,0],[4.2,.5,.26],'light.hot',[0,-.12,0],'lamp');
  const rim = within([-5,4,-.5],[0,0,.45]);
  rim([0,0,0],[1.5,.6,3.4],'mat.youngleaf.base',undefined,'polish');
  rim([-.5,.08,0],[.56,.66,1.8],'mat.youngleaf.hi',undefined,'polish');
  const bow = within([0,5.75,2.75],[-.3,quarter,0]);
  bow([0,0,0],[2.95,.6,2.95],'mat.youngleaf.base',undefined,'polish');
  bow([.2,.2,.2],[1.9,.5,1.9],'mat.youngleaf.hi',undefined,'polish');
  const stern = within([0,5.5,-4],[.15,quarter,0]);
  stern([0,0,0],[2.95,.6,2.95],'mat.youngleaf.base',undefined,'polish');
  stern([-.2,.2,-.2],[1.9,.5,1.9],'mat.youngleaf.hi',undefined,'polish');
  box([0,6.05,-.75],[.62,.7,8.5],'living.glow',undefined,'lamp');
  box([0,6.75,-5.75],[.5,.7,2.5],'living.glow',[.7,0,0],'lamp');
  const bud = within([.25,8.25,-6.25],[.3,0,-.3]);
  bud([0,0,0],[.6,2,.6],'mat.youngleaf.base',undefined,'polish');
  bud([0,.82,0],[.92,.72,.92],'living.glow',undefined,'lamp');
  const dew = within([-2.5,5.85,.75],[0,0,.3]);
  dew([0,0,0],[.98,.95,.98],'el.water.foam',undefined,'polish');
  dew([0,.08,0],[.56,1.2,.56],'el.water.foam',undefined,'lamp');
  dew([-.26,.5,.4],[.28,.3,.3],'paper.hi',undefined,'pearl');
  glint([.5,9.1,-6.1],2.7,.5,0);
  glint([-2.5,6.7,1],1.05,.75,2);
  follow();
  glint([4.9,6.2,1.9],.95,.7,2);
  glint([-5.6,6.1,-2.2],.65,.6);
  glint([2.8,2.4,2.2],.55,.55);
  glint([-3.7,2.1,-.6],.6,.55);
  glint([2.3,7.6,-3.6],.6,.55);
  return finish();
}
