// The ending of illumination and the ascent companions (issue #351; docs/design/built/levels/totality/ILLUMINATION.md):
// the rise begins only with the five guardians won and the feet on the last checkpoint; the light steps up in time,
// never by the seed; the card is due once; the achievement is granted once, never in the sandbox, and nothing here
// writes the save; the words exist in both languages; the run's friends are counted from the conversion events and
// rise round the player, the deities first.

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ACHIEVEMENTS } from '../src/content/achievements';
import { Rng, hashPath } from '../src/core/rng';
import { ActorRegistry } from '../src/entities/actors';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { AllyTally, allyKindOf } from '../src/game/ally-tally';
import { AscentCompanions, COMPANIONS, roster, shownCount } from '../src/game/ascent-companions';
import { loadMeta, type MetaStore } from '../src/game/meta';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { finaleFrame, FINALE_HANDOFF, FINALE_LINES, FINALE_MAX_FRAME_S, FINALE_READY } from '../src/sky/totality/finale-timing';
import { ILLUMINATION_SCORE, midiHz, ScoreCursor } from '../src/audio/illumination-score';
import { SkyRealm } from '../src/sky/sky-realm';
import { ASCENSION, Ascension, CARD_AT, lightAt, onLast, ridePath } from '../src/sky/totality/ascension';
import { buildTotality, footprint } from '../src/sky/totality/chain';
import { CompanionView } from '../src/render/companion-view';
import { CosmeticParticles } from '../src/render/cosmetic-particles';
import { DEITIES } from '../src/sky/creatures/deities';
import { buildCreature } from '../src/sky/render/plush';
import { pal } from '../src/content/palette';
import type { SkyHost, SkyRealmSet } from '../src/sky/types';

const forkFor = (seed: number) => (...path: (string | number)[]) => new Rng(hashPath(seed, path));
const planFor = (seed: number) => buildTotality(forkFor(seed), { x: 128, y: 221, z: 128 });
const lastOf = (seed: number) => { const p = planFor(seed); return { plan: p, last: p.platforms[p.platforms.length - 1] }; };

describe('the trigger: five guardians won and the whole ascent made', () => {
  it('begins only when both hold, and only once', () => {
    const { plan, last } = lastOf(1);
    const a = new Ascension(last, plan.sun);
    expect(a.tryBegin(false, true)).toBe(false);
    expect(a.tryBegin(true, false)).toBe(false);
    expect(a.phase).toBe('waiting');
    expect(a.tryBegin(true, true)).toBe(true);
    expect(a.tryBegin(true, true)).toBe(false);
    expect(a.phase).toBe('rising');
  });

  it('the feet stand on the last checkpoint only on its top, on the ground', () => {
    const { last } = lastOf(2);
    const f = footprint(last);
    const x = (f.x0 + f.x1) / 2, z = (f.z0 + f.z1) / 2;
    expect(onLast(last, { x, y: last.y, z, onGround: true })).toBe(true);
    expect(onLast(last, { x, y: last.y, z, onGround: false })).toBe(false);
    expect(onLast(last, { x, y: last.y - 6, z, onGround: true })).toBe(false);
    expect(onLast(last, { x: f.x1 + 3, y: last.y, z, onGround: true })).toBe(false);
  });

  it('the realm counts the five as the deities of the five floors, won (side ally)', () => {
    const actors = new ActorRegistry();
    actors.setRealm('sky');
    const host = { fork: forkFor(3), actors: () => actors, debris: () => ({ spawn: () => 0 }) } as unknown as SkyHost;
    const realm = SkyRealm.create(host, new THREE.Group(), () => ({ world: {} }) as unknown as SkyRealmSet);
    const deities = realm.creatures.all().filter(a => a.role === 'deity');
    expect(deities.map(d => d.animal).sort()).toEqual(['elephant', 'horse', 'koala', 'lion', 'panda']);
    expect(realm.fiveWon).toBe(false);
    for (const d of deities.slice(0, 4)) d.side = 'ally';
    expect(realm.fiveWon).toBe(false);
    deities[4].side = 'ally';
    expect(realm.fiveWon).toBe(true);
    expect(realm.ascension.phase).toBe('waiting');
  });
});

