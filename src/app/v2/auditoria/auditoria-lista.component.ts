import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { distinctUntilChanged, EMPTY, finalize, map, of, Subject, switchMap, tap } from 'rxjs';
import { CampoFiltro, ComercialFiltrosComponent } from '../comercial/comercial-filtros.component';
import { idEmpresa, tamanhos } from '../empresa.model';
import { PainelLateral } from '../painel-lateral';
import { erroIntervalo, hojeEmSaoPaulo, IntervaloCivil, OpcaoPeriodo, opcoesPeriodo, periodoPredefinido } from '../periodo-civil';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2FerramentasFiltro } from '../v2-ferramentas-filtro';
import { ColunaV2, V2Lista } from '../v2-lista';
import { carregarListaPaginada } from '../v2-lista-paginada';
import { V2Periodo } from '../v2-periodo';
import { mensagemErro, V2Badge, V2Busca, V2Estado } from '../v2-ui';
import { AuditoriaApi } from './auditoria.api';
import { AuditoriaDetalheComponent } from './auditoria-detalhe.component';
import { acoes, ator, auditoriaData, categorias, recurso, recursos, resultados, rotulo } from './auditoria-rotulos';

const camposComuns: CampoFiltro[] = [
  { chave: 'administradorId', rotulo: 'Identificador do administrador', tipo: 'number' },
  { chave: 'categoria', rotulo: 'Categoria', opcoes: categorias },
  { chave: 'acao', rotulo: 'Operação', opcoes: acoes },
  { chave: 'recurso', rotulo: 'Tipo de recurso', opcoes: recursos },
  { chave: 'recursoId', rotulo: 'Identificador do recurso', tipo: 'number' },
  { chave: 'resultado', rotulo: 'Resultado', opcoes: resultados },
];
const colunasComuns: ColunaV2[] = [
  { key: 'acao', label: 'Operação', largura: '27%', inteiraNoCelular: true },
  { key: 'ocorrido', label: 'Data e hora' }, { key: 'ator', label: 'Ator' },
  { key: 'recurso', label: 'Recurso' }, { key: 'resultado', label: 'Resultado' },
];

@Component({
  imports: [RouterLink, V2CabecalhoPagina, V2FerramentasFiltro, V2Lista, V2Periodo, V2Busca, V2Estado, V2Badge],
  templateUrl: './auditoria-lista.component.html',
  styles: ':host { display: grid; gap: 16px; min-width: 0; }',
})
export class AuditoriaListaComponent {
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(AuditoriaApi);
  private readonly painel = inject(PainelLateral);
  private readonly destroy = inject(DestroyRef);
  protected readonly contextual = this.rota.parent?.snapshot.routeConfig?.path === 'empresas/:empresaId';
  private readonly empresa = toSignal(this.rota.parent!.paramMap.pipe(map(p => idEmpresa(p.get('empresaId')))),
    { initialValue: idEmpresa(this.rota.parent!.snapshot.paramMap.get('empresaId')) });
  private readonly params = toSignal(this.rota.queryParamMap, { initialValue: this.rota.snapshot.queryParamMap });
  private readonly revisao = signal(0);
  protected readonly pedirMais = new Subject<void>();
  protected readonly tamanhos = tamanhos;
  protected readonly hoje = hojeEmSaoPaulo();
  protected readonly limiteDias = 366;
  protected readonly acoes = acoes;
  protected readonly categorias = categorias;
  protected readonly resultados = resultados;
  protected readonly rotulo = rotulo;
  protected readonly ator = ator;
  protected readonly recurso = recurso;
  protected readonly dataHora = auditoriaData;
  protected readonly mensagemErro = mensagemErro;
  protected readonly colunas = this.contextual ? colunasComuns
    : [...colunasComuns.slice(0, 3), { key: 'empresa', label: 'Empresa' }, ...colunasComuns.slice(3)];
  private readonly campos: CampoFiltro[] = this.contextual ? camposComuns : [
    { chave: 'empresaId', rotulo: 'Identificador da empresa', tipo: 'number' },
    { chave: 'global', rotulo: 'Abrangência', opcoes: { true: 'Somente eventos da plataforma' } },
    ...camposComuns,
  ];

