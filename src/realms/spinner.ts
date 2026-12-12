import type { Spinner } from './loader';

export function pageSpinner(doc: Document = document): Spinner {
  const el = () => doc.getElementById('loading');
  return {
    show: () => {
      const loading = el();
      if (!loading) return;
      loading.dataset.mode = 'realm';
      loading.querySelector('progress')?.removeAttribute('value');
      loading.classList.remove('hide');
    },
    hide: () => { el()?.classList.add('hide'); },
  };
}
