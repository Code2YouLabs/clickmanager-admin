import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BibliotecaApi, DetalheModelo, Modelo } from './biblioteca.api';

describe('BibliotecaApi', () => {
  let api: BibliotecaApi;
  let http: HttpTestingController;
  const produto: Modelo = {
    id: 1, tipo: 'PRODUTO', segmento: 'GRAFICA', codigo: 'MODELO', nome: 'Modelo',
    categoria: 'Impressão', ativo: true, publicado: true, atualizadoEm: '2026-01-01T09:00:00',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(BibliotecaApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envia filtros e página e preserva a identidade quando produtos e serviços têm o mesmo ID', () => {
    api.listar({ busca: 'Modelo', filtros: { categoria: 'Impressão', publicado: 'false' }, pagina: 2, tamanho: 20 })
      .subscribe(pagina => expect(pagina.itens.map(item => item.id)).toEqual(['PRODUTO:1', 'SERVICO:1']));
    const request = http.expectOne(req => req.url.endsWith('/api/admin/biblioteca/itens'));
    expect(request.request.params.get('pagina')).toBe('2');
    expect(request.request.params.get('categoria')).toBe('Impressão');
    expect(request.request.params.get('publicado')).toBe('false');
    request.flush({ itens: [produto, { ...produto, tipo: 'SERVICO' }], totalItens: 42, pagina: 2, tamanho: 20 });
  });

  it('usa a revisão da edição para mudar disponibilidade sem gravar o template', () => {
    const modelo: DetalheModelo = {
      item: produto, descricao: null, criadoEm: produto.atualizadoEm, versao: 1, revisao: 7,
      configuracao: { versao: 1 }, editavel: true, motivoEdicaoIndisponivel: null,
    };
    api.disponibilidade(modelo, 'DESPUBLICAR').subscribe();
    const request = http.expectOne(req => req.url.endsWith('/api/admin/biblioteca/PRODUTO/1/disponibilidade'));
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ operacao: 'DESPUBLICAR', revisao: 7 });
    request.flush(modelo);
  });
});
