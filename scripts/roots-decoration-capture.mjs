// The first-person spawn and a right turn, with identical lens, position and seed.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const umbral = !process.argv.includes('--classic');
const seed = '4EAAAZGP';
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
let browser, rec;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const url = server.resolvedUrls.local[0] + '?test&seed=' + seed + (umbral ? '' : '&lighting=classic');
  rec = await startRecording(browser, {
    title: 'Roots side wall details', description: 'Views towards the side wall details in the starting hall and Sanctuary room. The camera is moved close to each wall for review.',
    issue: 502, feature: 'roots-decoration', designDoc: 'docs/design/not-built/levels/ROOM-LIGHT.md',
    slug: 'side-wall-details', seed, url, navigate: false,
  });
  const page = rec.page;
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (/Shader Error|VALIDATE_STATUS false/i.test(m.text())) errors.push(m.text()); });
  await page.goto(url, {timeout: 180000, waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => window.S?.game?.floors.has(0), null, {timeout: 180000});
  await page.evaluate(() => { window.S.game.paused = true; });
  await page.locator('#play').click();
  await page.evaluate(() => {
    const g = window.S.game;
    g.paused = true;
    for (let frame = 0; frame < 60; frame++) g.step(1 / 60);
  });
  await page.addStyleTag({content:'body > :not(canvas#game) {visibility:hidden !important}'});
  const pose = await page.evaluate(async () => {
    const { arrivalYaw } = await import('/src/game/checkpoint.ts');
    const g = window.S.game, f = g.floors.get(0), p = g.player;
    g.paused = true;
    g.hands.scene.visible = false;
    p.body.x = f.spawn[0]; p.body.z = f.spawn[2]; p.body.y = f.spawn[1];
    p.pitch = 0; p.yaw = arrivalYaw(f); p.walkPhase = 0;
    return {spawn: f.spawn, yaw: p.yaw, pitch:p.pitch, fov:g.camera.fov,
      gift: f.rooms.find(r => r.template === 'roots-gift')?.id};
  });
  const rooms = await page.evaluate(() => window.S.game.floors.get(0).rooms.filter(r => ['roots-hall', 'roots-gift'].includes(r.template)).map(r => ({template:r.template, x:r.x0, y:r.y0, z:r.z0})));
  for (const room of rooms) {
    await page.evaluate(room => {
      const p = window.S.game.player;
      p.body.x = (room.template === 'roots-gift' ? room.x + 9.5 : room.x + 5.5); p.body.y = room.y; p.body.z = room.z + 2.5;
      p.yaw = 0; p.pitch = -0.15;
      window.S.game.hands.scene.visible = false;
    }, room);
    await page.waitForFunction(() => Math.abs(window.S.game.camera.rotation.y) < 0.00001);
    await page.waitForTimeout(800);
    rec.step('Look towards the side-wall detail in ' + room.template);
    await rec.shot(room.template);
  }
  if (pose.gift === undefined || errors.length) throw new Error(JSON.stringify({pose,errors}));
  await rec.finish({ result: 'pass', run: {pose, umbral} });
  console.log(rec.dir);
} catch (error) {
  if (rec) await rec.finish({result:'fail', failure:String(error)});
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
