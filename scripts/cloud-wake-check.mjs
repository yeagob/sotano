import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { chromium, devices } from 'playwright';
import { startRecording } from './recording.mjs';

const base = process.env.ROOTS_URL ?? 'http://127.0.0.1:5174/';
const file = process.argv[2] ?? 'tests/fixtures/old-runs/g64-deep.rootsave';
const raw = readFileSync(file);
const start = raw.indexOf(Buffer.from([0x1f, 0x8b]));
const { run } = JSON.parse(gunzipSync(raw.subarray(start)).toString('utf8'));
const generation = Number(process.env.GEN ?? 0);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

const views = [
  { slug: 'desktop-es', lang: 'es', context: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 } },
  { slug: 'phone-en', lang: 'en', context: { ...devices['iPhone 13 landscape'], defaultBrowserType: undefined } },
];

for (const { slug, lang, context } of views) {
  if (process.env.VIEW && process.env.VIEW !== slug) continue;
  const rec = await startRecording(browser, {
    feature: 'cloud-wake', slug, title: `An older run wakes in the current world (${slug})`,
    description: 'Puts a recorded run of an older generation in the run store, presses Continue, reads the card, goes down, reloads and continues. A pass means the same run stands in the new world.',
    issue: 1283, seed: String(run.snapshot.inputs.seed), context,
  });
  const { page } = rec;
  const url = `${base}?test&lang=${lang}`;
  if (generation) await rec.context.route(/\/src\/core\/seed\.ts/, async route => {
    const answer = await route.fetch(), body = await answer.text();
    const raised = body.replace(/const GEN_VERSION = [^;\n]+/, `const GEN_VERSION = ${generation}`);
    assert.notEqual(raised, body);
    await route.fulfill({ response: answer, body: raised });
  });
  let atTree = false;
  const awake = () => page.waitForFunction(tree => (tree ? S.game.realm === 'dungeon' && S.game.player.body.y > 160 : S.game.realm === 'sky') && !S.game.gate.busy, atTree, { timeout: 180000 });
  const clean = () => page.addStyleTag({ content: '#test-fps,#testbench-tab{display:none!important}' });
  const ready = () => page.waitForFunction(() => globalThis.S?.game?.floors.has(0), null, { timeout: 180000 });
  const shot = async name => { await clean(); return rec.shot(name.slice(3)); };
  const press = id => page.locator(id).click({ timeout: 90000 });
  const state = () => page.evaluate(() => {
    const g = S.game, b = g.player.body;
    return { id: g.runId, realm: g.realm, at: [b.x, b.y, b.z], hp: g.player.hp, items: g.inventory.items.map(i => i.def.id), card: g.hud.bannerOpen, depth: g.depth, ground: b.onGround };
  });
  const visitHome = async () => {
    await page.evaluate(async () => {
      const { PARTS } = await import('/src/content/parts.ts');
      const g = S.game, home = g.homes().find(h => h.id === 'mender');
      g.player.hand = [PARTS.find(p => p.kind === 'heart')];
      g.teleport(home.at.x + 0.5, home.at.y, home.at.z + 0.5);
    });
    await page.waitForFunction(() => {
      const g = S.game, e = g.homeResidents.living.find(q => q.def === 'mender'), b = g.player.body;
      if (!e) return false;
      if (g.pendingPresenceOffer?.home) return true;
      g.player.yaw = Math.atan2(b.x - e.body.x, b.z - e.body.z);
      if (g.hud.bannerOpen) { globalThis.greeted = true; g.hud.confirmBanner(); }
      else if (Math.hypot(e.body.x - b.x, e.body.z - b.z) > 2.2) { b.vx = -Math.sin(g.player.yaw) * 3; b.vz = -Math.cos(g.player.yaw) * 3; }
      return false;
    }, null, { timeout: 180000, polling: 300 });
    await shot('07-home-offer');
    await page.evaluate(() => document.querySelector('[data-act="presence-offer-accept"]').click());
    await page.waitForFunction(() => S.game.homeMeetings.done.has('mender') && S.game.hud.bannerOpen, null, { timeout: 60000 });
    await page.waitForTimeout(6000);
    await shot('08-home-story');
    await page.waitForFunction(() => { S.game.hud.confirmBanner(); return !S.game.hud.bannerOpen; }, null, { timeout: 60000, polling: 300 });
    assert.equal(await page.evaluate(() => S.game.homes().length), 10);
  };
  const walkToHeart = () => page.evaluate(() => {
    const g = S.game;
    const mouth = [[2, 0], [-2, 0], [0, 2], [0, -2]].find(([x, z]) => !g.solid(g.tree.cx + x, g.tree.base - 1, g.tree.cz + z));
    let nearest = Infinity, moved = g.time, side = 1, aside = 0;
    globalThis.push = setInterval(() => {
      const b = g.player.body, dx = g.tree.cx + mouth[0] + 0.5 - b.x, dz = g.tree.cz + mouth[1] + 0.5 - b.z, far = Math.hypot(dx, dz), now = g.time;
      if (far < nearest - 0.3) { nearest = far; moved = now; }
      else if (now - moved > 1) { side = -side; aside = now + 1; moved = now + 1; nearest = far + 6; }
      g.player.yaw = Math.atan2(-dx, -dz);
      if (far < 0.4) return;
      const turn = now < aside ? side : 0;
      b.vx = (dx - dz * turn * 2) / far * 5;
      b.vz = (dz + dx * turn * 2) / far * 5;
    }, 16);
  });
  const meetings = () => page.evaluate(() => S.game.homeMeetings.snapshot());
  const stored = () => page.evaluate(async () => {
    const { IndexedDbRunStore } = await import('/src/save/run-store.ts');
    const { unpackRun } = await import('/src/save/run-autosave.ts');
    await S.game.runSave.flush();
    const kept = await new IndexedDbRunStore().read(), s = await unpackRun(kept.bytes);
    return { gen: kept.header.genVersion, wake: s?.wake ?? null };
  });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  let error;
  try {
    await page.goto(url);
    await ready();
    await page.evaluate(async snapshot => {
      const { IndexedDbRunStore } = await import('/src/save/run-store.ts');
      const { gzip } = await import('/src/save/file.ts');
      await new IndexedDbRunStore().write({ header: snapshot.header, bytes: await gzip(new TextEncoder().encode(JSON.stringify(snapshot))) });
    }, run.snapshot);
    await page.reload();
    await ready();
    await page.locator('#continue-run').waitFor({ state: 'visible', timeout: 60000 });
    await page.waitForTimeout(1500);
    await shot('01-menu');
    await press('#continue-run');
    atTree = await page.evaluate(async () => (await import('/src/world/tree-wake.ts')).wakesAtTree(S.game.rng.genVersion));
    await awake();
    await page.waitForFunction(() => S.game.hud.bannerOpen, null, { timeout: 180000 });
    await page.waitForTimeout(1500);
    await shot('02-card');
    const woke = await state();
    assert.equal(woke.id, run.snapshot.header.runId);
    assert.deepEqual(await stored(), { gen: await page.evaluate(() => S.game.rng.genVersion), wake: 'card' });
    await page.evaluate(() => S.game.hud.confirmBanner());
    await page.waitForTimeout(1500);
    await shot('03-awake');
    assert.equal((await stored()).wake, 'quiet');
    console.log(slug, 'woke', woke);

    await page.reload();
    await ready();
    await press('#continue-run');
    await awake();
    await page.waitForTimeout(800);
    assert.equal((await state()).card, false);
    if (!atTree) await page.evaluate(() => { S.game.player.yaw += Math.PI; });
    if (atTree) await walkToHeart();
    else if (context.hasTouch) await page.evaluate(() => { const g = S.game; globalThis.push = setInterval(() => { const b = g.player.body; if (g.realm === 'sky') { b.vx = -Math.sin(g.player.yaw) * 6; b.vz = -Math.cos(g.player.yaw) * 6; } }, 16); });
    else await page.keyboard.down('KeyW');
    await page.waitForFunction(tree => (tree ? S.game.player.body.y < 166 : S.game.realm === 'dungeon' && !S.game.gate.busy), atTree, { timeout: 240000 });
    if (!atTree && !context.hasTouch) await page.keyboard.up('KeyW');
    await page.evaluate(() => { clearInterval(globalThis.push); });
    await shot('04-falling');
    await page.waitForFunction(() => S.game.player.body.onGround, null, { timeout: 240000 });
    await page.waitForTimeout(1500);
    await shot('05-below');
    const down = await state();
    console.log(slug, 'down', down, await stored());
    assert.ok(down.hp > 0);
    await visitHome();
    const met = await meetings();
    console.log(slug, 'home', met);
    assert.deepEqual(met.done, ['mender']);
    await page.evaluate(() => S.game.runSave.request());
    const homeSaved = () => page.evaluate(async () => {
      if (S.game.hud.bannerOpen) S.game.hud.confirmBanner();
      const { IndexedDbRunStore } = await import('/src/save/run-store.ts');
      const { unpackRun } = await import('/src/save/run-autosave.ts');
      const kept = await new IndexedDbRunStore().read(), s = await unpackRun(kept.bytes);
      return s?.wake === undefined && s?.extra.homeMeetings?.done.includes('mender') === true;
    });
    const until = Date.now() + 240000;
    while (!await homeSaved()) {
      assert.ok(Date.now() < until, 'the visit to the Mender was never saved');
      await page.waitForTimeout(1000);
    }
    const saved = await state();
    await page.reload();
    await ready();
    await press('#continue-run');
    await page.waitForFunction(id => S.game.runId === id && !S.game.transitioning, run.snapshot.header.runId, { timeout: 180000 });
    await page.waitForTimeout(1500);
    await shot('06-continued');
    const back = await state();
    console.log(slug, 'continued', back);
    assert.equal(back.realm, 'dungeon');
    assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /The world (below )?has changed|El mundo (de abajo )?ha cambiado/i);
    assert.equal(await page.evaluate(() => S.game.pendingPresenceOffer), null);
    assert.deepEqual(back.items, saved.items);
    assert.deepEqual(await meetings(), met);
    assert.deepEqual(errors, []);
  } catch (e) { error = e; console.error(slug, e); await shot('99-failed').catch(() => undefined); }
  await rec.finish(error ? { result: 'fail', failure: String(error) } : { result: 'pass' });
  if (error) process.exitCode = 1;
}
await browser.close();
