import { bootScreen } from './realms/boot-screen';

const screen = bootScreen();
let saved: string | null = null;
try { saved = localStorage.getItem('sotano.locale'); } catch { /* Storage is optional in embeds. */ }
const language = [new URLSearchParams(location.search).get('lang'), saved, ...navigator.languages]
  .map(code => code?.toLowerCase().split(/[-_]/)[0])
  .find(code => code === 'en' || code === 'es');
const spanish = language === 'es';
if (spanish) document.getElementById('loading-progress')?.setAttribute('aria-label', 'Cargando…');
screen.describe(spanish);
void import('./main').then(async ({ boot, bootFailure }) => {
  screen.complete('module');
  try {
    await boot(screen);
  } catch (error) {
    console.error(error);
    screen.fail(bootFailure(error));
  }
}).catch(error => {
  console.error(error);
  screen.fail(spanish ? 'No se pudo cargar el juego. Vuelve a intentarlo.' : 'The game could not load. Please try again.');
  const retry = document.querySelector('#loading-retry');
  if (retry && spanish) retry.textContent = 'Reintentar';
});
