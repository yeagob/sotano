import { describe, expect, it } from 'vitest';
import { muteLabelKey } from '../src/game/mute-buttons';

describe('mute switch labels (issue #217)', () => {
  it('says on while the bus sounds and off once the player mutes it', () => {
    expect(muteLabelKey('music', false)).toBe('intro.music.on');
    expect(muteLabelKey('music', true)).toBe('intro.music.off');
    expect(muteLabelKey('sfx', false)).toBe('intro.effects.on');
    expect(muteLabelKey('sfx', true)).toBe('intro.effects.off');
  });
});
