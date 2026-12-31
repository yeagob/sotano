import { qualityOn } from './render/quality-flags';
import { observeBoot } from './render/frame-sampler';
import { browserLanguage, preferredLocales, savedLocale } from './i18n/startup';
import { bootScreen } from './realms/boot-screen';

const screen = bootScreen();
const timing = qualityOn ? observeBoot(true) : undefined;
const language = preferredLocales(location.search, savedLocale(), browserLanguage()).find(code => code === 'en' || code === 'es');
const spanish = language === 'es';
if (spanish) document.getElementById('loading-progress')?.setAttribute('aria-label', 'Cargando…');
screen.describe(spanish);
void import('./main').then(async ({ boot, bootFailure }) => {
  screen.complete('module');
  timing?.mark('module');
  try {
    await boot(screen, timing);
  } catch (error) {
    console.error(error);
    screen.fail(bootFailure(error));
  }
}).catch(error => {
  console.error(error);
  screen.fail(spanish ? 'No se pudo cargar el juego. Vuelve a intentarlo.' : 'The game could not load. Please try again.');
  const retry = document.querySelector('#loading-retry');
  if (retry && spanish) retry.textContent = 'Reintentar';
}).finally(() => timing?.stop());
