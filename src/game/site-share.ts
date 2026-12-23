// The Share button of the title menu's community links (issue #907). It shares the game's own address the way the
// photo share does (photo-share.ts): the system sheet first; else the clipboard; else the link is shown to the player.
// Only the player's press calls it. The environment is injected, so the test needs no browser.
import { t, type MessageKey, type Params } from '../i18n';
import { distributionShareUrl } from './distribution';

/** What the share did: the sheet opened, the link went to the clipboard, the link is shown; or the player cancelled. */
export type SiteShareOutcome = 'shared' | 'copied' | 'shown' | 'cancelled';

/** The browser's sharing and clipboard, as the helper uses them. Injected so a test can stub them. */
export interface SiteShareEnv {
  nav: {
    share?(data: { title: string; text: string; url: string }): Promise<void>;
    clipboard?: { writeText(text: string): Promise<void> };
  };
  location: { origin: string; pathname: string };
}

/** The game's own address: the origin and the path, with no query and no hash. */
export function siteUrl(location: { origin: string; pathname: string }): string | null {
  return distributionShareUrl(location.origin + location.pathname);
}

/**
 * Shares the game, in order: the system sheet (title, text and link); else the link on the clipboard; else `shown`,
 * so the caller can show the link. A cancel of the sheet (AbortError) is silent. Any other failure moves to the next step.
 * The sheet is opened before any await, so the press that calls this still counts as the user's activation.
 */
export async function shareSite(env: SiteShareEnv): Promise<SiteShareOutcome> {
  const url = siteUrl(env.location);
  if (!url) return 'cancelled'; // the portal has no verified public destination
  const nav = env.nav;
  if (nav.share) {
    try {
      await nav.share({ title: t('share.title'), text: t('share.text'), url });
      return 'shared';
    } catch (e) {
      if ((e as { name?: string })?.name === 'AbortError') return 'cancelled';
      // refused (no activation, a browser without the sheet for this data): the clipboard below keeps the link
    }
  }
  if (nav.clipboard?.writeText) {
    try {
      await nav.clipboard.writeText(url);
      return 'copied';
    } catch {
      // the clipboard refused (no focus, no secure context): the link is shown below
    }
  }
  return 'shown';
}

/** The toast that answers a share: the link copied, or the link itself when neither sharing nor the clipboard worked. */
export function siteShareToast(outcome: SiteShareOutcome, url: string): { key: MessageKey; params?: Params } | null {
  if (outcome === 'copied') return { key: 'share.copied' };
  if (outcome === 'shown') return { key: 'share.link', params: { url } };
  return null;
}
