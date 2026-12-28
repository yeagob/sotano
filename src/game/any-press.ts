export class AnyPress {
  private held: string | null = null;
  private closed = false;

  constructor(private readonly press: () => void, private readonly released: () => void) {
    addEventListener('keydown', this.down, true);
    addEventListener('keyup', this.up, true);
  }

  private readonly down = (e: KeyboardEvent) => {
    if (this.closed && e.code !== this.held) return;
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.code)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (this.closed || e.repeat) return;
    this.held = e.code;
    this.press();
  };

  private readonly up = (e: KeyboardEvent) => {
    if (e.code !== this.held) return;
    this.held = null;
    if (this.closed) this.unlisten();
  };

  private unlisten() {
    removeEventListener('keydown', this.down, true);
    removeEventListener('keyup', this.up, true);
    this.released();
  }

  close() {
    this.closed = true;
    if (this.held) addEventListener('blur', () => this.unlisten(), { once: true });
    else this.unlisten();
  }
}
