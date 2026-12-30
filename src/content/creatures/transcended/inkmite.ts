import { prism } from './art-a/prism';

export default function inkmite() {
  const { box, within, glint, follow, finish } = prism('helix.positive.first');
  box([0,1.75,0],[3.35,1.9,2.9],'ink.void',undefined,'ink');
  for (const s of [-1,1]) {
    box([s*1.58,2.1,.55],[.4,.95,1.1],'heart.blue.dark',[0,0,s*.1],'polish');
    box([s*1.6,1.85,-.72],[.4,1.2,1.05],'cloth.base',[0,0,s*.08],'polish');
    follow('eye');
    box([s*.75,2.5,1.45],[1.12,1.35,.72],'living.glow',undefined,'lamp');
    box([s*.64,2.36,1.8],[.62,.92,.3],'ink.void',undefined,'ink');
    box([s*.64-.13,2.62,1.95],[.24,.24,.18],'paper.hi',undefined,'pearl');
    follow();
    box([s*.78,3.22,1.4],[1.25,.28,.72],'heart.blue.dark',[.1,0,-s*.12],'polish');
    for (const z of [-1.1,1.1]) {
      box([s*1.5,.58,z],[1.15,.95,.9],'heart.blue.dark',undefined,'polish');
      box([s*1.62,.26,z+.14*Math.sign(z)],[1.2,.42,1.02],'cloth.hi',undefined,'polish');
      box([s*2,.5,z],[.32,.32,.5],'helix.positive.first',undefined,'lamp');
    }
  }
  box([0,1.95,-1.45],[2.3,1.25,.42],'heart.blue.dark',undefined,'polish');
  box([0,1.7,-1.68],[.62,.62,.3],'helix.positive.first',[0,0,.785],'lamp');
  box([0,2.95,-.25],[2.45,.95,2.15],'heart.blue.dark',undefined,'polish');
  box([.7,3.3,.35],[.85,.5,.8],'cloth.hi',[0,.2,.12],'polish');
  const drop = within([.25,4,-.5],[0,0,-.4]);
  drop([0,0,0],[1.2,1.45,1.2],'heart.blue.dark',undefined,'polish');
  drop([.05,.72,0],[.78,.6,.78],'cloth.hi',undefined,'polish');
  drop([.08,1.06,0],[.42,.38,.42],'helix.positive.first',undefined,'lamp');
  drop([-.42,.1,.42],[.32,.72,.4],'paper.hi',undefined,'pearl');
  box([-.75,3.375,-.5],[.48,.5,1],'cloth.hi',undefined,'polish');
  const page = within([.25,1.375,2.25],[.2,.2,0]);
  page([0,0,0],[2.7,.22,1.5],'bone.paper',undefined,'polish');
  page([1.22,.09,0],[.32,.26,1.3],'paper.hi',undefined,'polish');
  page([.12,.13,.22],[1.7,.2,.22],'helix.positive.first',undefined,'lamp');
  page([-.12,.13,-.2],[1.35,.2,.2],'cloth.base');
  const flap = within([-.25,1,3.5],[.4,.2,0]);
  flap([0,0,0],[1.5,.22,1.2],'bone.paper',undefined,'polish');
  flap([.05,.13,.1],[.9,.2,.2],'cloth.base');
  flap([.52,.02,.42],[.42,.3,.36],'paper.hi',[0,.4,0],'polish');
  glint([.8,4.9,0],1.9,.5,0);
  glint([2.6,3.7,.6],.8,.8,2);
  glint([-2.4,3.4,.3],.48,.65);
  glint([-1.8,1.7,3.2],.42,.6);
  glint([1.9,2.4,-2],.65,.7,2);
  return finish();
}
