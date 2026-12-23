// Recorded Playwright runs for issue #1077, the three secret sittings of the Sanctuary
// (docs/design/built/presences/MEDITATION-APP.md §3a). Every run is recorded with scripts/recording.mjs
// (.claude/skills/sotano-recordings) and copied for marketing.
//
// The unlock reads the save's achievements through the keeper (`openSanctuary` asks `keeper.unlocked`). To show each
// state without playing the six meditations three times, a run replaces `keeper.unlocked` on the page with the set
// of achievements it names (five of six, all six, the hour); nothing is written to the save. The sittings run on the
// app's real clock, in real time, and are driven by clicks on the real cards.
//
// Run from the repo root (or a worktree): node scripts/secret-meditations-recordings.mjs [run ...]
// Options by environment: RECORD_ROOT (the folder that holds .local; the repository by default), CHROMIUM_EXECUTABLE.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { commitInfo, startRecording } from './recording.mjs';

const SIX = ['meditation.ground', 'meditation.dusk', 'meditation.night', 'meditation.box', 'meditation.warm', 'meditation.river'];
const HOUR = 'meditation.hour';
const SECRET = ['mula', 'sufi', 'fire'];
const root = process.env.RECORD_ROOT || undefined;
const commit = commitInfo(process.cwd());

const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const url = `${base}?test&lang=es`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

const common = { feature: 'secret-meditations', issue: 1077, designDoc: 'docs/design/built/presences/MEDITATION-APP.md', marketing: true, root, url, commit };
const results = [];

/** Waits for the game, makes `keeper.unlocked` answer from `held`, opens the Sanctuary and goes to the library. */
async function openLibrary(rec, held) {
  const page = rec.page;
  await page.waitForFunction(() => window.S?.game?.hud?.sanctuary, {}, { timeout: 120000 });
  rec.step(`the save holds: ${held.length ? held.join(', ') : 'no meditation achievement'}`);
  await page.evaluate(ids => {
    const set = new Set(ids);
    window.S.game.keeper.unlocked = id => set.has(id);
    window.S.game.openSanctuary(o => { window.__outcome = o; });
  }, held);
  await page.waitForSelector('#sanctuary.show [data-id="meditate"]');
  rec.element('sanctuary home', await page.textContent('#sanctuary h1'));
  await page.waitForTimeout(1200);
  rec.step('press Meditate');
  await page.click('#sanctuary [data-id="meditate"]');
  await page.waitForSelector('#sanctuary[data-screen="library"]');
  await page.waitForTimeout(1500);
  const cards = await page.$$eval('#sanctuary .card', bs => bs.map(b => ({ id: b.dataset.id, name: b.querySelector('b')?.textContent, extra: b.classList.contains('extra') })));
  for (const c of cards) rec.element(c.extra ? 'secret card' : 'card', c.name);
  return cards;
}

/** Writes each change of the session's words (part, breath, line) as an element, until the end screen. */
async function followSitting(rec, maxMs) {
  const page = rec.page, seen = { part: '', breath: '', line: '' }, t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const s = await page.evaluate(() => ({
      screen: document.querySelector('#sanctuary')?.dataset.screen,
      part: document.querySelector('#sanctuary .partname')?.textContent ?? '',
      breath: document.querySelector('#sanctuary .breath')?.textContent ?? '',
      line: document.querySelector('#sanctuary .line')?.textContent ?? '',
    }));
    if (s.screen === 'end') return true;
    if (s.part && s.part !== seen.part) rec.element('part', s.part);
    if (s.line && s.line !== seen.line) rec.element('guidance line', s.line);
    // a breath word that changes twice a second (the Breath of fire) is written only when its kind changes from the last written one
    if (s.breath && s.breath.replace(/ · .*/, '') !== seen.breath.replace(/ · .*/, '')) rec.element('breath', s.breath);
    Object.assign(seen, { part: s.part, line: s.line, breath: s.breath });
    await page.waitForTimeout(200);
  }
  return false;
}

