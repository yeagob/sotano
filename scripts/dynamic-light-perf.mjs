// Frame cost of the dynamic lights (docs/art/DECISIONS.md §15.1). The same room and seed, the same volleys of intentions,
// timed with the practice light and the intention light off and on, alternating (off, on, off, on) so drift cancels,
// on the baseline materials and with ?lighting=umbral. Also times the CPU work of one frame: the candidate collection,
// the selection and the uniform arrays with 200 candidate sources.
//
//   node scripts/dynamic-light-perf.mjs            (FRAMES=180 by default; FRAMES=60 for a quick look)
//
// Software rendering (swiftshader) is CPU-bound: read the relative difference, not the absolute milliseconds. The run is
// recorded (sotano-recordings), so its video includes the recorder's own cost, the same for every segment.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const seed = '4EAAAZGP';
// Short segments that alternate (off, on, off, on, ...): the machine's load drifts over seconds, so a long block of one
// state would measure the drift. The summary takes the median of the segments, which a load spike does not move.
const FRAMES = Number(process.env.FRAMES ?? 40);
const ROUNDS = Number(process.env.ROUNDS ?? 8);
const WARM = 8;
const SEGMENTS = Array.from({ length: ROUNDS * 2 }, (_, i) => (i % 2 ? 'on' : 'off'));

// hmr off: other sessions edit this folder while a measurement runs, and a hot reload would end the page mid-run.
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const report = { frames: FRAMES, runs: {} };
try {
  for (const umbral of [false, true]) {
    const url = server.resolvedUrls.local[0] + '?test&seed=' + seed + (umbral ? '&lighting=umbral' : '');
    const rec = await startRecording(browser, {
      title: 'Dynamic lights: frame cost with the light switches off and on',
      description: `The same room and volleys of intentions, ${FRAMES} frames per segment, the practice and intention lights off then on, alternating. ` +
        'Passes when the shaders compile and the frame times are recorded.',
      issue: 502, feature: 'dynamic-lights', designDoc: 'docs/art/DECISIONS.md',
      slug: umbral ? 'perf-umbral' : 'perf-baseline', seed, url, navigate: false,
    });
    const page = rec.page;
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (/Shader Error|VALIDATE_STATUS false|Program Info Log/i.test(m.text())) errors.push(m.text()); });
    let failure = null;
    try {
      await page.goto(url, { timeout: 180000, waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.S?.game?.floors.has(0), null, { timeout: 180000 });
      await page.locator('#play').click();
      await page.evaluate(() => {
        const g = window.S.game;
        const at = g.floors.get(0).spawn;
        g.player.body.x = at[0]; g.player.body.z = at[2]; g.player.body.y = at[1];
      });
      const runs = {};
      for (const segment of SEGMENTS) {
        rec.step(`segment ${segment}`);
        await page.evaluate(want => {
          const g = window.S.game;
          if (g.lightPractice !== want) g.act('light-practice');
          if (g.lightIntention !== want) g.act('light-intention');
        }, segment === 'on');
        const sample = await page.evaluate(async ({ frames, warm }) => {
          const g = window.S.game;
          const V = g.camera.position.constructor;
          const { intentFromStats } = await import('/src/combat/intents.ts');
          const { BASE_STATS } = await import('/src/core/stats.ts');
          const spec = intentFromStats(BASE_STATS, 'positive');
          const dir = new V(), from = new V(), none = new V();
          let lit = 0, fired = 0;
          const times = [];
          let last = -1, frame = 0;
          await new Promise(done => {
            const tick = now => {
              frame++;
              if (frame % 2 === 0) {
                g.camera.getWorldDirection(dir);
                from.copy(g.camera.position).addScaledVector(dir, 1.2);
                g.intents.fire(spec, from, dir, none);
                fired++;
              }
              const col = g.dynamicLights.slots.col;
              for (let k = 0; k < 8; k++) if (col[k * 4 + 3] > 0) lit++;
              if (last >= 0 && frame > warm) times.push(now - last);
              last = now;
              if (frame < frames + warm) requestAnimationFrame(tick); else done();
            };
            requestAnimationFrame(tick);
          });
          const sorted = [...times].sort((a, b) => a - b);
          const mean = times.reduce((a, b) => a + b, 0) / times.length;
          return {
            frames: times.length, mean, median: sorted[Math.floor(0.5 * (sorted.length - 1))], p95: sorted[Math.floor(0.95 * (sorted.length - 1))],
            fired, litPerFrame: lit / (frames + warm), inFlight: g.intents.count,
          };
        }, { frames: FRAMES, warm: WARM });
        runs[segment] ??= [];
        runs[segment].push(sample);
        if (runs[segment].length === 1) await rec.shot('lights-' + segment);
        console.log(umbral ? 'umbral' : 'baseline', segment, JSON.stringify(sample));
      }
      const median = values => { const v = [...values].sort((a, b) => a - b); return v[Math.floor((v.length - 1) / 2)] + (v.length % 2 ? 0 : (v[v.length / 2] - v[v.length / 2 - 1]) / 2); };
      const segMedians = key => runs[key].map(s => s.median);
      const segMeans = key => runs[key].map(s => s.mean);
      const offMed = median(segMedians('off')), onMed = median(segMedians('on'));
      const summary = {
        segments: runs.off.length + runs.on.length,
        offMedianMs: offMed, onMedianMs: onMed, medianDeltaPercent: 100 * (onMed - offMed) / offMed,
        offMeanMs: median(segMeans('off')), onMeanMs: median(segMeans('on')),
        meanDeltaPercent: 100 * (median(segMeans('on')) - median(segMeans('off'))) / median(segMeans('off')),
      };
      report.runs[umbral ? 'umbral' : 'baseline'] = { segments: runs, summary };
      const cpu = await page.evaluate(async () => {
        const g = window.S.game;
        const t0 = performance.now();
        for (let i = 0; i < 300; i++) g.updateDynamicLights();
        const perFrame = (performance.now() - t0) / 300;
        const m = await import('/src/render/dynamic-lights.ts');
        const c = new m.LightCandidates(), slots = m.createLightSlots();
        let s = 1;
        const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
        const t1 = performance.now();
        for (let i = 0; i < 2000; i++) {
          c.clear();
          for (let k = 0; k < 200; k++) c.add(rnd() * 40, rnd() * 6, rnd() * 40, 3.5, 0xF2C14E, 0.2 + rnd() * 0.7);
          m.selectLights(c, 20, 1.5, 20, slots);
        }
        return { updateDynamicLightsMs: perFrame, select200Ms: (performance.now() - t1) / 2000 };
      });
      report.runs[umbral ? 'umbral' : 'baseline'].cpu = cpu;
      console.log(umbral ? 'umbral' : 'baseline', 'cpu', JSON.stringify(cpu));
    } catch (error) {
      failure = String(error);
    }
    if (errors.length) failure = (failure ? failure + '; ' : '') + errors.slice(0, 3).join(' | ');
    await rec.finish({
      result: failure ? 'fail' : 'pass', failure,
      run: { ...report.runs[umbral ? 'umbral' : 'baseline'], umbral, frames: FRAMES },
    });
    console.log(rec.dir);
  }
} finally {
  await browser?.close();
  await server.close();
}
console.log(JSON.stringify(report, null, 2));
