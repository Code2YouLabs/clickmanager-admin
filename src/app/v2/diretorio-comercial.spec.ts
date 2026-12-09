import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DiretorioComponent } from './diretorio.component';

describe('Filtro de carteira no diretório V2', () => {
  it('carrega o drill-down e remove somente o grupo comercial, preservando busca, tamanho e demais filtros', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'v2/empresas', component: DiretorioComponent }]),
        provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const rota = '/v2/empresas?grupoComercial=CONCILIACAO&busca=Aurora&situacaoCadastral=ATIVA&tamanho=10&pagina=1';
    const harness = await RouterTestingHarness.create(rota);
    const lista = () => http.expectOne(req => req.url.endsWith('/empresas'));
    const inicial = lista();
    expect(inicial.request.params.get('grupoComercial')).toBe('CONCILIACAO');
    expect(inicial.request.params.get('pagina')).toBe('1');
    const empresa = { id: 78, nome: 'Gráfica Aurora', gruposComerciais: ['CORTESIA_VIGENTE', 'CONCILIACAO'] };
    inicial.flush({ pagina: 1, tamanho: 10, totalItens: 11, totalPaginas: 2, itens: [empresa] });
    http.expectOne(req => req.url.endsWith('/empresas/resumo')).flush(null, { status: 500, statusText: 'Erro' });
    harness.detectChanges();
    const pagina = harness.routeNativeElement!;
    expect(pagina.querySelector('.grupos-comerciais')?.textContent).toContain('Cortesias ativas');
    expect(pagina.querySelector('.grupos-comerciais')?.textContent).toContain('Pendentes de conciliação');
    expect(pagina.querySelector('[data-v2-linha]')?.textContent?.trim()).toBe('Gráfica Aurora');
    pagina.querySelector<HTMLButtonElement>('button[aria-label^="Remover filtro comercial"]')!.click();
    await harness.fixture.whenStable();
    const removido = lista();
    expect(removido.request.params.get('grupoComercial')).toBeNull();
    expect(removido.request.params.get('busca')).toBe('Aurora');
    expect(removido.request.params.get('situacaoCadastral')).toBe('ATIVA');
    expect(removido.request.params.get('tamanho')).toBe('10');
    expect(removido.request.params.get('pagina')).toBe('0');
    removido.flush({ pagina: 0, tamanho: 10, totalItens: 1, totalPaginas: 1, itens: [empresa] });
    expect(TestBed.inject(Router).url).not.toContain('grupoComercial');
    http.verify();
  });
});
