import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { crazyGamesHtml, crazyGamesUrl } from './scripts/crazygames-html.js';

// Shown on the pause card: the package version plus the UTC build time (YYMMDDHHmm),
// so every build and every deploy shows a new number.
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const releaseVersion = version.replace(/-f(\d+)$/, '.f$1');
const built = new Date().toISOString().replace(/[-:T]/g, '').slice(2, 12);
// The branch the build comes from, for the development logs (src/debug/devlog.ts): Vercel's, then
// GitHub Actions'. Empty when unknown, which keeps the logs off outside development builds.
const branch = process.env.VERCEL_GIT_COMMIT_REF || process.env.GITHUB_REF_NAME || '';

export default defineConfig(({ mode }) => {
  const crazyGames = mode === 'crazygames';
  const publicUrl = crazyGames ? crazyGamesUrl(process.env.CRAZYGAMES_GAME_URL) : '';
  return ({
  ...(crazyGames ? { base: './', plugins: [{
    name: 'crazygames-html',
    transformIndexHtml: { order: 'pre' as const, handler: (html: string) => crazyGamesHtml(html, !!publicUrl) },
  }] } : {}),

  define: {
    CRAZYGAMES_BUILD: JSON.stringify(crazyGames),
    CRAZYGAMES_PUBLIC_URL: JSON.stringify(publicUrl),
    APP_VERSION: JSON.stringify(`v${releaseVersion} · ${built}`),
    DEVLOG_BRANCH: JSON.stringify(branch),
    EGO_TEST_PREVIEW: JSON.stringify(!crazyGames && process.env.VERCEL_ENV === 'preview'),
  },
  server: { port: 5174 },
  worker: { format: 'es' },
  // two pages: the game, and the dimension it opens in a frame (src/realms/dimension.ts)
  build: { rollupOptions: { input: { main: fileURLToPath(new URL('./index.html', import.meta.url)), dimension: fileURLToPath(new URL('./dimension.html', import.meta.url)) } } },
  // whole worlds of ten floors take a few seconds to carve: a generous default timeout
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 60000 },
} as any);
});
