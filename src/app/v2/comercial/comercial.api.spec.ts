import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LOCAL_HTTP_LOADING } from '../../interceptors/loading.interceptor';
import { ComercialApi } from './comercial.api';
import { dataCivil, mensagemComercial } from './comercial-formatos';

describe('Admin V2 · contratos comerciais', () => {
  let api: ComercialApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(ComercialApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('preserva paginação sem total e prioriza o titular contextual sobre filtros da URL', () => {
    api.contratacoes(1, { empresaId: '33', fase: 'FUTURA' }, 42, 50).subscribe(pagina => {
      expect(pagina).toEqual({ itens: [], pagina: 1, tamanho: 50, temProxima: true });
    });
    const req = http.expectOne(r => r.url.endsWith('/comercial/contratacoes'));
    expect(req.request.params.get('empresaId')).toBe('42');
    expect(req.request.params.get('fase')).toBe('FUTURA');
    expect(req.request.params.get('pagina')).toBe('1');
    expect(req.request.params.get('tamanho')).toBe('50');
    expect(req.request.context.get(LOCAL_HTTP_LOADING)).toBeTrue();
    req.flush({ itens: [], pagina: 1, tamanho: 50, temProxima: true });
  });

  it('envia catálogo e tolerância em um único comando', () => {
    const dados = { codigo: 'PLANO', nome: 'Plano', descricao: null, periodicidade: 'ANUAL' as const,
      precoCentavos: 5000, moeda: 'BRL', ativo: true, ordemExibicao: null, limitesJson: null,
      beneficiosJson: null, vantagem: null, destaque: null, mercadoPagoPlanId: null };
    api.salvarPlano(8, dados, 0).subscribe();
    const req = http.expectOne(r => r.url.endsWith('/comercial/planos/8'));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ dados, tolerancia: 0 });
    req.flush({ plano: { id: 8, ...dados }, tolerancia: 0 });
  });

  it('consulta evidência no mesmo vínculo empresarial, sem expor payload', () => {
    const id = '00000000-0000-4000-8000-000000000001';
    api.pagamento(4, id).subscribe(resultado => expect(resultado.evidencia.recebidaEm).toBeNull());
    http.expectOne(r => r.url.endsWith('/empresas/4/pagamentos/' + id)).flush({});
    http.expectOne(r => r.url.endsWith('/empresas/4/pagamentos/' + id + '/evidencia'))
      .flush({ confirmadaEm: null, recebidaEm: null, contratacaoId: null });
  });

  it('mantém datas civis e distingue respostas administrativas', () => {
    expect(dataCivil('2026-12-04')).toBe('04/12/2026');
    expect(dataCivil(null)).toBe('Não informada');
    expect(mensagemComercial(401)).not.toBe(mensagemComercial(403));
    expect(mensagemComercial(404)).not.toBe(mensagemComercial(409));
  });
});
