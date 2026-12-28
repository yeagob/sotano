export interface ChainVoice {
  ramp(level: number, seconds: number): void;
  release(at: number, seconds: number): void;
}

export interface ChainOutput {
  now(): number;
  want(index: number): void;
  ready(index: number): boolean;
  start(index: number, at: number, fadeIn: number): ChainVoice;
}

export const SONG_CHAIN = {
  AHEAD_S: 0.6,
  PRELOAD_S: 9,
  FADE_OUT_S: 3,
  RECOVER_S: 0.3,
  ENTER_S: 0.005,
  JOIN_S: 0.05,
  LEAD_S: 0.03,
} as const;

export type SongMode = 'loop' | 'climb';

export class SongChain {
  private index = -1;
  private endsAt = 0;
  private voice: ChainVoice | null = null;
  private following: { index: number; at: number; voice: ChainVoice } | null = null;
  private wanted: number | null = null;
  private limit: number;
  private fading = false;

  constructor(private readonly out: ChainOutput, private readonly lengths: readonly number[], readonly mode: SongMode) {
    this.limit = mode === 'loop' ? lengths.length - 1 : -1;
    if (mode === 'loop') this.begin(0);
    else out.want(0);
  }

  get playing(): number | null { return this.voice ? this.index : null; }
  private get last(): boolean { return this.index === this.lengths.length - 1; }
  get fadingOut(): boolean { return this.fading; }

  reach(checkpoint: number): void {
    if (this.mode !== 'climb' || checkpoint < 0 || checkpoint >= this.lengths.length) return;
    if (this.voice || this.wanted !== null) this.limit = Math.max(this.limit, checkpoint);
    else { this.limit = checkpoint; this.begin(checkpoint); }
  }

  update(): void {
    const now = this.out.now();
    if (this.following && now >= this.following.at) {
      const f = this.following;
      this.voice = f.voice;
      this.index = f.index;
      this.endsAt = f.at + this.lengths[f.index];
      this.following = null;
      this.fading = false;
    }
    if (this.voice && now >= this.endsAt && !this.following) {
      const next = this.nextIndex();
      if (!this.last) this.voice.release(now, SONG_CHAIN.JOIN_S);
      this.voice = null;
      this.fading = false;
      if (next !== null) this.begin(next);
    }
    if (this.voice) this.link(now);
    if (this.wanted !== null && !this.voice && this.out.ready(this.wanted)) {
      const index = this.wanted, at = now + SONG_CHAIN.LEAD_S;
      this.wanted = null;
      this.index = index;
      this.voice = this.out.start(index, at, SONG_CHAIN.ENTER_S);
      this.endsAt = at + this.lengths[index];
    }
  }

  stop(seconds: number): void {
    const now = this.out.now();
    this.voice?.release(now, seconds);
    this.following?.voice.release(now, seconds);
    this.voice = this.following = null;
    this.wanted = null;
    this.fading = false;
  }

  private begin(index: number): void {
    this.wanted = index;
    this.out.want(index);
  }

  private nextIndex(): number | null {
    if (this.index < this.limit) return this.index + 1;
    return this.mode === 'loop' ? 0 : null;
  }

  private link(now: number): void {
    if (this.following || !this.voice) return;
    const left = this.endsAt - now, next = this.nextIndex();
    if (left <= SONG_CHAIN.PRELOAD_S) {
      if (next !== null) this.out.want(next);
      else if (!this.last) this.out.want(this.index + 1);
    }
    if (next === null) {
      if (!this.fading && !this.last && left <= SONG_CHAIN.FADE_OUT_S) {
        this.fading = true;
        this.voice.ramp(0, left);
      }
      return;
    }
    if (this.fading) {
      this.fading = false;
      this.voice.ramp(1, Math.min(SONG_CHAIN.RECOVER_S, Math.max(0.02, left)));
    }
    if (left > SONG_CHAIN.AHEAD_S || !this.out.ready(next)) return;
    this.following = { index: next, at: this.endsAt, voice: this.out.start(next, this.endsAt, this.last ? SONG_CHAIN.ENTER_S : SONG_CHAIN.JOIN_S) };
    if (!this.last) this.voice.release(this.endsAt, SONG_CHAIN.JOIN_S);
  }
}
