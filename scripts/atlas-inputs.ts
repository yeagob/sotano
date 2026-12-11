import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
export const atlasStamp = new URL('../assets-source/atlas-umbral.sha256', import.meta.url);

export function atlasInputsDigest() {
  const sources = new Map<string, string>();
  function visit(file: string) {
    if (sources.has(file)) return;
    const source = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
    sources.set(file, source);
    // The generator is a static graph of relative TypeScript imports. Ignore packages like three.js.
    for (const [, fileName] of source.matchAll(/^(?:import|export)[^'";]*?(?:from\s*)?['"](\.[^'"]+)['"]/gm)) {
      const stem = resolve(dirname(file), fileName);
      const found = [stem + '.ts', resolve(stem, 'index.ts')].find(existsSync);
      if (!found) throw new Error(`Cannot resolve ${fileName} from ${dirname(file)}`);
      visit(found);
    }
  }
  visit(resolve(root, 'src/render/atlas.ts'));
  const hash = createHash('sha256');
  for (const file of [...sources.keys()].sort()) hash.update(relative(root, file).replaceAll('\\', '/')).update('\0').update(sources.get(file)!).update('\0');
  return hash.digest('hex');
}
