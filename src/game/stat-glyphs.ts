// Seven-by-seven, hand-pixelled silhouettes; each hex pair is one seven-bit row.
// Render in inherited ink rather than an emoji font: the silhouette survives grayscale.
import { fmtStat, statLabel, type StatName } from '../core/stats';
import { fmtNum, t } from '../i18n';
import type { StatModSpec } from '../items/types';

export const STAT_PIXELS = {
  damage: '03070e1c385020',      // diagonal blade and guard
  fireRate: '00124900002449',    // staggered volleys
  shotSpeed: '0004027f020400',   // fast dart
  range: '1c224141090503',       // descending arrow on a parabolic arc
  gravity: '0808082a1c087f',     // down to ground
  size: '631c2222221c63',        // expanding circumference
  luck: '14363608363614', // four leaves
  mining: '3c0e0b19102060',     // pick
  moveSpeed: '0e0e18181f3f1e',   // forward-leaning boot
  jump: '081c2a0808083e',        // launch
  airJumps: '081c2a00081c2a',   // stacked upward chevrons
  wallSlide: '41095129110901',   // down a wall
  wallJumps: '41050911294501',   // away from wall
  ledgeGrab: '00070c141c1010',   // hooked ledge
  grapple: '0e110101020408',     // a hook on its line (provisional, #1076)
  reach: '000e14143c407f',       // hand extended
  carry: '1c227f4141417f',       // carrier
  kick: '181830307c0600',        // extended leg
  throw: '03040018203840',       // toss trajectory
  crush: '7f08081c2a0077',       // broken base
  headbutt: '3e082a1c3e2222',    // head against ceiling
  maxHearts: '0036777f3e1c08',   // heart
  invuln: '7f41495d221408',      // shield with a central cross
  bombRadius: '08224149412208',   // blast ring
  bombDamage: '040e1c367f3e1c',   // lit bomb
  breath: '08081c2a6b6b22',      // lungs
  missile: '03070f1e3c2850',     // finned rocket
  dash: '00482412482400',        // forward streaks
  run: '060c1c2a081422',         // running figure
  crouch: '00000c0c1e247e',      // crouching figure
  lavaWalk: '0c0c181e002a55',    // sole over fire
  twinCast: '00222200141400',    // two strands
  triad: '00080800222200',       // triangle of strands
  spiral: '3e41415d451d00',      // inward curl
  recipes: '00367f49494936',     // open book
  walkSlow: '14140014363e00',    // footprints
  magnet: '0022222222361c',      // horseshoe
  flightDamage: '01070e1e3c7010', // diving wing
  freezeSphere: '082a1c7f1c2a08',// snowflake
  airShield: '3e414d51450a04',   // shield, wind trail
  prescience: '001c2249221c00',  // eye
  sandTravel: '00030e3855007f',  // dune with wake
} satisfies Record<StatName, string>;

const escape = (s: string) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const shapes = new Map<StatName, string>();

export function statGlyph(stat: StatName): string {
  let path = shapes.get(stat);
  if (!path) {
    path = '';
    for (let y = 0; y < 7; y++) {
      const row = parseInt(STAT_PIXELS[stat].slice(2*y, 2*y+2), 16);
      for (let x = 0; x < 7; x++) if (row & (64 >> x)) path += `M${x} ${y}h1v1h-1z`;
    }
    shapes.set(stat, path);
  }
  const name = escape(statLabel(stat));
  return `<svg class="stat-glyph" data-stat="${stat}" role="img" aria-label="${name}" viewBox="-1 -1 9 9" width="20" height="20" fill="currentColor" shape-rendering="crispEdges" style="vertical-align:middle"><title>${name}</title><path d="${path}"/></svg>`;
}

/** Stats that are switches (0 or 1): a delta in units would read as nonsense, so only the values show. */
const SWITCHES = new Set<StatName>(['ledgeGrab', 'grapple', 'missile', 'dash', 'run', 'crouch', 'twinCast', 'triad', 'spiral', 'recipes', 'walkSlow', 'flightDamage', 'freezeSphere', 'airShield', 'prescience', 'sandTravel']);
export const statDiffers = (a: number, b: number) => Math.abs(a - b) > 1e-9;

/** Stats that count in whole units: their change is read from the whole values, as `fmtStat` shows them. */
const WHOLE = new Set<StatName>(['airJumps', 'wallJumps', 'carry', 'maxHearts']);

/** The signed change from one effective value to another: empty for a switch, ±0 for no change. `unit` adds the stat's unit. */
export function statDelta(stat: StatName, from: number, to: number, unit = true): string {
  const value = WHOLE.has(stat) ? Math.floor(to) - Math.floor(from) : to - from;
  if (SWITCHES.has(stat)) return '';
  if (!statDiffers(value, 0)) return '±0';
  return unit ? formattedMod({ stat, layer: 'add', value }) : (value > 0 ? '+' : '') + fmtNum(value);
}

/** The inventory is the visible legend; compact notices use statModsHtml instead. With a practice selected (#950) a stat
 *  it changes shows its previous state (one copy fewer), the current one and, when another copy can be held, the next. */
export function statLegendRow(stat: StatName, value: number, previous?: number, next?: number): string {
  const changed = (previous !== undefined && statDiffers(previous, value)) || (next !== undefined && statDiffers(next, value));
  const delta = (from: number, to: number) => { const d = statDelta(stat, from, to); return d ? ` <small>(${escape(d)})</small>` : ''; };
  const now = escape(fmtStat(stat, value));
  const values = !changed ? now
    : (previous === undefined ? '' : `<span class="stat-before">${escape(fmtStat(stat, previous))} → </span>`) +
      `<b class="stat-now">${now}</b>${previous === undefined ? '' : delta(previous, value)}` +
      (next === undefined ? '' : `<span class="stat-next"> → ${escape(fmtStat(stat, next))}${delta(value, next)}</span>`);
  return `<div class="stat-entry${changed ? ' stat-changed' : ''}"><dt><span class="stat-legend-icon" aria-hidden="true">${statGlyph(stat)}</span><span class="stat-label">${escape(statLabel(stat))}</span></dt><dd>${values}</dd></div>`;
}

export function formattedMod(m: StatModSpec): string {
  const n = fmtNum(m.value);
  if (m.layer === 'mul') return t('unit.times', { n });
  if (m.layer === 'final') return `= ${n}`;
  const amount = (m.value > 0 ? '+' : '') + n;
  if (['breath','invuln','lavaWalk'].includes(m.stat)) return t('unit.seconds', { n: amount });
  if (m.stat === 'fireRate') return t('unit.perSecond', { n: amount });
  if (['reach','carry','bombRadius','magnet'].includes(m.stat)) return t('unit.blocks', { n: amount, count: Math.abs(m.value) });
  return amount;
}

export const statModsHtml = (mods: readonly StatModSpec[], labels = false): string =>
  mods.map(m => `<span class="stat-chip" title="${escape(statLabel(m.stat))}">${statGlyph(m.stat)} ${labels ? `${escape(statLabel(m.stat))} ` : ''}${escape(formattedMod(m))}</span>`).join(' ');
