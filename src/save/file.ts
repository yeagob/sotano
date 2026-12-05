// The save file's envelope (docs/design/not-built/progression/RUN-SAVE.md §8): the 8 ASCII bytes `ROOTSAVE`, a 16-bit
// little-endian file version at offset 8, then a gzip stream (offset 10 to the end) of one UTF-8 JSON object
// `{ meta, photos?, run? }`. Pure: no DOM and no three.js. Reading never throws: a bad file is one reason.
//
// The file version is outside the compressed part, so a later version may change the compression. The meta and
// photos parts are read by meta-part.ts and the run part by transfer.ts; this module only checks the envelope.

export const FILE_VERSION = 1;
export const MAGIC = 'ROOTSAVE';

const MAGIC_BYTES = new TextEncoder().encode(MAGIC);
const VERSION_OFFSET = MAGIC_BYTES.length;
const HEADER_BYTES = VERSION_OFFSET + 2;

/** The caps of §8: refused before the body is read when the file is larger, and inflation stops past the second. */
export interface FileLimits {
  readonly maxBytes: number;
  readonly maxInflated: number;
}

export const FILE_LIMITS: FileLimits = { maxBytes: 8 * 1024 * 1024, maxInflated: 32 * 1024 * 1024 };

/** The parts of a save. `meta` is the save record as the store holds it; the others are optional. */
export interface SaveParts {
  meta: unknown;
  photos?: unknown;
  run?: unknown;
}

export type DecodeFailure = 'tooLarge' | 'notASave' | 'newer' | 'corrupt';

export type DecodeResult =
  | { ok: true; meta: unknown; photos?: unknown; run?: unknown; fileVersion: number }
  | { ok: false; reason: DecodeFailure };

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Writes the file. Rejects only if the platform cannot compress (the caller shows a toast); the size is the caller's to check. */
export async function encodeSave(parts: SaveParts): Promise<Uint8Array> {
  const json = JSON.stringify({ meta: parts.meta, photos: parts.photos, run: parts.run });
  const body = await gzip(new TextEncoder().encode(json));
  const out = new Uint8Array(HEADER_BYTES + body.byteLength);
  out.set(MAGIC_BYTES, 0);
  new DataView(out.buffer).setUint16(VERSION_OFFSET, FILE_VERSION, true);
  out.set(body, HEADER_BYTES);
  return out;
}

/** Reads a file. The checks run in the order of RUN-SAVE §8; the meta version is checked later, by the import plan. */
export async function decodeSave(bytes: Uint8Array, limits: FileLimits = FILE_LIMITS): Promise<DecodeResult> {
  try {
    if (bytes.byteLength > limits.maxBytes) return { ok: false, reason: 'tooLarge' };
    if (bytes.byteLength < HEADER_BYTES || !magicMatches(bytes)) return { ok: false, reason: 'notASave' };
    const fileVersion = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(VERSION_OFFSET, true);
    if (fileVersion > FILE_VERSION) return { ok: false, reason: 'newer' };
    if (fileVersion < 1) return { ok: false, reason: 'corrupt' };

    const inflated = await gunzip(bytes.subarray(HEADER_BYTES), limits.maxInflated);
    if (!inflated) return { ok: false, reason: 'corrupt' };
    const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(inflated));
    if (!isObj(data) || !isObj(data.meta)) return { ok: false, reason: 'corrupt' };
    return { ok: true, meta: data.meta, photos: data.photos, run: data.run, fileVersion };
  } catch {
    return { ok: false, reason: 'corrupt' };
  }
}

function magicMatches(bytes: Uint8Array): boolean {
  for (let i = 0; i < MAGIC_BYTES.length; i++) if (bytes[i] !== MAGIC_BYTES[i]) return false;
  return true;
}

/** Gzip of some bytes (the save file body, and the run store's bytes: run-bytes.ts). Rejects only if the platform cannot compress. */
export async function gzip(data: Uint8Array): Promise<Uint8Array> {
  const source = streamOf(data);
  return collect(source.pipeThrough(new CompressionStream('gzip')), Infinity) as Promise<Uint8Array>;
}

/** Inflates, or returns null when the output passes `limit` bytes. A truncated or garbage stream throws (the caller reads it as corrupt). */
export async function gunzip(data: Uint8Array, limit: number): Promise<Uint8Array | null> {
  return collect(streamOf(data).pipeThrough(new DecompressionStream('gzip')), limit);
}

function streamOf(data: Uint8Array): ReadableStream<Uint8Array<ArrayBuffer>> {
  return new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(controller) {
      controller.enqueue(data as Uint8Array<ArrayBuffer>);
      controller.close();
    },
  });
}

async function collect(stream: ReadableStream<Uint8Array>, limit: number): Promise<Uint8Array | null> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}
