import { BreakpointObserver } from '@angular/cdk/layout';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PageEvent } from '@angular/material/paginator';
import { of } from 'rxjs';
import { V2Lista } from './v2-lista';

@Component({
  imports: [V2Lista],
  template: `
    <app-v2-lista rotulo="Histórico" [colunas]="colunas" [celula]="celula" [linhas]="linhas"
      [pagina]="pagina" [tamanho]="10" [tamanhos]="[10, 20]" [temProxima]="temProxima" (paginar)="evento = $event" />
    <ng-template #celula let-linha>{{ linha.id }}</ng-template>
  `,
})
class ListaHost {
  readonly colunas = [{ key: 'id', label: 'Registro' }];
  readonly linhas = [{ id: 1 }];
  pagina = 0;
  temProxima = false;
  evento?: PageEvent;
}

describe('Paginador compartilhado do Admin V2', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: BreakpointObserver, useValue: { observe: () => of({ matches: false }) } }],
    });
  });

  it('usa o paginador padrão quando a resposta antiga contém um único registro', () => {
    const fixture = TestBed.createComponent(ListaHost);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('mat-paginator')?.textContent).toContain('Itens por página');
    expect(host.querySelector('.mat-mdc-paginator-range-label')?.textContent?.trim()).toBe('1–1 de 1');
    expect(host.querySelector('[aria-label="Última página"]')?.getAttribute('aria-disabled')).toBe('true');
  });

  it('mostra apenas o intervalo real quando existe outra página e o total é desconhecido', () => {
    const fixture = TestBed.createComponent(ListaHost);
    fixture.componentInstance.pagina = 1;
    fixture.componentInstance.temProxima = true;
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('.mat-mdc-paginator-range-label')?.textContent?.trim()).toBe('11–11');
    expect(host.querySelector('[aria-label="Última página"]')).toBeNull();
    host.querySelector<HTMLButtonElement>('[aria-label="Próxima página"]')?.click();
    expect(fixture.componentInstance.evento?.pageIndex).toBe(2);
  });
});
