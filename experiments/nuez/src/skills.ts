import type { Hud } from './hud';

export type Skill = 'air' | 'hold' | 'forest' | 'ocean' | 'wide' | 'two' | 'echo' | 'tide' | 'own' | 'chorus' | 'dream' | 'one';
interface Node { id: Skill; x: number; y: number; icon: string; es: [string, string]; en: [string, string] }
export const SUN = '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2 2M16.700 16.700l2 2M5.300 18.700l2-2M16.700 7.300l2-2"/></svg>';
export const SEED = '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3c5 4 6 9 5 13-1 3-3 5-5 5s-4-2-5-5c-1-4 0-9 5-13zM12 8v9"/></svg>';

const BRANCHES: Node[][] = [
  [
    { id: 'air', x: -64, y: -82, icon: '<path d="M-8 3c0-8 7-9 7-1v5c0 3-7 4-7-4zM8 3c0-8-7-9-7-1v5c0 3 7 4 7-4zM0-9v7"/>', es: ['Aire hondo', 'Cada respiración da un 50 % más de luz.'], en: ['Deep air', 'Every breath gives 50% more light.'] },
    { id: 'hold', x: -98, y: -126, icon: '<path d="M-4-7v14M4-7v14"/>', es: ['La pausa', 'Retén el aire un instante antes de soltar: 50 % más de luz.'], en: ['The pause', 'Keep the air a moment before letting go: 50% more light.'] },
    { id: 'forest', x: -116, y: -190, icon: '<path d="M0 8v-4M-7 4L0-9 7 4zM-4-1h8"/>', es: ['Aire de bosque', 'Cada ser despierto suma un 5 % de luz.'], en: ['Forest air', 'Every being awake adds 5% light.'] },
    { id: 'ocean', x: -96, y: -250, icon: '<path d="M-9-2c3-4 6-4 9 0s6 4 9 0M-9 5c3-4 6-4 9 0s6 4 9 0"/>', es: ['Aire de océano', 'El doble de luz en cada respiración.'], en: ['Ocean air', 'Twice the light in every breath.'] },
  ],
  [
    { id: 'wide', x: 64, y: -82, icon: '<circle r="3"/><path d="M-7-6a9 9 0 0 0 0 12M7-6a9 9 0 0 1 0 12"/>', es: ['Ola ancha', 'Tu ola despierta el mundo un 50 % más deprisa.'], en: ['Wide wave', 'Your wave wakes the world 50% faster.'] },
    { id: 'two', x: 98, y: -126, icon: '<path d="M0 9V1C0-3-7-3-7-8M0 1c0-4 7-4 7-9"/>', es: ['Raíces gemelas', 'La raíz se divide y avanza hacia dos lugares a la vez.'], en: ['Twin roots', 'The root divides and grows towards two places at once.'] },
    { id: 'echo', x: 116, y: -190, icon: '<circle cx="-5" r="3"/><path d="M1-5a7 7 0 0 1 0 10M6-8a11 11 0 0 1 0 16"/>', es: ['Eco', 'Cada ola vuelve y empuja un 50 % más.'], en: ['Echo', 'Every wave returns and pushes 50% more.'] },
    { id: 'tide', x: 96, y: -250, icon: '<path d="M-9 6c5 0 5-13 11-13 5 0 5 6 1 6M-9 6H9"/>', es: ['Marea', 'Tus olas empujan el doble.'], en: ['Tide', 'Your waves push twice as far.'] },
  ],
  [
    { id: 'own', x: 0, y: -116, icon: '<circle cy="-4" r="3.500"/><path d="M-7 8c0-9 14-9 14 0"/>', es: ['Respiran solos', 'Los seres despiertos respiran por su cuenta cuando tú descansas.'], en: ['On their own', 'The beings you woke breathe by themselves while you rest.'] },
    { id: 'chorus', x: 0, y: -172, icon: '<circle cx="-6" cy="-3" r="2.500"/><circle cx="6" cy="-3" r="2.500"/><circle cy="-6" r="2.500"/><path d="M-10 7c0-6 8-6 8 0M2 7c0-6 8-6 8 0"/>', es: ['A coro', 'Su respiración vale el doble.'], en: ['In chorus', 'Their breath is worth twice as much.'] },
    { id: 'dream', x: 0, y: -226, icon: '<path d="M6 4A9 9 0 1 1-2-8 7 7 0 0 0 6 4z"/>', es: ['Sueño compartido', 'El mundo sigue respirando aunque no estés.'], en: ['Shared dream', 'The world keeps breathing while you are away.'] },
    { id: 'one', x: 0, y: -280, icon: '<circle r="8"/><path d="M-8 0h16M0-8C-5-3-5 3 0 8M0-8c5 5 5 11 0 16"/>', es: ['Un solo cuerpo', 'Todos respiran con tu misma fuerza.'], en: ['One body', 'Everyone breathes as strongly as you.'] },
  ],
];
const PRICE = [30, 150, 650, 2400], RATE = [1, 1.15, 1.3];

