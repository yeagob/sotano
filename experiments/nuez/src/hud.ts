const WORDS = {
  es: { in: 'inhala', out: 'exhala', hold: 'mantén', free: 'suelta', calm: 'calma', go: 'toca', subs: 'Subtítulos', planet: 'El planeta', zen: 'Deslizarse', tree: 'El árbol' },
  en: { in: 'inhale', out: 'exhale', hold: 'hold', free: 'let go', calm: 'calm', go: 'tap', subs: 'Subtitles', planet: 'The planet', zen: 'Glide', tree: 'The tree' },
} as const;
type Word = keyof typeof WORDS.es;
const $ = <T extends Element>(q: string) => document.querySelector<T>(q)!;

export class Hud {
  hint = false;
  hintAt = 0;
  dim = 0;
  focus = 0;
  pressed: (name: string) => void = () => undefined;
  private words = $<HTMLElement>('#words');
  private box = $<HTMLElement>('#breath');
  private label = $<HTMLElement>('#label');
  private aim = $<SVGCircleElement>('#aim');
  private fill = $<SVGCircleElement>('#fill');
  private touch = $<SVGCircleElement>('#touch');
  private petals = $<SVGGElement>('#petals');
  private orbit = $<SVGGElement>('#orbit');
  private shade = $<HTMLElement>('#shade');
  private flash = $<HTMLElement>('#flash');
  private top = $<HTMLElement>('#top');
  private ear = $<HTMLButtonElement>('#ear');
  private card = $<HTMLElement>('#card');
  private shown = '';
  private age = 99;
  private span = 1;
  private clock = 0;
  private ring = 0;
  private near = 0;
  private cardLeft = 0;
  private spin = 0;
  private light = 0;
  private veil = 0;
  private cloud = 0;

  constructor(readonly lang: 'es' | 'en') {
    for (const b of document.querySelectorAll<HTMLButtonElement>('button[data-go]')) {
      b.setAttribute('aria-label', WORDS[lang][b.dataset.go as Word]);
      b.title = WORDS[lang][b.dataset.go as Word];
      b.addEventListener('click', () => { b.blur(); this.pressed(b.dataset.go!); });
    }
    this.ear.setAttribute('aria-label', WORDS[lang].subs);
    this.ear.addEventListener('click', () => {
      this.ear.setAttribute('aria-pressed', String(this.ear.getAttribute('aria-pressed') !== 'true'));
      this.ear.blur();
      this.words.classList.toggle('on', !!this.words.textContent && this.subtitles);
    });
  }

  get subtitles() { return this.ear.getAttribute('aria-pressed') === 'true'; }
  t(w: Word) { return WORDS[this.lang][w]; }
  say(text: string) {
    if (text) this.words.textContent = text;
    this.words.classList.toggle('on', !!text && this.subtitles);
  }
  word(w: Word | '', span: number) { this.shown = w; this.age = 0; this.span = span; if (w) this.label.textContent = this.t(w); }
  full() { this.box.classList.remove('full'); void this.box.offsetWidth; this.box.classList.add('full'); }
  at(x: number, y: number, size: number) {
    this.box.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${size.toFixed(3)})`;
    this.shade.style.setProperty('--x', `${x.toFixed(0)}px`);
    this.shade.style.setProperty('--y', `${y.toFixed(0)}px`);
  }
  setPetals(n: number) { [...this.petals.children].forEach((p, i) => p.classList.toggle('on', i < n)); }
  friends(tints: readonly string[]) {
    this.orbit.innerHTML = tints.map((c, i) => { const a = i / Math.max(6, tints.length) * Math.PI * 2; return `<circle cx="${(Math.cos(a) * 74).toFixed(1)}" cy="${(Math.sin(a) * 74).toFixed(1)}" r="3.6" fill="${c}"/>`; }).join('');
  }
  shine(strength = 1, color = '#fff1c8') { this.flash.style.background = color; this.light = strength * 0.6; }
  cover(on: boolean) { this.flash.style.background = '#fff1c8'; this.veil = on ? 1 : 0; }
  reward(icon: string, title: string, note: string, tint: string, seconds = 3) {
    this.card.innerHTML = `<i style="color:${tint}">${icon}</i><b></b><span></span>`;
    this.card.querySelector('b')!.textContent = title;
    this.card.querySelector('span')!.textContent = note;
    this.card.classList.add('on');
    this.cardLeft = seconds;
  }
  mode(name: string) { document.body.dataset.mode = name; }
  tally(html: string) { if (this.top.innerHTML !== html) this.top.innerHTML = html; }

  update(dt: number, charge: number, T: number) {
    this.age += dt;
    this.clock += dt;
    this.spin += dt * (4 + 50 * charge);
    const ease = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));
    if ((this.cardLeft -= dt) < 0) this.card.classList.remove('on');
    let show = 0, r = 20, open = 0, text = 0;
    if (charge > 0) { show = 1; r = 20 + 36 * charge; text = Math.min(1, this.age * 3); open = charge; }
    else if (this.shown === 'out' && this.age < this.span) { const k = this.age / this.span; show = (1 - k) ** 1.5; r = 56 - 38 * k; text = Math.min(1, (1 - k) * 2); open = 1 + k; }
    else if (this.shown === 'calm' && this.age < this.span) { const k = this.age / this.span; show = 0; text = Math.sin(k * Math.PI); open = 1 + k * 2; }
    else if (this.hint) {
      const c = this.hintAt += dt, p = c % 6.4, up = p < 3.6, k = up ? p / 3.6 : Math.max(0, 1 - (p - 3.6) / 1.8);
      const want = up ? 'hold' : 'free';
      if (this.shown !== want) { this.shown = want; this.label.textContent = this.t(want); }
      show = 0.85; r = 20 + 36 * (k * k * (3 - 2 * k)); text = p > 5.6 ? 0 : 0.95; open = k;
      this.touch.style.opacity = up ? '0.9' : '0.25';
      this.touch.setAttribute('r', up ? '9' : '14');
    } else if (this.shown === 'hold' || this.shown === 'free') this.shown = '';
    if (!this.hint || charge > 0) { this.touch.style.opacity = '0'; if (charge > 0) this.hintAt = 0; }
    this.ring = ease(this.ring, show, 9);
    this.near = ease(this.near, r, 16);
    this.aim.style.opacity = String(this.ring * 0.55);
    this.fill.style.opacity = String(this.ring);
    this.fill.setAttribute('r', this.near.toFixed(1));
    this.orbit.style.opacity = String(this.ring * 0.95);
    this.orbit.setAttribute('transform', `rotate(${this.spin.toFixed(1)})`);
    this.petals.style.opacity = String(Math.max(this.ring, this.shown === 'calm' ? text : 0));
    this.label.style.opacity = text.toFixed(3);
    this.label.style.letterSpacing = `${(0.12 + 0.3 * open).toFixed(3)}em`;
    this.focus = ease(this.focus, charge, 5);
    this.shade.style.opacity = Math.min(1, 0.16 + 0.55 * this.focus + 0.75 * this.dim).toFixed(3);
    void T;
    this.light = Math.max(0, this.light - dt * (0.15 + this.light));
    this.cloud += Math.sign(this.veil - this.cloud) * Math.min(Math.abs(this.veil - this.cloud), dt * 1.1);
    this.flash.style.opacity = Math.max(this.light, this.cloud).toFixed(3);
  }
}
