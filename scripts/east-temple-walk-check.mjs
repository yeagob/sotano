// Walk an east temple route with the player's actual movement/jump physics, then collect its authored practice.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const root=process.env.ROOTS_GEO_URL || 'http://127.0.0.1:4193/';
try {
  await page.goto(root+'?seed=F6AAAAAB&v=53&test');
  await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:180000});
  await page.locator('#play').click({timeout:30000});
  const approach=Number(process.env.ROOTS_EAST_APPROACH_DISTANCE || '80');
  const result=await page.evaluate(approach=>{
    const g=window.S.game,t=g.dw.terrain, plan=t.biomes.outerLandmarks.mountain;
    const r=plan.reward,s=plan.structure, floor=t.surfaceY, p=g.player,b=p.body;
    if(plan.entrance.x<=t.cx || plan.entrance.x>=t.biomes.temple.x)throw Error('wrong heading');
    const solid=(x,y,z)=>g.world.solid(x,y,z);
    const clear=(x,y,z)=>solid(x,y-1,z)&&!solid(x,y,z)&&!solid(x,y+1,z)&&g.world.elemAt(x,y,z)===0;
    const startX=s.x0-approach,startZ=plan.entrance.z,startY=floor+t.height(startX,startZ)+1;
    if(!clear(startX,startY,startZ))throw Error('bad foothill entry');
    const nodes=[{x:startX,y:startY,z:startZ,prev:-1}], seen=new Set([startX+','+startY+','+startZ]);
    let target=-1;
    for(let i=0;i<nodes.length && i<12000;i++){
      const n=nodes[i];
      if(Math.hypot(n.x-r.x,n.z-r.z)<=1 && Math.abs(n.y-floor-r.d)<1.25){target=i;break;}
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])for(const dy of [0,1,-1]){
        const x=n.x+dx,y=n.y+dy,z=n.z+dz,k=x+','+y+','+z;
        if(x<startX-1||x>s.x1||z<s.z0||z>s.z1||y<Math.min(floor+20,startY-3)||y>floor+s.d1||seen.has(k)||!clear(x,y,z))continue;
        if(dy===1&&solid(n.x,n.y+2,n.z))continue;
        if(dy===-1&&solid(x,n.y+1,z))continue;
        seen.add(k);nodes.push({x,y,z,prev:i});
      }
    }
    if(target<0)throw Error('no terrain route from the east foothill to the actual pedestal');
    const way=[];
    for(let i=target;i>=0;i=nodes[i].prev) way.push(nodes[i]);
    way.reverse();
    const q=g.pickups.list.find(q=>q.outerRewardId===r.id&&!q.taken);
    if(!q)throw Error('real practice not registered');
    g.paused=true;g.teleport(startX+.5,startY+.01,startZ+.5);p.yaw=0;p.pitch=0;g.input.engaged=true;
    const mv=g.input.touchMove, original=g.input.hit.bind(g.input);
    let jump=false,jumps=0;
    g.input.hit=a=>a==='jump'?jump:original(a);
    const steer=v=>Math.max(-1,Math.min(1,v*3.1));
    let passed=0;
    try{
      for(const pos of way.slice(1)){
        let guard=0;
        while(guard++<235 && !q.taken){
          const dx=pos.x+.5-b.x,dz=pos.z+.5-b.z,dy=pos.y-b.y;
          if(Math.hypot(dx,dz)<=.14 && Math.abs(dy)<.28 && (b.onGround||Math.abs(b.vy)<.1)){passed++;break;}
          jump=dy>.4&&b.onGround;
          if(jump)jumps++;
          mv.x=steer(dx);mv.y=-steer(dz);
          g.step(1/120);
        }
        if(q.taken)break;
        if(guard>=235)throw Error('blocked real movement on leg '+JSON.stringify({pos,at:[b.x,b.y,b.z],passed,way:way.length}));
      }
    }finally{g.input.hit=original;mv.x=mv.y=0;}
    return {start:[startX,startY,startZ],entered:passed>12,steps:passed,total:way.length,jumps,
      collected:q.taken&&g.inventory.has(r.item),award:!!g.saveRecord.achievements['landmark.mountain'],gen:g.rng.genVersion};
  },approach);
  assert.equal(result.gen,53);assert.equal(result.entered,true);assert.equal(result.collected,true);assert.equal(result.award,true);
  console.log(JSON.stringify(result));
}finally{await browser.close();}
