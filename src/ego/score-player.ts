// Game-owned playback of Astra's independent score: one shared unlocked SFX bus, bounded overlap and explicit cancellation.
import { audioContext, effectsOut } from '../audio/sfx';
import { strike, type SoundHandle } from './score-design/instrument';
import { egoScore, type EgoSound } from './score-design/ego-score';

export class EgoScorePlayer {
  private handles: SoundHandle[] = [];
  play(cue: EgoSound, pan = 0, detached = false): void {
    const ctx = audioContext(), bus = effectsOut();
    if (!ctx || ctx.state !== 'running' || !bus) return;
    if (!detached) {
      while (this.handles.length >= 5) this.handles.shift()?.stop();
    }
    const handle = strike(ctx, bus, egoScore[cue], ctx.currentTime, pan);
    if (!detached) this.handles.push(handle);
  }
  dispose(): void { for (const handle of this.handles) handle.stop(); this.handles = []; }
}

// Driven by game time, not audio-clock timers: no burst of old sounds after pausing or restoring.
export class EgoScoreDirector {
  private presenceIn = 0;
  private sweepIn = 0;
  private releaseIndex = 0;
  private releasing = false;
  constructor(private readonly emit: (cue:EgoSound, pan?:number)=>void) {}
  combat(dt:number, attack:string, motion:string, speed:number, pan:number, hasCue:boolean):void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    this.presenceIn = Math.max(0, this.presenceIn - dt);
    this.sweepIn = Math.max(0, this.sweepIn - dt);
    if (attack !== 'idle' || hasCue) return;
    if (this.presenceIn === 0) { this.emit('presence', pan); this.presenceIn = 8; }
    if ((motion === 'sweep' || motion === 'weave') && speed >= 2.5 && this.sweepIn === 0) {
      this.emit('sweep', pan); this.sweepIn = 1.2;
    }
  }
  release(elapsed:number):void {
    if (!Number.isFinite(elapsed) || elapsed < 0) return;
    if (!this.releasing) { this.releasing = true; this.releaseIndex = 0; }
    const cues = [[0,'unbind'], [.72,'lift'], [1.86,'bloom']] as const;
    while (this.releaseIndex < cues.length && elapsed >= cues[this.releaseIndex][0]) {
      const [at, cue] = cues[this.releaseIndex++];
      if (elapsed - at <= .3) this.emit(cue);
    }
  }
  reset():void { this.presenceIn = this.sweepIn = this.releaseIndex = 0; this.releasing = false; }
}
