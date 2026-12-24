import { identidadeErpIsolada } from './identidade-erp';

export const environment = {
  production: true,
  identidadeErpIsolada,
  apiUrl: identidadeErpIsolada ? window.location.origin : ''
};
  