import { strike } from '../ego/score-design/instrument';
import { practicePickup } from '../ego/score-design/practice-pickup';

/** Play the composer's pickup gesture into the native SFX master at the voice's current gain. */
export function playPracticePickup(ctx: BaseAudioContext, master: AudioNode, level: number): void {
  strike(ctx, master, practicePickup, ctx.currentTime, 0, level);
}
