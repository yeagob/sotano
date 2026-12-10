import './overlay.css';
import { createEgoDialogue, type EgoSnapshot } from './cursor';
import { egoCopy, egoNumber } from './narration';
import { EGO_BEAT_COUNT, type EgoScript } from './protocol';

export interface EgoDialogueOverlayOptions {
  readonly snapshot?: unknown;
  readonly onSnapshot?: (snapshot: EgoSnapshot) => void;
  readonly onSpeaking?: (speaking: boolean) => void;
  readonly onUtterance?: (text: string) => void;
  readonly onComplete: () => void;
  readonly onPause?: () => void;
}
export interface EgoDialogueOverlay {
  dispose(): void;
  /** Called by the host for gamepad input edges, not every frame the stick is held. */
  navigate(delta: number): void;
  confirm(): void;
  getSnapshot(): EgoSnapshot;
}

/**
 * Independent bottom dialogue stage; the host freezes movement and enables its normal prompt input context.
 * Unlike a presence banner, this has its own persistent position, bounded speaking cues and ten steps.
 */
export function mountEgoDialogue(container: HTMLElement, script: EgoScript, options: EgoDialogueOverlayOptions): EgoDialogueOverlay {
  const doc = container.ownerDocument;
  const previous = doc.activeElement;
  const state = createEgoDialogue(script, options.snapshot);
  const copy = egoCopy(script.locale);
  const dialog = doc.createElement('section');
  dialog.className = 'ego-dialogue slate';
  dialog.lang = script.locale;
  dialog.dataset.menu = 'true';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'ego-dialogue-title');

  const header = doc.createElement('div');
  header.className = 'ego-dialogue__header';
  const title = doc.createElement('h2');
  title.id = 'ego-dialogue-title';
  title.textContent = copy.title;
  const progress = doc.createElement('p');
  progress.className = 'ego-dialogue__progress';
  header.append(title, progress);
  const passage = doc.createElement('div');
  passage.className = 'ego-dialogue__passage';
  passage.setAttribute('aria-live', 'polite');
  passage.setAttribute('aria-atomic', 'true');
  const line = doc.createElement('p');
  const question = doc.createElement('p');
  question.className = 'ego-dialogue__question';
  passage.append(line, question);
  const controls = doc.createElement('div');
  controls.className = 'ego-dialogue__choices';
  const buttons = [doc.createElement('button'), doc.createElement('button')] as const;
  buttons.forEach(b => {
    b.type = 'button';
    controls.append(b);
  });
  dialog.append(header, passage, controls);

  let selected = 0;
  let disposed = false;
  let speaking = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const speak = (next: boolean) => {
    if (next !== speaking) {
      speaking = next;
      options.onSpeaking?.(next);
    }
  };
  const dispose = () => {
    if (disposed) {
      return;
    }
    disposed = true;
    clearTimeout(timer);
    speak(false);
    options.onUtterance?.('');
    doc.removeEventListener('keydown', onKey, true);
    dialog.remove();
    if (previous instanceof HTMLElement && previous.isConnected) {
      previous.focus({ preventScroll: true });
    }
  };
  const focus = (index: number) => {
    selected = index;
    buttons[index].focus({ preventScroll: true });
  };
  const render = () => {
    const v = state.view();
    if (v.kind === 'done') {
      dispose();
      options.onComplete();
      return;
    }
    progress.hidden = v.kind === 'closing';
    progress.textContent = v.kind === 'choice'
      ? copy.progress.replace('{n}', egoNumber(script.locale, v.step)).replace('{total}', egoNumber(script.locale, EGO_BEAT_COUNT))
      : '';
    line.textContent = v.line;
    question.hidden = v.kind === 'closing';
    question.textContent = v.kind === 'choice' ? v.question : '';
    passage.scrollTop = 0;
    buttons[0].textContent = v.kind === 'choice' ? v.labels[0] : copy.continue;
    buttons[1].textContent = v.kind === 'choice' ? v.labels[1] : '';
    buttons[1].hidden = v.kind === 'closing';
    focus(0);
    clearTimeout(timer);
    options.onUtterance?.(v.kind==='choice' ? v.line+' '+v.question : v.line);
    speak(true);
    timer = setTimeout(() => speak(false), Math.max(550, Math.min(2050, v.line.length * 22)));
  };
  const accept = (choice: 0 | 1) => {
    if (disposed) {
      return;
    }
    const mode = state.view().kind;
    const advanced = mode === 'choice' ? state.choose(choice) : mode === 'closing' && state.finish();
    if (advanced) {
      options.onSnapshot?.(state.snapshot());
      render();
    }
  };
  const navigate = (delta: number) => {
    if (!disposed && delta !== 0 && state.view().kind === 'choice') {
      focus(1 - selected);
    }
  };
  const confirm = () => accept(selected === 1 ? 1 : 0);
  function onKey(e: KeyboardEvent) {
    if (!disposed && (e.key === 'PageDown' || e.key === 'PageUp') && passage.scrollHeight > passage.clientHeight) {
      // Read long, scrollable landscape copy without leaving the focused choice.
      e.preventDefault();
      e.stopImmediatePropagation();
      passage.scrollTop += e.key === 'PageDown' ? passage.clientHeight : -passage.clientHeight;
      return;
    }
    if (disposed || !['Tab', 'ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Enter', ' ', 'Escape'].includes(e.key)) {
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
      return;
    }
    switch (e.key) {
      case 'Enter': case ' ': confirm(); break;
      case 'Escape': options.onPause?.(); break;
      case 'ArrowDown': case 'ArrowRight': navigate(1); break;
      case 'ArrowUp': case 'ArrowLeft': navigate(-1); break;
      case 'Tab': navigate(e.shiftKey ? -1 : 1); break;
    }
  }
  buttons[0].addEventListener('focus', () => { selected = 0; });
  buttons[1].addEventListener('focus', () => { selected = 1; });
  buttons[0].addEventListener('click', () => accept(0));
  buttons[1].addEventListener('click', () => accept(1));

  container.append(dialog);
  doc.addEventListener('keydown', onKey, true);
  render();
  return { dispose, navigate, confirm, getSnapshot: state.snapshot };
}
