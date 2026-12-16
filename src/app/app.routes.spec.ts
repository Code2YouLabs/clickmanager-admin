import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { destinoAdmin } from './services/destino-admin';

@Component({ template: '' })
class PaginaDestino {}

describe('Entradas históricas do Admin V2', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes.map(rota => rota.path === 'v2'
        ? { path: 'v2', children: [{ path: '**', component: PaginaDestino }] }
        : rota))],
    });
  });

  it('abre o Dashboard a partir da raiz e do endereço histórico', async () => {
    const harness = await RouterTestingHarness.create('/');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/v2/dashboard');
    await harness.navigateByUrl('/dashboard');
    expect(router.url).toBe('/v2/dashboard');
  });

  it('preserva o chamado, filtros e fragmento', async () => {
    await RouterTestingHarness.create('/chamados/17?gestao_chamados_busca=teste#historico');
    const destino = TestBed.inject(Router).parseUrl(TestBed.inject(Router).url);
    expect(destino.root.children['primary'].toString()).toBe('v2/chamados');
    expect(destino.queryParams).toEqual({ gestao_chamados_busca: 'teste', gestao_chamados_id: '17' });
    expect(destino.fragment).toBe('historico');
  });

  it('envia URL do catálogo antigo para a Biblioteca sem reutilizar o ID', async () => {
    await RouterTestingHarness.create('/onboarding/catalogo/produtos/174/editar');
    expect(TestBed.inject(Router).url).toBe('/v2/biblioteca');
  });

  it('aceita destinos internos e rejeita origens externas e entradas de autenticação', () => {
    expect(destinoAdmin('/v2/empresas?busca=loja#detalhe')).toBe('/v2/empresas?busca=loja#detalhe');
    for (const destino of ['//externo.invalid', '/%2fexterno.invalid', '/%5cexterno.invalid', '/login?continuar=/v2',
      '/authentication/login', '/alterar-senha', '/%ZZ']) {
      expect(destinoAdmin(destino)).toBe('/v2/dashboard');
    }
  });
});
