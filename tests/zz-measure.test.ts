import { it } from 'vitest';
import { appendFileSync } from 'node:fs';
import { watchFight, type Walker } from './helpers/sky-view';
it('measures', () => {
  const only = process.env.F ? process.env.F.split(',').map(Number) : [1, 2, 3, 4, 5];
  for (const f of only) for (const w of ['still', 'turning', 'running'] as Walker[]) {
    const rs = [3, 11, 29].map(s => watchFight(f, w, 90, s));
    const st = rs.flatMap(r => r.starts);
    const by: Record<string, [number, number]> = {};
    for (const s of st) { const k = by[s.id] ??= [0, 0]; k[1]++; if (s.inView) k[0]++; }
    appendFileSync(process.env.OUT!, `${f} ${w} view=${(100 * st.filter(s => s.inView).length / st.length).toFixed(0)}% cone=${(100 * st.filter(s => s.angle <= 35 * Math.PI / 180).length / st.length).toFixed(0)}% clear=${(100 * st.filter(s => s.clear).length / st.length).toFixed(0)}% n=${st.length} perMin=${(st.length / 4.5).toFixed(1)} dist=${(st.reduce((a, s) => a + s.distance, 0) / st.length).toFixed(1)} minGap=${Math.min(...rs.map(r => r.minGap)).toFixed(1)} maxStep=${Math.max(...rs.map(r => r.maxStep)).toFixed(1)} jerk=${Math.max(...rs.map(r => r.maxTurn)).toFixed(1)} inside=${rs.map(r => r.inside)} out=${rs.map(r => r.outside)} ${Object.entries(by).map(([k, v]) => `${k}:${v[0]}/${v[1]}`).join(' ')}\n`);
  }
}, 600000);
