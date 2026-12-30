import { prism } from './art-a/prism';

export default function bubbler() {
  const { box, within, glint, follow, finish } = prism('el.water.foam');
  box([0,4,0],[4.7,3.8,4.8],'ore.verdigris.base');
  box([0,3.75,-.25],[5.2,2.3,3.4],'ore.verdigris.dark');
  box([0,2.05,.25],[4,1.1,4],'mat.breathleaf.hi',undefined,'polish');
  box([0,1.62,.35],[2.6,.55,2.7],'mat.breathleaf.base',undefined,'polish');
  box([0,5.95,-.2],[3.3,.55,3.7],'ore.verdigris.hi',undefined,'polish');
  box([0,3.75,2.6],[3.3,3.1,1.6],'ore.verdigris.hi',undefined,'polish');
  box([0,5.45,2.5],[2.5,.7,1.5],'ore.verdigris.base',[.22,0,0],'polish');
  box([0,3.2,3.7],[2.1,1.35,1],'copper.hi',undefined,'polish');
  box([0,3.2,4.12],[1.35,.7,.45],'ink.void',undefined,'ink');
  for (const s of [-1,1]) {
    for (let i=0;i<3;i++) {
      box([s*2.52,4.72-i%2*.28,1.25-i*1.42],[.62,1.55,1.62],'ore.verdigris.hi',[.16,s*.1,s*.14],'polish');
      box([s*2.67,3.12+i%2*.24,.92-i*1.3],[.5,1.35,1.5],'ore.verdigris.base',[-.14,s*.08,-s*.12],'polish');
    }
    box([s*2.25,4.75,2.3],[1.55,1.8,1.75],'ink.void',undefined,'ink');
    follow('eye');
    box([s*2.25,4.88,3.04],[1.08,1.14,.42],'living.glow',undefined,'lamp');
    box([s*2.25-.25,5.17,3.24],[.42,.42,.24],'paper.hi',undefined,'pearl');
    follow();
    box([s*2.15,5.88,2.35],[1.75,.45,1.55],'ore.verdigris.hi',[.12,0,-s*.12],'polish');
    follow(s < 0 ? 'armL' : 'armR');
    const fin = within([s*3.5,3,.25],[0,0,-s*.4]);
    fin([0,0,0],[2.5,.42,1.75],'copper.base');
    fin([s*.15,.15,.92],[2.3,.52,.36],'copper.hi',[0,s*.1,0],'polish');
    fin([s*.3,.13,.1],[2.15,.55,.3],'copper.hi',undefined,'polish');
    fin([s*.1,.11,-.68],[1.9,.5,.3],'copper.hi',[0,-s*.12,0],'polish');
    fin([s*1.22,0,.2],[.42,.62,1.5],'el.water.foam',undefined,'lamp');
    follow();
  }
  follow('bubble');
  box([.5,3,4.75],[1.2,1.2,1.2],'el.water.foam',undefined,'polish');
  box([.5,3,4.75],[1.56,.7,.74],'el.water.foam',undefined,'lamp');
  box([.5,3,4.75],[.66,1.56,.68],'el.water.foam',undefined,'lamp');
  box([.5,3,4.8],[.58,.62,1.55],'el.water.foam',undefined,'lamp');
  box([.17,3.36,5.38],[.36,.36,.3],'paper.hi',undefined,'pearl');
  box([1.25,4,5],[.74,.74,.74],'el.water.foam',[.4,.3,.5],'polish');
  follow();
  box([0,4,-3.1],[2.1,2.4,2.5],'ore.verdigris.hi',undefined,'polish');
  box([0,4.05,-3.3],[2.45,1.3,1.4],'ore.verdigris.base');
  for (const [y,a,w] of [[5.5,-.6,.6],[2.75,.6,.66]]) {
    const blade = within([0,y,-5],[a,0,0]);
    const up = Math.sign(-a);
    blade([0,0,0],[w,2.7,1.9],'copper.base');
    blade([0,up*.1,.72],[.78,2.6,.34],'copper.hi',undefined,'polish');
    blade([0,up*.18,-.1],[.74,2.2,.3],'copper.hi',undefined,'polish');
    blade([0,up*1.2,-.45],[.7,.5,1.1],'el.water.foam',undefined,'lamp');
  }
  const crest = within([.25,6.5,-.25],[-.3,0,-.3]);
  crest([0,-.05,0],[.58,1.9,2.9],'copper.base');
  crest([0,.1,1.15],[.8,1.75,.36],'copper.hi',undefined,'polish');
  crest([0,.1,.1],[.78,1.75,.32],'copper.hi',undefined,'polish');
  crest([0,.05,-.95],[.8,1.65,.32],'copper.hi',undefined,'polish');
  crest([0,.92,.05],[.7,.36,2.6],'el.water.foam',undefined,'lamp');
  follow('bubble');
  glint([.5,3,5.5],3,.5,0);
  glint([2.1,6.3,5],1,.8,2);
  follow();
  glint([-1.5,2.2,5.7],.62,.65);
  glint([-3.9,6.3,1.3],.7,.6);
  glint([4.3,5.1,-1.6],.95,.66,2);
  glint([1.9,7.7,-3.2],.55,.5);
  glint([-2.2,3.3,-5.4],.6,.5);
  return finish();
}
