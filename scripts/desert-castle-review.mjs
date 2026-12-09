// Isolated visual review of #661. Before the common landscape registry lands this
// mounts just this factory on the real terrain; never mistakes the fixture for a released biome.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), seed = process.argv[2] || 'TMMG-Q8HF';
const mazeSeed = Number(process.argv[3] ?? 3);
const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
let browser, rec, fail;
try {
  await server.listen();
  browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const url = server.resolvedUrls.local[0] + '?test&seed=' + seed;
  rec = await startRecording(browser, { feature: 'desert-castle', slug: 'castle-terrain', issue: 661,
    description: 'Real game renderer. Three diamond terraces, elevated sealed curtain, high windows, four spires, dune-level sealed entrance and an upper gallery. Checks real terrain voxels. Not an interactive chest UI test.',
    title: 'The diamond castle', url, seed, viewport: { width: 1280, height: 720 } });
  const p = rec.page;
  await p.waitForFunction(() => window.S?.game?.dw?.terrain && window.S.game.worm, null, {timeout: 120000});
  const markers = await p.evaluate(async (mazeSeed) => {
    const {createDesertCastle} = await import('/src/world/desert-castle.ts');
    const g = window.S.game, t = g.dw.terrain, plan = createDesertCastle(mazeSeed,t.cx,t.cz);
    const fixture = !t.biomes.structures.some(s => s.key === 'desert-castle');
    if (fixture) t.biomes.structures.push(plan.structure);
    g.hud.closeScreen?.(g); g.input.engaged = true;
    return { fixture, x: plan.entrance.x, z: plan.entrance.z, y: t.surfaceY + plan.entrance.d, landing: {...plan.landing,y:t.surfaceY+plan.landing.d} };
  }, mazeSeed);
  rec.step(markers.fixture ? 'Installed isolated castle factory before streaming this column; no chest registration injected.' : 'Verified common generation registered the castle.');
  await p.click('#testbench-tab');
  await p.locator('#testbench button',{hasText:/God mode|Modo dios/}).first().click();
  await p.locator('#testbench button',{hasText:/^(Desert|Desierto)$/}).first().click();
  await p.click('#testbench header button');
  await p.addStyleTag({content:'body > *:not(#game){visibility:hidden!important} #corner,#corner *,#minimap{display:none!important}'});
  const pose = async (x,y,z, yaw,pitch) => p.evaluate(([x,y,z,yaw,pitch]) => {
    const g = window.S.game;
    g.hud.closeScreen?.(g); g.input.engaged = true; g.player.spawnAt(x,y,z);
    window.reviewPose = [x,y,z,yaw,pitch];
    if (!window.reviewLoop) {
      window.reviewLoop = true;
      const frame = () => {
        requestAnimationFrame(frame);
        const [x,y,z,yaw,pitch] = window.reviewPose;
        g.player.body.x = x; g.player.body.y = y; g.player.body.z = z;
        g.player.body.vx = g.player.body.vy = g.player.body.vz = 0;
        g.player.yaw = yaw; g.player.pitch = pitch;
        g.hands.scene.visible = false;
      }; frame();
    }
  }, [x,y,z,yaw,pitch]);
  const {x,y,z} = markers;
  await pose(x-22,y+4,z-43,Math.atan2(-22,-59),Math.atan2(19,59));
  await p.waitForTimeout(8000);
  await rec.shot('gate-and-towers');
  await pose(x-39,y+40,z-43,Math.atan2(-39,-58),Math.atan2(-17,68));
  await p.waitForTimeout(6000); await rec.shot('roofs-and-keep');
  await pose(x-16,y+1,z-27,Math.atan2(-16,-32),0.34);
  await p.waitForTimeout(3000); await rec.shot('gatehouse');
  await pose(markers.landing.x+.5,markers.landing.y,markers.landing.z+.5,-Math.PI+0.33,0.025);
  await p.waitForTimeout(2500); await rec.shot('gallery');
  rec.step('Verified the low portcullis is solid tier-4 diamond in the streamed world.');
  const checked = await p.evaluate(async ({x,y,z}) => {
    const {MAT} = await import('/src/content/materials.ts');
    return window.S.game.world.get(x,y,z+1) === MAT.diamond;
  }, markers);
  if (!checked) throw new Error('Diamond missing from collision world');
  const acquired = await p.evaluate(async ({x,y,z}) => {
    const {MAT} = await import('/src/content/materials.ts');
    const {carriedFrom,carriedPlain} = await import('/src/game/run-carried.ts');
    const g = window.S.game, tx = x, tz = z+1;
    for (let i=0;i<320;i++) g.damageBlock(tx,y,tz,3.5,'intent','player');
    const d = g.debris;
    for(let i=0;i<d.max;i++) if(d.isAlive(i) && d.material[i] === MAT.diamond) {
      // Reposition in touch range; skip the cosmetic pickup delay, not the pickup handler.
      g.player.spawnAt(d.pos[3*i],d.pos[3*i+1],d.pos[3*i+2]); d.cooldown[i]=0; g.touchDebris();
      return g.player.hand.some(c=>c===MAT.diamond && carriedFrom(carriedPlain(c))===MAT.diamond);
    }
    return false;
  },markers);
  if (!acquired) throw new Error('Normal mining did not yield a carryable diamond');
  rec.step('320 normal intention hits mined one wall block; walking into the resulting cube moved diamond into the hand and through the hand save round trip.');
  console.log(rec.dir, markers);
} catch(e) { fail = String(e); throw e; }
finally { if(rec) await rec.finish({result: fail ? 'fail' : 'pass', failure: fail}); await browser?.close(); await server.close(); }