  protected readonly busca = computed(() => (this.params().get('audit_busca') ?? '').trim().slice(0, 150));
  protected readonly pagina = computed(() => {
    const pagina = Number(this.params().get('audit_pagina'));
    return Number.isInteger(pagina) && pagina >= 0 && pagina <= 2147483647 ? pagina : 0;
  });
  protected readonly tamanho = computed(() => {
    const tamanho = Number(this.params().get('audit_tamanho'));
    return tamanhos.includes(tamanho) ? tamanho : 20;
  });
  protected readonly periodo = computed<{ intervalo: IntervaloCivil; opcao: OpcaoPeriodo }>(() => {
    const valor = this.params().get('audit_periodo') ?? '';
    const inicio = this.params().get('audit_de') ?? '';
    const fim = this.params().get('audit_ate') ?? '';
    if (Object.hasOwn(opcoesPeriodo, valor) && valor !== 'personalizado') {
      const opcao = valor as Exclude<OpcaoPeriodo, 'personalizado'>;
      return { intervalo: periodoPredefinido(opcao, this.hoje), opcao };
    }
    if (valor === 'personalizado' && !erroIntervalo({ inicio, fim }, this.limiteDias, this.hoje)) {
      return { intervalo: { inicio, fim }, opcao: 'personalizado' };
    }
    return { intervalo: periodoPredefinido('ultimos30', this.hoje), opcao: 'ultimos30' };
  });
  private readonly filtros = computed<Record<string, string>>(() => {
    const filtros = Object.fromEntries(this.campos.flatMap(campo => {
      const valor = this.params().get('audit_' + campo.chave);
      if (!valor || (campo.opcoes && !Object.hasOwn(campo.opcoes, valor)) || (campo.tipo === 'number' && !idEmpresa(valor))) return [];
      return [[campo.chave, valor]];
    }));
    if (filtros['empresaId']) delete filtros['global'];
    return filtros;
  });
  protected readonly quantidade = computed(() => Object.keys(this.filtros()).length);
  private readonly consulta = computed(() => ({
    empresa: this.empresa(), periodo: this.periodo().intervalo, pagina: this.pagina(), tamanho: this.tamanho(),
    busca: this.busca(), filtros: this.filtros(), revisao: this.revisao(),
  }));
  protected readonly lista = toSignal(toObservable(this.consulta).pipe(
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
    switchMap(c => this.contextual && c.empresa === null ? of({ estado: 'erro', status: 404 } as const)
      : carregarListaPaginada(c.pagina, pagina =>
        this.api.listar(c.empresa, c.periodo, pagina, c.tamanho, c.busca, c.filtros), this.pedirMais)),
  ), { initialValue: { estado: 'carregando' } as const });
  private readonly selecionado = computed(() => ({ empresa: this.empresa(), id: idEmpresa(this.params().get('audit_id')) }));

  constructor() {
    toObservable(this.selecionado).pipe(
      distinctUntilChanged((a, b) => a.id === b.id && a.empresa === b.empresa),
      switchMap(({ id, empresa }) => {
        if (id === null || (this.contextual && empresa === null)) return EMPTY;
        const ref = this.painel.abrir(AuditoriaDetalheComponent, { data: { empresa, id }, largura: 'amplo' });
        return ref.afterClosed().pipe(tap(resultado => {
          if (resultado !== false && this.selecionado().id === id && this.selecionado().empresa === empresa) {
            this.alterar({ id: null }, true);
          }
        }), finalize(() => ref.close()));
      }),
      takeUntilDestroyed(this.destroy),
    ).subscribe();
  }

  protected buscar(busca: string) { this.alterar({ busca: busca.trim() || null, pagina: null }); }
  protected paginar(evento: PageEvent) { this.alterar({ pagina: evento.pageIndex || null, tamanho: evento.pageSize }); }
  protected repetir() { this.revisao.update(v => v + 1); }
  protected alterarPeriodo({ intervalo, opcao }: { intervalo: IntervaloCivil; opcao: OpcaoPeriodo }) {
    this.alterar({ periodo: opcao, de: opcao === 'personalizado' ? intervalo.inicio : null,
      ate: opcao === 'personalizado' ? intervalo.fim : null, pagina: null });
  }

  protected abrirFiltros() {
    const empresa = this.empresa();
    this.painel.abrir<ComercialFiltrosComponent, { campos: CampoFiltro[]; filtros: Record<string, string> }, Record<string, string>>(
      ComercialFiltrosComponent, { data: { campos: this.campos, filtros: this.filtros() } },
    ).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(valores => {
      if (valores && empresa === this.empresa()) {
        this.alterar({ ...Object.fromEntries(this.campos.map(c => [c.chave, valores[c.chave] || null])),
          ...(valores['empresaId'] ? { global: null } : {}), pagina: null });
      }
    });
  }

  protected limpar() {
    this.alterar({ ...Object.fromEntries(this.campos.map(c => [c.chave, null])), pagina: null });
  }

  private alterar(valores: Params, replaceUrl = false) {
    void this.router.navigate([], { relativeTo: this.rota, queryParamsHandling: 'merge', replaceUrl,
      queryParams: Object.fromEntries(Object.entries(valores).map(([chave, valor]) => ['audit_' + chave, valor])) });
  }
}
