import { describe, expect, it, vi } from 'vitest';
import { bootScreen } from '../src/realms/boot-screen';
import { pageSpinner } from '../src/realms/spinner';

function fixture() {
  const panel = { dataset: { mode: 'boot' }, classList: { add: vi.fn(), remove: vi.fn() }, querySelector: vi.fn() };
  const progress = { max: 4, value: 0, removeAttribute: vi.fn() };
  panel.querySelector.mockReturnValue(progress);
  const error = { textContent: '' };
  const quote = { textContent: '' };
  const retry = { hidden: true, addEventListener: vi.fn() };
  const byId: Record<string, unknown> = { loading: panel, 'loading-quote': quote, 'loading-error': error };
  const doc = {
    getElementById: (id: string) => byId[id],
    querySelector: (selector: string) => selector === '#loading-progress' ? progress : retry,
  } as unknown as Document;
  return { doc, progress, panel, error, quote, retry };
}

describe('the one loading overlay', () => {
  it('only advances for real, ordered milestones and resets on later loads', () => {
    const { doc, progress, panel } = fixture();
    const screen = bootScreen(doc);
    screen.complete('world');
    expect(progress.value).toBe(0);
    screen.complete('module');
    screen.complete('atlas');
    screen.complete('module');
    expect(progress.value).toBe(2);
    screen.complete('world');
    screen.complete('frame');
    expect(progress.value).toBe(4);
    pageSpinner(doc).show();
    expect(panel.dataset.mode).toBe('realm');
    expect(progress.removeAttribute).toHaveBeenCalledWith('value');
  });

  it('shows a real failure instead of reaching 100%, without deleting the overlay contents', () => {
    const { doc, progress, panel, error, retry, quote } = fixture();
    const screen = bootScreen(doc);
    screen.describe(true);
    expect(quote.textContent).toMatch(/^«… .+ …»$/);
    screen.complete('module');
    screen.fail('No se pudo iniciar');
    screen.complete('atlas');
    expect(progress.value).toBe(1);
    expect(error.textContent).toBe('No se pudo iniciar');
    expect(panel.classList.add).toHaveBeenCalledWith('failed');
    expect(retry.hidden).toBe(false);
  });
});
