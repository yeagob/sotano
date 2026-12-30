import { prism } from './art-a/prism';

export default function delver() {
  const { box, within, glint, follow, finish } = prism('living.glow');
  box([0,3,-.25],[4.3,3.4,4.65],'living.base');
  box([0,1.95,-.1],[3.5,1.5,4.1],'living.hi',undefined,'polish');
  box([0,3.5,2.25],[3.9,1.95,1],'ink.void',undefined,'ink');
  box([0,2.12,2.55],[2.2,1.2,2],'mat.dirt.hi',undefined,'polish');
  box([0,2.72,2.75],[1.3,.4,1.35],'mat.bough.hi',[.08,0,0],'polish');
  box([0,2.25,3.55],[1.2,.75,.75],'mat.dirt.outline',undefined,'polish');
  box([-.22,2.5,3.88],[.3,.32,.2],'paper.hi',undefined,'pearl');
  for (const s of [-1,1]) {
    follow('eye');
    box([s*1.125,3.5,2.72],[1.02,1.08,.48],'living.glow',undefined,'lamp');
    box([s*1.125-.2,3.77,2.9],[.38,.38,.3],'paper.hi',undefined,'pearl');
    follow();
    box([s*.88,1.98,3.22],[.62,.72,1],'mat.bough.hi',[0,s*.22,0],'polish');
    for (let i=0;i<3;i++) box([s*2.12,3.5-i%2*.5,.95-i*1.35],[.55,1.45,1.5],'living.hi',[.14,s*.08,s*.1],'polish');
    follow(s < 0 ? 'legL' : 'legR');
    box([s*1.25,1.02,-1.25],[1.45,1.7,1.05],'living.dark');
    box([s*1.3,.45,-.95],[1.65,.7,1.7],'living.base',undefined,'polish');
    for (const t of [-1,0,1]) box([s*1.3+t*.52,.36,-.02],[.36,.42,.5],'mat.bough.hi',undefined,'polish');
    follow();
    const mitt = within([s*2.375,2,1.25],[.2,0,s*.25]);
    mitt([0,0,0],[1.4,1.95,2.2],'living.hi',undefined,'polish');
    mitt([s*.12,.62,-.12],[1.5,.6,1.7],'living.base',undefined,'polish');
    mitt([0,-.12,1],[1.55,1.25,.36],'mat.dirt.dark');
    for (const t of [-1,0,1]) {
      box([s*2.22+t*.6,1.32+.1*(1-Math.abs(t)),2.45],[.46,.8,1.45],'mat.bough.hi',[.42,0,0],'polish');
      box([s*2.22+t*.6,.98+.1*(1-Math.abs(t)),3.12],[.38,.46,.62],'living.glow',[.42,0,0],'lamp');
    }
  }
  follow('cap');
  box([0,5,-.25],[5.15,1.1,5.4],'mat.dirt.base');
  box([0,4.62,-.25],[5.3,.42,5.55],'mat.dirt.dark',undefined,'polish');
  for (const s of [-1,1]) {
    box([s*2.3,5.28,1.15],[.95,.8,1.5],'mat.dirt.hi',[0,s*.2,s*.08],'polish');
    box([s*2.3,5.3,-1.35],[.9,.72,1.9],'mat.dirt.hi',[0,-s*.12,-s*.08],'polish');
  }
  const clod = within([-.25,5.875,-.625],[-.12,0,-.1]);
  clod([0,0,0],[3.9,1.2,3.9],'mat.dirt.hi');
  clod([-.75,.12,1.72],[1.6,.8,.7],'mat.dirt.base',[0,.18,0],'polish');
  clod([1.1,-.12,1.74],[1.15,.8,.7],'mat.dirt.dark',[0,-.16,0],'polish');
  clod([-1.55,.42,-.3],[.95,.75,1.9],'mat.dirt.base',[0,.1,.16],'polish');
  clod([.35,.1,1.9],[.5,.5,.46],'living.glow',[.2,.3,.6],'lamp');
  const turf = within([.625,6.375,-1.375],[-.15,0,-.24]);
  turf([0,0,0],[2.7,1,2.2],'living.hi',undefined,'polish');
  turf([.55,.42,.45],[1.4,.5,1.2],'mat.youngleaf.hi',[0,.3,0],'polish');
  turf([-.8,.4,-.4],[.95,.55,1.1],'mat.youngleaf.base',[0,-.25,0],'polish');
  const sprig = within([-.5,6.875,-1.375],[0,-.3,-.48]);
  sprig([0,0,0],[1.75,.55,.95],'mat.youngleaf.hi',undefined,'polish');
  sprig([0,.11,0],[1.85,.66,.26],'living.glow',undefined,'lamp');
  follow();
  box([0,3.875,-2.625],[3.65,2.4,1.2],'mat.dirt.dark',[-.25,0,0]);
  box([-.95,3.55,-3.1],[1.35,1.2,.8],'mat.dirt.base',[-.3,.1,.14],'polish');
  box([.75,4.5,-3.125],[1.9,1.4,.95],'mat.dirt.hi',[-.32,0,-.18],'polish');
  box([-.35,4.5,-3.3],[.5,.5,.5],'living.glow',[.3,.4,.5],'lamp');
  follow('cap');
  glint([-.5,7.2,-1.3],2.3,.38,0);
  follow();
  glint([3.6,5.8,1.7],1,.76,2);
  glint([-3.7,4.4,1.5],.6,.6);
  glint([-3.2,6.6,-1.6],.9,.6,2);
  glint([2.7,7.4,-2.8],.55,.55);
  glint([-1.8,1.6,4.4],.5,.5);
  return finish();
}
