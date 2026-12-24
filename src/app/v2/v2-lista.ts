import { BreakpointObserver } from '@angular/cdk/layout';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, output, TemplateRef, ViewEncapsulation } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatPaginatorIntl, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { map } from 'rxjs';
import { DesignSystemIconsModule } from '../shared/design-system-icons.module';

export interface ColunaV2 {
  key: string;
  label: string;
  largura?: string;
  alinhamento?: 'fim';
  inteiraNoCelular?: boolean;
}

export type EstadoLoteV2 = 'ocioso' | 'carregando' | 'erro' | 'lista-alterada';

export interface ProgressoListaV2<T> {
  linhas: readonly T[];
  temMais: boolean;
  lote: EstadoLoteV2;
}

function paginacaoPtBr(): MatPaginatorIntl {
  const rotulos = new MatPaginatorIntl();
  rotulos.itemsPerPageLabel = 'Itens por página';
  rotulos.firstPageLabel = 'Primeira página';
  rotulos.previousPageLabel = 'Página anterior';
  rotulos.nextPageLabel = 'Próxima página';
  rotulos.lastPageLabel = 'Última página';
  return rotulos;
}

@Component({
  selector: 'app-v2-lista',
  imports: [NgTemplateOutlet, MatPaginatorModule, DesignSystemIconsModule],
  providers: [{ provide: MatPaginatorIntl, useFactory: paginacaoPtBr }],
  template: `
    <section [attr.aria-label]="rotulo()">
      <div class="ferramentas"><ng-content select="[lista-ferramenta]" /></div>
      <ng-content select="[lista-estado]" />
      @if (linhas(); as paginaAtual) {
        @let progresso = compacta() ? progressoMobile() : null;
        @let itens = progresso?.linhas ?? paginaAtual;
        @if (itens.length) {
        <table [attr.aria-label]="rotulo()" role="table">
          <thead role="rowgroup">
            <tr role="row">
              @for (coluna of colunas(); track coluna.key) { <th scope="col" role="columnheader" [style.width]="coluna.largura" [class.alinhar-fim]="coluna.alinhamento === 'fim'">{{ coluna.label }}</th> }
              @if (navegavel()) { <th class="indicacao" aria-hidden="true"></th> }
            </tr>
          </thead>
          <tbody role="rowgroup">
            @for (linha of itens; track linha.id) {
              <tr role="row" [class.interativa]="navegavel()" (click)="navegavel() && abrirLinha($event)">
                @for (coluna of colunas(); track coluna.key) {
                  <td role="cell" [class.alinhar-fim]="coluna.alinhamento === 'fim'" [class.inteira]="coluna.inteiraNoCelular">
                    <span class="rotulo" aria-hidden="true">{{ coluna.label }}</span>
                    <ng-container [ngTemplateOutlet]="celula()" [ngTemplateOutletContext]="{ $implicit: linha, coluna: coluna.key }" />
                  </td>
                }
                @if (navegavel()) { <td class="indicacao" aria-hidden="true"><i-tabler name="chevron-right" /></td> }
              </tr>
            }
          </tbody>
        </table>
        }
        @if (progresso) {
          @if (itens.length) {
            <span class="sr-only" role="status">{{ itens.length }} {{ nomeRegistros() }} em exibição</span>
            @if (progresso.temMais) {
              <div class="mais-registros" [attr.aria-busy]="progresso.lote === 'carregando'">
                @switch (progresso.lote) {
                  @case ('lista-alterada') {
                    <p role="alert">A lista mudou durante o carregamento.</p>
                    <button type="button" (click)="reiniciar.emit()">Atualizar lista</button>
                  }
                  @default {
                    @if (progresso.lote === 'erro') {
                      <p role="alert">Não foi possível carregar mais {{ nomeRegistros() }}.</p>
                    }
                    <button type="button" (click)="carregarMais.emit()" [disabled]="progresso.lote === 'carregando'">
                      @switch (progresso.lote) {
                        @case ('carregando') { Carregando… }
                        @case ('erro') { Tentar novamente }
                        @default { Ver mais }
                      }
                    </button>
                  }
                }
              </div>
            }
          }
        } @else if ((itens.length || pagina() > 0) && (total() !== null || temProxima() !== null)) {
          <mat-paginator [attr.aria-label]="'Paginação · ' + rotulo()" [length]="comprimentoPaginador()" [pageIndex]="pagina()"
            [pageSize]="tamanho()" [pageSizeOptions]="tamanhos()" [hidePageSize]="!tamanhos().length"
            [showFirstLastButtons]="totalConhecido() !== null" (page)="paginar.emit($event)" />
        }
      }
    </section>
  `,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './v2-lista.scss',
})
export class V2Lista<T extends { id: string | number }> {
  readonly colunas = input.required<readonly ColunaV2[]>();
  readonly linhas = input<readonly T[] | null>(null);
  readonly celula = input.required<TemplateRef<{ $implicit: T; coluna: string }>>();
  readonly total = input<number | null>(null);
  readonly temProxima = input<boolean | null>(null);
  readonly rotulo = input.required<string>();
  readonly nomeRegistros = input('registros');
  readonly progressoMobile = input<ProgressoListaV2<T> | null>(null);
  readonly navegavel = input(true);
  readonly pagina = input(0);
  readonly tamanho = input(20);
  readonly tamanhos = input<number[]>([]);
  readonly paginar = output<PageEvent>();

  readonly carregarMais = output<void>();
  readonly reiniciar = output<void>();
  protected readonly compacta = toSignal(inject(BreakpointObserver).observe('(max-width: 760px)').pipe(
    map(resultado => resultado.matches),
  ), { requireSync: true });

  protected readonly totalConhecido = computed(() => {
    const total = this.total();
    if (total !== null) return total;
    const quantidade = this.linhas()?.length ?? 0;
    return this.temProxima() === false && (this.pagina() === 0 || quantidade > 0)
      ? this.pagina() * this.tamanho() + quantidade : null;
  });

  protected readonly comprimentoPaginador = computed(() => this.totalConhecido() ??
    (this.pagina() + 1) * this.tamanho() + Number(this.temProxima()));

  constructor() {
    const rotulos = inject(MatPaginatorIntl);
    rotulos.getRangeLabel = (pagina, tamanho) => {
      const total = this.totalConhecido();
      const inicio = pagina * tamanho;
      const quantidade = this.linhas()?.length ?? 0;
      if (!quantidade) return total === null ? '0' : `0 de ${total}`;
      const intervalo = `${inicio + 1}–${inicio + quantidade}`;
      return total === null ? intervalo : `${intervalo} de ${total}`;
    };
  }

  protected abrirLinha(evento: MouseEvent): void {
    const alvo = evento.target;
    const linha = evento.currentTarget;
    if (!(alvo instanceof Element) || !(linha instanceof HTMLElement) || evento.defaultPrevented ||
      evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.altKey || evento.shiftKey ||
      alvo.closest('a, button, input, textarea, select, label, summary, [contenteditable], [role="button"], [role="link"]')) return;
    const selecao = linha.ownerDocument.getSelection();
    if (selecao && !selecao.isCollapsed && selecao.containsNode(linha, true)) return;
    const acao = linha.querySelector<HTMLElement>(':is(a, button)[data-v2-linha]');
    acao?.focus({ preventScroll: true });
    acao?.click();
  }
}
