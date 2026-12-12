// The title menu's Share button (issue #907): the order of the steps and their outcomes, with the browser's sharing and
// clipboard stubbed. No DOM is needed: the address, the share data and the toast are plain values.
import { describe, expect, it } from 'vitest';
import { shareSite, siteShareToast, siteUrl, type SiteShareEnv } from '../src/game/site-share';

const LOCATION = { origin: 'https://example.test', pathname: '/roots/' };

type Nav = SiteShareEnv['nav'];

/** The browser's sharing and clipboard, stubbed; `calls` records what the helper asked of them. */
function env(stub: { share?: () => Promise<void>; clipboard?: { writeText: (text: string) => Promise<void> } } = {}) {
  const calls = { share: [] as { title: string; text: string; url: string }[], write: [] as string[] };
  const nav: Nav = {};
  if (stub.share) {
    const inner = stub.share;
    nav.share = async data => { calls.share.push(data); return inner(); };
  }
  if (stub.clipboard) {
    const inner = stub.clipboard.writeText;
    nav.clipboard = { writeText: async text => { calls.write.push(text); return inner(text); } };
  }
  return { e: { nav, location: LOCATION } as SiteShareEnv, calls };
}

describe('the game\'s address is the origin and the path, without the query or the hash (issue #907)', () => {
  it('drops the query and the hash', () => {
    expect(siteUrl({ origin: 'https://example.test', pathname: '/roots/' })).toBe('https://example.test/roots/');
    expect(siteUrl({ origin: 'https://example.test', pathname: '/' })).toBe('https://example.test/');
  });
});

describe('sharing the game: the system sheet, else the clipboard, else the link is shown (issue #907)', () => {
  it('uses the system sheet with the title, the text and the link when the browser offers one', async () => {
    const { e, calls } = env({ share: async () => {} });
    expect(await shareSite(e)).toBe('shared');
    expect(calls.share).toHaveLength(1);
    expect(calls.share[0].url).toBe('https://example.test/roots/');
    expect(calls.share[0].title.length).toBeGreaterThan(0);
    expect(calls.share[0].text.length).toBeGreaterThan(0);
    expect(calls.write).toHaveLength(0);
  });

  it('a cancel of the sheet (AbortError) is silent: nothing is copied and nothing is shown', async () => {
    const abort = Object.assign(new Error('cancelled'), { name: 'AbortError' });
    const { e, calls } = env({ share: async () => { throw abort; }, clipboard: { writeText: async () => {} } });
    expect(await shareSite(e)).toBe('cancelled');
    expect(calls.write).toHaveLength(0);
    expect(siteShareToast('cancelled', 'https://example.test/roots/')).toBeNull();
  });

  it('a refused sheet (not an AbortError) falls back to the clipboard', async () => {
    const refused = Object.assign(new Error('not allowed'), { name: 'NotAllowedError' });
    const { e, calls } = env({ share: async () => { throw refused; }, clipboard: { writeText: async () => {} } });
    expect(await shareSite(e)).toBe('copied');
    expect(calls.write).toEqual(['https://example.test/roots/']);
  });

  it('without the sheet, the link is copied to the clipboard', async () => {
    const { e, calls } = env({ clipboard: { writeText: async () => {} } });
    expect(await shareSite(e)).toBe('copied');
    expect(calls.write).toEqual(['https://example.test/roots/']);
  });

  it('without the sheet and the clipboard, the link is shown', async () => {
    const { e } = env({});
    expect(await shareSite(e)).toBe('shown');
  });

  it('a clipboard that refuses shows the link instead of failing silently', async () => {
    const { e } = env({ clipboard: { writeText: async () => { throw new Error('no focus'); } } });
    expect(await shareSite(e)).toBe('shown');
  });
});

describe('the toast that answers a share (issue #907)', () => {
  it('confirms a copied link', () => {
    expect(siteShareToast('copied', 'https://example.test/roots/')).toEqual({ key: 'share.copied' });
  });

  it('shows the link itself when nothing else worked', () => {
    expect(siteShareToast('shown', 'https://example.test/roots/')).toEqual({ key: 'share.link', params: { url: 'https://example.test/roots/' } });
  });

  it('shows no toast when the sheet opened', () => {
    expect(siteShareToast('shared', 'https://example.test/roots/')).toBeNull();
  });
});
