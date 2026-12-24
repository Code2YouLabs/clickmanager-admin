import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { distinctUntilChanged, EMPTY, finalize, of, Subject, switchMap, tap } from 'rxjs';
import { EmpresaContexto } from '../empresa-contexto';
import { idEmpresa, tamanhos } from '../empresa.model';
import { carregar } from '../empresas.api';
import { V2Badge, V2Busca, V2Estado, V2Secao } from '../v2-ui';
import { V2FerramentasFiltro } from '../v2-ferramentas-filtro';
import { V2Lista } from '../v2-lista';
import { carregarListaPaginada } from '../v2-lista-paginada';
import { ComercialApi, Filtros } from './comercial.api';
import { PainelLateral } from '../painel-lateral';
import { CampoFiltro, ComercialFiltrosComponent } from './comercial-filtros.component';
import { ConcessaoPainelComponent, DadosConcessaoPainel } from './concessao-painel.component';
import { dataCivil, estadosAcesso, mensagemComercial, motivosAcesso, origens } from './comercial-formatos';

@Component({
  imports: [RouterLink, MatButtonModule, V2Estado, V2Secao, V2Badge, V2Lista, V2Busca, V2FerramentasFiltro],
  templateUrl: './comercial-acesso.component.html',
  styleUrl: './comercial.scss',
})
export class ComercialAcessoComponent {
  private readonly api = inject(ComercialApi);
  private readonly contexto = inject(EmpresaContexto);
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly painel = inject(PainelLateral);
  private readonly destroy = inject(DestroyRef);
  private readonly parametros = toSignal(this.rota.queryParamMap, { initialValue: this.rota.snapshot.queryParamMap });
  private readonly revisao = signal(0);
  protected readonly pedirMais = new Subject<void>();
  private readonly pagina = computed(() => {
    const numero = Number(this.parametros().get('com_pagina') ?? '0');
    return Number.isInteger(numero) && numero > 0 && numero <= 2_147_483_647 ? numero : 0;
  });
  protected readonly tamanhos = tamanhos;
  private readonly tamanho = computed(() => {
    const tamanho = Number(this.parametros().get('com_tamanho'));
    return tamanhos.includes(tamanho) ? tamanho : 20;
  });
  private readonly campos: CampoFiltro[] = [
    { chave: 'situacao', rotulo: 'Situação', opcoes: { REGISTRADA: 'Registrada', REVOGADA: 'Revogada' } },
    { chave: 'inicio', rotulo: 'Início da vigência a partir de', tipo: 'date' },
    { chave: 'fim', rotulo: 'Início da vigência até', tipo: 'date' },
  ];
  protected readonly busca = computed(() => (this.parametros().get('con_busca') ?? '').trim().slice(0, 200));
  private readonly filtros = computed<Filtros>(() => Object.fromEntries(this.campos.flatMap(campo => {
    const valor = this.parametros().get('con_' + campo.chave);
    const valido = valor && (campo.opcoes ? Object.hasOwn(campo.opcoes, valor) : /^\d{4}-\d{2}-\d{2}$/.test(valor));
    return valido ? [[campo.chave, valor]] : [];
  })));
  protected readonly quantidadeFiltros = computed(() => Object.keys(this.filtros()).length);
  private readonly registro = computed(() => idEmpresa(this.parametros().get('com_registro')));
  private readonly chaveResumo = computed(() => ({ empresa: this.contexto.id(), revisao: this.revisao() }));
  private readonly chaveLista = computed(() => ({ ...this.chaveResumo(), pagina: this.pagina(), tamanho: this.tamanho(), busca: this.busca(), filtros: this.filtros() }));
  private readonly chaveDetalhe = computed(() => ({ empresa: this.contexto.id(), registro: this.registro() }));
  protected readonly acesso = toSignal(toObservable(this.chaveResumo).pipe(
    switchMap(({ empresa }) => empresa ? carregar(this.api.resumo(empresa)) : of(null)),
  ), { initialValue: null });
  protected readonly lista = toSignal(toObservable(this.chaveLista).pipe(
    distinctUntilChanged((a, b) => a.empresa === b.empresa && a.pagina === b.pagina && a.tamanho === b.tamanho &&
      a.revisao === b.revisao && a.busca === b.busca && JSON.stringify(a.filtros) === JSON.stringify(b.filtros)),
    switchMap(({ empresa, pagina, tamanho, busca, filtros }) => empresa
      ? carregarListaPaginada(pagina, indice => this.api.concessoes(empresa, indice, tamanho, {
        ...filtros, ...(busca ? { busca } : {}),
      }), this.pedirMais) : of(null)),
  ), { initialValue: null });
  protected readonly data = dataCivil;
  protected readonly erro = mensagemComercial;
  protected readonly estados = estadosAcesso;
  protected readonly motivos = motivosAcesso;
  protected readonly nomesOrigens = origens;
  protected readonly colunas = [
    { key: 'motivo', label: 'Motivo' }, { key: 'datas', label: 'Vigência' },
    { key: 'ator', label: 'Administrador' }, { key: 'estado', label: 'Situação' },
  ];

