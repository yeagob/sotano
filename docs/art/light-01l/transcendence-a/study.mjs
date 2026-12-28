import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { startRecording } from '../../../../scripts/recording.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 4286, hmr: false } });
await server.listen();
const url = server.resolvedUrls.local[0] + 'docs/art/light-01l/transcendence-a/studio.html';
const roster = {
  chirper: ['Grillo de sótano', 12, 4.6, 0, .18],
  wonder: ['Maravilla', 19, 5.4, 0, .35],
  bubbler: ['Burbujeador', 14.8, 4.2, 0, .23],
  cinderwalker: ['Caminaceniza', 15.8, 4, -.7, .31],
  delver: ['Excavador', 12.4, 3.6, .3, .26],
  drifter: ['Flotador', 27, 2.4, -2.6, .58],
  ferryback: ['Llevadora', 27, 6.2, 0, .3],
  huddler: ['Apiñado', 11.6, 3.8, 0, .23],
  inkmite: ['Ácaro de tinta', 9.4, 2.7, .6, .28],
  leafling: ['Hojita de luz', 16.8, 4.7, -.75, .24],
  mossling: ['Musguito', 19.5, 5, 0, .22],
  rootling: ['Raicilla', 17.4, 5.8, .9, .18],
  'star-mite': ['Ácaro estelar', 11.6, 3.4, .6, .32],
};
const ids = process.argv.slice(2).filter(s=>s in roster);
if (!ids.length) ids.push(...Object.keys(roster));
const movie = process.argv.includes('--movie');
let rec, browser;
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  rec = await startRecording(browser, { url, title:'01L and Prism A', feature:'imagination-a',
    slug:'paired', issue:1315, description:'Fixed scale, directed WebGL model review',
    designDoc:'docs/art/light-01l/transcendence-a/README.md' });
  console.log(rec.dir);
  const errors = [];
  const page = rec.page;
  page.on('pageerror', e=>errors.push(e.message));
  page.on('console', m=> { if (m.type()==='error' && !m.text().includes('404')) errors.push(m.text()); });
  await page.evaluate(async () => {
    const { buildModel } = await import('/src/entities/enemies.ts');
    const { attachBeingFacetLight } = await import('/src/render/being-facet-light.ts');
    const { pal } = await import('/src/content/palette.ts');
    const T = await window.three;
    const scene = new T.Scene();
    scene.add(new T.HemisphereLight(pal('light.core'),pal('rock.f1.outline'),2));
    const sun = new T.DirectionalLight(pal('sky.albedo'),1);
    sun.position.set(.4,1,.3);
    scene.add(sun);
    const renderer = new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setSize(896,784);
    const camera = new T.PerspectiveCamera(26,896/784,.01,100);
    document.body.replaceChildren(); const plate = document.createElement('canvas'); plate.width=1280; plate.height=720; document.body.style.margin='0'; document.body.append(plate); const ctx = plate.getContext('2d');
    window.study = async (id,[name,width,y,z,pitch]) => {
      const def = (await import('/src/content/creatures/'+id+'.ts')).default;
      const base = buildModel(def,'black',true,true);
      for (const mat of base.mats) attachBeingFacetLight(mat,{value:1});
      const prism = (await import('/src/content/creatures/transcended/'+id+'.ts')).default();
      const carrier = new T.Group();
      carrier.add(base.group,prism.group);
      carrier.position.set(0,-y/16,-z/16);
      const turntable = new T.Group();
      turntable.add(carrier);
      scene.add(turntable);
      window.endStudy=()=>{scene.remove(turntable);prism.dispose();};
      window.draw=(angle,tilt=pitch)=>{
        const stats=[];
        turntable.rotation.y=angle;
        const r = width/16*.5/Math.tan(camera.fov*Math.PI/360);
        camera.position.set(0,r*Math.sin(tilt),r*Math.cos(tilt));
        camera.lookAt(0,0,0);
        ctx.fillStyle='#10101c';
        ctx.fillRect(0,0,1280,720);
        ctx.textAlign='left';
        ctx.font='bold 34px sans-serif';
        ctx.fillStyle='#f6f1e8';
        ctx.fillText(name,52,66);
        ctx.fillStyle='#bbb7d2';
        ctx.font='bold 16px monospace';
        ctx.textAlign='right';
        ctx.fillText('THE ROOTS    /    IMAGINACIÓN',1228,62);
        ctx.fillStyle='#373545';
        ctx.fillRect(52,94,1176,1);
        for (let k=0;k<2;k++) {
          const x=320+k*640;
          const grad=ctx.createRadialGradient(x,360,0,x,360,307);
          grad.addColorStop(0,'#303245');
          grad.addColorStop(1,'#10101c');
          ctx.fillStyle=grad;
          ctx.fillRect(x-320,97,640,575);
          base.group.visible=!k;
          prism.group.visible=!!k;
          renderer.render(scene,camera);
          const {calls,triangles}=renderer.info.render;
          stats.push({calls,triangles});
          ctx.drawImage(renderer.domElement,x-320,96,640,560);
          ctx.textAlign='center';
          ctx.font='bold 22px sans-serif';
          ctx.fillStyle=k?'#ffde9e':'#c3c4d2';
          ctx.fillText(k?'01  Prisma':'01L  Ligero',x,674);
        }
        return stats;
      };
    };
  });
  const result={};
  if (movie) mkdirSync(rec.dir+'/frames');
  let frame=0;
  for (const id of ids) {
    rec.step('Render '+id);
    await page.evaluate(([id,opts])=>window.study(id,opts),[id,roster[id]]);
    result[id]=await page.evaluate(()=>window.draw(-.61));
    rec.element(id, JSON.stringify(result[id]));
    console.log(id,result[id]);
    await rec.shot(id);
    for(const [label,yaw,pitch] of [['front',0,0],['left',-1.57,.1],['back',3.14,.24],['right',1.57,.1],['above',.48,1.08],['below',-.48,-.78]]) {
      await page.evaluate(([yaw,pitch])=>window.draw(yaw,pitch),[yaw,pitch]);
      await rec.shot(id+'-'+label);
    }
    if (movie) for(let i=0;i<96;i++){
      const data=await page.evaluate(i=>{
        window.draw(-.61 + i*Math.PI*2/96);
        return document.querySelector('canvas').toDataURL('image/jpeg',.965).split(',')[1];
      },i);
      writeFileSync(rec.dir+'/frames/'+String(frame++).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'));
    }
    await page.evaluate(()=>window.endStudy());
    if(errors.length) throw Error(errors.join('\n'));
  }
  await rec.finish({result:'pass',run:result});
} catch(error) {
  await rec?.finish({result:'fail',failure:error.message});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
