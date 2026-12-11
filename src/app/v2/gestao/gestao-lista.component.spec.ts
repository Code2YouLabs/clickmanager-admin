import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { EmpresaContexto } from '../empresa-contexto';
import { GestaoListaComponent } from './gestao-lista.component';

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
});
