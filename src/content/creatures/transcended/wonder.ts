import { prism } from './art-a/prism';

export default function wonder() {
  const { box, glint, follow, finish } = prism('light.hot');
  box([0,4,-.5],[2.5,2.5,5],'paper.base');
  box([0,3.8,-3.72],[2,2,2.5],'paper.dark',[-.2,0,0]);
  box([0,3.64,-4.75],[1.35,1.25,1.3],'light.hot',[-.2,0,0],'lamp');
  box([0,4.75,1.5],[4,3.5,2],'bone.paper');
  box([0,5.25,3],[3,3,2.5],'paper.hi');
  box([0,4.1,4.1],[1.25,.5,.5],'copper.hi');
  box([0,6.39,4.24],[.52,.52,.24],'light.hot',[0,0,.785],'lamp');
  for (const s of [-1,1]) {
    follow('eye');
    box([s*1.25,5.5,4],[1.5,1.75,1],'ink.void',undefined,'ink');
    box([s*1.25-.23,5.84,4.5],[.49,.49,.21],'paper.hi',undefined,'pearl');
    follow();
    box([s*1.25,7.36,3.68],[.48,2.8,.72],'paper.dark',[.5,0,-s*.4]);
    box([s*1.8,8.52,4.3],[.72,.8,.82],'light.hot',[.5,0,-s*.4],'lamp');
    glint([s*1.8,8.6,4.76],3,.57,0);
    const wing = (x:number,y:number,z:number) => [s*(4.25 + .825*x - .565*y),7.25 + .565*x + .825*y,z+.5] as [number,number,number];
    const tilt: [number,number,number] = [0,0,s*.6];
    follow(s < 0 ? 'armL' : 'armR');
    box(wing(0,0,0),[7.5,.54,5.5],'paper.hi',tilt,'polish');
    box(wing(.15,.26,2.45),[7.1,.31,.52],'sky.horizon',tilt,'polish');
    box(wing(.55,0,-2.62),[6.1,.64,.59],'paper.dark',tilt);
    box(wing(1,0,.2),[2.62,.93,2.62],'ink.line',tilt);
    box(wing(1,0,.2),[1.68,1.02,1.68],'copper.hi',tilt,'polish');
    box(wing(1,0,.2),[.78,1.14,.78],'light.core',tilt,'lamp');
    for (let i=0;i<3;i++) {
      box(wing(3.43-i*.18,0,1.8-i*1.56),[.98,.75,1.05],'sky.horizon',[0,.36*s,s*.6],'polish');
      box(wing(3.45-i*.18,0,1.8-i*1.56),[.42,.84,.42],'light.hot',tilt,'lamp');
    }
    follow('hind');
    box([s*3.25,3,-2.5],[5.5,.55,4.5],'paper.base',[0,0,-s*.45]);
    box([s*3.5,2.9,-1.5],[3.5,.91,.5],'ink.line',[0,0,-s*.45]);
    box([s*3.65,2.88,-3.17],[4,.68,.92],'sky.horizon',[0,s*.24,-s*.45],'polish');
    box([s*5.42,1.96,-3.58],[1,.84,1.33],'light.hot',[0,s*.24,-s*.45],'lamp');
    follow(s < 0 ? 'armL' : 'armR');
    glint([s*7.68,9.12,-.1],2.65,.42,0);
    follow();
    glint([s*8.6,6.2+s*1.15,.88],1.26,.79,2);
    glint([s*7.2,3.4-s*.72,-1],.76,.63);
    glint([s*4.68,10.22+s*.49,-2],.63,.43);
  }
  return finish();
}
