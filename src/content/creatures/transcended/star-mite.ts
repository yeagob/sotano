import { prism } from './art-a/prism';

export default function starMite() {
  const { box, within, glint, follow, finish } = prism('light.hot');
  box([0,2,0],[3.4,1.9,3.9],'mat.slate.base');
  box([0,1.25,-.1],[2.5,.6,2.9],'mat.slate.hi',undefined,'polish');
  box([0,3,-.25],[4.35,.95,4.6],'mat.obsidian.accent');
  box([0,3.48,-.25],[3.7,.5,3.7],'ink.void',undefined,'ink');
  for (const s of [-1,1]) {
    box([s*2.05,3.1,.9],[.52,1.05,1.9],'helix.positive.second',[0,s*.1,s*.1],'polish');
    box([s*2.05,3.1,-1.35],[.52,1.05,1.9],'helix.positive.second',[0,-s*.1,s*.1],'polish');
    box([s*1.05,3.1,1.98],[1.8,1.02,.5],'helix.positive.second',[-.1,s*.1,0],'polish');
    box([s*1.05,3.1,-2.48],[1.8,1.02,.5],'helix.positive.second',[.1,-s*.1,0],'polish');
    box([s*1.68,2,.75],[.42,1.1,1.35],'mat.slate.hi',[0,0,-s*.08],'polish');
    box([s*1.68,2,-.9],[.42,1.1,1.35],'mat.slate.hi',[0,0,-s*.08],'polish');
    follow('eye');
    box([s*.75,2.25,3.2],[.84,.86,.5],'ink.void',undefined,'ink');
    box([s*.75-.14,2.45,3.4],[.36,.36,.24],'paper.hi',undefined,'pearl');
    follow();
    box([s*.78,2.85,3],[1.05,.32,.75],'helix.positive.second',[.1,0,-s*.1],'polish');
    const feeler = within([s*1.25,1.25,3.75],[0,-s*.3,0]);
    feeler([0,0,0],[.42,.42,2.5],'mat.obsidian.accent',undefined,'polish');
    feeler([0,0,1.08],[.54,.54,.5],'light.hot',undefined,'lamp');
    for (const z of [-1.25,.75]) {
      const leg = within([s*2.4,1.25,z],[0,0,-s*.6]);
      leg([0,0,0],[2,.42,.42],'mat.obsidian.accent',undefined,'polish');
      leg([-s*.1,0,0],[.5,.62,.62],'helix.positive.second',undefined,'polish');
      leg([s*.86,0,0],[.36,.56,.56],'light.hot',undefined,'lamp');
    }
  }
  box([0,2,2.5],[2.4,1.45,1.45],'mat.obsidian.accent',undefined,'polish');
  box([0,1.5,3.12],[.9,.24,.36],'ink.void',undefined,'ink');
  follow('stars');
  const stars = [[-1.25,4,-1.25,1],[1.25,5.5,-1.25,1.25],[0,4,1.25,1]];
  for (const [x,y,z,k] of stars) {
    const star = within([x,y,z],[.35,.5,.6]);
    star([0,0,0],[k*.78,k*.78,k*.78],'light.core',undefined,'lamp');
    star([0,0,0],[k*1.28,k*.34,k*.38],'light.hot',undefined,'lamp');
    star([0,0,0],[k*.38,k*1.28,k*.33],'light.hot',undefined,'lamp');
    star([0,0,0],[k*.33,k*.39,k*1.28],'light.hot',undefined,'lamp');
    glint([x,y,z+.7],k*2.1,.45,0);
  }
  box([0,4.75,-1.25],[2.75,.22,.22],'living.glow',[0,0,.54],'lamp');
  box([.625,4.75,0],[.22,.22,3],'living.glow',[.54,-.4,0],'lamp');
  box([-.7,4,-.1],[.22,.22,2.6],'living.glow',[0,.46,0],'lamp');
  for (const [x,z] of [[1.15,.7],[-1.2,.55],[.3,-1.55]]) box([x,3.72,z],[.26,.26,.26],'cold.white',[0,.785,0],'pearl');
  follow();
  glint([2.5,6.6,-.7],.9,.8,2);
  glint([-2.6,5.2,.5],.5,.65);
  glint([-1.4,6.2,-1.9],.75,.7,2);
  glint([3.1,3.7,1.5],.45,.55);
  return finish();
}
