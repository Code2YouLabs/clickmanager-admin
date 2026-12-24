import { provideHttpClient, withInterceptorsFromDi, HTTP_INTERCEPTORS } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, ActivatedRouteSnapshot, convertToParamMap, NavigationEnd, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { LoadingInterceptor } from '../interceptors/loading.interceptor';
import { LoadingService } from '../services/loading.service';
import { EmpresaContexto } from './empresa-contexto';
import { EmpresaDetalhe, idEmpresa, lerConsulta, parametros, rotulo, tipos } from './empresa.model';
import { carregar, EmpresasApi, Recurso } from './empresas.api';

describe('Admin V2 · diretório e contexto', () => {
  let api: EmpresasApi;
  let http: HttpTestingController;
  let rotaFilha: Partial<ActivatedRouteSnapshot> | null;
  let eventos: Subject<NavigationEnd>;
  function entrar(id: string | null, pagina = 'visao-geral'): void {
    rotaFilha = id === null ? null : {
      paramMap: convertToParamMap({ empresaId: id }),
      firstChild: { routeConfig: { path: pagina } } as ActivatedRouteSnapshot,
    };
    eventos.next(new NavigationEnd(1, '/v2/empresas', '/v2/empresas'));
  }
  const detalhe = (id: number) => ({ id, nome: `Empresa ${id}` }) as EmpresaDetalhe;

  beforeEach(() => {
    eventos = new Subject();
    entrar('1');
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { get firstChild() { return rotaFilha; } } } },
        { provide: Router, useValue: { events: eventos } },
        provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting(), EmpresaContexto,
        { provide: HTTP_INTERCEPTORS, useClass: LoadingInterceptor, multi: true }],
    });
    api = TestBed.inject(EmpresasApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('normaliza a URL e preserva as sete dimensões da pesquisa', () => {
    const consulta = lerConsulta(convertToParamMap({
      busca: ' Horizonte ', pagina: '2', tamanho: '50', situacaoCadastral: 'ATIVA',
      situacaoAssinatura: 'TRIAL', semAssinatura: 'false', situacaoOnboarding: 'IGNORADO',
      situacaoAtivacao: 'NAO_APLICAVEL', recencia: 'DATA_FUTURA', tipoEmpresa: 'DEPOSITO',
    }));
    expect(parametros(consulta)).toEqual({
      busca: 'Horizonte', pagina: 2, tamanho: 50, situacaoCadastral: 'ATIVA',
      situacaoAssinatura: 'TRIAL', semAssinatura: 'false', situacaoOnboarding: 'IGNORADO',
      situacaoAtivacao: 'NAO_APLICAVEL', recencia: 'DATA_FUTURA', tipoEmpresa: 'DEPOSITO',
    });
    expect(parametros(lerConsulta(convertToParamMap({
      pagina: '-1', tamanho: '1000', situacaoAssinatura: 'TRIAL', semAssinatura: 'true', tipoEmpresa: 'OUTRO',
    })))).toEqual({ semAssinatura: 'true' });
    expect(parametros(lerConsulta(convertToParamMap({})))).toEqual({});
  });

  it('separa resumo e listagem paginada, com filtros enviados ao servidor e sem overlay global', () => {
    const loading = spyOn(TestBed.inject(LoadingService), 'show');
    let total = -1;
    api.resumo().subscribe();
    api.listar({ pagina: 2, tamanho: 20, busca: 'Horizonte', filtros: { recencia: 'DATA_FUTURA' } })
      .subscribe(resultado => total = resultado.totalItens);
    const resumo = http.expectOne(req => req.url.endsWith('/empresas/resumo') && req.params.get('incluirIndicadores') === 'true');
    const lista = http.expectOne(req => req.url.endsWith('/empresas'));
    expect(lista.request.params.toString()).toBe('pagina=2&tamanho=20&busca=Horizonte&recencia=DATA_FUTURA');
    lista.flush({ itens: [], pagina: 2, tamanho: 20, totalItens: 41, totalPaginas: 3 });
    expect(total).toBe(41);
    expect(loading).not.toHaveBeenCalled();
    http.expectNone(req => /\/empresas\/\d+/.test(req.url));
    resumo.flush({ total: 58, indicadores: {} });
  });

  it('descarta respostas antigas em A → B → A e limpa o estado assim que muda o ID', () => {
    const contexto = TestBed.inject(EmpresaContexto);
    const primeira = http.expectOne(req => req.url.endsWith('/empresas/1'));
    entrar('2');
    expect(primeira.cancelled).toBeTrue();
    expect(contexto.detalhe().estado).toBe('carregando');
    const segunda = http.expectOne(req => req.url.endsWith('/empresas/2'));
    entrar('1');
    expect(segunda.cancelled).toBeTrue();
    http.expectOne(req => req.url.endsWith('/empresas/1')).flush(detalhe(1));
    expect(contexto.detalhe()).toEqual({ estado: 'pronto', dados: detalhe(1) });

    entrar('2');
    expect(contexto.detalhe()).toEqual({ estado: 'carregando' });
    http.expectOne(req => req.url.endsWith('/empresas/2')).flush(null, { status: 404, statusText: 'Not Found' });
    expect(contexto.detalhe()).toEqual({ estado: 'erro', status: 404 });
    entrar('1');
    http.expectOne(req => req.url.endsWith('/empresas/1')).flush(detalhe(1));
    expect(contexto.detalhe()).toEqual({ estado: 'pronto', dados: detalhe(1) });
    entrar('inválido');
    expect(contexto.detalhe()).toEqual({ estado: 'erro', status: 404 });
  });

  it('mantém o detalhe entre páginas e deriva a seleção a partir da navegação', () => {
    const contexto = TestBed.inject(EmpresaContexto);
    http.expectOne(req => req.url.endsWith('/empresas/1')).flush(detalhe(1));
    entrar('1', 'dados');
    expect(contexto.pagina().titulo).toBe('Dados cadastrais');
    expect(contexto.empresa()?.id).toBe(1);
    entrar('1', 'adocao');
    expect(contexto.pagina().rota).toBe('adocao');
    http.expectNone(req => req.url.endsWith('/empresas/1'));
  });

  it('cancela a consulta e limpa a superfície compartilhada ao sair da empresa', () => {
    const contexto = TestBed.inject(EmpresaContexto);
    http.expectOne(req => req.url.endsWith('/empresas/1')).flush(detalhe(1));
    entrar('2');
    const leitura = http.expectOne(req => req.url.endsWith('/empresas/2'));
    expect(contexto.ativo()).toBeTrue();
    expect(contexto.empresa()).toBeNull();
    entrar(null);
    expect(leitura.cancelled).toBeTrue();
    expect(contexto.ativo()).toBeFalse();
    expect(contexto.empresa()).toBeNull();
    http.expectNone(req => req.url.endsWith('/empresas/null'));
  });

  for (const status of [400, 401, 403, 404]) {
    it(`retém HTTP ${status} no estado de adoção`, () => {
      const estados: Recurso<unknown>[] = [];
      carregar(api.adocao(12)).subscribe(estado => estados.push(estado));
      http.expectOne(req => req.url.endsWith('/empresas/12/adocao')).flush(null, { status, statusText: 'Erro' });
      expect(estados).toEqual([{ estado: 'carregando' }, { estado: 'erro', status }]);
    });
  }

  it('não inventa uma classificação nem aceita identificador fora do intervalo seguro', () => {
    expect(rotulo(tipos, null, 'Tipo não informado')).toBe('Tipo não informado');
    expect(rotulo(tipos, 'GRAFICA')).toBe('Gráfica');
    expect(rotulo(tipos, 'DEPOSITO')).toBe('Depósito');
    expect(idEmpresa('9007199254740992')).toBeNull();
    expect(idEmpresa('12')).toBe(12);
  });
});