describe('the sequence: rise, light in steps, card (ASCENSION)', () => {
  it('the timing stays in ASCENSION: the epilogue follows the rise and the hold', () => {
    expect(CARD_AT).toBe(ASCENSION.RISE_S + ASCENSION.HOLD_S);
    const game = readFileSync('src/game/game.ts', 'utf8');
    expect(game).toMatch(/music\.illumination\(asc\.time\)/);
    expect(game).toMatch(/lightLevel\(asc\.light, ASCENSION\.STEP_EASE_S\)/);
  });

  it('the light rises in LIGHT_STEPS steps over the rise, never down, and is full from the end of the rise', () => {
    expect(lightAt(-1)).toBe(0);
    const seen = new Set<number>();
    let prev = 0;
    for (let t = 0; t <= CARD_AT + 2; t += 0.05) {
      const l = lightAt(t);
      expect(l).toBeGreaterThanOrEqual(prev);
      prev = l;
      seen.add(l);
    }
    expect(seen.size).toBe(ASCENSION.LIGHT_STEPS);
    expect(lightAt(ASCENSION.RISE_S)).toBe(1);
    // a step lasts RISE_S / LIGHT_STEPS seconds: slower than the 3 Hz rule allows
    expect(ASCENSION.RISE_S / ASCENSION.LIGHT_STEPS).toBeGreaterThan(1 / 3);
  });

  it('the same seconds give the same light and phase on any seed: time alone drives it', () => {
    const a = new Ascension(lastOf(1).last, lastOf(1).plan.sun), b = new Ascension(lastOf(9).last, lastOf(9).plan.sun);
    a.tryBegin(true, true); b.tryBegin(true, true);
    for (let i = 0; i < 300; i++) {
      a.update(1 / 30); b.update(1 / 30);
      expect([a.light, a.phase]).toEqual([b.light, b.phase]);
    }
  });

  it('the ride ends inside the Sun, above its centre, on every seed', () => {
    for (const seed of [1, 4, 7, 11]) {
      const { plan, last } = lastOf(seed);
      const { to } = ridePath(last, plan.sun);
      expect(Math.hypot(to.x - plan.sun.x, to.y - plan.sun.y, to.z - plan.sun.z)).toBeLessThan(plan.sun.r);
      expect(to.y).toBeGreaterThan(last.y);
    }
  });

  it('the card is due once, at CARD_AT, and the platform is held in the Sun after the rise', () => {
    const { plan, last } = lastOf(5);
    const a = new Ascension(last, plan.sun);
    a.tryBegin(true, true);
    let cards = 0, at = -1;
    for (let i = 0; i < 400; i++) { a.update(1 / 40); if (a.takeCard()) { cards++; at = a.time; } }
    expect(cards).toBe(1);
    expect(at).toBeGreaterThanOrEqual(CARD_AT);
    expect(at).toBeLessThan(CARD_AT + 0.05);
    expect(a.platformAt()).toEqual(a.to);
  });
});

/** An in-memory store that counts its writes. */
function memory(): MetaStore & { writes: number } {
  const s = { value: null as string | null, writes: 0, read: () => s.value, write: (v: string) => { s.value = v; s.writes++; } };
  return s;
}

