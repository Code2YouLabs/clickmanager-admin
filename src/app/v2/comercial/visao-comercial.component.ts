import { CurrencyPipe, DecimalPipe, formatNumber, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, LOCALE_ID } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatListModule } from '@angular/material/list';
import { ApexChart, ApexGrid, ApexXAxis, ApexYAxis, ChartComponent } from 'ng-apexcharts';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, combineLatest, distinctUntilChanged, map, switchMap } from 'rxjs';
import { DesignSystemIconsModule } from '../../shared/design-system-icons.module';
import { carregar } from '../empresas.api';
import { hojeEmSaoPaulo, IntervaloCivil, OpcaoPeriodo } from '../periodo-civil';
import { V2AcaoCabecalho } from '../v2-acao-cabecalho';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { IndicadorV2, V2Indicadores } from '../v2-indicadores';
import { ColunaV2, V2Lista } from '../v2-lista';
import { V2Periodo } from '../v2-periodo';
import { V2Badge, V2Estado, V2Secao } from '../v2-ui';
import { CoorteComercial, ComercialApi, FinanceiroComercial } from './comercial.api';
import { dataCivil } from './comercial-formatos';
import { GrupoComercial, gruposComerciais } from './grupos-comerciais';
import { lerPeriodoComercial, limitePeriodoComercial, parametrosPeriodoComercial } from './periodo-comercial';

const destaques: readonly GrupoComercial[] = [
  'TRIAL_REGULAR', 'PAGO_VIGENTE', 'TRIAL_ENCERRADO_SEM_CONVERSAO', 'CORTESIA_VIGENTE',
];
const segmentos: Partial<Record<GrupoComercial, { titulo: string; nota?: string }>> = {
  PAGO_VIGENTE: { titulo: 'Clientes pagantes', nota: 'Com período pago vigente' },
  TRIAL_ENCERRADO_SEM_CONVERSAO: { titulo: 'Não convertidos', nota: 'Sem compra paga após o trial e a tolerância' },
  CORTESIA_VIGENTE: { titulo: 'Cortesias ativas', nota: 'Concedidas pela administração' },
  TRIAL_VENCENDO: { titulo: 'Trials próximos do vencimento', nota: 'Até 5 dias para o fim regular' },
  NAO_RENOVADO: { titulo: 'Clientes sem renovação', nota: 'Sem nova compra paga nos 30 dias após o fim da vigência' },
  ACESSO_TOLERADO: { titulo: 'Empresas em tolerância' },
  CONCILIACAO: { titulo: 'Pendências de conciliação' },
  BLOQUEADO: { titulo: 'Sem cobertura identificada' },
  LEGADO_NAO_CONCILIADO: { titulo: 'Casos do legado a conciliar' },
  PRIMEIRA_COMPRA_PAGA: { titulo: 'Empresas que já fizeram a primeira compra paga' },
};
const gruposPendentes: readonly GrupoComercial[] = ['TRIAL_VENCENDO', 'ACESSO_TOLERADO', 'NAO_RENOVADO', 'CONCILIACAO'];

