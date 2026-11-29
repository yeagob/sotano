// The spinner (the sotano-realms skill): the only loading screen. It is the page's own `#loading` element (index.html), shown
// at the first start and again while a realm is built. It has no words; only a failure to start writes text into it.

import type { Spinner } from './loader';

export function pageSpinner(doc: Document = document): Spinner {
  const el = () => doc.getElementById('loading');
  return {
    show: () => { el()?.classList.remove('hide'); },
    hide: () => { el()?.classList.add('hide'); },
  };
}
