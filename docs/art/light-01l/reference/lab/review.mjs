import fs from 'node:fs';
export async function run({p,rec}){
 const host=new URL(p.url()).origin;
 await p.setViewportSize({width:1280,height:1040});
 const images=['room0','room1','room4'].map(x=>'data:image/png;base64,'+fs.readFileSync('../shots/'+x+'.png').toString('base64'));
 for(const f of ['color','grey','protan','deutan','tritan']){
   await p.goto(host+'/?gallery=enemies&id=distraction&angle=35&filter='+f,{waitUntil:'domcontentloaded'});
   await p.waitForSelector('figure canvas');
   rec.element('gallery '+f);
   await p.evaluate(async arr=>{
     const root=document.querySelector('h2').parentNode;
     const board=document.createElement('section');board.id='review';
     board.style.cssText='display:grid;width:1100px;background:#111119;gap:6px;position:relative;';
     root.prepend(board);
     for(const url of arr){
       const img=new Image();img.src=url;await img.decode();
       const c=document.createElement('canvas');c.width=1100;c.height=272;
       c.getContext('2d').drawImage(img,90,206,1100,272,0,0,1100,272);
       board.append(c);
     }
   },images);
   await p.locator('#review').screenshot({path:'../shots/check-'+f+'.png'});
 }
 await p.goto(host+'/lab/');await p.waitForFunction(()=>window.lab);
 await p.locator('#still').click();
 for(let i=0;i<3;i++){
   await p.locator('#ids button').nth(i).click();
   for(let j=0;j<5;j++){
     await p.locator('#looks button').nth(j).click();
     await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
     const ok=await p.evaluate(([i,j])=>lab.subjects[i][j].root.visible,[i,j]);
     if(!ok)throw Error('Viewer did not select '+i+'/'+j);
   }
 }
 await p.locator('#act').click();await p.mouse.move(640,350);await p.mouse.down();await p.mouse.move(760,340);await p.mouse.up();
 await rec.shot('controls');rec.element('viewer controls');
}