describe('the achievement: Turned to Light (sun.illumination)', () => {
  it('is one catalogue entry on the illumination event, named in both languages', () => {
    expect(ACHIEVEMENTS.filter(d => d.id === 'sun.illumination')).toEqual([{ id: 'sun.illumination', on: 'illumination' }]);
    expect(EN.messages['achievement.sun.illumination.name']).toBe('Turned to Light');
    expect(ES.messages['achievement.sun.illumination.name']).toBe('Convertido en luz');
    expect(ES.messages['achievement.sun.illumination.desc']).toBeTruthy();
  });

  it('is granted once: a second ending gives nothing', () => {
    const store = memory(), record = loadMeta(store), k = new AchievementKeeper(record, store);
    expect(k.track('illumination', { friends: 7 }, 1).map(n => n.id)).toEqual(['sun.illumination']);
    expect(k.track('illumination', { friends: 9 }, 2)).toEqual([]);
    expect(k.unlocked('sun.illumination')).toBe(true);
    expect(store.writes).toBe(1);
  });

  it('acknowledges the finale notice without disturbing earlier queued achievements', () => {
    const store = memory(), record = loadMeta(store), k = new AchievementKeeper(record, store);
    k.track('egoResolved', {}, 1);
    k.track('illumination', { friends: 7 }, 2);
    expect(k.acknowledgeFinale('sun.illumination')?.id).toBe('sun.illumination');
    expect(k.peek()?.id).toBe('ego.only-love-is-real');
    expect(k.acknowledgeFinale('sun.illumination')).toBeUndefined();
  });

  it('claims a one-time awakening gift only on a successful grant and persists it across sessions', () => {
    const store = memory(), record = loadMeta(store), k = new AchievementKeeper(record, store);
    expect(k.claimAwakeningGift(() => true)).toBe(false);
    k.track('illumination', { friends: 7 }, 1);
    expect(k.claimAwakeningGift(() => false)).toBe(false);
    k.debugRun = true;
    expect(k.claimAwakeningGift(() => true)).toBe(false);
    k.debugRun = false;
    const stale = new AchievementKeeper(loadMeta(store), store);
    expect(k.claimAwakeningGift(() => true)).toBe(true);
    expect(loadMeta(store).awakeningGiftClaimed).toBe(true);
    expect(k.claimAwakeningGift(() => true)).toBe(false);
    expect(stale.claimAwakeningGift(() => true)).toBe(false);
    expect(new AchievementKeeper(loadMeta(store), store).claimAwakeningGift(() => true)).toBe(false);
  });

  it('is never granted in the sandbox, and nothing is written', () => {
    const store = memory(), record = loadMeta(store), k = new AchievementKeeper(record, store);
    k.live = false;
    expect(k.track('illumination', { friends: 7 }, 1)).toEqual([]);
    expect(k.unlocked('sun.illumination')).toBe(false);
    expect(store.writes).toBe(0);
  });

  it('the ending, the friends and the companions never read or write the save', () => {
    for (const f of ['src/sky/totality/ascension.ts', 'src/game/ally-tally.ts', 'src/game/ascent-companions.ts', 'src/render/companion-view.ts', 'src/sky/render/rising-platform.ts']) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/meta|saveMeta|localStorage|keeper/);
    }
  });
});

