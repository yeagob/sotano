const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const automated = typeof navigator !== 'undefined' && !!navigator.webdriver;
export const qualityOn = typeof location !== 'undefined' && params.get('test') !== 'ego' && params.get('quality') !== 'off'
  && (!automated || params.has('quality')) && !['sandbox', 'lab', 'gallery', 'ego', 'sky'].some(k => params.has(k));
export const qualityQA = qualityOn && params.has('test') && params.get('quality') === 'qa';
const qualityParity = qualityQA && params.get('parity') !== 'off';
export const qualityBatches = qualityParity && params.get('batches') !== 'off';
export const qualityUploads = qualityParity && params.get('uploads') !== 'off';
export const qualityObserve = qualityQA && params.has('observe');
export const qualityPixels = qualityOn && !(qualityQA && params.get('pixels') === 'off');
export const qualityDecor = qualityOn && !(qualityQA && params.get('decor') === 'off');
