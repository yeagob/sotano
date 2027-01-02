import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: here('./'),
  publicDir: here('./public'),
  define: { APP_VERSION: JSON.stringify('nuez'), DEVLOG_BRANCH: JSON.stringify(''), EGO_TEST_PREVIEW: 'false' },
  server: { port: 5190, fs: { allow: [here('../../')] } },
  worker: { format: 'es' },
  build: { outDir: here('./dist'), emptyOutDir: true },
} as any);
