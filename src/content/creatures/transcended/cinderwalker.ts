import { prism } from './art-a/prism';

export default function cinderwalker() {
  const { box, within, glint, follow, finish } = prism('living.glow');
  box([0,2.75,-.75],[4.4,2,6.4],'mat.deepstone.base');
  box([0,3.85,-1.25],[5,2.7,5.7],'living.glow',undefined,'lamp');
  const slabs = [
    [1.25,4,5.6,3.1,1.85,0], [-1.25,4.25,6.05,3.6,1.9,1], [-3.75,3.75,5.6,3.35,1.85,2],
  ];
  for (const [z,y,w,h,d,i] of slabs) {
    const token = i===1 ? 'mat.stone.hi' : 'limestone.base';
    box([0,y,z],[w,h,d],token);
    box([-.55+i*.3,y+h/2+.08,z+.05],[w*.62,.42,d*.72],'limestone.hi',[0,.08-i*.07,.04-i*.03],'polish');
    for (const s of [-1,1]) {
      box([s*(w/2-.02),y+.55,z-.1*s],[.5,h*.42,d*.74],'limestone.hi',[0,s*.09,s*.1],'polish');
      box([s*(w/2-.08),y-.92,z+.12*s],[.52,h*.36,d*.8],i===1?'mat.stone.base':'limestone.dark',[0,-s*.07,-s*.09],'polish');
      box([s*(w/2-.55),y+h/2-.12,z],[.95,.66,d*.88],token,[0,0,-s*.5],'polish');
    }
  }
  box([0,3.5,3.2],[3.2,2.45,2.5],'mat.deepstone.base',undefined,'polish');
  box([0,4.82,3.05],[2.6,.45,2],'mat.stone.base',[.1,0,0],'polish');
  box([0,2.85,4.72],[2,1.05,1.45],'limestone.base',undefined,'polish');
  box([0,3.42,4.85],[1.3,.3,1],'limestone.hi',[.08,0,0],'polish');
  box([0,2.55,5.4],[1.15,.24,.22],'ink.void',undefined,'ink');
  for (const s of [-1,1]) {
    box([s*1.02,4,4.36],[1.32,1.5,.5],'ink.void',undefined,'ink');
    follow('eye');
    box([s*1.02,3.98,4.6],[.92,1.02,.36],'living.glow',undefined,'lamp');
    box([s*1.02-.2,4.26,4.76],[.36,.36,.22],'paper.hi',undefined,'pearl');
    follow();
    const ear = within([s*1.25,5.25,3],[-.2,0,-s*.35]);
    ear([0,0,0],[1,1.45,.5],'mat.deepstone.hi',undefined,'polish');
    ear([0,-.02,.2],[.52,.95,.34],'living.glow',undefined,'lamp');
    for (const z of [1.5,-2.75]) {
      follow(s * z < 0 ? 'legL' : 'legR', s < 0 ? 0 : 1);
      box([s*1.75,1.2,z],[1.2,1.9,1.2],'mat.deepstone.base');
      box([s*1.82,.42,z+.22],[1.5,.74,1.55],'limestone.dark',undefined,'polish');
      box([s*1.9,1.45,z],[1.2,.36,1.42],'living.glow',undefined,'lamp');
      for (const t of [-1,1]) box([s*1.82+t*.42,.29,z+1.02],[.48,.4,.42],'limestone.hi',undefined,'polish');
      follow();
    }
  }
  const tail = within([0,3.5,-5.5],[.4,0,0]);
  tail([0,0,0],[2.1,1.4,2.5],'mat.stone.base');
  tail([0,.62,.35],[1.6,.5,1.2],'limestone.base',undefined,'polish');
  tail([0,.55,-.75],[1.3,.52,.8],'limestone.hi',undefined,'polish');
  tail([0,0,-1.16],[1.2,.8,.44],'living.glow',undefined,'lamp');
  box([1.25,6.4,-2.5],[.5,3,.5],'mat.youngleaf.base',undefined,'polish');
  const high = within([2.25,7.75,-2.5],[0,0,.3]);
  high([0,0,0],[2.5,.4,1.9],'mat.youngleaf.hi',undefined,'polish');
  high([0,.05,0],[2.6,.54,.36],'living.glow',undefined,'lamp');
  high([1.05,0,0],[.7,.52,1.2],'mat.youngleaf.base',[0,.78,0],'polish');
  const low = within([.25,7.375,-2.5],[0,0,-.5]);
  low([0,0,0],[1.75,.4,1.45],'mat.youngleaf.base',undefined,'polish');
  low([0,.05,0],[1.85,.54,.32],'living.glow',undefined,'lamp');
  glint([1.8,8.2,-2.2],2.6,.42,0);
  glint([3.7,6.4,-.4],1.05,.78,2);
  glint([-3.9,5.9,.6],.72,.62);
  glint([-4.2,3.2,-3.4],1,.62,2);
  glint([-1.6,7.4,-1.1],.55,.55);
  glint([3.9,2.6,2.6],.6,.55);
  return finish();
}
