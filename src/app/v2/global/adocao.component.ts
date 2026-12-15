import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, combineLatest, distinctUntilChanged, map, switchMap } from 'rxjs';
import { AdminAdocaoFunilEtapa } from '../../pages/adocao/models/admin-adocao-funil.model';
import { AdminAdocaoService } from '../../pages/adocao/services/admin-adocao.service';
import { ComercialFiltrosComponent } from '../comercial/comercial-filtros.component';
import { ativacao, onboarding, recencia, rotulo, tipos } from '../empresa.model';
import { carregar, EmpresasApi } from '../empresas.api';
import { PainelLateral } from '../painel-lateral';
import { erroIntervalo, hojeEmSaoPaulo, IntervaloCivil, OpcaoPeriodo, opcoesPeriodo, periodoPredefinido } from '../periodo-civil';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2FerramentasFiltro } from '../v2-ferramentas-filtro';
import { V2Indicadores, V2Progresso } from '../v2-indicadores';
import { V2Lista } from '../v2-lista';
import { V2Periodo } from '../v2-periodo';
import { V2Badge, V2Busca, V2Estado, V2Secao } from '../v2-ui';
import { consultaGlobal } from './consulta-global';

const etapas = {
  EMPRESAS_CRIADAS: 'Empresas criadas', CONFIGURACAO_CONCLUIDA: 'Configuração concluída',
  PRIMEIRO_PEDIDO: 'Primeiro pedido', PRIMEIRA_MOVIMENTACAO: 'Primeira movimentação', ATIVADA: 'Ativadas',
};
const campos = [
  { chave: 'tipoEmpresa', rotulo: 'Segmento', opcoes: tipos },
  { chave: 'situacaoOnboarding', rotulo: 'Onboarding', opcoes: onboarding },
  { chave: 'situacaoAtivacao', rotulo: 'Ativação', opcoes: ativacao },
  { chave: 'recencia', rotulo: 'Recência dos eventos', opcoes: recencia },
];

@Component({
  imports: [DecimalPipe, RouterLink, V2CabecalhoPagina, V2FerramentasFiltro, V2Indicadores, V2Progresso,
    V2Lista, V2Periodo, V2Badge, V2Busca, V2Estado, V2Secao],
  templateUrl: './adocao.component.html',
  styleUrl: './global.scss',
})
export class AdocaoComponent {
  private readonly api = inject(AdminAdocaoService);
  private readonly empresas = inject(EmpresasApi);
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  private readonly painel = inject(PainelLateral);
  protected readonly hoje = hojeEmSaoPaulo();
  protected readonly limite = 366;
  protected readonly atualizar = new BehaviorSubject<void>(undefined);
  protected readonly etapas = etapas;
  protected readonly onboarding = onboarding;
  protected readonly ativacao = ativacao;
  protected readonly recencia = recencia;
  protected readonly rotulo = rotulo;
  protected readonly colunas = [{ key: 'empresa', label: 'Empresa' }, { key: 'configuracao', label: 'Configuração efetiva' },
    { key: 'onboarding', label: 'Onboarding' }, { key: 'ativacao', label: 'Ativação' }, { key: 'recencia', label: 'Recência' }];
  protected readonly lista = consultaGlobal(c => this.empresas.listar(c),
    Object.fromEntries(campos.map(c => [c.chave, (v: string) => Object.hasOwn(c.opcoes, v)])));
  private readonly selecao = this.rota.queryParamMap.pipe(map(params => {
    const nome = params.get('periodo') ?? 'ultimos30';
    const intervalo = { inicio: params.get('inicio') ?? '', fim: params.get('fim') ?? '' };
    if (nome === 'personalizado' && !erroIntervalo(intervalo, this.limite, this.hoje)) {
      return { intervalo, opcao: 'personalizado' as const };
    }
    const opcao = nome !== 'personalizado' && Object.hasOwn(opcoesPeriodo, nome)
      ? nome as Exclude<OpcaoPeriodo, 'personalizado'> : 'ultimos30';
    return { intervalo: periodoPredefinido(opcao, this.hoje), opcao };
  }), distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)));
  protected readonly periodo = toSignal(this.selecao, { requireSync: true });
  protected readonly funil = toSignal(combineLatest([this.selecao, this.atualizar]).pipe(switchMap(([p]) =>
    carregar(this.api.consultarFunil$({ ...p.intervalo, segmento: 'GRAFICA' }, true)))));
  protected readonly quantidade = () => Object.keys(this.lista.consulta().filtros).length;

  protected indicadores(dados: AdminAdocaoFunilEtapa[]) {
    return dados.map(e => ({
      label: this.etapas[e.codigo], valor: e.quantidade,
      detalhe: [
        e.percentualDoTotal == null ? '' : `${e.percentualDoTotal}% da coorte`,
        e.percentualEtapaAnterior == null ? '' : `${e.percentualEtapaAnterior}% da etapa anterior`,
      ].filter(Boolean).join(' · ') || undefined,
    }));
  }

  protected alterar({ intervalo, opcao }: { intervalo: IntervaloCivil; opcao: OpcaoPeriodo }) {
    const personalizado = opcao === 'personalizado';
    void this.router.navigate([], { relativeTo: this.rota, queryParamsHandling: 'merge',
      queryParams: { periodo: opcao, inicio: personalizado ? intervalo.inicio : null, fim: personalizado ? intervalo.fim : null } });
  }

  protected filtros() {
    this.painel.abrir<ComercialFiltrosComponent, unknown, Record<string, string>>(ComercialFiltrosComponent,
      { data: { campos, filtros: this.lista.consulta().filtros } }).afterClosed().pipe(takeUntilDestroyed(this.destroy))
      .subscribe(filtros => { if (filtros) this.lista.filtrar(filtros); });
  }
}
