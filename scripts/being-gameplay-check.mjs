// Run after npm run build. A fresh Play session, natural spawns and the player's own camera.
// CHROMIUM_PATH may point to a local Chromium. No scene replacement or manual rendering.
import { chromium } from 'playwright';
import { preview } from 'vite';
import { startRecording } from './recording.mjs';

const seed = '4EAAAZGP';
const server = await preview({ preview: { host: '127.0.0.1', port: 4319 } });
const url = server.resolvedUrls.local[0] + '?seed=' + seed + '&lang=es';
let browser, rec;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-angle=swiftshader', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader'] });
  rec = await startRecording(browser, { url, seed, navigate: false, issue: 1281, feature: 'being-light',
    slug: 'compiled-check', title: 'New Game, compiled 01L shader',
    description: 'Ambient Mossling, positive intention, desktop graphics and the live gameplay clock.',
    designDoc: 'docs/art/LIGHTING.md', viewport: { width: 1024, height: 640 } });
  const page = rec.page, errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (/shader error|VALIDATE_STATUS false|\[frame\] failed/i.test(m.text())) errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => window.S?.game?.floors.has(0), null, { timeout: 120000 });
  await page.locator('#play').first().click({ timeout: 60000 });
  if (await page.locator('#play-new').first().isVisible()) await page.locator('#play-new').first().click();
  rec.step('Play / New game');
  await page.waitForFunction(() => S.game.input.playing && S.game.time > .3, null, { timeout: 60000 });
  await page.evaluate(() => {
    const g = S.game;
    const target = g.enemies.list.find(e => e.room === g.room && e.def === 'mossling');
    if (!target || g.sandbox || target.scale !== 1) throw Error('Expected an ambient Mossling in the starting room');
    // Aim through the player, so the normal bob, hand, HUD and eye-dependent lights all remain active.
    window.trackMossling = () => {
      const a = g.player.eye, b = target.body;
      g.player.yaw = Math.atan2(a.x - b.x, a.z - b.z);
      g.player.pitch = Math.atan2(b.y + b.h * .55 - a.y, Math.hypot(b.x - a.x, b.z - a.z));
      requestAnimationFrame(window.trackMossling);
    };
    window.trackMossling();
    window.mossling = target;
  });
  await page.mouse.down();
  await page.waitForFunction(() => window.mossling.scale > 1, null, { timeout: 75000 });
  await page.mouse.up();
  rec.step('Fire positive intention at an ambient Mossling');
  await page.waitForFunction(() => window.mossling.flash <= 0 && S.game.objectScan >= 16, null, { timeout: 45000 });
  const result = await page.evaluate(() => {
    const g = S.game, target = window.mossling, view = g.enemies.viewOf(target.id);
    return { active: g.input.playing && g.worldRuns(true) && !g.paused, room: g.room, seed: S.seed(),
      key: view.mats[0].customProgramCacheKey(), scale: target.scale, facets: view.facetFinish.value,
      lights: g.dynamicLights.slots.col.filter((v, i) => i % 4 === 3 && v > 0).length,
      brightness: g.brightnessNow, exposure: g.renderer.toneMappingExposure,
      enabled: g.roomLight.enabled, objects: g.roomLight.objects };
  });
  if (!result.active || !result.enabled || !result.objects || !result.facets || !result.lights ||
      !result.key.includes('facets-2/room-light-object-1/dynamic-lights-1')) throw Error(JSON.stringify(result));
  await page.screenshot({ path: rec.dir + '/live.png' });
  if (errors.length) throw Error(errors.join('\n'));
  rec.element('mossling', JSON.stringify(result));
  await rec.finish({ result: 'pass' });
  console.log(rec.dir, result);
} catch (error) {
  await rec?.finish({ result: 'fail', failure: String(error) });
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
