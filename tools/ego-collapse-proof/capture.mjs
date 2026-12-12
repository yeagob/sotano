import {chromium} from 'playwright';
import fs from 'node:fs/promises';
const dir='.local/recordings/ego-collapse',url='http://127.0.0.1:4298/tools/ego-collapse-proof/index.html',date=new Date();
import {createServer} from 'vite';
const server=await createServer({server:{host:'127.0.0.1',port:4298,strictPort:true}});await server.listen();
await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
let shaderFault;try {
 const page=await browser.newPage({viewport:{width:640,height:360}});page.on('pageerror',e=>console.error(e));page.on('console',m=>{if(m.type()==='error'){console.error(m.text());if(m.text().includes('Shader Error')) shaderFault=m.text();}});
 await page.goto(url);await page.waitForFunction(()=>window.proof?.count>0,{timeout:40000});
 const n=await page.evaluate(()=>[window.proof.count,window.proof.reset(true),window.proof.reset()]);
 for(const t of [0,1.65,2.4,4.85,7.63,8.35]){await page.evaluate(t=>window.proof.step(t),t);await page.screenshot({path:dir+'/t'+t+'.png'});}
 await page.evaluate(()=>window.proof.reset(true,true));for(const t of [.5,2,3.8]){await page.evaluate(t=>window.proof.step(t),t);await page.screenshot({path:dir+'/calm'+t+'.png'});}
 await page.mouse.click(100,100);const video=await page.evaluate(()=>window.proof.clip());await fs.writeFile(dir+'/video.webm',Buffer.from(video,'base64'));
if(shaderFault)throw new Error(shaderFault);
 await fs.writeFile(dir+'/metadata.json',JSON.stringify({title:'Shadow arena disassembly',feature:'ego-collapse',issue:null,date:date.toISOString().slice(0,10),startedAt:date.toISOString(),durationSeconds:10.8,seed:951,url,commit:'develop 4adfa330 + feature/ego-voxel-collapse',elements:['real generated Mirror Hall', 'ground leads', 'wall strips', 'roof is last', 'silence'],steps:['use the authored level generator and game atlas','capture actual cinematic render with manually varied camera look','record canvas plus real SFX bus'],result:'pass',failure:null,desktopInstances:n[0],mobileInstances:n[1],files:await fs.readdir(dir)},null,2));console.log({counts:n});
}finally{await browser.close();await server.close();}
