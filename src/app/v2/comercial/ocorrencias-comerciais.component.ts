import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, switchMap } from 'rxjs';
import { tamanhos } from '../empresa.model';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { ColunaV2, V2Lista } from '../v2-lista';
import { carregarListaPaginada } from '../v2-lista-paginada';
import { V2Badge, V2Estado } from '../v2-ui';
import { ComercialApi, OcorrenciaComercial } from './comercial.api';
import { PainelLateral } from '../painel-lateral';
import { DadosRevisaoFinanceira, RevisaoFinanceiraPainelComponent } from './revisao-financeira-painel.component';
import { deslocarDia, erroIntervalo, hojeEmSaoPaulo, periodoPredefinido, rotuloIntervalo } from '../periodo-civil';
import { limitePeriodoComercial } from './periodo-comercial';

@Component({
  imports: [CurrencyPipe, DatePipe, MatButtonModule, RouterLink, V2Badge, V2CabecalhoPagina, V2Estado, V2Lista],
  template: `
    <app-v2-cabecalho-pagina titulo="Ocorrências financeiras" contexto="Comercial">
      <a cabecalho-acao mat-stroked-button routerLink="/v2/comercial" queryParamsHandling="preserve">Visão comercial</a>
      <p cabecalho-resumo class="intervalo" [hidden]="!intervalo()">Período aplicado <strong>{{ intervalo() }}</strong></p>
    </app-v2-cabecalho-pagina>
    @let recurso = lista();
    @let dados = recurso?.estado === 'pronto' ? recurso?.dados : null;
    <app-v2-lista rotulo="Ocorrências financeiras" [colunas]="colunas" [linhas]="dados?.itens ?? null" [celula]="celula"
      [temProxima]="dados?.temProxima ?? null" [pagina]="pagina()" [tamanho]="tamanho()" [tamanhos]="tamanhos"
      [progressoMobile]="dados?.progressoMobile ?? null" (paginar)="paginar($event)"
      (carregarMais)="mais.next()" (reiniciar)="repetir()">
      <ng-container lista-estado>
        @if (recurso?.estado === 'carregando') { <app-v2-estado titulo="Carregando ocorrências…" /> }
        @if (recurso?.estado === 'erro') { <app-v2-estado titulo="Ocorrências indisponíveis" [erro]="true" [repetir]="true" (tentativa)="repetir()" /> }
        @if (dados && !dados.itens.length) { <app-v2-estado [titulo]="pagina() ? 'Nenhuma ocorrência nesta página' : 'Nenhuma ocorrência no período'" /> }
      </ng-container>
    </app-v2-lista>
    <ng-template #celula let-linha let-coluna="coluna">
      @switch (coluna) {
        @case ('tipo') {
          <button mat-button type="button" data-v2-linha (click)="abrir(linha)">{{ tipos[linha.tipo] || linha.tipo }}</button>
        }
        @case ('data') { {{ linha.ocorridaEm | date:'dd/MM/yyyy HH:mm':'-0300' }} }
        @case ('empresa') {
          <strong>#{{ linha.empresaId }}</strong>
          @if (linha.contratacaoId != null) {
            <span data-v2-detalhe>Contratação #{{ linha.contratacaoId }}</span>
          }
        }
        @case ('compra') { {{ linha.compraId }} }
        @case ('valor') {
          @if (linha.valorComprovado != null && linha.moeda) {
            {{ linha.valorComprovado / 100 | currency:linha.moeda }}
          } @else { <span data-v2-detalhe>Sem valor comprovado</span> }
        }
        @case ('revisao') {
          @if (linha.revisao === 'PENDENTE') {
            <app-v2-badge texto="Revisão pendente" tom="atencao" />
          } @else if (linha.revisao === 'ENCERRADA') {
            <app-v2-badge texto="Revisão encerrada" />
          } @else { <span data-v2-detalhe>Sem revisão registrada</span> }
        }
      }
    </ng-template>
  `,
  styles: `
    :host { display: grid; gap: 14px; min-width: 0; }
    .intervalo { display: flex; flex-wrap: wrap; gap: 4px 8px; margin: 0; padding: 10px 13px;
      font-size: .82rem; color: var(--admin-text-secondary); }
    .intervalo[hidden] { display: none; }
    strong { color: var(--admin-text); }
  `,
})
export class OcorrenciasComerciaisComponent {
  private readonly api = inject(ComercialApi);
  private readonly painel = inject(PainelLateral);
  private readonly destroy = inject(DestroyRef);
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.rota.queryParamMap, { initialValue: this.rota.snapshot.queryParamMap });
  private readonly revisao = signal(0);
  private readonly hoje = hojeEmSaoPaulo();
  protected readonly intervalo = computed(() => {
    const params = this.params();
    const padrao = periodoPredefinido('ultimos30', this.hoje);
    const ateExclusivo = params.get('ateExclusivo');
    const intervalo = {
      inicio: params.get('desde') ?? padrao.inicio,
      fim: ateExclusivo === null ? padrao.fim : deslocarDia(ateExclusivo, -1) ?? '',
    };
    return erroIntervalo(intervalo, limitePeriodoComercial, this.hoje) ? null : rotuloIntervalo(intervalo);
  });
  protected readonly pagina = computed(() => {
    const pagina = Number(this.params().get('com_pagina'));
    return Number.isInteger(pagina) && pagina >= 0 && pagina <= 2_147_483_647 ? pagina : 0;
  });
  protected readonly tamanho = computed(() => {
    const tamanho = Number(this.params().get('com_tamanho'));
    return tamanhos.includes(tamanho) ? tamanho : 20;
  });
  protected readonly tamanhos = tamanhos;
  protected readonly mais = new Subject<void>();
  private readonly consulta = computed(() => ({
    filtros: Object.fromEntries(['desde', 'ateExclusivo'].flatMap(chave => {
      const valor = this.params().get(chave);
      return valor ? [[chave, valor]] : [];
    })),
    pagina: this.pagina(), tamanho: this.tamanho(), revisao: this.revisao(),
  }));
  protected readonly lista = toSignal(toObservable(this.consulta).pipe(
    switchMap(({ filtros, pagina, tamanho }) => carregarListaPaginada(
      pagina, indice => this.api.ocorrencias(filtros, indice, tamanho), this.mais,
    )),
  ));
  protected readonly colunas: ColunaV2[] = [
    { key: 'tipo', label: 'Ocorrência', largura: '20%' }, { key: 'data', label: 'Data', largura: '16%' },
    { key: 'empresa', label: 'Empresa' }, { key: 'compra', label: 'Compra', largura: '23%', inteiraNoCelular: true },
    { key: 'valor', label: 'Valor comprovado', alinhamento: 'fim' }, { key: 'revisao', label: 'Revisão' },
  ];
  protected readonly tipos: Partial<Record<string, string>> = {
    DIVERGENCIA: 'Evento divergente', CONFIRMACAO: 'Confirmação divergente', RECEBIMENTO: 'Recebimento divergente',
    CANCELAMENTO: 'Cancelamento', RECUSA: 'Recusa', ESTORNO: 'Estorno integral', ESTORNO_PARCIAL: 'Estorno parcial',
    ESTORNO_EM_ANALISE: 'Estorno em análise ou negado', DISPUTA: 'Disputa ou chargeback', RESTAURACAO: 'Reversão ou restauração informada',
  };

  protected abrir(ocorrencia: OcorrenciaComercial): void {
    this.painel.abrir<RevisaoFinanceiraPainelComponent, DadosRevisaoFinanceira, boolean>(
      RevisaoFinanceiraPainelComponent, { data: { ocorrencia, tipo: this.tipos[ocorrencia.tipo] ?? ocorrencia.tipo } },
    ).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(alterou => {
      if (alterou) this.repetir();
    });
  }

  protected paginar(evento: PageEvent): void {
    const pagina = evento.pageSize === this.tamanho() ? evento.pageIndex : 0;
    void this.router.navigate([], { relativeTo: this.rota, queryParamsHandling: 'merge',
      queryParams: { com_pagina: pagina || null, com_tamanho: evento.pageSize === 20 ? null : evento.pageSize } });
  }

  protected repetir(): void { this.revisao.update(revisao => revisao + 1); }
}
