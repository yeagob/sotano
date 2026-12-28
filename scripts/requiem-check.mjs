import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { startRecording } from './recording.mjs';

const base = process.env.ROOTS_REQUIEM_URL || 'http://localhost:5199/';
const which = process.argv[2] ?? 'climb';
const tap = () => {
  const starts = window.__starts = [], original = AudioNode.prototype.connect, tees = new WeakMap();
  const tee = ctx => { if (!tees.has(ctx)) tees.set(ctx, ctx.createMediaStreamDestination()); return tees.get(ctx); };
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioDestinationNode) { original.call(this, tee(this.context)); window.__ctx = this.context; window.__tee = tee(this.context); }
    return original.call(this, to, ...rest);
  };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (window.__ctx && this.captureStream && !this.__teed && !this.src.includes('journeys')) {
      this.__teed = true;
      this.addEventListener('playing', () => { const s = this.captureStream(); if (s.getAudioTracks().length) window.__ctx.createMediaStreamSource(s).connect(window.__tee); }, { once: true });
    }
    return play.call(this);
  };
  const begin = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (at = 0, offset = 0, ...rest) {
    if (this.buffer?.duration > 13 && this.buffer.duration < 21) starts.push({ at, dead: !!window.S?.game?.player.dead, z: window.S?.game?.player.body.z, offset, seconds: this.buffer.duration, now: this.context.currentTime });
    return begin.call(this, at, offset, ...rest);
  };
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const url = base + (which === 'cave' ? '?test=ego&seed=F6AAAAAB' : '?test&sky&seed=F6AAAAAB');
const rec = await startRecording(browser, {
  feature: 'requiem-cade', slug: which, issue: 1288, title: `Requiem CADE: ${which}`,
  description: 'Real song blocks in the real game. Passes when consecutive blocks start on the exact end of the previous one.',
  url, navigate: false, seed: 'F6AAAAAB', designDoc: 'docs/design/built/feel/music/README.md', viewport: { width: 640, height: 360 },
});
const { page } = rec;
const wait = s => page.waitForTimeout(s * 1000);
try {
  await page.addInitScript(tap);
  await page.goto(url);
  await page.waitForFunction(() => window.S?.game && document.querySelector('#play'), null, { timeout: 200000 });
  await page.locator('#play').click({ timeout: 60000 });
  await page.evaluate(() => { S.game.simulateUnlocked = true; S.god(true); });
  await page.waitForFunction(() => window.__ctx?.state === 'running' && window.__tee, null, { timeout: 60000 });
  const record = () => page.evaluate(() => {
    const r = window.__rec = new MediaRecorder(new MediaStream([...document.querySelector('#game').captureStream(24).getVideoTracks(), ...window.__tee.stream.getAudioTracks()]), { mimeType: 'video/webm;codecs=vp8,opus', audioBitsPerSecond: 160000, videoBitsPerSecond: 2500000 }), parts = [];
    r.ondataavailable = e => parts.push(e.data);
    window.__done = new Promise(ok => { r.onstop = () => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(new Blob(parts)); }; });
    r.start(1000);
  });
  const starts = () => page.evaluate(() => window.__starts);
  if (which === 'cave') {
    await page.waitForFunction(() => window.__starts.length > 0, null, { timeout: 60000 });
    await record();
    rec.step('cave entered, song started');
    await wait(8);
    await page.evaluate(() => { S.game.simulateUnlocked = false; S.game.input.release(); });
    await wait(1);
    const held = await page.evaluate(() => [__ctx.state, __ctx.currentTime]);
    await wait(2);
    const still = await page.evaluate(() => __ctx.currentTime);
    rec.step(`paused: context ${held[0]}, moved ${(still - held[1]).toFixed(3)} s`);
    assert.equal(held[0], 'suspended');
    assert.ok(still - held[1] < 0.01);
    await page.evaluate(() => { S.game.simulateUnlocked = true; });
    await wait(Number(process.env.ROOTS_CAVE_SECONDS ?? 255));
    const s = await starts();
    s.slice(1).forEach((b, i) => assert.ok(b.at - s[i].at > 9.99));
    rec.step(`${s.length} blocks started without a restart`);
    assert.ok(s.length >= 2);
    await page.evaluate(() => { S.god(false); S.game.player.dead = true; });
    await wait(3);
    assert.equal(await page.evaluate(() => window.__starts.length), s.length);
    rec.step('dead: no new block');
  } else {
    await page.waitForFunction(() => S.game.sky, null, { timeout: 60000 });
    await wait(2);
    await page.evaluate(() => S.game.sky.restoreCloudWins(S.game.sky.frontier.order));
    await wait(1);
    const stand = i => page.evaluate(k => {
      const t = S.game.sky.plans.totality, p = t.platforms[t.checkpoints[k]];
      S.game.teleport ? S.game.teleport(p.x + 0.5, p.y + 0.05, p.z + 0.5) : S.tp(p.x + 0.5, p.y + 0.05, p.z + 0.5);
    }, i);
    await record();
    const t0 = Date.now(), until = s => wait(Math.max(0, s - (Date.now() - t0) / 1000));
    for (const [at, k, note] of [[1, 0, 'first checkpoint'], [11, 1, 'in time'], [24, 2, 'in time'], [37, 3, 'in time'], [62, 4, 'late']]) {
      await until(at); await stand(k); rec.step(`checkpoint ${k + 1}: ${note}`);
    }
    await until(74);
  }
  const s = await starts();
  console.log(JSON.stringify(s.map((b, i) => ({ at: +b.at.toFixed(4), gap: i ? +(b.at - s[i - 1].at).toFixed(5) : null, offset: b.offset, seconds: +b.seconds.toFixed(4) })), null, 0));
  const audio = await page.evaluate(() => { window.__rec.stop(); return window.__done; });
  const meta = await rec.finish({ result: 'pass' });
  writeFileSync(join(meta.dir ?? rec.dir, 'game-with-sound.webm'), Buffer.from(audio, 'base64'));
  console.log(meta.dir ?? rec.dir);
} catch (e) {
  console.error(JSON.stringify(await page.evaluate(() => window.__starts).catch(() => null)));
  await rec.shot('failure').catch(() => {});
  await rec.finish({ result: 'fail', failure: String(e) });
  console.error(e);
  process.exitCode = 1;
} finally { await browser.close(); }
