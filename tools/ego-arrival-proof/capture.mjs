import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';
const dir='.local/recordings/ego-arrival',url='http://127.0.0.1:4299/tools/ego-arrival-proof/index.html',date=new Date();
const server=await createServer({server:{host:'127.0.0.1',port:4299,strictPort:true}});await server.listen();
await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,
 args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try {
 const page=await browser.newPage({viewport:{width:704,height:396}});
 let errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(url);await page.waitForFunction(()=>window.proof?.ready);
 for(const t of [0,.9,1.58,2.4,3.2,4.35,5.25,5.8,6.45]){
   await page.evaluate(t=>window.proof.step(t),t);await page.screenshot({path:dir+'/t'+t+'.png'});
 }
 await page.evaluate(()=>window.proof.reset(true));
 for(const t of [.5,1.6,2.8,3.75]){
   await page.evaluate(t=>window.proof.step(t),t);await page.screenshot({path:dir+'/calm'+t+'.png'});
 }
 await page.mouse.click(100,100);
 const video=await page.evaluate(()=>window.proof.clip());await fs.writeFile(dir+'/video.webm',Buffer.from(video,'base64'));
 const evidence=await page.evaluate(()=>window.proof.result());
 if(errors.length)throw Error(errors.join('\n'));
 if(evidence.events.join('/')!=='reveal/ground')throw Error('Missing reveal or valid ground');
 const commit=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim();
 await fs.writeFile(dir+'/metadata.json',JSON.stringify({title:'From travelling folds to the cave entrance',feature:'ego-arrival',issue:null,date:date.toISOString().slice(0,10),startedAt:date.toISOString().slice(11,19),durationSeconds:7.5,seed:951,url,commit,elements:[{t:.9,name:'woven void'},{t:2.4,name:'real cave surface gathering'},{t:5.8,name:'arrival at the landing pad'}],steps:[{t:0,what:'build native cave chunks, mount celestial-projection-free void, maintain free camera'},{t:6.15,what:'motion returns, authoritative entrance and original terrain materials retained'}],result:'pass',failure:null,...evidence,files:await fs.readdir(dir)},null,2));
}finally{await browser.close();await server.close();}