@Component({
  selector: 'app-v2-visao-comercial',
  imports: [CurrencyPipe, DecimalPipe, NgTemplateOutlet, DesignSystemIconsModule, RouterLink, V2AcaoCabecalho,
    V2Badge, V2CabecalhoPagina, V2Estado, V2Indicadores, V2Secao, V2Lista, V2Periodo,
    MatButtonModule, MatExpansionModule, MatListModule, ChartComponent],
  templateUrl: './visao-comercial.component.html',
  styleUrl: './visao-comercial.component.scss',
})
export class VisaoComercialComponent {
  private readonly api = inject(ComercialApi);
  private readonly locale = inject(LOCALE_ID);
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly atualizar = new BehaviorSubject<void>(undefined);
  protected readonly hoje = hojeEmSaoPaulo();
  protected readonly limiteDias = limitePeriodoComercial;
  private readonly periodoRota = this.rota.queryParamMap.pipe(map(params => lerPeriodoComercial(params, this.hoje)));
  protected readonly periodo = toSignal(this.periodoRota, {
    initialValue: lerPeriodoComercial(this.rota.snapshot.queryParamMap, this.hoje),
  });
  private readonly filtros = this.periodoRota.pipe(
    map(({ intervalo }) => parametrosPeriodoComercial(intervalo)),
    distinctUntilChanged((a, b) => a.desde === b.desde && a.ateExclusivo === b.ateExclusivo),
  );
  protected readonly resposta = toSignal(combineLatest([this.filtros, this.atualizar]).pipe(
    switchMap(([filtros]) => carregar(this.api.indicadores(filtros))),
  ));
  protected readonly dataCivil = dataCivil;
  protected readonly dados = computed(() => {
    const resposta = this.resposta();
    return resposta?.estado === 'pronto' ? resposta.dados : null;
  });
  protected readonly principais = computed(() => destaques.map(grupo => this.indicador(grupo)));
  protected readonly pendencias = computed(() => gruposPendentes
    .filter(grupo => (this.dados()?.carteira[grupo] ?? 0) > 0)
    .map(grupo => this.indicador(grupo)));
  protected readonly outrosIndicadoresCarteira = computed(() =>
    (['ACESSO_REGULAR', 'PRIMEIRA_COMPRA_PAGA'] as const).map(grupo => this.indicador(grupo)));
  protected readonly detalhesTolerancia: readonly GrupoComercial[] = ['TRIAL_TOLERANCIA', 'CONTRATO_TOLERANCIA'];
  protected readonly movimentos = [
    ['trialsIniciados', 'Novos trials'], ['primeirasComprasPagas', 'Primeiras compras pagas'],
    ['renovacoes', 'Renovações'], ['reativacoesPagas', 'Clientes recuperados'],
  ];
  protected readonly adicionais = [
    ['contratacoesGratuitas', 'Contratações gratuitas'], ['concessoes', 'Concessões realizadas'],
    ['estornosIntegrais', 'Estornos integrais'], ['ocorrenciasFinanceiras', 'Ocorrências financeiras'],
  ];
  protected readonly ultimasConversoes = computed(() => {
    const coortes = this.dados()?.coortes ?? [];
    return coortes.filter(linha => this.taxaDisponivel(linha));
  });
  protected readonly resumoConversao = computed(() => this.ultimasConversoes().at(-1));
  protected readonly seriesConversao = computed(() => [{
    name: 'Conversão paga', data: (this.dados()?.coortes ?? [])
      .map(linha => this.taxaDisponivel(linha) ? linha.conversaoMadura : null),
  }]);
  protected readonly eixoConversao = computed<ApexXAxis>(() => ({
    categories: (this.dados()?.coortes ?? []).map(linha => this.mes(linha.mes)),
    labels: { rotate: 0, trim: false, hideOverlappingLabels: true },
    axisTicks: { show: false },
  }));
  protected readonly graficoConversao: ApexChart = {
    type: 'line', height: 165, toolbar: { show: false }, zoom: { enabled: false },
    animations: { enabled: false }, accessibility: { enabled: false }, foreColor: 'var(--admin-text-secondary)',
  };
  protected readonly escalaConversao: ApexYAxis = {
    min: 0, max: 100, tickAmount: 4, labels: { formatter: valor => `${valor}%` },
  };
  protected readonly gradeConversao: ApexGrid = { borderColor: 'var(--admin-border)' };
  protected readonly colunasCoorte: ColunaV2[] = [
    { key: 'mes', label: 'Mês', largura: '12%' }, { key: 'trials', label: 'Trials', alinhamento: 'fim' },
    { key: 'pagas', label: 'Compras pagas', alinhamento: 'fim' }, { key: 'gratuitas', label: 'Compras gratuitas', alinhamento: 'fim' },
    { key: 'emObservacao', label: 'Em observação', alinhamento: 'fim' }, { key: 'conversaoMadura', label: 'Conversão madura', alinhamento: 'fim' },
  ];
  protected readonly colunasFinanceiro: ColunaV2[] = [
    { key: 'moeda', label: 'Moeda', largura: '16%' },
    { key: 'confirmado', label: 'Compras confirmadas', alinhamento: 'fim' },
    { key: 'recebidoBruto', label: 'Recebido bruto comprovado', alinhamento: 'fim' },
  ];
  protected readonly colunasOutrosValores: ColunaV2[] = [
    { key: 'moeda', label: 'Moeda', largura: '16%' }, { key: 'contratado', label: 'Valor contratado', alinhamento: 'fim' },
    { key: 'descontos', label: 'Descontos', alinhamento: 'fim' }, { key: 'isencoes', label: 'Isenções', alinhamento: 'fim' },
  ];

  protected coortes(linhas: readonly CoorteComercial[]) { return linhas.map(linha => ({ ...linha, id: linha.mes })); }
  protected financeiro(linhas: readonly FinanceiroComercial[]) { return linhas.map(linha => ({ ...linha, id: linha.moeda })); }
  protected mes(valor: string): string {
    return valor.slice(5, 7) + '/' + valor.slice(0, 4);
  }

  protected indicadoresConversao(linha: CoorteComercial): IndicadorV2[] {
    return [
      { label: 'Conversão paga', valor: this.percentualConversao(linha),
        detalhe: `${linha.pagasMaduras} de ${linha.trialsMaduros} trials observados` },
      { label: 'Tempo mediano até a compra', valor: linha.medianaDiasAteCompra == null
        ? 'Indisponível' : `${linha.medianaDiasAteCompra} dias` },
      { label: 'Trials iniciados', valor: linha.trials },
      { label: 'Compras pagas confirmadas', valor: linha.pagas },
    ];
  }

  private percentualConversao(linha: CoorteComercial): string {
    return linha.conversaoMadura == null ? 'Indisponível' : formatNumber(linha.conversaoMadura, this.locale) + '%';
  }

  protected taxaDisponivel(linha: CoorteComercial): boolean {
    return linha.trialsMaduros > 0 && linha.conversaoMadura != null;
  }

  protected valor(linha: Record<string, unknown>, chave: string): number | null {
    const valor = linha[chave];
    return typeof valor === 'number' ? valor : null;
  }
  protected projetar(itens: string[][], valores: Record<string, number>): IndicadorV2[] {
    return itens.map(([codigo, label]) => ({ label, valor: valores[codigo] ?? 'Indisponível' }));
  }
  protected recarregar(): void { this.atualizar.next(); }

  protected selecionar({ intervalo, opcao }: { intervalo: IntervaloCivil; opcao: OpcaoPeriodo }): void {
    void this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: { ...parametrosPeriodoComercial(intervalo), periodo: opcao },
      queryParamsHandling: 'merge',
    });
  }

  protected indicador(grupo: GrupoComercial): IndicadorV2 {
    const segmento = segmentos[grupo];
    const incluiLegado = grupo === 'CONCILIACAO' && (this.dados()?.carteira.LEGADO_NAO_CONCILIADO ?? 0) > 0;
    return {
      label: segmento?.titulo ?? gruposComerciais[grupo],
      detalhe: incluiLegado ? 'Inclui casos do legado' : segmento?.nota,
      valor: this.dados()?.carteira[grupo] ?? 'Indisponível',
      link: '/v2/empresas', parametros: { grupoComercial: grupo },
    };
  }
}
