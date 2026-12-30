const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export const qualityQA = params.has('test') && params.get('test') !== 'ego' && params.get('quality') === 'qa'
  && !['sandbox', 'lab', 'gallery', 'ego', 'sky'].some(k => params.has(k));
const qualityParity = qualityQA && params.get('parity') !== 'off';
export const qualityBatches = qualityParity && params.get('batches') !== 'off';
export const qualityUploads = qualityParity && params.get('uploads') !== 'off';
export const qualityObserve = qualityQA && params.has('observe');
export const qualityPixels = qualityQA && params.get('pixels') !== 'off';
export const qualityDecor = qualityQA && params.get('decor') !== 'off';
