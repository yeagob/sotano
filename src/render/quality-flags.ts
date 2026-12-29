const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export const qualityQA = params.has('test') && params.get('test') !== 'ego' && params.get('quality') === 'qa'
  && !['sandbox', 'lab', 'gallery', 'ego', 'sky'].some(k => params.has(k));
export const qualityParity = qualityQA && params.get('parity') !== 'off';
export const qualityObserve = qualityQA && params.has('observe');
