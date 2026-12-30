import { prism } from './art-a/prism';

export default function mossling() {
  const { box, within, glint, follow, finish } = prism('mat.youngleaf.hi');
  box([0,3,0],[6.8,4.9,8.8],'living.hi');
  box([0,2,0],[8.7,3.35,6.8],'living.base');
  box([0,5.5,-.25],[6.4,1.4,6.9],'living.base',undefined,'polish');
  box([0,3.05,4.35],[1.7,1.5,.5],'living.hi',undefined,'polish');
  box([0,1.97,4.5],[1,.42,.5],'ink.line',undefined,'ink');
  for (const s of [-1,1]) {
    const open = s<0?.62:.9;
    box([s*2,3.5,4.5],[2,1.5,1],'ink.void',undefined,'ink');
    follow('eye');
    box([s*2,3.02+open/2,4.98],[1.5,open,.42],'living.glow',undefined,'lamp');
    box([s*2-.38,3.02+open*.72,5.16],[.42,open*.42,.3],'paper.hi',undefined,'pearl');
    follow();
    box([s*2,4.28,4.52],[2.5,.95,1.5],'living.base',[0,0,-s*.05],'polish');
    box([s*2.05,4.72,4.4],[1.7,.4,1.1],'mat.youngleaf.base',[.1,0,-s*.05],'polish');
    box([s*2.55,2.35,4.28],[1.2,.62,.55],'copper.hi',undefined,'polish');
    box([s*1.25,.8,4.95],[1.95,1.45,1.5],'mat.youngleaf.base',undefined,'polish');
    for (const t of [-1,0,1]) box([s*1.25+t*.6,.46,5.72],[.48,.72,.46],'mat.youngleaf.hi',undefined,'polish');
    for (let i=0;i<4;i++) {
      box([s*4.3,2.75-i%2*.34,2.35-i*1.6],[.6,1.75,1.72],'living.hi',[.12,0,s*.14],'polish');
      if (i<3) box([s*4.36,1.25+i%2*.2,1.7-i*1.7],[.55,1.15,1.6],'mat.youngleaf.dark',[-.1,0,-s*.1],'polish');
    }
    box([s*3.4,4.45,-.2],[.62,1.15,6.2],'mat.youngleaf.base',[0,0,s*.25],'polish');
    box([s*3.12,5.85,1.7],[.72,.72,1.8],'mat.youngleaf.hi',[0,s*.12,s*.2],'polish');
  }
  box([0,3.4,-4.4],[4.7,2.3,.5],'living.base',undefined,'polish');
  box([.5,2,-5],[2.4,1.95,1.45],'mat.youngleaf.base',undefined,'polish');
  box([.5,2.2,-5.72],[1.35,1.15,.45],'mat.youngleaf.hi',undefined,'polish');
  box([.25,6.5,-.25],[7.4,.85,7.4],'living.hi',undefined,'polish');
  for (const s of [-1,1]) {
    box([.25+s*3.1,6.5,-.25],[1.55,1.12,6.2],'living.glow',[0,0,-s*.08],'polish');
    box([.25,6.5,-.25+s*3.1],[4.9,1.12,1.55],'living.glow',[s*.08,0,0],'polish');
  }
  box([.5,7.5,-.5],[5.9,1.4,5.9],'mat.youngleaf.base');
  for (const s of [-1,1]) {
    box([.5-s*1.6,7.55,2.4],[2.5,1.2,.55],'mat.youngleaf.hi',[-.12,0,s*.05],'polish');
    box([.5-s*1.6,7.55,-3.4],[2.5,1.2,.55],'mat.youngleaf.hi',[.12,0,s*.05],'polish');
    box([-2.4,7.55,-.5+s*1.45],[.55,1.2,2.5],'mat.youngleaf.hi',[0,0,-.12],'polish');
  }
  follow('cap');
  box([2.29,7.25,-.5],[2.25,1.7,4],'mat.youngleaf.base');
  const cap = within([1.5,8.75,-.5],[0,0,-.2]);
  cap([0,0,0],[4.4,1.9,4.4],'mat.youngleaf.hi');
  cap([-.3,.92,.1],[3.1,.5,3.1],'mat.youngleaf.hi',[0,.12,0],'polish');
  cap([-.55,1.2,.1],[1.5,.4,1.5],'living.glow',[0,.3,0],'lamp');
  for (const s of [-1,1]) cap([-.2,-.1,s*2.12],[3.3,1.35,.5],'mat.youngleaf.base',[-s*.1,0,0],'polish');
  const fold = within([4.25,8.5,-.5],[0,0,-.7]);
  fold([0,0,0],[2.95,1.45,2.45],'mat.youngleaf.base',undefined,'polish');
  fold([.1,.68,0],[2,.42,1.6],'mat.youngleaf.hi',undefined,'polish');
  const tip = within([5.5,6.5,-.5],[0,0,.1]);
  tip([0,0,0],[1.4,3,1.4],'mat.youngleaf.hi',undefined,'polish');
  tip([0,-.6,0],[1.72,.5,1.72],'living.glow',undefined,'lamp');
  box([5.75,4.5,-.5],[1.6,1.6,1.6],'light.core',[0,.785,0],'lamp');
  box([5.75,4.5,-.5],[1.95,.8,1.95],'living.glow',undefined,'lamp');
  box([5.75,4.5,-.5],[.8,2.05,.8],'living.glow',undefined,'lamp');
  glint([5.8,4.5,.8],4,.52,0);
  glint([7.2,6.9,1.2],1.1,.78,2);
  follow();
  glint([-4.2,7.8,2.1],1.15,.7,2);
  glint([-5.1,4.9,-.9],.7,.6);
  glint([1.1,11,.4],.75,.6);
  glint([4.4,2.2,5.1],.6,.5);
  glint([-1.6,9.3,-3.4],.6,.5);
  return finish();
}
