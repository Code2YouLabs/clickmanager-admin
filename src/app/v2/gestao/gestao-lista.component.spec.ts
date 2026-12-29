import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../../services/auth.service';
import { EmpresaContexto } from '../empresa-contexto';
import { GestaoListaComponent } from './gestao-lista.component';
import { UsuarioDetalheRotaComponent } from './usuario-detalhe.component';

describe('Gestão V2', () => {
  it('cancela a empresa anterior e mantém a pesquisa e a paginação na URL', async () => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(),
      { provide: EmpresaContexto, useValue: { empresa: signal(null), cabecalhoAcoes: signal(null) } },
      provideRouter([{ path: 'empresas/:empresaId', children: [
        { path: 'usuarios', data: { gestao: 'usuarios' }, component: GestaoListaComponent },
      ] }]),
    ] });
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create('/empresas/1/usuarios?gestao_usuarios_busca=Maria&gestao_usuarios_pagina=1');
    const antiga = http.expectOne(req => req.url.endsWith('/api/admin/empresas/1/usuarios'));
    expect(antiga.request.params.get('busca')).toBe('Maria');
    expect(antiga.request.params.get('pagina')).toBe('1');

    await harness.navigateByUrl('/empresas/2/usuarios?gestao_usuarios_busca=Maria');
    expect(antiga.cancelled).toBeTrue();
    const nova = http.expectOne(req => req.url.endsWith('/api/admin/empresas/2/usuarios'));
    expect(nova.request.params.get('busca')).toBe('Maria');
    expect(nova.request.params.get('pagina')).toBe('0');
    nova.flush({ itens: [], pagina: 0, tamanho: 20, totalItens: 0, temProxima: false });
    harness.detectChanges();
    expect(harness.routeNativeElement!.textContent).toContain('Nenhum registro encontrado');
    expect(harness.routeNativeElement!.querySelector('table')).toBeNull();
    http.verify();
  });

  it('abre o usuário em uma página, preserva a busca e cancela a leitura ao trocar de usuário', async () => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(),
      { provide: AuthService, useValue: { exigeReautenticacao: false } },
      { provide: EmpresaContexto, useValue: { empresa: signal(null), nomeUsuario: signal('') } },
      provideRouter([{ path: 'empresas/:empresaId', children: [
        { path: 'usuarios/:usuarioId', component: UsuarioDetalheRotaComponent },
        { path: 'usuarios', data: { gestao: 'usuarios' }, component: GestaoListaComponent },
      ] }]),
    ] });
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const lista = '/empresas/1/usuarios';
    const busca = '?gestao_usuarios_busca=Maria';
    const api = '/api/admin/empresas/1/usuarios';
    const harness = await RouterTestingHarness.create(lista + busca);
    http.expectOne(req => req.url.endsWith(api)).flush({
      itens: [{ id: 37, nome: 'Maria', habilitado: true }], pagina: 0, tamanho: 20, totalItens: 1, temProxima: false,
    });
    harness.detectChanges();
    const link: HTMLAnchorElement = harness.routeNativeElement!.querySelector('a[data-v2-linha]')!;
    expect(link.getAttribute('href')).toBe(lista + '/37' + busca);
    link.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const anteriores = http.match(req => req.url.includes(api + '/37'));
    expect(anteriores.length).toBe(3);
    expect(router.url).toBe(lista + '/37' + busca);

    await harness.navigateByUrl(lista + '/38' + busca);
    expect(anteriores.every(leitura => leitura.cancelled)).toBeTrue();
    expect(http.match(req => req.url.includes(api + '/38')).length).toBe(3);
    http.verify();
  });
});