describe('the four lines of Unity and their original bell score (#690)', () => {
  it('uses the requested junt@s and correctly spelled together, then thanks and shares', () => {
    expect(FINALE_LINES.map(b => ES.messages[b.key])).toEqual([
      'Llegamos junt@s hasta aquí.',
      'Gracias por recorrer este camino.',
      'La luz no se queda aquí.',
      'Llévala contigo. Compártela y se multiplicará.',
    ]);
    expect(EN.messages['sun.finale.together']).toBe('We made it here together.');
    expect(EN.messages['sun.finale.share']).toContain('Share it');
    expect(ES.messages['sun.finale.return']).toBe('Abrir los ojos');
  });

  it('reveals one beat at its time and cannot confirm while words are still arriving', () => {
    expect(finaleFrame(CARD_AT - 0.001)).toEqual({ count: 0, ready: false });
    for (const [i, line] of FINALE_LINES.entries()) {
      expect(finaleFrame(line.at - 0.001)).toEqual({ count: i, ready: false });
      expect(finaleFrame(line.at)).toEqual({ count: i + 1, ready: false });
    }
    expect(finaleFrame(FINALE_READY - 0.001)).toEqual({ count: 4, ready: false });
    expect(finaleFrame(FINALE_READY)).toEqual({ count: 4, ready: true });
    expect(finaleFrame(FINALE_READY + 600)).toEqual({ count: 4, ready: true });
  });

  it('keeps note onsets behind the actual cinematic clock at 8 FPS, including a long stall', () => {
    const score = new ScoreCursor();
    let realNow = 0;
    const heard: number[] = [];
    const play = (n: { at: number }) => { expect(n.at).toBeLessThanOrEqual(realNow); heard.push(n.at); };
    for (let i = 0; i <= 192; i++) {
      realNow = i / 8;
      if (i !== 41) score.advance(realNow, play); // a missed render is not a racing audio timer
    }
    expect(heard).toEqual(ILLUMINATION_SCORE.map(n => n.at).sort((a,b) => a - b));
    expect(heard[0]).toBeGreaterThan(FINALE_HANDOFF.VOICE_WAIT + FINALE_HANDOFF.VOICE_FADE);
    score.advance(7, play);
    expect(heard).toHaveLength(ILLUMINATION_SCORE.length);
  });

  it('keeps the line and score together on a full presentation step, without replay after an unbounded gap', () => {
    const score = new ScoreCursor(), heard: number[] = [];
    const play = (n: { at: number }) => heard.push(n.at);
    const before = 12.695, after = before + FINALE_MAX_FRAME_S;
    score.advance(before, play);
    const beforeCount = heard.length;
    expect(finaleFrame(before).count).toBe(1);
    expect(finaleFrame(after).count).toBe(2);
    score.advance(after, play);
    expect(heard.slice(beforeCount)).toEqual([12.7, 12.7]);
    score.advance(33, play);
    expect(heard.slice(beforeCount)).toEqual([12.7, 12.7]);
  });

  it('scores each line, opens softly before it, and leaves room for the final decay', () => {
    expect(midiHz(69)).toBe(440);
    expect(ILLUMINATION_SCORE.some(n => n.kind === 'bell' && n.at < CARD_AT)).toBe(true);
    for (const line of FINALE_LINES) expect(ILLUMINATION_SCORE.some(n => n.kind === 'bell' && n.at === line.at)).toBe(true);
    const first = ILLUMINATION_SCORE.find(n => n.kind === 'bell')!;
    const peak = ILLUMINATION_SCORE.reduce((a, n) => n.gain > a.gain ? n : a);
    expect(peak.gain).toBeGreaterThan(first.gain);
    expect(peak.at).toBe(FINALE_LINES.at(-1)?.at);
    expect(Math.max(...ILLUMINATION_SCORE.map(n => n.at))).toBeLessThan(FINALE_READY - 1);
  });
});
describe('the run\'s friends (ally-tally.ts)', () => {
  const change = (source: string, from = 'projection', to = 'self') => ({ targetKind: 'projection', def: 'doubt', from, to, source });

  it('a change to the player\'s side names the kind; any other change names none', () => {
    expect(allyKindOf(change('polarity'), 'projection')).toBe('projection');
    expect(allyKindOf(change('polarity'), 'boss')).toBe('boss');
    expect(allyKindOf(change('polarity'), 'creature')).toBe('creature');
    expect(allyKindOf(change('mender'), 'projection')).toBe('mended');
    expect(allyKindOf(change('polarity', 'self', 'projection'), 'projection')).toBeNull();
    expect(allyKindOf(change('sandbox'), 'projection')).toBeNull();
  });

  it('counts every kind, and each won guardian once', () => {
    const t = new AllyTally();
    t.record('projection', 'doubt'); t.record('projection', 'doubt'); t.record('boss', 'resistance');
    t.syncDeities(['panda', 'koala']); t.syncDeities(['panda', 'koala', 'elephant']);
    expect([t.count('projection'), t.count('boss'), t.count('deity'), t.total]).toEqual([2, 1, 3, 6]);
    expect(t.kinds).toEqual(['deity', 'projection', 'boss']);
  });
});

