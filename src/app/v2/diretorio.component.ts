import { GrupoComercial, gruposComerciais } from './comercial/grupos-comerciais';
import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { PainelLateral } from './painel-lateral';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, combineLatest, distinctUntilChanged, exhaustMap, map, of, scan, startWith, Subject, switchMap } from 'rxjs';
import { DesignSystemIconsModule } from '../shared/design-system-icons.module';
import { assinaturas, cadastro, Consulta, Empresa, Filtros, lerConsulta, onboarding, PaginaEmpresas, parametros, recencia, rotulo, tamanhos, tipos } from './empresa.model';
import { carregar, EmpresasApi, Recurso } from './empresas.api';
import { FiltrosDialogComponent } from './filtros-dialog.component';
import { V2FerramentasFiltro } from './v2-ferramentas-filtro';
import { V2AcaoCabecalho } from './v2-acao-cabecalho';
import { V2CabecalhoPagina } from './v2-cabecalho-pagina';
import { ColunaV2, EstadoLoteV2, ProgressoListaV2, V2Lista } from './v2-lista';
import { V2Indicadores } from './v2-indicadores';
import { V2Badge, V2Busca, V2Estado, mensagemErro } from './v2-ui';

interface ListaPronta {
  estado: 'pronto';
  dados: PaginaEmpresas;
  acumuladas: Empresa[];
  ultimaPagina: number;
  lote: EstadoLoteV2;
}

type EstadoLista = Exclude<Recurso<PaginaEmpresas>, { estado: 'pronto' }> | ListaPronta;

@Component({
  selector: 'app-v2-diretorio',
  imports: [RouterLink, DatePipe, DesignSystemIconsModule, V2Badge, V2Busca, V2Estado, V2Indicadores, V2AcaoCabecalho, V2CabecalhoPagina, V2Lista, V2FerramentasFiltro],
  templateUrl: './diretorio.component.html',
  styleUrl: './diretorio.component.scss',
})
export class DiretorioComponent {
  private readonly api = inject(EmpresasApi);
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly painel = inject(PainelLateral);
  private readonly destroyRef = inject(DestroyRef);
  private readonly buscaRota = this.rota.queryParamMap.pipe(
    map(lerConsulta),
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
  );
  private readonly tentarLista = new BehaviorSubject<void>(undefined);
  private readonly tentarResumo = new BehaviorSubject<void>(undefined);
  private readonly pedirPagina = new Subject<number>();

  protected readonly consulta = toSignal(this.buscaRota, { initialValue: lerConsulta(this.rota.snapshot.queryParamMap) });
  protected readonly lista = toSignal(combineLatest([this.buscaRota, this.tentarLista]).pipe(
    switchMap(([consulta]) => carregar(this.api.listar(consulta)).pipe(
      switchMap(estado => estado.estado === 'pronto' ? this.acumularPaginas(consulta, estado.dados) : of(estado)),
    )),
  ), { initialValue: { estado: 'carregando' } as const });
  protected readonly progressoMobile = computed<ProgressoListaV2<Empresa> | null>(() => {
    const lista = this.lista();
    if (lista.estado !== 'pronto') return null;
    return { linhas: lista.acumuladas, temMais: lista.ultimaPagina + 1 < lista.dados.totalPaginas, lote: lista.lote };
  });
  protected readonly resumo = toSignal(this.tentarResumo.pipe(switchMap(() => carregar(this.api.resumo()))),
    { initialValue: { estado: 'carregando' } as const });
  protected readonly quantidadeFiltros = computed(() => Object.keys(this.consulta().filtros).length);
  protected readonly metricas = computed(() => {
    const resumo = this.resumo();
    if (resumo.estado !== 'pronto') return [];
    const { total, indicadores } = resumo.dados;
    return [
      { label: 'Empresas', valor: total },
      { label: 'Cadastro ativo', valor: indicadores.cadastro.ATIVA },
      { label: 'Assinatura legada ativa', valor: indicadores.assinatura.ATIVA },
      { label: 'Trial legado', valor: indicadores.assinatura.TRIAL },
      { label: 'Onboarding em andamento', valor: indicadores.onboarding.EM_ANDAMENTO },
      { label: 'Sem evento recente', valor: indicadores.recencia.SEM_ATIVIDADE_RECENTE + indicadores.recencia.SEM_ATIVIDADE_REGISTRADA },
    ];
  });
  protected readonly colunas: ColunaV2[] = [
    { key: 'empresa', label: 'Empresa', largura: '25%' }, { key: 'assinatura', label: 'Assinatura legada', largura: '16%' },
    { key: 'cadastro', label: 'Cadastro' }, { key: 'onboarding', label: 'Onboarding' },
    { key: 'recencia', label: 'Último evento', largura: '15%' },
    { key: 'comercial', label: 'Comercial', largura: '24%', inteiraNoCelular: true },
  ];
  protected readonly rotulo = rotulo;
  protected readonly tipos = tipos;
  protected readonly cadastro = cadastro;
  protected readonly assinaturas = assinaturas;
  protected readonly onboarding = onboarding;
  protected readonly gruposComerciais = gruposComerciais;
  protected readonly filtroComercial = computed(() => {
    const grupo = this.consulta().filtros.grupoComercial;
    return grupo && Object.hasOwn(gruposComerciais, grupo) ? grupo as GrupoComercial : null;
  });
  protected gruposExibidos(grupos: readonly GrupoComercial[]): GrupoComercial[] {
    const principais: GrupoComercial[] = [
      'TRIAL_REGULAR', 'TRIAL_TOLERANCIA', 'PAGO_VIGENTE', 'CORTESIA_VIGENTE',
      'ACESSO_TOLERADO', 'BLOQUEADO', 'CONCILIACAO',
    ];
    const ativo = this.filtroComercial();
    if (ativo && !principais.includes(ativo)) principais.push(ativo);
    return principais.filter(grupo => grupos.includes(grupo));
  }

