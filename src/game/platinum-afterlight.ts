// The player's last light becomes shelter for someone else. Artwork is vector ink on Unity's existing light.
import type { MessageKey } from '../i18n';

export const AFTERLIGHT_LINES = [
  { at: 0, key: 'sun.platinum.wall' },
  { at: 3.2, key: 'sun.platinum.visitor' },
  { at: 6.8, key: 'sun.platinum.tree' },
] as const satisfies readonly { readonly at: number; readonly key: MessageKey }[];

export function afterlightFrame(secondsOnPage: number) {
  return { count: AFTERLIGHT_LINES.filter(line => line.at <= secondsOnPage).length, ready: secondsOnPage >= 11 };
}

/** A triptych revealed on the line marks: the doorway underground, a traveller, the canopy that shelters them. */
export function afterlightEngraving(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 280 140');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('afterlight-engraving');
  const layer = (beat: string, paths: readonly string[]) => {
    const group = document.createElementNS(ns, 'g');
    group.setAttribute('class', 'afterlight-' + beat);
    for (const d of paths) {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', d);
      p.setAttribute('pathLength', '1');
      group.append(p);
    }
    svg.append(group);
  };
  layer('roots', [
    'M10 96 Q32 93 55 96 T101 96 M144 96 Q166 92 187 95 T228 95 Q249 93 270 96',
    'M135 87 Q132 98 116 102 L104 114 L84 117 M115 104 L100 105 L94 111 M126 99 L127 112 L118 128',
    'M141 88 Q146 101 162 106 L170 116 L187 122 M158 105 L158 116 L166 130 M170 116 L184 114',
    'M112 130 H120 V118 H127 V130 H135 M91 131 H105 M142 131 H148',
    'M76 108 L84 105 L87 113 L78 116 Z M77 111 L85 108',
  ]);
  layer('visitor', [
    'M196 82 L201 80 L203 85 L198 87 Z M199 87 L198 91 L194 95 M198 91 L202 95 M199 88 L204 89',
    'M186 96 H209',
  ]);
  layer('crown', [
    'M102 97 Q131 94 132 83 L130 63 Q121 52 98 49 L82 41 M157 96 Q141 94 141 85 L142 66 Q154 50 176 50 L190 42',
    'M132 83 L135 57 L131 39 L127 33 M140 72 L141 49 L154 36 M129 61 L117 52 L113 40 M146 61 L166 59 L176 54',
    'M57 44 Q59 36 68 35 Q70 25 86 26 Q94 15 109 20 Q120 7 134 14 Q149 6 160 17 Q178 14 185 23 Q203 22 207 31 Q222 31 228 42',
    'M54 46 Q69 55 83 49 Q95 61 108 54 M168 54 Q179 58 193 50 Q213 56 229 43 M75 40 Q82 36 89 39 M177 34 Q188 30 196 35',
    'M111 32 Q118 26 125 28 M149 27 Q156 23 162 26',
  ]);
  return svg;
}