const runs = {
  'locked-before-unlock': async rec => {
    const cards = await openLibrary(rec, SIX.slice(0, 5));
    await rec.shot('library-five-of-six');
    assert.equal(cards.length, 6);
    const text = await rec.page.textContent('#sanctuary');
    for (const name of ['Mula bandha', 'Círculo sufí', 'Respiración de fuego', 'Secreta']) assert.ok(!text.includes(name), `${name} is named while closed`);
    rec.step('five of the six: the library shows the six and names none of the three');
  },
  'unlock-by-six': async rec => {
    const page = rec.page;
    const cards = await openLibrary(rec, SIX);
    await rec.shot('library-triangle');
    assert.deepEqual(cards.filter(c => c.extra).map(c => c.id), SECRET.map(id => `seq:${id}`));
    rec.step('step with the arrows from Gratitude: up, left, then right along the lower row');
    // the pointer leaves the cards first: a card under a resting pointer takes the selection on every redraw (mouseover)
    await page.mouse.move(4, 700);
    await page.evaluate(() => { window.S.game.hud.sanctuary.app.selected = 'seq:dusk'; });
    for (const [key, expect] of [['ArrowUp', 'seq:mula'], ['ArrowDown', 'seq:dusk'], ['ArrowLeft', 'seq:ground'], ['ArrowLeft', 'seq:sufi'], ['ArrowRight', 'seq:ground'], ['ArrowDown', 'seq:box'], ['ArrowRight', 'seq:warm'], ['ArrowRight', 'seq:river'], ['ArrowRight', 'seq:fire']]) {
      // held for a few frames: a press that goes down and up inside one frame is not seen by the game's input
      await page.keyboard.down(key);
      await page.waitForTimeout(150);
      await page.keyboard.up(key);
      await page.waitForTimeout(600);
      const sel = await page.evaluate(() => window.S.game.hud.sanctuary.app.selected);
      rec.element('selected', sel);
      assert.equal(sel, expect, `${key}`);
    }
    await rec.shot('fire-selected');
  },
  'unlock-by-hour': async rec => {
    const cards = await openLibrary(rec, [HOUR]);
    await rec.shot('library-by-hour');
    assert.deepEqual(cards.filter(c => c.extra).map(c => c.id), SECRET.map(id => `seq:${id}`));
    rec.step('the hour alone: the three appear around the six');
  },
};
for (const [id, slug] of [['mula', 'mula-bandha-sitting'], ['sufi', 'sufi-circle-sitting'], ['fire', 'fire-breath-sitting']]) {
  runs[slug] = async rec => {
    const page = rec.page;
    await openLibrary(rec, [HOUR]);
    rec.step(`choose ${id}`);
    await page.click(`#sanctuary [data-id="seq:${id}"]`);
    await page.waitForSelector('#sanctuary[data-screen="session"]');
    const plan = await page.evaluate(() => { const a = window.S.game.hud.sanctuary.app; return { seconds: a.plan.totalMs / 1000, bounds: a.plan.bounds, tiles: a.tiles }; });
    rec.step(`a sitting of ${plan.seconds} s, parts at ${plan.bounds.join(', ')} ms; bar: ${plan.tiles.join(', ')}`);
    assert.ok(!plan.tiles.includes('extend'), 'no Add time');
    await page.waitForTimeout(2500);
    await rec.shot('first-part');
    // headless software rendering can draw under four frames a second, and the app clock counts at most 250 ms a frame
    const ended = await followSitting(rec, plan.seconds * 3000 + 30000);
    assert.ok(ended, 'the sitting reached its end');
    rec.element('end screen', await page.textContent('#sanctuary h2'));
    await page.waitForTimeout(6000);
    await rec.shot('ending');
    rec.step('press Receive');
    await page.click('#sanctuary [data-id="receive"]');
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => window.__outcome), 'complete');
    return { run: plan };
  };
}

const titles = {
  'locked-before-unlock': ['Secret sittings stay hidden with five of six', 'The save holds five of the six meditation achievements and not the hour. Passes when the library shows the six alone and names none of the three secret sittings.'],
  'unlock-by-six': ['The six meditation achievements open the secret sittings', 'The save holds all six meditation achievements. Passes when Mula bandha sits above the six and the Sufi circle and the Breath of fire at the sides, and the arrows reach each of them.'],
  'unlock-by-hour': ['The hour of meditation opens the secret sittings', 'The save holds only the hour of meditation. Passes when the three secret cards appear around the six.'],
  'mula-bandha-sitting': ['A whole Mula bandha sitting', 'Chooses Mula bandha and sits it through in real time: arrive, breathe in, hold 20 to 30 s with the pelvic floor lifted, let go. Passes when it reaches the end, with no Add time, and Receive gives the better reward.'],
  'sufi-circle-sitting': ['A whole Sufi circle sitting', 'Chooses the Sufi circle and sits it through in real time: 20 s one way, 20 s the other, forward on the in-breath and back on the out-breath. Passes when it reaches the end and Receive gives the better reward.'],
  'fire-breath-sitting': ['A whole Breath of fire sitting', 'Chooses the Breath of fire and sits it through in real time: arrive, 20 to 30 s of quick breaths in and out, rest. Passes when it reaches the end and Receive gives the better reward.'],
};

const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(runs);
try {
  for (const slug of wanted) {
    const [title, description] = titles[slug];
    const rec = await startRecording(browser, { ...common, slug, title, description });
    const errors = [];
    rec.page.on('pageerror', e => errors.push(String(e)));
    let meta;
    try {
      const out = await runs[slug](rec);
      assert.deepEqual(errors, [], 'page errors');
      meta = await rec.finish({ result: 'pass', run: out?.run ?? null });
    } catch (e) {
      meta = await rec.finish({ result: 'fail', failure: e instanceof Error ? e.message : String(e) });
    } finally {
      await rec.finish({ result: 'fail', failure: 'unfinished' });
    }
    results.push({ slug, dir: rec.dir, result: meta.result, failure: meta.failure });
    console.log(`${meta.result}\t${rec.dir}${meta.failure ? `\t${meta.failure}` : ''}`);
  }
} finally {
  await browser.close();
  await server.close();
}
if (results.some(r => r.result !== 'pass')) process.exitCode = 1;