  protected readonly recencia = recencia;
  protected readonly tamanhos = tamanhos;
  protected readonly erro = mensagemErro;

  protected atualizarResumo(): void { this.tentarResumo.next(); }
  protected atualizarLista(): void { this.tentarLista.next(); }
  protected buscar(busca: string): void { this.navegar({ busca: busca.trim(), pagina: 0 }); }
  protected limpar(): void { this.navegar({ busca: '', filtros: {}, pagina: 0 }); }
  protected removerFiltroComercial(): void {
    const filtros = { ...this.consulta().filtros };
    if (!filtros.grupoComercial) return;
    delete filtros.grupoComercial;
    this.navegar({ filtros, pagina: 0 });
  }
  protected carregarMais(): void {
    const lista = this.lista();
    if (lista.estado !== 'pronto' || lista.lote === 'carregando' || lista.lote === 'lista-alterada' ||
      lista.ultimaPagina + 1 >= lista.dados.totalPaginas) return;
    this.pedirPagina.next(lista.ultimaPagina + 1);
  }

  protected paginar(evento: PageEvent): void {
    this.navegar({ pagina: evento.pageSize === this.consulta().tamanho ? evento.pageIndex : 0, tamanho: evento.pageSize });
  }

  protected filtrar(): void {
    this.painel.abrir<FiltrosDialogComponent, Filtros, Filtros>(FiltrosDialogComponent, {
      data: this.consulta().filtros,
    }).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(filtros => {
      if (filtros && !this.filtrosIguais(filtros, this.consulta().filtros)) {
        this.navegar({ filtros, pagina: 0 });
      }
    });
  }

  private acumularPaginas(consulta: Consulta, dados: PaginaEmpresas) {
    const inicial: ListaPronta = { estado: 'pronto', dados, acumuladas: dados.itens, ultimaPagina: dados.pagina, lote: 'ocioso' };
    return this.pedirPagina.pipe(
      exhaustMap(pagina => carregar(this.api.listar({ ...consulta, pagina }))),
      scan<Recurso<PaginaEmpresas>, EstadoLista>((lista, novo) => {
        if (lista.estado !== 'pronto') return lista;
        if (novo.estado === 'carregando') return { ...lista, lote: 'carregando' };
        if (novo.estado === 'erro') {
          return novo.status === 401 || novo.status === 403 ? novo : { ...lista, lote: 'erro' };
        }
        const pagina = novo.dados;
        const acumuladas = [...lista.acumuladas, ...pagina.itens];
        const quantidadeEsperada = Math.min(dados.tamanho, dados.totalItens - (lista.ultimaPagina + 1) * dados.tamanho);
        if (pagina.pagina !== lista.ultimaPagina + 1 || pagina.totalItens !== dados.totalItens ||
          pagina.tamanho !== dados.tamanho || pagina.itens.length !== quantidadeEsperada ||
          new Set(acumuladas.map(empresa => empresa.id)).size !== acumuladas.length) {
          return { ...lista, lote: 'lista-alterada' };
        }
        return { ...lista, acumuladas, ultimaPagina: pagina.pagina, lote: 'ocioso' };
      }, inicial),
      startWith(inicial),
    );
  }

  private filtrosIguais(a: Filtros, b: Filtros): boolean {
    const chaves = Object.keys(a) as (keyof Filtros)[];
    return chaves.length === Object.keys(b).length && chaves.every(chave => a[chave] === b[chave]);
  }

  private navegar(alteracoes: Partial<Consulta>): void {
    void this.router.navigate([], {
      relativeTo: this.rota, queryParams: parametros({ ...this.consulta(), ...alteracoes }),
    });
  }
}
