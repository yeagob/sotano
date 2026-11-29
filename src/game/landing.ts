import { type Bus, isMuted, onMixChange, toggleMuted } from '../audio/mix';
import type { HudIcon } from '../content/hud-icons';
import { onLocaleChange, t } from '../i18n';
import { activeDevice, onDeviceChange } from '../input/input';
import { hudIconUrl } from '../render/icons';
import type { Game } from './game';
import { muteLabelKey } from './mute-buttons';

const COFFEE: HudIcon = {
  rows: [
    '...s..s.....',
    '..s..s......',
    '...s..s.....',
    'pppppppppp..',
    'pccccccccp..',
    'ppppppppppd.',
    'pppppppppp.d',
    'pppppppppp.d',
    'ppppppppppd.',
    '.ppppppppd..',
    '..dddddd....',
  ],
  palette: { p: 'bone.paper', d: 'bone.dim', c: 'mat.crate.base', s: 'bone.dim' },
};

// a ladybird in the room's own colours: a red shell split down the middle with black spots,
// a black head with two eyes and bone antennae, and bone legs at the sides of the shell
const BUG: HudIcon = {
  rows: [
    '..b......b..',
    '...b....b...',
    '....kkkk....',
    '...kpkkpk...',
    '.kkkkkkkkkk.',
    'bkhhhkkhhhkb',
    'khhkhhhhkhhk',
    'bkhhhkkhhhkb',
    'khhkhhhhkhhk',
    'bkhhhkkhhhkb',
    '.kkkkkkkkkk.',
    '..kkkkkkkk..',
  ],
  palette: { k: 'ink.void', h: 'life.heart', b: 'bone.dim', p: 'bone.paper' },
};

export function initLanding(game: Game) {
  document.documentElement.style.setProperty('--ico-coffee', `url("${hudIconUrl(COFFEE)}")`);
  document.documentElement.style.setProperty('--ico-bug', `url("${hudIconUrl(BUG)}")`);
  const coffee = document.querySelector<HTMLElement>('#overlay .coffee');
  const bug = document.querySelector<HTMLElement>('#overlay .bug');
  const newRun = document.getElementById('newrun');
  // the two mute switches (#217): each button names its bus and shows its state; a change from anywhere redraws them
  const muteButtons = [...document.querySelectorAll<HTMLButtonElement>('#sound button[data-bus]')];
  const renderMute = () => {
    for (const b of muteButtons) {
      const bus = b.dataset.bus as Bus;
      const muted = isMuted(bus);
      b.textContent = t(muteLabelKey(bus, muted));
      b.setAttribute('aria-pressed', String(!muted));
    }
  };
  for (const b of muteButtons) {
    b.addEventListener('click', e => {
      e.stopPropagation();
      toggleMuted(b.dataset.bus as Bus);
    });
    // Enter and Space press the focused switch; they must not reach the game, where confirm resumes play from the menu
    b.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'Space') e.stopPropagation(); });
  }
  onMixChange(renderMute);
  const render = () => {
    renderMute();
    const label = t('intro.coffee');
    if (coffee) { coffee.title = label; coffee.setAttribute('aria-label', label); }
    const bugLabel = t('intro.bug');
    if (bug) { bug.title = bugLabel; bug.setAttribute('aria-label', bugLabel); }
    if (newRun) newRun.textContent = t(activeDevice() === 'gamepad' ? 'pause.newRun.pad' : 'pause.newRun');
  };
  render();
  onLocaleChange(render);
  onDeviceChange(render);
  // a press anywhere in #overlay keeps the mouse (data-menu, input.ts capturesMouse); a link's click is not a tap to resume
  addEventListener('click', e => {
    if ((e.target as HTMLElement | null)?.closest?.('#overlay a')) e.stopPropagation();
  }, true);
  newRun?.addEventListener('click', e => {
    e.stopPropagation();
    game.act('restart');
    game.act('resume');
  });
}