describe('the ascent companions', () => {
  const tally = () => {
    const t = new AllyTally();
    t.syncDeities(['panda', 'koala', 'elephant', 'lion', 'horse']);
    for (let i = 0; i < 30; i++) t.record('projection', 'doubt');
    t.record('creature', 'mossling'); t.record('boss', 'resistance'); t.record('mended', 'critic');
    return t;
  };

  it('the roster has the five deities first, then one of each other kind, and is never over the limit', () => {
    const r = roster(tally());
    expect(r.slice(0, 5).every(e => e.kind === 'deity')).toBe(true);
    expect(new Set(r.slice(5, 9).map(e => e.kind))).toEqual(new Set(['projection', 'mended', 'creature', 'boss']));
    expect(r.length).toBeLessThanOrEqual(COMPANIONS.MAX);
  });

  it('the deities appear at once, then each kind in turn, then more up the ascent until the space is full', () => {
    const r = roster(tally());
    expect(shownCount(r, 0, 0)).toBe(5);
    expect(shownCount(r, COMPANIONS.APPEAR_EVERY_S * 4, 0)).toBe(9);
    expect(shownCount(r, 60, 0.4)).toBeGreaterThan(9);
    expect(shownCount(r, 60, COMPANIONS.FULL_AT)).toBe(r.length);
  });

  it('they follow the player\'s height smoothly, not at it, and each kind\'s first is announced once', () => {
    const c = new AscentCompanions(), r = roster(tally());
    const first = c.update(1 / 60, r, 0, { x: 0, y: 300, z: 0 });
    expect(first).toEqual(['deity']);
    // the player rises 10 blocks at once: one frame later every companion lags behind its place
    c.update(1 / 60, r, 0, { x: 0, y: 310, z: 0 });
    for (const m of c.companions) expect(m.y).toBeLessThan(310 + 3);
    const ys = c.companions.map(m => m.y);
    for (let i = 0; i < 600; i++) c.update(1 / 60, r, 0.1, { x: 0, y: 310, z: 0 });
    // they have caught up, each at its own place round the player
    for (const [i, m] of c.companions.entries()) if (i < ys.length) expect(m.y).toBeGreaterThan(ys[i]);
    const kinds = new Set<string>();
    const c2 = new AscentCompanions();
    for (let i = 0; i < 1200; i++) for (const k of c2.update(1 / 60, r, i / 1200, { x: 0, y: 300, z: 0 })) { expect(kinds.has(k)).toBe(false); kinds.add(k); }
    expect(kinds).toEqual(new Set(['deity', 'projection', 'mended', 'creature', 'boss']));
  });
});

