// Start Journey's worktree dev server. Actual browser input and Game/Player physics.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:540}});
const url=(process.env.ROOTS_JOURNEY_URL||'http://127.0.0.1:4224/')+'?test&seed='+(process.env.ROOTS_JOURNEY_SEED||'F6AAAAAB')+'&v=53';
try {
  await page.goto(url);
  await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:150000});
  await page.locator('#play').click({timeout:30000});
  await page.waitForFunction(()=>!window.S.game.hud.overlay.getClientRects().length,null,{timeout:30000});
  const setup=await page.evaluate(async ()=>{
    const {MAT,AIR}=await import('/src/content/materials.ts');
    const {BIOME}=await import('/src/world/biomes.ts');
    const {wormDesertCentre}=await import('/src/world/worm-desert.ts');
    const g=S.game,p=g.player,t=g.dw.terrain,w=g.world,[cx,cz]=wormDesertCentre(t.cx,t.cz);
    g.paused=true;g.frame=()=>{};g.input.engaged=true;
    const floor=(x,z)=>{const y=t.surfaceY+t.height(x,z);return t.voidAt(x,z)&&t.biomeAt(x,z)===BIOME.desert&&t.base(x,y,z)===MAT.sand?y:-1000;};
    const dir=[[1,0],[0,1],[-1,0],[0,-1]];
    const tail=[], afterimage=g.dashAfterimage.bind(g);
    g.dashAfterimage=(x,y,z,h,quiet)=>{
      if(h===0.20)tail.push({at:g.time,quiet:!!quiet});
      return afterimage(x,y,z,h,quiet);
    };
    let flat,crest,fallback;
    for(let dz=-145;dz<=145&&(!flat||!crest);dz++)for(let dx=-130;dx<=130&&(!flat||!crest);dx++)for(const [vx,vz] of dir){
      const x=Math.floor(cx)+dx,z=Math.floor(cz)+dz,y=floor(x,z);if(y<0)continue;
      const at=k=>floor(x+vx*k,z+vz*k);
      if(!flat&&[-1,...Array.from({length:18},(_,i)=>i)].every(k=>at(k)===y))flat={x,y,z,vx,vz};
      if(at(-2)!==y||at(-1)!==y||at(1)!==y+1)continue;
      if(!crest){
        let lee=2;while(lee<=5&&at(lee)===y+1)lee++;
        if(lee<=6&&[lee,lee+1,lee+2,lee+3].every(k=>at(k)===y))crest={x,y,z,vx,vz,lee,native:true};
      }
      if(!fallback&&[2,3,4,5].every(k=>Math.abs(at(k)-y)<=1))fallback={x,y,z,vx,vz,lee:2,native:false};
    }
    crest??=fallback;
    if(!flat||!crest)throw Error('Missing fixture '+JSON.stringify({flat,crest}));
    const step=(n=1)=>{for(let i=0;i<n;i++){g.input.poll(1/120);g.step(1/120);}};
    const place=({x,y,z,vx,vz})=>{g.teleport(x+.5,y+1,z+.5);p.yaw=Math.atan2(-vz,vx);p.pitch=0;};
    const runFlat=()=>{
      const first=tail.length;
      place(flat);step(1);
      const b=p.body,a={x:b.x,z:b.z};step(108);
      return {distance:Math.hypot(b.x-a.x,b.z-a.z),pace:Math.hypot(b.vx,b.vz),didGlide:p.sandGliding,y:b.y,tail:tail.slice(first)};
    };
    const prepareCrest=(block=false,gap=false)=>{
      const {x,y,z,vx,vz,lee,native}=crest;
      if(!native)for(let k=2;k<6;k++)for(let yy=y+1;yy<=y+3;yy++)if(w.get(x+vx*k,yy,z+vz*k)===MAT.sand)w.set(x+vx*k,yy,z+vz*k,AIR);
      if(block)w.set(x+vx*lee,y+4,z+vz*lee,MAT.diamond);
      if(gap)for(let k=lee;k<=lee+2;k++)for(let yy=y-4;yy<=y+2;yy++)w.set(x+vx*k,yy,z+vz*k,AIR);
      place({...crest,x:x-vx,z:z-vz});step(1);
    };
    const runCrest=()=>{
      const b=p.body;let stepped=false,launches=0,rise=0,landed=false,priorVy=0,markedX=0;
      for(let i=0;i<205;i++){
        step();
        if(b.onGround&&b.y>=crest.y+1.99)stepped=true;
        if(b.vy>3&&priorVy<=0){launches++;markedX=i;}
        if(launches&&!landed)rise=Math.max(rise,b.y-(crest.y+2));
        if(launches&&i>markedX+10&&b.onGround)landed=true;
        priorVy=b.vy;
      }
      return {stepped,launches,rise,landed,grounded:b.onGround,physicalV:b.vy};
    };
    window.JourneyMotion={g,p,t,w,step,flat,crest,runFlat,prepareCrest,runCrest,place,MAT,AIR,cx,cz};
    return {flat,crest};
  });
  await page.keyboard.down('d');
  const normal=await page.evaluate(()=>JourneyMotion.runFlat());
  await page.keyboard.up('d');
  const got=await page.evaluate(()=>{
    const {g,step,p}=JourneyMotion;
    const q=g.pickups.list.find(p=>p.outerRewardId==='desert:journey'&&!p.taken);
    if(!q||g.keeper.unlocked('landmark.desert.journey'))throw Error('Unexpected non-authored or already acquired reward');
    g.teleport(q.x,q.y,q.z);step(25);
    if(g.hud.bannerOpen)g.hud.confirmBanner();
    return {item:g.inventory.has('journey'),achievement:g.keeper.unlocked('landmark.desert.journey'),taken:q.taken};
  });
  assert.deepEqual(got,{item:true,achievement:true,taken:true});
  await page.keyboard.down('d');
  const glide=await page.evaluate(()=>JourneyMotion.runFlat());
  assert.equal(normal.didGlide,false);assert.equal(glide.didGlide,true);
  assert.ok(Math.abs(glide.distance/normal.distance-2)<0.035);
  assert.equal(normal.tail.length,0);
  assert.ok(glide.tail.length>5&&glide.tail.every((e,i)=>!e.quiet&&(!i||e.at-glide.tail[i-1].at>=0.075-1e-6)));
  await page.emulateMedia({reducedMotion:'reduce'});
  const quiet=await page.evaluate(()=>JourneyMotion.runFlat());
  assert.ok(quiet.tail.length>1&&quiet.tail.length<glide.tail.length&&quiet.tail.every((e,i)=>e.quiet&&(!i||e.at-quiet.tail[i-1].at>=0.18-1e-6)));
  assert.ok(Math.abs(quiet.distance-glide.distance)<0.01);
  await page.emulateMedia({reducedMotion:'no-preference'});
  const ground=await page.evaluate(()=>{const q=JourneyMotion;q.place(q.flat);q.step(1);return q.p.body.y;});
  await page.keyboard.down('Space');
  const jump=await page.evaluate(()=>{const q=JourneyMotion;q.step(34);return q.p.body.y;})-ground;
  await page.keyboard.up('Space');
  assert.ok(jump>1.15&&jump<1.27,'ordinary jump got weaker/stronger with Journey');
  const crest=await page.evaluate(()=>{JourneyMotion.prepareCrest();return JourneyMotion.runCrest();});
  assert.equal(crest.stepped,true);assert.equal(crest.launches,1);assert.equal(crest.landed,true);assert.ok(crest.rise>0.15&&crest.rise<0.39,JSON.stringify(crest));
  const roof=await page.evaluate(()=>{JourneyMotion.prepareCrest(true);return JourneyMotion.runCrest();});
  assert.equal(roof.launches,0);
  const gap=await page.evaluate(()=>{
    const {w,crest,AIR,prepareCrest,runCrest}=JourneyMotion;
    w.set(crest.x+crest.vx*crest.lee,crest.y+4,crest.z+crest.vz*crest.lee,AIR);
    prepareCrest(false,true);return runCrest();
  });
  assert.equal(gap.launches,0);
  const stone=await page.evaluate(()=>{
    const {w,flat,MAT,runFlat}=JourneyMotion;
    for(let i=-1;i<17;i++)w.set(flat.x+flat.vx*i,flat.y,flat.z+flat.vz*i,MAT.stone);
    return runFlat();
  });
  assert.equal(stone.didGlide,false);assert.equal(stone.tail.length,0);assert.ok(Math.abs(stone.distance-normal.distance)<0.04);
  console.log(JSON.stringify({setup,normal,glide,quiet,got,jump,crest,roof,gap,stone}));
  const ride=await page.evaluate(()=>{
    const {g,p,t,cx,cz,step}=JourneyMotion,w=g.worm;
    g.teleport(cx+5.5,t.surfaceY+t.height(cx+5,cz)+1,cz+.5);step(2);
    // Fixture: accelerate the timer and pre-tame. The actual worm still emerges and supports a normal player.
    w.walked=w.waitNeeded;
    for(let i=0;i<1150&&w.state!=='cruise';i++)w.update(1/120,p.body,true);
    if(w.state!=='cruise')throw Error('Missing live worm fixture');
    for(let i=0;i<240&&w.segments[0].top<w.host.ground(w.head.x,w.head.z)+1.5;i++)w.update(1/120,p.body,true);
    const head=w.segments[0];p.spawnAt(head.x,head.top,head.z);w.support(p.body,false);w.tamed=true;
    if(!w.seated)throw Error('Cannot mount the actual plate '+JSON.stringify(head));
    let frames=0,glide=false;
    for(let i=0;i<16;i++){
      step();
      if(!w.seated)break;
      frames++;glide||=p.sandGliding;
    }
    return {frames,glide};
  });
  assert.ok(ride.frames>8&&!ride.glide,JSON.stringify(ride));
  await page.keyboard.up('d');
  console.log(JSON.stringify({ride}));
}finally{await browser.close();}
