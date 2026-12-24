import {chromium} from 'playwright';
import {startRecording} from '../scripts/recording.mjs';
import {pathToFileURL} from 'node:url';
const url=pathToFileURL('../out/05-Visor-3D.html').href;
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const rec=await startRecording(browser,{feature:'prism-lab',slug:'offline',title:'Offline viewer',description:'Validate the self-contained studio with the network offline. Exercise camera and model controls.',navigate:false});
try{
 const p=rec.page;
 const failures=[];
 p.on('pageerror',e=>failures.push(e.message));
 p.on('request',req=>{if(/^https?:/.test(req.url()))failures.push(req.url())});
 await rec.context.setOffline(true);
 await p.goto(url);
 await p.waitForFunction(()=>window.lab,null,{timeout:10000});
 await p.locator('#still').click();rec.step('Pause');await rec.shot('initial');
 await p.locator('#act').click();rec.step('Action');
 for(const [w,h] of [[1280,720],[390,844]]){
   await p.setViewportSize({width:w,height:h});
   for(let i=0;i<3;i++){
     await p.locator('#ids button').nth(i).click();
     for(const j of [0,2,3,4,1]){
       await p.locator('#looks button').nth(j).click();
       await p.waitForFunction(([i,j])=>lab.subjects[i][j].root.visible,[i,j]);
       if(await p.evaluate(()=>lab.renderer.getContext().getError())!==0)throw Error('WebGL error');
     }
     rec.element('verified subject '+i+' at '+w);await rec.shot('subject-'+i+'-'+w);
   }
 }
 if(failures.length)throw Error(failures.join(', '));
 console.log(rec.dir);await rec.finish({result:'pass'});
}catch(e){console.error(e);await rec.finish({result:'fail',failure:e.message});process.exitCode=1}
finally{await browser.close()}
