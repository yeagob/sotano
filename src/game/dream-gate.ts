import { t } from '../i18n';
import { rootFrame } from '../render/root-frame';

const SPEAKER = '<path d="M3 9h4l5-4v14l-5-4H3z"/><path class="waves" d="M15 8q5 4 0 8m3-11q8 7 0 14"/><path class="slash" d="m15 8 7 8m0-8-7 8"/>';

export interface DreamGate { root: HTMLElement; sound: HTMLButtonElement }

export function dreamGate(): DreamGate {
  const root = document.createElement('div'), start = document.createElement('button'), sound = document.createElement('button');
  root.className = 'gate';
  start.type = sound.type = 'button';
  start.className = 'begin';
  const word = document.createElement('span');
  word.textContent = t('dream.start');
  start.append(rootFrame(), word);
  sound.className = 'utility sound';
  sound.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SPEAKER}</svg>`;
  root.append(start, sound);
  return { root, sound };
}
