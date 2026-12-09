import { BreakpointObserver } from '@angular/cdk/layout';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { BehaviorSubject } from 'rxjs';
import { DiretorioComponent } from './diretorio.component';
import { Empresa, PaginaEmpresas } from './empresa.model';

describe('Diretório de empresas no celular', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let larguraCompacta: BehaviorSubject<{ matches: boolean }>;

  function pagina(indice: number, primeiroId: number, quantidade: number): PaginaEmpresas {
    const itens: Empresa[] = Array.from({ length: quantidade }, (_, index) => {
      const id = primeiroId + index;
      return { id, nome: `Empresa ${id}`, cidade: null, responsavelNome: null, responsavelEmail: null, responsavelTelefone: null };
    });
    return { itens, totalItens: 22, totalPaginas: 2, pagina: indice, tamanho: 20 };
  }

  function requisicao(indice: number, busca: string | null = null) {
    return http.expectOne(req => req.url.endsWith('/empresas') && req.params.get('pagina') === String(indice)
      && req.params.get('tamanho') === '20' && req.params.get('busca') === busca);
  }

  function linhas(): number {
    harness.detectChanges();
    return harness.routeNativeElement!.querySelectorAll('tbody tr').length;
  }

  function botaoMais(): HTMLButtonElement | null {
    return harness.routeNativeElement!.querySelector('.mais-registros button');
  }

  beforeEach(async () => {
    larguraCompacta = new BehaviorSubject<{ matches: boolean }>({ matches: true });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'empresas', component: DiretorioComponent }]),
        provideHttpClient(), provideHttpClientTesting(),
        { provide: BreakpointObserver, useValue: { observe: () => larguraCompacta } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/empresas');
    requisicao(0).flush(pagina(0, 1, 20));
    http.expectOne(req => req.url.endsWith('/empresas/resumo')).flush(null, { status: 500, statusText: 'Erro' });
    harness.detectChanges();
  });

  afterEach(() => http.verify());

  it('acrescenta o próximo lote uma vez e preserva a página original no desktop', () => {
    expect(linhas()).toBe(20);
    expect(harness.routeNativeElement!.querySelector('mat-paginator')).toBeNull();
    expect(botaoMais()?.textContent?.trim()).toBe('Ver mais');
    botaoMais()!.click();
    botaoMais()!.click();
    const proximas = requisicao(1);
    expect(linhas()).toBe(20);
    expect(botaoMais()?.disabled).toBeTrue();
    proximas.flush(pagina(1, 21, 2));
    expect(linhas()).toBe(22);
    expect(botaoMais()).toBeNull();

    larguraCompacta.next({ matches: false });
    expect(linhas()).toBe(20);
    expect(harness.routeNativeElement!.querySelector('mat-paginator')).not.toBeNull();
  });

  it('mantém o lote anterior em caso de erro e cancela a tentativa quando muda a busca', async () => {
    botaoMais()!.click();
    requisicao(1).flush(null, { status: 500, statusText: 'Erro' });
    expect(linhas()).toBe(20);
    expect(botaoMais()?.textContent?.trim()).toBe('Tentar novamente');
    botaoMais()!.click();
    const repeticao = requisicao(1);

    await harness.navigateByUrl('/empresas?busca=Horizonte');
    expect(repeticao.cancelled).toBeTrue();
    requisicao(0, 'Horizonte').flush({ ...pagina(0, 42, 1), totalItens: 1, totalPaginas: 1 });
    expect(linhas()).toBe(1);
    expect(botaoMais()).toBeNull();
  });

  it('pede atualização quando o próximo lote repete uma empresa', () => {
    botaoMais()!.click();
    requisicao(1).flush(pagina(1, 20, 2));
    expect(linhas()).toBe(20);
    expect(botaoMais()?.textContent?.trim()).toBe('Atualizar lista');
    botaoMais()!.click();
    requisicao(0).flush(pagina(0, 1, 20));
    expect(linhas()).toBe(20);
    expect(botaoMais()?.textContent?.trim()).toBe('Ver mais');
  });
});
