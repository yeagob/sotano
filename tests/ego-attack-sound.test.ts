import { beforeEach, describe, expect, it, vi } from 'vitest';

const backend = vi.hoisted(() => ({ context: vi.fn(), output: vi.fn() }));
vi.mock('../src/audio/sfx', () => ({ audioContext: backend.context, effectsOut: backend.output }));

import { EgoAttackSound } from '../src/ego/attack-sound';

function param() {
  return { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(),
    cancelAndHoldAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() };
}
function node() {
  return { connect: vi.fn((dest: unknown) => dest), disconnect: vi.fn() };
}
function fixture() {
  const oscillators: ReturnType<typeof oscillator>[] = [];
  const filters: ReturnType<typeof filter>[] = [];
  function oscillator() {
    return { ...node(), frequency: param(), start: vi.fn(), stop: vi.fn(), onended: () => {} };
  }
  function filter() {
    return { ...node(), type: '', Q: param(), frequency: param() };
  }
  const context = {
    state: 'running', currentTime: 2,
    createGain: vi.fn(() => ({ ...node(), gain: param(), context })),
    createStereoPanner: vi.fn(() => ({ ...node(), pan: param() })),
    createOscillator: () => { const o = oscillator(); oscillators.push(o); return o; },
    createBiquadFilter: () => { const f = filter(); filters.push(f); return f; },
  };
  backend.context.mockReturnValue(context);
  backend.output.mockReturnValue(node());
  return { context, oscillators, filters };
}

describe('Ego attack sound', () => {
  beforeEach(() => vi.resetAllMocks());

  it('does not open a second context or schedule sound before native unlock', () => {
    const sound = new EgoAttackSound();
    sound.play('voice');
    const { context, oscillators } = fixture();
    context.state = 'suspended';
    sound.play('voice');
    expect(context.createGain).not.toHaveBeenCalled();
    expect(oscillators).toHaveLength(0);
  });

  it('voices the attack with three moving vowel bands, and suppresses repeated phase cues', () => {
    const { context, oscillators, filters } = fixture();
    const sound = new EgoAttackSound();
    sound.play('voice', 4);
    sound.play('voice');
    expect(oscillators).toHaveLength(3);
    expect(filters.map((f) => f.type)).toEqual(['bandpass', 'bandpass', 'bandpass']);
    expect(filters.every((f) => f.frequency.exponentialRampToValueAtTime.mock.calls.length === 2)).toBe(true);
    expect(context.createStereoPanner.mock.results[0].value.pan.value).toBe(1);
    expect(oscillators.every((o) => o.stop.mock.calls[0][0] < 3)).toBe(true);
    for (const osc of oscillators) { osc.onended(); }
    expect(context.createStereoPanner.mock.results[0].value.disconnect).toHaveBeenCalledOnce();
    sound.play('voice');
    expect(oscillators).toHaveLength(6);
  });

  it('cuts the wind-up on charge, and cuts the charge on a positive stop', () => {
    const { oscillators, context } = fixture();
    const sound = new EgoAttackSound();
    sound.play('windup');
    context.currentTime = 2.4;
    sound.play('charge');
    expect(oscillators[0].stop.mock.calls[1][0]).toBeCloseTo(2.43);
    context.currentTime = 2.5;
    sound.play('brake');
    expect(oscillators[2].stop.mock.calls[1][0]).toBeCloseTo(2.53);
    expect(oscillators[4].stop).toHaveBeenCalledOnce();
    sound.dispose();
    expect(oscillators[4].stop.mock.calls[1][0]).toBeCloseTo(2.53);
  });
});
