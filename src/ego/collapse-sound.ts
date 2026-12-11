// The score shares the existing unlocked, muted SFX bus and the original collapse clock.
import type { CollapseCue } from './collapse-plan';
import { EgoScorePlayer } from './score-player';
export class CollapseSound {
  private readonly score = new EgoScorePlayer();
  play(cue: CollapseCue) { this.score.play(cue); }
  dispose() { this.score.dispose(); }
}