describe('the friends of the ending respect their own full Prisma appearance (owner, 2026-12-30)', () => {
  it('projections, mended projections and bosses keep crystalline colour and particles; imagination beings retain white', () => {
    const scene = new THREE.Scene(), root = new THREE.Group(), pool = new CosmeticParticles(scene);
    scene.add(root);
    const view = new CompanionView(root, pool), white = new THREE.Color(pal('light.core'));
    const camera = new THREE.PerspectiveCamera(60, 16 / 9, .05, 80);
    camera.position.set(0, 1, 5); camera.lookAt(0, .6, 0);
    const kinds = [['projection', 'doubt'], ['mended', 'critic'], ['creature', 'mossling'], ['boss', 'resistance']] as const;
    view.update(0, kinds.map(([kind, def], slot) => ({ slot, kind, def, x: 0, y: 0, z: 0 })), { x: 0, z: 10 });
    for (const [slot, group] of root.children.entries()) {
      let whiteParts = 0, colouredParts = 0, points = 0;
      group.traverse(o => {
        if (o instanceof THREE.Points) { points++; return; }
        if (!(o instanceof THREE.Mesh)) return;
        const m = o.material as THREE.MeshBasicMaterial;
        if (m.color.getHex() === white.getHex() && !m.vertexColors) whiteParts++;
        else colouredParts++;
      });
      if (slot === 2) { expect(whiteParts).toBeGreaterThan(0); expect(colouredParts).toBe(0); expect(points).toBe(0); }
      else { expect(colouredParts).toBeGreaterThan(0); expect(points).toBe(0); }
    }
    expect(pool.emitterCount).toBe(3);
    pool.present(camera, 540, 416);
    expect(pool.count).toBe(34 + 34 + 52);
    expect(scene.getObjectsByProperty('type', 'Points')).toEqual([pool.points]);
    const star = new THREE.Color(pal('cold.white')), rgb = pool.points.geometry.getAttribute('moteColor'), form = pool.points.geometry.getAttribute('moteForm');
    for (let i = 0; i < pool.count; i++) {
      expect(rgb.getX(i)).toBeCloseTo(star.r); expect(rgb.getY(i)).toBeCloseTo(star.g); expect(rgb.getZ(i)).toBeCloseTo(star.b);
      expect(form.getY(i)).toBe(2);
    }
    view.dispose();
    expect(pool.emitterCount).toBe(0);
    pool.present(camera, 540, 416);
    expect(pool.count).toBe(0);
    pool.dispose();
  });

  it('every deity takes its won pose, and the lion stands over its legs', () => {
    for (const def of ['panda', 'koala', 'elephant', 'lion', 'horse'] as const) {
      const progress = vi.spyOn(DEITIES[def].model, 'progress'), root = new THREE.Group(), view = new CompanionView(root);
      view.update(0, [{ slot: 0, kind: 'deity', def, x: 0, y: 0, z: 0 }], { x: 0, z: 10 });
      const [parts, , show] = progress.mock.calls[0]!;
      expect(show!.actor.state).toBe('Won');
      if (def === 'lion') {
        expect(Math.abs(parts.get('legFL')!.rotation.x)).toBeLessThan(0.3);
        expect(Math.abs(parts.get('legsH')!.rotation.x)).toBeLessThan(0.3);
        expect(parts.get('head')!.position.y * 16).toBeGreaterThan(29);
      }
      view.dispose();
      progress.mockRestore();
    }
  });

  it('each deity wears the model and colours of its floor, a little brighter, with no glow, and moves', () => {
    for (const def of ['panda', 'koala', 'elephant', 'lion', 'horse'] as const) {
      const root = new THREE.Group(), view = new CompanionView(root), { model } = DEITIES[def];
      const own = buildCreature([...model.body, ...model.head]);
      const colours = (o: THREE.Object3D) => {
        const out: number[][] = [];
        o.traverse(c => { const g = (c as THREE.Mesh).geometry; if (g) out.push([...g.getAttribute('color').array]); });
        return out;
      };
      const pose = () => {
        const out: number[] = [];
        root.traverse(o => out.push(...o.quaternion.toArray(), ...o.position.toArray()));
        return out;
      };
      const show = (dt: number) => view.update(dt, [{ slot: 0, kind: 'deity', def, x: 0, y: 0, z: 0 }], { x: 0, z: 10 });
      show(0);
      expect(colours(root)).toEqual(colours(own.group));
      root.traverse(o => {
        const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined;
        if (!m) return;
        expect(m.emissive.getHex()).toBe(0);
        expect(m.color.r).toBeGreaterThan(1);
        expect(m.color.r).toBeLessThan(1.3);
      });
      const before = pose();
      for (let i = 0; i < 30; i++) show(1 / 30);
      expect(pose()).not.toEqual(before);
      view.dispose();
      expect(root.children).toHaveLength(0);
    }
  });
});
