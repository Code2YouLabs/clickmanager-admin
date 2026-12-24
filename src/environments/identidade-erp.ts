export const identidadeErpIsolada = typeof document !== 'undefined'
  && document.querySelector('meta[name="clickmanager-identidade-erp"]')?.getAttribute('content') === 'isolada';
