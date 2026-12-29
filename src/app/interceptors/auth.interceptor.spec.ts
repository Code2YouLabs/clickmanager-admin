import { HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../services/auth.service';
import { AuthTokenStorageService } from '../services/auth-token-storage.service';
import { isProtectedAdminApiUrl } from './admin-api-url';
import { AuthInterceptor } from './auth.interceptor';

describe('Política de URL da API administrativa', () => {
  const api = 'https://api.example.test';
  const page = 'https://admin.example.test/empresas';
  const base = 'https://admin.example.test/';
  const permitida = (url: string) => isProtectedAdminApiUrl(url, api, page, base, true);

  it('reconhece a API e ignora query parameters na decisão de escopo', () => {
    expect(permitida(api + '/api/admin/empresas?pagina=1')).toBeTrue();
  });

  it('resolve URLs relativas na origem do Admin quando a API é de mesma origem', () => {
    expect(isProtectedAdminApiUrl('api/admin/empresas', '', page, base, true)).toBeTrue();
    expect(isProtectedAdminApiUrl('/api/admin/empresas', '', page, base, true)).toBeTrue();
    expect(permitida('/api/admin/empresas')).toBeFalse();
    expect(isProtectedAdminApiUrl('/api/admin/empresas', '', page, api + '/', true)).toBeFalse();
  });

  it('respeita o caminho base configurado', () => {
    expect(isProtectedAdminApiUrl(api + '/gateway/api/admin/empresas', api + '/gateway', page, base, true)).toBeTrue();
    expect(isProtectedAdminApiUrl(api + '/gateway-extra/api/admin/empresas', api + '/gateway', page, base, true)).toBeFalse();
  });

  for (const [cenario, url] of [
    ['login', api + '/admin/auth/login'],
    ['API empresarial', api + '/api/config/email-servidor'],
    ['ViaCEP', 'https://viacep.com.br/ws/01001000/json/'],
    ['domínio externo', 'https://externo.example.test/api/admin/empresas'],
    ['subdomínio não configurado', 'https://outra.api.example.test/api/admin/empresas'],
    ['domínio parecido', 'https://api.example.test.other.test/api/admin/empresas'],
    ['porta diferente', 'https://api.example.test:8443/api/admin/empresas'],
    ['protocolo diferente', 'http://api.example.test/api/admin/empresas'],
    ['userinfo na URL', 'https://api.example.test@externo.example.test/api/admin/empresas'],
    ['autoridade relativa externa', '//externo.example.test/api/admin/empresas'],
    ['prefixo parecido', api + '/api/admin-extra/empresas'],
    ['rota resolvida fora do Admin', api + '/api/admin/../config/email-servidor'],
    ['URL inválida', 'https://[invalido/api/admin/empresas'],
  ]) {
    it('restringe ' + cenario, () => expect(permitida(url)).toBeFalse());
  }

  it('permite HTTP apenas para a origem local configurada no ambiente de desenvolvimento', () => {
    const local = 'http://localhost:8080';
    expect(isProtectedAdminApiUrl(local + '/api/admin/empresas', local, page, base, false)).toBeTrue();
    expect(isProtectedAdminApiUrl(local + '/api/admin/empresas', local, page, base, true)).toBeFalse();
    expect(isProtectedAdminApiUrl('http://api.example.test/api/admin/empresas', 'http://api.example.test', page, base, false)).toBeFalse();
  });
});

describe('AuthInterceptor', () => {
  const api = 'http://localhost:8080';
  const empresas = api + '/api/admin/empresas';
  const externo = 'https://externo.example.test/recurso';
  const token = 'jwt-sintetico-admin';
  let http: HttpClient;
  let requests: HttpTestingController;
  let storage: jasmine.SpyObj<AuthTokenStorageService>;
  let auth: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    storage = jasmine.createSpyObj('AuthTokenStorageService', ['getToken']);
    storage.getToken.and.returnValue(token);
    auth = jasmine.createSpyObj('AuthService', ['encerrarSessaoLocal']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
        { provide: AuthTokenStorageService, useValue: storage },
        { provide: AuthService, useValue: auth },
      ],
    });
    http = TestBed.inject(HttpClient);
    requests = TestBed.inject(HttpTestingController);
  });

  afterEach(() => requests.verify());

  it('anexa um único bearer, mantém outros cabeçalhos e bloqueia redirects autenticados', () => {
    http.get(empresas, { params: { pagina: 1 }, headers: { 'X-Request-ID': 'req-sintetica' } }).subscribe();
    const request = requests.expectOne(empresas + '?pagina=1');
    expect(request.request.headers.getAll('Authorization')).toEqual(['Bearer ' + token]);
    expect(request.request.headers.get('X-Request-ID')).toBe('req-sintetica');
    expect(request.request.redirect).toBe('error');
    request.flush([]);
  });

  it('preserva cabeçalho próprio de integração externa e não consulta o token', () => {
    http.get(externo, { headers: { Authorization: 'Integration sintetica' } }).subscribe();
    const request = requests.expectOne(externo);
    expect(request.request.headers.get('Authorization')).toBe('Integration sintetica');
    expect(storage.getToken).not.toHaveBeenCalled();
    request.flush({});
  });

  it('usa prova restrita somente no desafio MFA, sem encerrar sessão em código rejeitado', () => {
    const desafio = api + '/api/admin/auth/mfa/validar';
    http.post(desafio, {}, { headers: { Authorization: 'Bearer prova-restrita-sintetica' } }).subscribe({ error: error => expect(error.status).toBe(401) });
    const request = requests.expectOne(desafio);
    expect(request.request.headers.get('Authorization')).toBe('Bearer prova-restrita-sintetica');
    request.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.encerrarSessaoLocal).not.toHaveBeenCalled();
    http.get(empresas, { headers: { Authorization: 'Bearer prova-restrita-sintetica' } }).subscribe();
    const leitura = requests.expectOne(empresas);
    expect(leitura.request.headers.get('Authorization')).toBe('Bearer ' + token);
    leitura.flush([]);
  });

  it('não cria Authorization quando não há sessão', () => {
    storage.getToken.and.returnValue(null);
    http.get(empresas).subscribe();
    const request = requests.expectOne(empresas);
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush({});
  });

  for (const url of [api + '/admin/auth/login', api + '/api/config/email-servidor', 'https://viacep.com.br/ws/01001000/json/', externo]) {
    it('não anexa bearer nem encerra a sessão em 401 fora do escopo protegido ' + url, () => {
      http.get(url).subscribe({ error: error => expect(error.status).toBe(401) });
      const request = requests.expectOne(url);
      expect(request.request.headers.has('Authorization')).toBeFalse();
      request.flush(null, { status: 401, statusText: 'Unauthorized' });
      expect(auth.encerrarSessaoLocal).not.toHaveBeenCalled();
    });
  }

  it('preserva 401 da API como fim de sessão, inclusive para um token expirado', () => {
    const expiredToken = 'e30.' + btoa(JSON.stringify({ exp: 1 })) + '.fixture';
    storage.getToken.and.returnValue(expiredToken);
    http.get(empresas).subscribe({ error: error => expect(error.status).toBe(401) });
    const request = requests.expectOne(empresas);
    expect(request.request.headers.get('Authorization')).toBe('Bearer ' + expiredToken);
    request.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.encerrarSessaoLocal).toHaveBeenCalledTimes(1);
  });

  for (const url of [empresas, externo]) {
    it('propaga 403 sem logout em ' + url, () => {
      http.get(url).subscribe({ error: error => expect(error.status).toBe(403) });
      requests.expectOne(url).flush(null, { status: 403, statusText: 'Forbidden' });
      expect(auth.encerrarSessaoLocal).not.toHaveBeenCalled();
    });
  }
});
