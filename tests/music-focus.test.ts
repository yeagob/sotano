import { beforeAll, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ ctx: null as null | { state: string; suspend: () => Promise<void>; resume: () => Promise<void> } }));
vi.mock('../src/audio/sfx', () => ({ audioContext: () => fake.ctx }));

const handlers = new Map<string, () => void>();
const doc = { hidden: false, addEventListener: (type: string, fn: () => void) => handlers.set(`doc:${type}`, fn) };

let music: typeof import('../src/audio/music').music;

beforeAll(async () => {
  vi.stubGlobal('window', { addEventListener: (type: string, fn: () => void) => handlers.set(type, fn) });
  vi.stubGlobal('document', doc);
  vi.stubGlobal('fetch', () => Promise.reject(new Error('no manifest in this test')));
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  fake.ctx = {
    state: 'running',
    currentTime: 0,
    destination: {},
    createGain: () => ({ gain: param(), connect() { return this; } }),
    suspend: async () => { fake.ctx!.state = 'suspended'; },
    resume: async () => { fake.ctx!.state = 'running'; },
  } as never;
  ({ music } = await import('../src/audio/music'));
  music.runStart();
});

const flush = () => new Promise(r => setTimeout(r, 0));

describe('music holds', () => {
  it('stops the clock while a reason stands and lets it go on when the reason is gone', async () => {
    music.hold('pause', true);
    await flush();
    expect(fake.ctx!.state).toBe('suspended');
    music.hold('pause', false);
    await flush();
    expect(fake.ctx!.state).toBe('running');
  });

  it('keeps the clock stopped until every reason is gone', async () => {
    music.hold('blur', true);
    music.hold('pause', true);
    music.hold('blur', false);
    await flush();
    expect(fake.ctx!.state).toBe('suspended');
    music.hold('pause', false);
    await flush();
    expect(fake.ctx!.state).toBe('running');
  });

  it('holds on a lost window focus and on a hidden page, and lets go when they come back', async () => {
    handlers.get('blur')!();
    await flush();
    expect(fake.ctx!.state).toBe('suspended');
    handlers.get('focus')!();
    await flush();
    expect(fake.ctx!.state).toBe('running');

    doc.hidden = true;
    handlers.get('doc:visibilitychange')!();
    await flush();
    expect(fake.ctx!.state).toBe('suspended');
    doc.hidden = false;
    handlers.get('doc:visibilitychange')!();
    await flush();
    expect(fake.ctx!.state).toBe('running');
  });
});
