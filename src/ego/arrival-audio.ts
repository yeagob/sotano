// Reverse construction reuses the native landing; the detached transient survives onGround's immediate dispose.
import { sfx } from '../audio/sfx';
import type { ArrivalCue } from './arrival-plan';
import { EgoScorePlayer } from './score-player';
export class EgoArrivalSound {
  private readonly score = new EgoScorePlayer();
  play(cue: ArrivalCue) {
    if (cue === 'ground') { sfx.land(2.2); this.score.play('ground', 0, true); return; }
    this.score.play(cue);
  }
  dispose() { this.score.dispose(); }
}
