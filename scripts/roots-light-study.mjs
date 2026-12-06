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
    title: 'Roots arrival and the Sanctuary door', description: 'Two views from the actual spawn, at its arrival yaw and exactly 90 degrees to its right. Interface and hands hidden for the lighting study.',
    issue: 502, feature: 'roots-light-study', designDoc: 'docs/design/not-built/levels/ROOM-LIGHT.md',
    slug: umbral ? 'umbral' : 'baseline', seed, url, navigate: false,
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
  // [label, turn right (radians), steps forward along the new heading, pitch]
  const views = [['arrival',0,0,0], ['treasure-right',Math.PI/2,0,0]];
  if (process.argv.includes('--more')) views.push(
    ['left', -Math.PI/2, 0, 0], ['back', Math.PI, 0, 0],
    ['treasure-in', Math.PI/2, 3, -0.25], ['corner-left', Math.PI/2 - 0.6, 1.5, -0.2], ['corner-right', Math.PI/2 + 0.6, 1.5, -0.2],
    ['cubes-low', Math.PI/2 - 0.25, 1, -0.45]);
  // the Sanctuary's doorway, walking up to it and standing in it: the jambs and lintel without the old arch glow
  if (process.argv.includes('--door')) views.push(
    ['door-near', Math.PI/2, 4, 0.05], ['door-in', Math.PI/2, 6, 0.1], ['door-look-up', Math.PI/2, 5.5, 0.6]);
  for (const [label, turn, ahead, pitch] of views) {
    await page.evaluate(([yaw, ahead, pitch, spawn]) => {
      const p = window.S.game.player;
      p.yaw = yaw; p.pitch = pitch;
      p.body.x = spawn[0] - Math.sin(yaw) * ahead; p.body.z = spawn[2] - Math.cos(yaw) * ahead; p.body.y = spawn[1];
      window.S.game.hands.scene.visible = false;
    }, [pose.yaw-turn, ahead, pitch, pose.spawn]);
    await page.waitForFunction(yaw => Math.abs(window.S.game.camera.rotation.y-yaw)<0.00001, pose.yaw-turn);
    await page.waitForTimeout(650);
    rec.step(label);
    await rec.shot(label);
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
