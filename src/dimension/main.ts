// The dimension's page (dimension.html): the language first, from the same choice the game saved, then the world.
// The world itself is src/dimension/game.js, a copy of the owner's statue game brought in as the dimension
// (docs/architecture/REALMS.md, docs/design/built/levels/DIMENSION.md).

import { setLocale, t } from '../i18n';
import { applyDom, browserLocale } from '../i18n/dom';

setLocale(browserLocale());
applyDom(document.body);
document.documentElement.lang = browserLocale();
document.title = t('dimension.title');

void import('./game.js');
