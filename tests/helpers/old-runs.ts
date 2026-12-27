import { readFileSync, readdirSync } from 'node:fs';
import { GEN_VERSION } from '../../src/core/seed';
import { decodeSave, gzip } from '../../src/save/file';
import type { StoredRun } from '../../src/save/run-store';

type Any = any;
const FOLDER = new URL('../fixtures/old-runs/', import.meta.url);

export const OLD_RUNS: readonly string[] = readdirSync(FOLDER).filter(f => f.endsWith('.rootsave')).map(f => f.replace('.rootsave', ''))
  .filter(name => Number(name.slice(1).split('-')[0]) < GEN_VERSION);

export async function oldRunPart(name: string): Promise<Any> {
  const file = await decodeSave(new Uint8Array(readFileSync(new URL(`${name}.rootsave`, FOLDER))));
  if (!file.ok) throw new Error(`${name}: ${file.reason}`);
  return structuredClone(file.run);
}

export const oldRun = async (name: string): Promise<Any> => (await oldRunPart(name)).snapshot;

export async function stored(raw: Any): Promise<StoredRun> {
  return { header: { ...raw.header }, bytes: await gzip(new TextEncoder().encode(JSON.stringify(raw))) };
}