  constructor() {
    toObservable(this.chaveDetalhe).pipe(
      distinctUntilChanged((a, b) => a.empresa === b.empresa && a.registro === b.registro),
      switchMap(({ empresa, registro }) => {
        if (!empresa || !registro) return EMPTY;
        const ref = this.abrirPainel(empresa, registro);
        return ref.afterClosed().pipe(
          tap(resultado => {
            if (this.contexto.id() !== empresa || this.registro() !== registro) return;
            if (resultado) this.atualizar();
            void this.router.navigate([], {
              relativeTo: this.rota, queryParams: { com_registro: null }, queryParamsHandling: 'merge', replaceUrl: true,
            });
          }),
          finalize(() => ref.close()),
        );
      }),
      takeUntilDestroyed(this.destroy),
    ).subscribe();
  }

  protected atualizar() { this.revisao.update(v => v + 1); }
  protected paginar(pagina: number) { this.navegar({ com_pagina: pagina || null }); }

  protected buscar(termo: string) {
    this.navegar({ con_busca: termo.trim() || null, com_pagina: null, com_registro: null });
  }

  protected filtrar() {
    const empresa = this.contexto.id();
    this.painel.abrir<ComercialFiltrosComponent, { campos: CampoFiltro[]; filtros: Filtros }, Filtros>(
      ComercialFiltrosComponent, { data: { campos: this.campos, filtros: this.filtros() } },
    ).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(filtros => {
      if (filtros && this.contexto.id() === empresa) this.aplicarFiltros(filtros);
    });
  }

  protected limpar() { this.aplicarFiltros({}, { con_busca: null }); }

  private aplicarFiltros(filtros: Filtros, adicionais: Record<string, unknown> = {}) {
    const parametros = Object.fromEntries(this.campos.map(campo => ['con_' + campo.chave, filtros[campo.chave] || null]));
    this.navegar({ ...parametros, ...adicionais, com_pagina: null, com_registro: null });
  }

  protected paginarComTotal(evento: PageEvent) {
    this.navegar({
      com_pagina: evento.pageSize === this.tamanho() ? evento.pageIndex || null : null,
      com_tamanho: evento.pageSize === 20 ? null : evento.pageSize,
    });
  }

  protected abrir() {
    const empresa = this.contexto.id();
    if (!empresa) return;
    this.abrirPainel(empresa).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(resultado => {
      if (resultado && this.contexto.id() === empresa) {
        this.atualizar();
        this.navegar({ com_pagina: null, com_registro: resultado });
      }
    });
  }

  private abrirPainel(empresa: number, detalhe?: number) {
    const nome = this.contexto.empresa()?.nome ?? `Empresa #${empresa}`;
    return this.painel.abrir<ConcessaoPainelComponent, DadosConcessaoPainel, number>(ConcessaoPainelComponent, {
      data: { empresa, nome, detalhe },
    });
  }

  private navegar(queryParams: Record<string, unknown>) {
    void this.router.navigate([], { relativeTo: this.rota, queryParams, queryParamsHandling: 'merge' });
  }
}
