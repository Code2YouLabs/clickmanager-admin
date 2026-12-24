import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal, TemplateRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, RouterOutlet } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { EmpresaContexto } from '../empresa-contexto';
import { ModuloEmpresa } from './modulos.api';
import { ModulosEmpresaComponent } from './modulos-empresa.component';

@Component({
  imports: [NgTemplateOutlet, RouterOutlet],
  template: '<ng-container [ngTemplateOutlet]="acoes()" /><router-outlet />',
})
class ContextoDeTeste {
  readonly acoes = inject(EmpresaContexto).cabecalhoAcoes;
}

describe('Módulos da empresa', () => {
  const modulo: ModuloEmpresa = {
    codigo: 'CLICKWHATSAPP', nome: 'ClickWhatsApp', descricao: 'Envios pelo WhatsApp', disponivel: true,
    compativel: true, direitoConcedido: false, origem: null, habilitado: false, acessoPlataforma: true,
    gestaoAdministrativa: false, situacao: 'SEM_DIREITO', versao: 'g1_e0_s1_d0',
  };
  const base = (id: number) => '/api/admin/empresas/' + id + '/modulos';
  const id = signal(1);
  const cabecalhoAcoes = signal<TemplateRef<unknown> | null>(null);
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    id.set(1);
    cabecalhoAcoes.set(null);
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '', component: ContextoDeTeste, children: [
        { path: 'modulos', component: ModulosEmpresaComponent },
        { path: 'modulos/:modulo', component: ModulosEmpresaComponent },
      ]}]), provideNoopAnimations(), provideHttpClient(), provideHttpClientTesting(),
      { provide: EmpresaContexto, useValue: { id, cabecalhoAcoes, empresa: () => ({ id: id(), nome: 'Empresa de teste ' + id() }) } }],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/modulos');
  });

  afterEach(() => http.verify());

  it('lista apenas os módulos publicados e cancela a resposta ao trocar de empresa', async () => {
    const antiga = http.expectOne(req => req.url.endsWith(base(1)));
    id.set(2);
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(antiga.cancelled).toBeTrue();
    http.expectOne(req => req.url.endsWith(base(2))).flush([modulo]);
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('a[data-v2-linha]')?.getAttribute('href')).toBe('/modulos/CLICKWHATSAPP');
    expect(harness.routeNativeElement?.textContent).toContain('Sem direito de uso');
  });

  it('exibe os três módulos e indicadores específicos do ClickTV', async () => {
    const tv: ModuloEmpresa = { ...modulo, codigo: 'CLICKTV', nome: 'ClickTV' };
    const links: ModuloEmpresa = { ...modulo, codigo: 'LINKS', nome: 'ClickLinks' };
    http.expectOne(req => req.url.endsWith(base(1))).flush([modulo, tv, links]);
    harness.detectChanges();
    const destinos = Array.from(harness.routeNativeElement!.querySelectorAll('a[data-v2-linha]'))
      .map(a => a.getAttribute('href'));
    expect(destinos).toEqual(['/modulos/CLICKWHATSAPP', '/modulos/CLICKTV', '/modulos/LINKS']);
    await harness.navigateByUrl('/modulos/CLICKTV');
    const raiz = base(1) + '/CLICKTV';
    http.expectOne(req => req.url.endsWith(raiz)).flush(tv);
    http.expectOne(req => req.url.endsWith(raiz + '/diagnostico')).flush({
      telas: 4, online: 2, offline: 1, aguardandoAtivacao: 1, desativadas: 0, playlists: 3, midias: 8,
    });
    http.expectOne(req => req.url.endsWith(raiz + '/historico')).flush({ itens: [], pagina: 0, tamanho: 20, temProxima: false });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Telas cadastradas');
    expect(harness.routeNativeElement?.textContent).not.toContain('Automações configuradas');
  });

  it('carrega detalhe, diagnóstico e auditoria e exige motivo antes da operação', async () => {
    http.expectOne(req => req.url.endsWith(base(1))).flush([modulo]);
    await harness.navigateByUrl('/modulos/CLICKWHATSAPP');
    const raiz = base(1) + '/CLICKWHATSAPP';
    const carregarDetalhe = () => {
      http.expectOne(req => req.url.endsWith(raiz)).flush(modulo);
      http.expectOne(req => req.url.endsWith(raiz + '/diagnostico')).flush({
        conexao: 'SEM_OBSERVACAO', observadaEm: null, automacoesConfiguradas: false, inicioPeriodo: '2026-11-30T00:00:00Z',
        fimPeriodo: '2026-12-07T00:00:00Z', pendentes: 0, aceitasPeloProvedor: 0, falhas: 0, incertas: 0,
      });
      http.expectOne(req => req.url.endsWith(raiz + '/historico')).flush({ itens: [], pagina: 0, tamanho: 20, temProxima: false });
    };
    carregarDetalhe();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('table')).toBeNull();
    const abrir = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('button'))
      .find(botao => botao.textContent?.trim() === 'Conceder e habilitar')!;
    abrir.click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    const painel = document.querySelector('app-v2-painel-lateral')!;
    const enviar = painel.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(enviar.disabled).toBeTrue();
    const select = painel.querySelector('select')!;
    select.selectedIndex = 1;
    select.dispatchEvent(new Event('change'));
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(enviar.disabled).toBeFalse();
    painel.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    const requisicao = http.expectOne(req => req.url.endsWith(raiz + '/operacoes'));
    expect(requisicao.request.method).toBe('POST');
    expect(requisicao.request.body).toEqual({ operacao: 'CONCEDER_E_HABILITAR', motivo: 'SOLICITACAO_EMPRESA', versao: modulo.versao });
    requisicao.flush({ mudou: true });
    await harness.fixture.whenStable();
    harness.detectChanges();
    await harness.fixture.whenStable();
    carregarDetalhe();
  });
});
