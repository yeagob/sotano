/** Select the portable portal markup before Vite resolves URLs; ordinary builds retain every web element. */
export function crazyGamesHtml(html: string, allowGameShare: boolean): string {
  const clean = html.replace(/<!-- web-only:start -->[\s\S]*?<!-- web-only:end -->/g, '')
    .replace('<html lang="en">', '<html lang="en" data-distribution="crazygames">');
  return allowGameShare ? clean :
    clean.replace(/<!-- game-share:start -->[\s\S]*?<!-- game-share:end -->/g, '')
      .replace(/<nav class="community-links title-only"[^>]*>\s*<\/nav>/g, '');
}

/** Accept only an explicitly supplied CrazyGames public game page. Verify it externally before setting it. */
export function crazyGamesUrl(value = ''): string {
  if (!value) return '';
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.host !== 'www.crazygames.com' || url.username || url.password ||
      url.search || url.hash || !/^\/game\/[a-z0-9-]+\/?$/.test(url.pathname)) {
    throw new Error('CRAZYGAMES_GAME_URL must be the verified https://www.crazygames.com/game/… page, never an iframe asset URL.');
  }
  return url.href;
}
