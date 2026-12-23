import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { crazyGamesHtml, crazyGamesUrl } from '../scripts/crazygames-html';
import { crazyGamesBuild, crazyGamesPublicUrl, distributionShareUrl, distributionSeedValue } from '../src/game/distribution';
import { shareSite, siteUrl } from '../src/game/site-share';
import { sharePanelFile } from '../src/game/panel-share';
import { sharePhoto } from '../src/game/photo-share';
import { browserLanguage } from '../src/i18n/startup';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const location = { origin: 'https://assets.example.test', pathname: '/iframe-bundle/index.html' };
const publicUrl = 'https://www.crazygames.com/game/example-fixture';
const nonPortal = 'https://theroots.localplayer.dev/';

describe('CrazyGames build policy (dedicated upload, no default public URL)', () => {
  it('only accepts an explicitly supplied HTTPS public game URL on the expected host', () => {
    expect(crazyGamesUrl()).toBe('');
    expect(crazyGamesUrl(publicUrl)).toBe(publicUrl);
    for (const invalid of ['https://evil.example/game/roots', 'http://www.crazygames.com/game/roots', 'https://www.crazygames.com/game/roots?x=1', 'https://assets.crazygames.com/game/roots', 'https://www.crazygames.com/game/']) {
      expect(() => crazyGamesUrl(invalid)).toThrow();
    }
  });
  it('uses the ordinary URL on web builds and never uses the host or asset origin for the portal', () => {
    expect(distributionShareUrl(nonPortal, false, null)).toBe(nonPortal);
    expect(distributionShareUrl(nonPortal, true, null)).toBeNull();
    expect(distributionShareUrl(nonPortal, true, publicUrl)).toBe(publicUrl);
    expect(distributionSeedValue('ABC · v65', nonPortal + '?seed=ABC', true)).toBe('ABC · v65');
    expect(distributionSeedValue('ABC · v65', nonPortal + '?seed=ABC', false)).toBe(nonPortal + '?seed=ABC');
  });
  it('strips canonical/SEO, analytics and every promotional link; only enables game-link share for a known URL', () => {
    const off = crazyGamesHtml(html, false);
    const on = crazyGamesHtml(html, true);
    for (const candidate of [off, on]) {
      expect(candidate).not.toMatch(/https:\/\/(?:theroots|buymeacoffee|github|www\.youtube|x\.com)/);
      expect(candidate).not.toContain('/_vercel/insights');
      expect(candidate).not.toContain('target="_blank"');
      expect(candidate).toContain('data-distribution="crazygames"');
      expect(candidate).toContain('id="play"');
      expect(candidate).toContain('id="game"');
      expect(candidate).toContain('data-menu-page="credits"');
    }
    expect(off).not.toContain('data-act="site-share"');
    expect(on).toContain('data-act="site-share"');
    expect(html).toContain('/_vercel/insights');
  });
});

describe('actual compiled sharing policy (run with --mode crazygames as well as ordinary test mode)', () => {
  it('uses the expected share destination and leaves the title share inert when there is no portal URL', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const expected = crazyGamesBuild ? crazyGamesPublicUrl : location.origin + location.pathname;
    expect(siteUrl(location)).toBe(expected);
    expect(await shareSite({ nav: { share }, location })).toBe(expected ? 'shared' : 'cancelled');
    if (expected) expect(share.mock.calls[0][0].url).toBe(expected);
    else expect(share).not.toHaveBeenCalled();
    if (crazyGamesBuild) expect(browserLanguage()).toBe('en');
  });
  it('shares the image but never exposes the portal asset path or standalone URL', async () => {
    const file = new File(['x'], 'panel.png', { type: 'image/png' });
    const panelShare = vi.fn().mockResolvedValue(undefined);
    await sharePanelFile(file, { share: panelShare, canShare: () => true } as unknown as Navigator, vi.fn());
    const panel = panelShare.mock.calls[0][0];
    expect(panel.files).toEqual([file]);
    if (crazyGamesBuild) expect(panel.text).toBe(crazyGamesPublicUrl ?? undefined);
    else expect(panel.text).toBe('https://theroots.localplayer.dev');
    const share = vi.fn().mockResolvedValue(undefined);
    await sharePhoto({ id: 'one', floor: 1, src: 'data:image/jpeg;base64,AAAA' }, {
      nav: { share, canShare: () => true }, location, download: vi.fn(), toPng: async () => new Blob(),
    });
    const photo = share.mock.calls[0][0];
    if (crazyGamesBuild) {
      expect(photo.text).not.toContain(location.origin);
      expect(photo.text).not.toContain('theroots.localplayer.dev');
      if (crazyGamesPublicUrl) expect(photo.text).toContain(crazyGamesPublicUrl);
      else expect(photo.text).not.toContain('https://');
    } else expect(photo.text).toContain(location.origin + location.pathname);
  });
});
