export class ScreenAwake {
  private lock: WakeLockSentinel | null = null;
  private wanted = false;
  private asking = false;

  constructor(private readonly page: Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'> = document, private readonly wake: WakeLock | undefined = navigator.wakeLock) {}

  private readonly ask = () => {
    if (!this.wanted || this.asking || !this.wake || this.page.visibilityState !== 'visible' || (this.lock && !this.lock.released)) return;
    this.asking = true;
    this.wake.request('screen').then(lock => {
      if (this.wanted) this.lock = lock;
      else void lock.release();
    }).catch(() => {}).finally(() => { this.asking = false; });
  };

  hold() {
    if (!this.wanted) this.page.addEventListener('visibilitychange', this.ask);
    this.wanted = true;
    this.ask();
  }

  release() {
    this.wanted = false;
    this.page.removeEventListener('visibilitychange', this.ask);
    void this.lock?.release();
    this.lock = null;
  }
}
