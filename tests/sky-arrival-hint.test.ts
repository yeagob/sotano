import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { setLocale, t } from '../src/i18n';

let Hud: typeof import('../src/game/hud').Hud;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try { ({ Hud } = await import('../src/game/hud')); }
  finally { vi.unstubAllGlobals(); }
});
afterEach(() => setLocale('en'));

it.each(['en', 'es'] as const)('shows the localized sky arrival explanation for 12 seconds without altering other notices (%s)', language => {
  setLocale(language);
  const el = { textContent: '', classList: { add: vi.fn() } };
  const hud = Object.assign(Object.create(Hud.prototype), { toastEl: el, toastTimer: 0 });
  const start = performance.now();
  hud.toast('toast.skyEnter');
  expect(el.textContent).toBe(t('toast.skyEnter'));
  expect(el.classList.add).toHaveBeenCalledWith('show');
  expect(hud.toastTimer - start).toBeGreaterThanOrEqual(12000);
  expect(hud.toastTimer - performance.now()).toBeLessThanOrEqual(12000);
  const next = performance.now();
  hud.toast('toast.skyLeave');
  expect(el.textContent).toBe(t('toast.skyLeave'));
  expect(hud.toastTimer - next).toBeLessThan(6001);
});
