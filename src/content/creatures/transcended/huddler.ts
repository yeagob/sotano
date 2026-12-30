import { prism } from './art-a/prism';

export default function huddler() {
  const { box, within, glint, follow, finish } = prism('light.hot');
  box([0,2.4,0],[5.8,3.1,5.05],'paper.dark');
  box([0,2.375,2.45],[4.4,2.7,.72],'bone.paper');
  for (let i=0;i<3;i++) {
    box([-1.35+i*1.35,2.95-i%2*.16,2.78],[1.26,1.25,.4],'paper.hi',[-.08,0,0],'polish');
    if (i<2) box([-.68+i*1.36,1.72,2.76],[1.26,1.1,.42],'bone.paper',[-.1,0,0],'polish');
  }
  box([0,2.42,-2.45],[4.4,2.5,.6],'mat.deepstone.hi',undefined,'polish');
  box([0,1.3,-2.75],[2.2,.8,.9],'mat.deepstone.base',[.35,0,0],'polish');
  box([0,5.25,.25],[4.35,2.65,3.85],'mat.deepstone.hi');
  box([0,5.2,-1.55],[3.5,1.9,.6],'cold.dim',undefined,'polish');
  box([0,5,2.1],[3.9,1.95,.75],'bone.paper');
  box([0,4.38,3],[1,.68,1],'copper.hi',undefined,'polish');
  box([0,4.72,2.9],[.72,.32,.9],'light.hot',[.1,0,0],'lamp');
  for (const s of [-1,1]) {
    box([s*2.72,3.05,.15],[.5,1.35,3.5],'cold.body',[0,0,s*.08],'polish');
    box([s*2.78,1.72,.1],[.5,1.15,3],'paper.dark',[0,0,-s*.08],'polish');
    box([s*2.08,5.35,.2],[.52,1.75,2.7],'cold.dim',[0,0,s*.07],'polish');
    box([s,5.25,2.6],[1.32,1.36,.5],'ink.void',undefined,'ink');
    follow('eye');
    box([s,5.22,2.88],[.86,.9,.34],'living.glow',undefined,'lamp');
    box([s-.2,5.46,3.05],[.34,.34,.22],'paper.hi',undefined,'pearl');
    follow();
    box([s*1.02,6.05,2.42],[1.45,.36,.75],'mat.deepstone.base',[0,0,-s*.1],'polish');
    box([s*1.78,4.55,2.5],[.52,.4,.38],'copper.hi',undefined,'polish');
    follow(s < 0 ? 'legL' : 'legR');
    box([s*1.5,.62,1.6],[1.95,.8,2.5],'copper.base');
    for (const t of [-1,0,1]) box([s*1.5+t*.62,.52,2.7],[.5,.66,.95],'copper.hi',[0,t*.16,0],'polish');
    follow();
  }
  const left = within([-3.125,2.5,0],[0,0,-.25]);
  left([0,0,0],[.62,2.7,2.4],'paper.dark');
  left([-.18,.35,.1],[.5,1.6,1.8],'cold.body',undefined,'polish');
  left([-.14,-.95,.05],[.56,.7,1.45],'cold.dim',undefined,'polish');
  const right = within([3.5,3,0],[0,0,.2]);
  right([0,0,0],[2.7,.62,2.15],'paper.dark');
  right([-.1,.17,.05],[1.6,.56,1.6],'cold.body',undefined,'polish');
  right([1.05,.12,0],[.7,.62,1.4],'cold.dim',undefined,'polish');
  box([0,4,.25],[5.1,.9,5.35],'living.hi');
  for (let i=0;i<4;i++) {
    const x = -1.95+i*1.3;
    box([x,4.02,2.98],[.62,.98,.42],i%2?'living.glow':'mat.youngleaf.hi',undefined,i%2?'lamp':'polish');
    box([x,4.02,-2.52],[.58,.98,.42],'mat.youngleaf.hi',undefined,'polish');
  }
  for (const s of [-1,1]) for (const z of [-1.2,.25,1.7]) box([s*2.6,4.02,z],[.42,.98,.66],'mat.youngleaf.hi',undefined,'polish');
  const shawl = within([3.5,3.875,.5],[0,0,.1]);
  shawl([0,0,0],[3.1,.52,1.6],'living.hi',undefined,'polish');
  shawl([.1,.1,0],[2.5,.56,.36],'living.glow',undefined,'lamp');
  box([4.75,2.8,.5],[.5,2.7,1.4],'living.hi',undefined,'polish');
  for (let i=0;i<3;i++) box([4.75,3.65-i*.8,.5],[.66,.34,1.5],'living.glow',undefined,'lamp');
  for (const t of [-1,0,1]) box([4.75,1.42,.5+t*.48],[.4,.5,.3],'mat.youngleaf.hi',undefined,'polish');
  box([0,6.72,.25],[3.65,.7,3.15],'cold.body',undefined,'polish');
  box([.85,7.02,.75],[1.35,.5,1.3],'paper.hi',[0,.25,.06],'polish');
  box([-.75,7.22,-.25],[1.65,.7,1.4],'paper.hi',[0,.1,0],'polish');
  box([-.6,7.52,-.15],[.75,.42,.7],'cold.white',[.2,.5,.1],'polish');
  glint([0,4.4,3.5],2.3,.33,0);
  glint([3.5,6.8,1.6],1,.76,2);
  glint([-3.8,5.4,1],.62,.6);
  glint([-2.4,8,-1.2],.9,.62,2);
  glint([5.3,4.7,-.8],.55,.55);
  glint([-4.1,2.3,-1.5],.55,.5);
  return finish();
}
