export interface ScrollBox { scrollTop: number; clientHeight: number; scrollHeight: number }

const MIN_THUMB = 28;

export function thumbOf(box: ScrollBox, track: number): { size: number; top: number } | null {
  const range = box.scrollHeight - box.clientHeight;
  if (range <= 1 || track <= 0) return null;
  const size = Math.min(track, Math.max(MIN_THUMB, track * box.clientHeight / box.scrollHeight));
  return { size, top: (track - size) * Math.max(0, Math.min(1, box.scrollTop / range)) };
}

export function scrollTopAt(box: ScrollBox, track: number, thumbTop: number): number {
  const thumb = thumbOf(box, track);
  if (!thumb || track <= thumb.size) return 0;
  return Math.max(0, Math.min(1, thumbTop / (track - thumb.size))) * (box.scrollHeight - box.clientHeight);
}

export class ScrollBar {
  private readonly thumb = document.createElement('i');
  private readonly watch = new ResizeObserver(() => this.update());
  private grab: number | null = null;

  constructor(private readonly box: HTMLElement, private readonly track: HTMLElement) {
    track.replaceChildren(this.thumb);
    box.addEventListener('scroll', () => this.update(), { passive: true });
    track.addEventListener('pointerdown', e => this.press(e));
    track.addEventListener('pointermove', e => { if (this.grab !== null) this.moveTo(e.clientY); });
    for (const type of ['pointerup', 'pointercancel'] as const) track.addEventListener(type, () => { this.grab = null; });
    for (const el of [box, track, ...box.children]) this.watch.observe(el);
    this.update();
  }

  update(): void {
    const thumb = thumbOf(this.box, this.track.clientHeight);
    this.track.classList.toggle('on', thumb !== null);
    if (!thumb) return;
    this.thumb.style.height = `${thumb.size}px`;
    this.thumb.style.transform = `translateY(${thumb.top}px)`;
  }

  dispose(): void {
    this.watch.disconnect();
  }

  private press(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    const at = this.thumb.getBoundingClientRect();
    this.grab = e.clientY >= at.top && e.clientY <= at.bottom ? e.clientY - at.top : at.height / 2;
    this.track.setPointerCapture(e.pointerId);
    this.moveTo(e.clientY);
  }

  private moveTo(y: number): void {
    const top = y - this.track.getBoundingClientRect().top - (this.grab ?? 0);
    this.box.scrollTop = scrollTopAt(this.box, this.track.clientHeight, top);
  }
}