export const priceOf = (id: Skill) => { for (const [b, row] of BRANCHES.entries()) { const k = row.findIndex(n => n.id === id); if (k >= 0) return Math.round(PRICE[k]! * RATE[b]!); } return 0; };
export const nextSkills = (own: readonly string[]) => BRANCHES.flatMap(row => row.find(n => !own.includes(n.id))?.id ?? []);
export const short = (n: number) => n < 1000 ? String(Math.floor(n)) : `${(n / 1000).toFixed(n < 1e4 ? 1 : 0)}k`;

export class SkillTree {
  open = false;
  private root = document.querySelector<HTMLElement>('#skills')!;
  private svg = this.root.querySelector('svg')!;
  private about = document.querySelector<HTMLElement>('#about')!;
  private pick: Skill | null = null;

  constructor(private hud: Hud, private own: () => readonly string[], private light: () => number, private buy: (id: Skill) => void) {
    document.querySelector<HTMLElement>('#shut')!.onclick = () => this.show(false);
  }

  show(on: boolean) {
    this.open = on;
    this.root.classList.toggle('on', on);
    document.body.classList.toggle('picking', on);
    if (!on) return;
    const next = nextSkills(this.own());
    this.pick = next.find(id => priceOf(id) <= this.light()) ?? next[0] ?? null;
    this.draw();
  }

  draw() {
    const own = this.own(), L = this.hud.lang, light = this.light();
    let out = `<path class="branch on" stroke-width="17" d="M0 24C4 0-3-20 0-44"/>`;
    for (const row of BRANCHES) row.forEach((n, k) => {
      const from = k ? row[k - 1]! : { x: 0, y: -40 };
      out += `<path class="branch ${own.includes(n.id) ? 'on' : ''}" stroke-width="${11 - k * 2.2}" d="M${from.x} ${from.y}Q${(from.x + n.x) / 2 + (n.x - from.x) * 0.28} ${(from.y + n.y) / 2 + 12} ${n.x} ${n.y}"/>`;
    });
    const next = nextSkills(own);
    for (const row of BRANCHES) for (const n of row) {
      const on = own.includes(n.id), can = next.includes(n.id) && priceOf(n.id) <= light;
      out += `<g class="bud ${on ? 'on' : ''} ${can ? 'can' : ''} ${this.pick === n.id ? 'pick' : ''}" data-id="${n.id}" transform="translate(${n.x} ${n.y})" opacity="${on || next.includes(n.id) ? 1 : 0.45}"><circle class="halo" r="26"/><circle r="19"/><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${n.icon}</g></g>`;
    }
    const names = L === 'es' ? ['Inhalar', 'Exhalar', 'Juntos'] : ['Inhale', 'Exhale', 'Together'];
    out += `<text x="-94" y="-48">${names[0]}</text><text x="94" y="-48">${names[1]}</text><text x="0" y="-84">${names[2]}</text>`;
    this.svg.innerHTML = out;
    for (const g of this.svg.querySelectorAll<SVGGElement>('.bud')) g.onclick = () => { this.pick = g.dataset.id as Skill; this.draw(); };
    const node = BRANCHES.flat().find(n => n.id === this.pick);
    this.about.innerHTML = node ? '<b></b><span></span><br>' : '';
    if (!node) return;
    this.about.querySelector('b')!.textContent = node[L][0];
    this.about.querySelector('span')!.textContent = node[L][1];
    if (own.includes(node.id)) return;
    const b = document.createElement('button');
    b.innerHTML = `${SUN}${short(priceOf(node.id))}`;
    b.disabled = !next.includes(node.id) || priceOf(node.id) > light;
    b.onclick = () => { this.buy(node.id); const more = nextSkills(this.own()); this.pick = more.find(id => priceOf(id) <= this.light()) ?? node.id; this.draw(); };
    this.about.append(b);
  }
}
