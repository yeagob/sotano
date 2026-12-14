// The last page grows out of the reader's decision to turn it, not time spent in Unity.
import type { MessageKey } from '../i18n';

export const AFTERLIGHT_LINES = [
  { at: 0, key: 'sun.platinum.roots' },
  { at: 3.2, key: 'sun.platinum.trunk' },
  { at: 6.4, key: 'sun.platinum.branches' },
  { at: 9.6, key: 'sun.platinum.crown' },
  { at: 12.8, key: 'sun.platinum.tree' },
  { at: 16, key: 'sun.platinum.light' },
  { at: 20.8, key: 'sun.platinum.fruit' },
] as const satisfies readonly { readonly at: number; readonly key: MessageKey }[];

export const AFTERLIGHT_READY = 26;

export function afterlightFrame(secondsOnPage: number) {
  return { count: AFTERLIGHT_LINES.filter(line => line.at <= secondsOnPage).length, ready: secondsOnPage >= AFTERLIGHT_READY };
}

/** One continuous ink drawing. Each group is inked once and stays on the page. */
export function afterlightEngraving(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 360 316');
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
    'M179 227 C164 239 138 231 115 249 S90 264 64 267 M117 248 Q91 249 79 242 L59 244 M98 260 L89 273 L78 277',
    'M181 226 Q197 238 214 238 C244 238 244 264 277 261 L302 268 M233 244 Q248 249 257 241 L280 243 M252 257 L259 273 L275 278',
    'M171 229 C169 251 146 248 139 269 L122 285 L105 287 M142 263 L125 266 L113 276 M134 275 L135 286 L129 297',
    'M191 231 Q190 250 210 256 C226 261 219 281 243 289 M218 263 L235 268 L243 277 M226 280 L219 292',
    'M180 227 Q187 241 178 253 T178 285 L170 305 M177 251 L164 263 L160 285 M173 269 L191 283 L198 298 M189 246 L201 268 L202 278',
    'M161 229 Q134 226 115 230 T73 229 L49 230 M195 229 Q222 226 246 229 T290 229 L314 230',
  ]);
  layer('trunk', [
    'M144 229 C169 227 174 209 168 187 Q164 171 170 152',
    'M218 229 Q186 225 190 194 Q195 173 190 152',
    'M158 232 C192 219 166 188 178 169 M198 230 C169 210 195 194 182 158',
    'M180 215 Q183 204 179 192 M168 226 L176 218 M194 213 Q198 224 206 225',
  ]);
  layer('branches', [
    'M169 183 Q159 160 123 154 T67 129 M135 156 Q111 142 110 114 M112 131 L88 119 M90 146 L71 149',
    'M192 182 Q207 160 237 153 T294 126 M227 155 Q248 141 251 116 M246 135 L276 119 M267 145 L290 147',
    'M170 152 C164 132 137 133 129 111 L119 103 M151 131 L146 109 M133 118 L113 112',
    'M190 152 C201 131 231 135 234 109 L249 102 M214 134 L215 109 M227 124 L247 114',
    'M177 169 Q176 131 164 112 L167 96 M168 121 L153 103 M184 168 C178 136 202 118 194 95 M192 125 L205 109',
    'M166 168 L149 142 L143 137 M193 169 L209 149 L222 143 M180 145 Q175 116 182 107',
  ]);
  layer('crown', [
    'M180 79 Q169 70 157 80 Q138 74 126 86 Q112 81 96 98 Q73 95 64 111 Q39 112 39 134 Q23 145 38 156',
    'M180 79 Q198 68 212 82 Q230 76 244 92 Q257 87 272 103 Q296 99 301 119 Q329 121 325 145 Q333 153 319 159',
    'M38 156 Q46 170 67 163 Q79 179 98 167 Q114 178 131 158 M319 159 Q305 171 284 164 Q267 177 251 166 Q238 173 226 156',
    'M54 138 Q59 120 79 126 Q84 112 98 113 M100 102 Q112 92 126 99 Q135 88 146 95 M153 94 Q173 84 179 94 Q189 84 207 94',
    'M210 101 Q224 94 236 101 M256 114 Q271 106 284 119 M297 132 Q310 129 314 142 M47 149 Q53 143 59 147',
    'M73 157 Q86 154 91 159 M115 145 Q128 139 133 147 M233 143 Q223 135 217 142 M268 156 Q279 153 286 158 M151 116 Q157 111 161 115',
  ]);
  layer('sun', [
    'M180 56 A17 17 0 1 1 180.01 56 Z',
    'M180 15 V4 M168 18 L163 10 M159 27 L148 21 M155 39 H143 M159 51 L147 58 M168 60 L164 67',
    'M192 18 L197 10 M201 27 L212 21 M205 39 H217 M201 51 L213 58 M192 60 L196 67 M180 63 V68',
  ]);
  layer('fruit', [[80,138],[123,128],[155,143],[184,106],[206,144],[236,132],[284,138]].map(([x,y]) =>
    'M' + x + ' ' + y + ' q-3 -4 1 -8 m-1 8 c-9 -4 -6 11 0 11 c6 0 9 -15 0 -11 Z'));
  layer('rays', [
    'M136 57 L115 66 M149 62 L139 70 M224 57 L245 66 M211 62 L221 70',
    'M132 45 L103 48 M228 45 L257 48 M139 31 L119 27 M221 31 L241 27',
  ]);
  return svg;
}
