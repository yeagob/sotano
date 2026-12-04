// The save file's envelope (docs/design/not-built/progression/RUN-SAVE.md §8): the round trip, every reason a bad file
// is refused with, and the caps. In-memory bytes only; no DOM, no storage.

import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave, FILE_VERSION, type FileLimits } from '../src/save/file';

const META = { v: 3, staircase: true, roots: { page: 2 }, achievements: { 'first-brew': 1000 }, counts: { 'meditation.ground': 2 } };
const PHOTOS = { v: 1, photos: [{ id: 'p1', slot: 0, floor: 1, at: 7, src: 'data:image/jpeg;base64,AAAA' }] };
const RUN = { runVersion: 1, genVersion: 46, floor: 3 };

/** The envelope around a body the test writes itself: magic, file version, gzip of the body. */
async function envelope(body: Uint8Array, version = FILE_VERSION): Promise<Uint8Array> {
  const gz = new Uint8Array(await new Response(new Blob([body as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  const out = new Uint8Array(10 + gz.byteLength);
  out.set(new TextEncoder().encode('ROOTSAVE'), 0);
  new DataView(out.buffer).setUint16(8, version, true);
  out.set(gz, 10);
  return out;
}

const json = (s: string) => new TextEncoder().encode(s);

describe('save file: round trip', () => {
  it('writes the magic, the file version and a gzip body, and reads back the three parts', async () => {
    const bytes = await encodeSave({ meta: META, photos: PHOTOS, run: RUN });
    expect(new TextDecoder().decode(bytes.subarray(0, 8))).toBe('ROOTSAVE');
    expect(new DataView(bytes.buffer, bytes.byteOffset).getUint16(8, true)).toBe(FILE_VERSION);
    expect(bytes[10]).toBe(0x1f); // gzip magic
    expect(bytes[11]).toBe(0x8b);

    const got = await decodeSave(bytes);
    expect(got).toEqual({ ok: true, meta: META, photos: PHOTOS, run: RUN, fileVersion: FILE_VERSION });
  });

  it('leaves photos and run out when the parts are not given', async () => {
    const got = await decodeSave(await encodeSave({ meta: META }));
    expect(got.ok).toBe(true);
    if (!got.ok) return;
    expect(got.meta).toEqual(META);
    expect(got.photos).toBeUndefined();
    expect(got.run).toBeUndefined();
  });
});

describe('save file: refusals, in the order of RUN-SAVE §8', () => {
  it('refuses a file over the size cap before reading it', async () => {
    const bytes = await encodeSave({ meta: META });
    expect(await decodeSave(bytes, { maxBytes: bytes.byteLength - 1, maxInflated: 1 << 20 })).toEqual({ ok: false, reason: 'tooLarge' });
  });

  it('refuses fewer than 10 bytes as not a save', async () => {
    expect(await decodeSave(new Uint8Array(0))).toEqual({ ok: false, reason: 'notASave' });
    expect(await decodeSave(new Uint8Array(9))).toEqual({ ok: false, reason: 'notASave' });
    expect(await decodeSave(new TextEncoder().encode('ROOTSAVE'))).toEqual({ ok: false, reason: 'notASave' });
  });

  it('refuses a wrong magic as not a save', async () => {
    const bytes = await encodeSave({ meta: META });
    bytes[7] = 0x58; // ROOTSAVX
    expect(await decodeSave(bytes)).toEqual({ ok: false, reason: 'notASave' });
    expect(await decodeSave(json('{"meta":{}}  padding'))).toEqual({ ok: false, reason: 'notASave' });
  });

  it('refuses a file version higher than this build as newer', async () => {
    const bytes = await encodeSave({ meta: META });
    new DataView(bytes.buffer).setUint16(8, FILE_VERSION + 1, true);
    expect(await decodeSave(bytes)).toEqual({ ok: false, reason: 'newer' });
  });

  it('does not refuse a meta version higher than this build here (the import plan does)', async () => {
    const got = await decodeSave(await encodeSave({ meta: { v: 99 } }));
    expect(got.ok).toBe(true);
  });

  it('refuses a truncated gzip stream as corrupt', async () => {
    const bytes = await encodeSave({ meta: META, photos: PHOTOS });
    expect(await decodeSave(bytes.subarray(0, bytes.byteLength - 8))).toEqual({ ok: false, reason: 'corrupt' });
  });

  it('refuses garbage bytes after the header as corrupt', async () => {
    const bytes = new Uint8Array(10 + 64);
    bytes.set(new TextEncoder().encode('ROOTSAVE'), 0);
    new DataView(bytes.buffer).setUint16(8, FILE_VERSION, true);
    for (let i = 10; i < bytes.length; i++) bytes[i] = (i * 37) & 0xff;
    expect(await decodeSave(bytes)).toEqual({ ok: false, reason: 'corrupt' });
  });

  it('refuses a body that inflates past the cap as corrupt (a compressed bomb)', async () => {
    const big = { meta: META, photos: { v: 1, photos: [] }, run: { pad: 'x'.repeat(5000) } };
    const bytes = await encodeSave(big);
    const small: FileLimits = { maxBytes: 1 << 20, maxInflated: 1000 };
    expect(await decodeSave(bytes, small)).toEqual({ ok: false, reason: 'corrupt' });
    expect((await decodeSave(bytes)).ok).toBe(true);
  });

  it('refuses a body that is not UTF-8 as corrupt', async () => {
    expect(await decodeSave(await envelope(new Uint8Array([0x7b, 0x22, 0xff, 0xfe, 0x22, 0x3a, 0x31, 0x7d])))).toEqual({ ok: false, reason: 'corrupt' });
  });

  it('refuses JSON that does not parse as corrupt', async () => {
    expect(await decodeSave(await envelope(json('{"meta": ')))).toEqual({ ok: false, reason: 'corrupt' });
  });

  it('refuses JSON whose top is not an object as corrupt', async () => {
    for (const text of ['[1,2]', '"text"', 'null', '42', 'true']) {
      expect(await decodeSave(await envelope(json(text)))).toEqual({ ok: false, reason: 'corrupt' });
    }
  });

  it('refuses a file without a meta object as corrupt', async () => {
    expect(await decodeSave(await envelope(json('{"photos":{"v":1,"photos":[]}}')))).toEqual({ ok: false, reason: 'corrupt' });
    expect(await decodeSave(await envelope(json('{"meta":"three"}')))).toEqual({ ok: false, reason: 'corrupt' });
  });

  it('never throws, whatever bytes it is given', async () => {
    const inputs: Uint8Array[] = [];
    for (let n = 0; n < 40; n++) {
      const b = new Uint8Array(n);
      for (let i = 0; i < n; i++) b[i] = (i * 131 + n) & 0xff;
      inputs.push(b);
    }
    for (const b of inputs) {
      const got = await decodeSave(b);
      expect(got.ok).toBe(false);
    }
  });
});
