// Normal browser entry. Use ROOTS_GEO_BASE_URL for the original develop build to compare old runtime bytes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const url=process.env.ROOTS_GEO_URL || 'http://127.0.0.1:4193/';
const base=process.env.ROOTS_GEO_BASE_URL;
const seed='F6AAAAAB';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
const hash=x=>createHash('sha256').update(x).digest('hex');
try {
  async function check(host,version,verifyUI=false) {
    const page=await browser.newPage({viewport:{width:1280,height:720},locale:'en'});
    page.on('pageerror',e=>errors.push(String(e)));
    try {
      await page.goto(host+'?test&seed='+seed+'&v='+version);
      await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:180000});
      if(verifyUI) {
        await page.locator('#testbench-tab').click();
        const west=version===53;
        assert.match(await page.locator('[data-test-zone="port"]').textContent(),west?/west|oeste/:/east|este/);
        assert.match(await page.locator('[data-test-zone="mountains"]').textContent(),west?/east|este/:/west|oeste/);
        await page.locator('[data-test-zone="port"]').click();
        assert.equal(await page.evaluate(()=>{const g=window.S.game;return g.player.body.x<g.dw.terrain.cx;}),west);
        await page.locator('[data-test-zone="mountains"]').click();
        assert.equal(await page.evaluate(()=>{const g=window.S.game;return g.player.body.x>g.dw.terrain.cx;}),west);
      }
      return await page.evaluate(async ({version,seed})=>{
        const {MAT}=await import('/src/content/materials.ts');
        const {encodeRunSnapshot}=await import('/src/save/run-snapshot.ts');
        const g=window.S.game;
        g.paused=true;
        g.newRun(seed,undefined,{keepSaved:true,genVersion:version});
        g.paused=true; g.runId='geo53-qa'; g.playStart=g.time=0;
        const t=g.dw.terrain, b=t.biomes, y=t.surfaceY, vx=b.village.x,vz=b.village.z;
        const port=b.outerLandmarks?.port,r=port?.reward;
        const coords=[...b.peaks.map(k=>[k.x,k.z]),[vx,vz],[t.cx,t.cz+1600],[t.cx,t.cz-1600]];
        if(r)coords.push([r.x,r.z],[r.x,r.z+6]);
        for(const [x,z] of coords) {
          const gnd=t.height(x,z);
          if(!Number.isFinite(gnd))throw Error('invalid height');
        }
        const samples=coords.map(([x,z])=>[x,z,t.biomeAt(x,z),t.height(x,z),[...Array(24)].map((_,i)=>[t.block(x,y-12+i,z),t.elemAt(x,y-12+i,z)])]);
        // Deterministic edits in a far region and an ordinary interior, checked by the real run codec later.
        g.world.set(vx+2,y+5,vz+2,MAT.brick);
        g.world.set(12,y-8,20,MAT.moss);
        g.teleport(vx+.5,y+3,vz+.5); g.player.body.onGround=true;
        g.hud.confirmBanner();
        const s=g.snapshot(50000);
        if(!s)throw Error('Snapshot refused: '+JSON.stringify(g.calmView()));
        const restore=g.resume(s);
        if(!restore.ok)throw Error('Resume refused: '+JSON.stringify(restore));
        if(g.world.get(vx+2,y+5,vz+2)!==MAT.brick||g.world.get(12,y-8,20)!==MAT.moss)throw Error('An edit was lost on resume');
        return { version:g.rng.genVersion, samples, snapshot:encodeRunSnapshot(s), axis:t.cx,
          village:b.village,temple:b.temple, plan:port?{entrance:port.entrance,reward:port.reward}:null };
      },{version,seed});
    } finally {await page.close();}
  }
  for(const version of [50,51,52,53]) {
    const actual=await check(url,version,version>=52);
    assert.equal(actual.version,version);
    assert.equal(actual.village.x<actual.axis,version===53);
    assert.equal(actual.temple.x>actual.axis,version===53);
    if(base&&version!==53) {
      const expected=await check(base,version);
      assert.deepEqual(actual.samples,expected.samples);
      // Exact encoder output after fixed time, seed, run ID and voxel edits: no layout rewriting.
      assert.equal(hash(actual.snapshot),hash(expected.snapshot));
    }
    console.log(JSON.stringify({version,axis:actual.axis,village:actual.village,temple:actual.temple,
      savedHash:hash(actual.snapshot),baseline:!!base&&version!==53}));
  }
  assert.equal(errors.length,0,errors.join('; '));
}finally{await browser.close();}
