import { identidadeErpIsolada } from './identidade-erp';

export const environment = {
  production: false,
  identidadeErpIsolada,
  apiUrl: identidadeErpIsolada ? window.location.origin : 'http://localhost:8080'
};