import { RouterLink } from '@angular/router';
import { Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, Observable, combineLatest, distinctUntilChanged, map, Subject, switchMap } from 'rxjs';
import { AdminBeneficioCobrancaResponse } from '../../pages/cobranca-beneficios/models/admin-cobranca-beneficio.model';
import { AdminCobrancaBeneficiosService } from '../../pages/cobranca-beneficios/services/admin-cobranca-beneficios.service';
import { DesignSystemIconsModule } from '../../shared/design-system-icons.module';
import { ToastrService } from '../../services/toastr.service';
import { ConfirmacaoPainelComponent, DadosConfirmacaoPainel } from '../confirmacao-painel.component';
import { PainelLateral } from '../painel-lateral';
import { tamanhos } from '../empresa.model';
import { precoDeTabela } from '../formato-empresa';
import { V2Badge, V2Busca, V2Estado } from '../v2-ui';
import { V2AcaoCabecalho } from '../v2-acao-cabecalho';
import { V2FerramentasFiltro } from '../v2-ferramentas-filtro';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2Lista } from '../v2-lista';
import { carregarListaPaginada } from '../v2-lista-paginada';
import { ComercialApi, Filtros, Pagina, PlanoComercial } from './comercial.api';
import { CampoFiltro, ComercialFiltrosComponent } from './comercial-filtros.component';
import { CatalogoPainelComponent, DadosCatalogo } from './catalogo-painel.component';
import { dataCivil, mensagemComercial, mesesPlano, periodos, tiposBeneficio } from './comercial-formatos';

type Linha = (PlanoComercial | AdminBeneficioCobrancaResponse) & { condicao: string; periodo: string; detalhe: string };

@Component({
  imports: [RouterLink, MatButtonModule, DesignSystemIconsModule, V2Badge, V2Busca, V2Estado, V2AcaoCabecalho, V2CabecalhoPagina, V2Lista, V2FerramentasFiltro],
  templateUrl: './comercial-catalogo.component.html',
  styleUrl: './comercial.scss',
})
export class ComercialCatalogoComponent {
  private readonly api = inject(ComercialApi);
  private readonly beneficios = inject(AdminCobrancaBeneficiosService);
  private readonly painel = inject(PainelLateral);
  private readonly toast = inject(ToastrService);
  private readonly destroy = inject(DestroyRef);
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly parametros = toSignal(this.rota.queryParamMap, { initialValue: this.rota.snapshot.queryParamMap });
  protected readonly planos = this.rota.snapshot.data['comercial'] === 'planos';
  protected readonly titulo = this.planos ? 'Planos' : 'Cupons e benefícios';
  protected readonly acaoCadastro = this.planos ? 'Cadastrar plano' : 'Cadastrar cupom';
  private readonly campos: CampoFiltro[] = [
    { chave: 'ativo', rotulo: 'Disponibilidade', opcoes: { true: 'Disponível', false: 'Inativo' } },
    this.planos ? { chave: 'periodicidade', rotulo: 'Período adquirido', opcoes: periodos }
      : { chave: 'tipo', rotulo: 'Tipo de benefício', opcoes: tiposBeneficio },
  ];
  protected readonly busca = computed(() => (this.parametros().get('com_busca') ?? '').trim().slice(0, 200));
  private readonly filtros = computed<Filtros>(() => Object.fromEntries(this.campos.flatMap(campo => {
    const valor = this.parametros().get('com_' + campo.chave);
    return valor && campo.opcoes && Object.hasOwn(campo.opcoes, valor) ? [[campo.chave, valor]] : [];
  })));
  protected readonly quantidadeFiltros = computed(() => Object.keys(this.filtros()).length);
  protected readonly erro = mensagemComercial;
  protected readonly tamanhos = tamanhos;
  private readonly consulta = computed(() => {
    const params = this.parametros();
    const pagina = Number(params.get('com_pagina'));
    const tamanho = Number(params.get('com_tamanho'));
    return {
      pagina: Number.isInteger(pagina) && pagina >= 0 && pagina <= 2_147_483_647 ? pagina : 0,
      tamanho: tamanhos.includes(tamanho) ? tamanho : 20,
      filtros: this.busca() ? { ...this.filtros(), busca: this.busca() } : this.filtros(),
    };
  });
  protected readonly pedirMais = new Subject<void>();
  protected readonly revisao = new BehaviorSubject<void>(undefined);
  protected readonly catalogo = toSignal(combineLatest([
    toObservable(this.consulta).pipe(distinctUntilChanged((a, b) => a.pagina === b.pagina && a.tamanho === b.tamanho &&
      JSON.stringify(a.filtros) === JSON.stringify(b.filtros))), this.revisao,
  ]).pipe(switchMap(([{ pagina, tamanho, filtros }]) => carregarListaPaginada(pagina, indice => this.carregar(indice, tamanho, filtros), this.pedirMais))),
    { initialValue: { estado: 'carregando' } as const });
  protected readonly colunas = [
    { key: 'nome', label: 'Nome' }, { key: 'condicao', label: this.planos ? 'Valor total' : 'Condição financeira' },
    { key: 'periodo', label: this.planos ? 'Período adquirido' : 'Vigência' },
    { key: 'ativo', label: 'Disponibilidade' }, { key: 'acoes', label: 'Ações' },
  ];

  protected editar(linha?: Linha) {
    const data: DadosCatalogo = this.planos ? { tipo: 'plano', atual: linha && 'tolerancia' in linha ? linha : null }
      : { tipo: 'beneficio', atual: linha && 'tipo' in linha ? linha : null };
    this.painel.abrir<CatalogoPainelComponent, DadosCatalogo, boolean>(CatalogoPainelComponent,
      { largura: 'amplo', data }).afterClosed()
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(salvo => { if (salvo) this.revisao.next(); });
  }

  protected alternar(linha: Linha) {
    const ativo = !linha.ativo;
    const verbo = ativo ? 'Disponibilizar' : 'Desativar';
    this.painel.abrir<ConfirmacaoPainelComponent, DadosConfirmacaoPainel, boolean>(ConfirmacaoPainelComponent, { data: {
      titulo: verbo + ' oferta',
      contexto: linha.nome,
      mensagem: ativo ? 'A oferta ficará disponível no catálogo.' : 'A oferta ficará inativa no catálogo.',
      acao: verbo,
      destrutiva: !ativo,
      executar: () => this.planos ? this.api.alternarPlano(linha.id, ativo) : this.beneficios.atualizarAtivo$(linha.id, ativo),
      mensagemFalha: mensagemComercial,
    } }).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(alterada => {
      if (alterada) {
        this.toast.success('Disponibilidade atualizada.');
        this.revisao.next();
      }
    });
  }

  protected buscar(termo: string) { this.navegar({ com_busca: termo.trim() || null, com_pagina: null }); }

  protected abrirFiltros() {
    this.painel.abrir<ComercialFiltrosComponent, { campos: CampoFiltro[]; filtros: Filtros }, Filtros>(
      ComercialFiltrosComponent, { data: { campos: this.campos, filtros: this.filtros() } },
    ).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(filtros => {
      if (filtros) this.aplicarFiltros(filtros);
    });
  }

  protected limparFiltros() { this.aplicarFiltros({}, { com_busca: null }); }

  private aplicarFiltros(filtros: Filtros, adicionais: Record<string, unknown> = {}) {
    const parametros = Object.fromEntries(this.campos.map(campo => ['com_' + campo.chave, filtros[campo.chave] || null]));
    this.navegar({ ...parametros, ...adicionais, com_pagina: null });
  }

  private navegar(queryParams: Record<string, unknown>) {
    void this.router.navigate([], { relativeTo: this.rota, queryParamsHandling: 'merge', queryParams });
  }

  protected paginar(pagina: number, tamanho = this.consulta().tamanho) {
    this.navegar({
      com_pagina: tamanho === this.consulta().tamanho ? pagina || null : null,
      com_tamanho: tamanho === 20 ? null : tamanho,
    });
  }

  protected mudarPagina(evento: PageEvent) { this.paginar(evento.pageIndex, evento.pageSize); }

  private carregar(pagina: number, tamanho: number, filtros: Filtros): Observable<Pagina<Linha>> {
    if (this.planos) return this.api.planos(pagina, tamanho, filtros).pipe(map(p => ({ ...p, itens: p.itens.map(plano => {
      const meses = mesesPlano[plano.periodicidade];
      return { ...plano, condicao: precoDeTabela(plano.precoCentavos, plano.moeda),
        periodo: periodos[plano.periodicidade] ?? 'Não informado',
        detalhe: [plano.tolerancia === null ? 'Tolerância indisponível' : `${plano.tolerancia} dias de tolerância`,
          meses > 1 ? `${precoDeTabela(plano.precoCentavos / meses, plano.moeda)} por mês equivalente` : null].filter(Boolean).join(' · ') };
    }) })));
    return this.api.catalogoBeneficios(pagina, tamanho, filtros).pipe(map(p => ({ ...p, itens: p.itens.map(beneficio => {
      const desconto = beneficio.tipo === 'DESCONTO_PERCENTUAL' ? beneficio.percentualDesconto === null ? 'Não informado' : `${beneficio.percentualDesconto}%`
        : beneficio.tipo === 'DESCONTO_VALOR_FIXO' ? precoDeTabela(beneficio.valorDescontoCentavos, 'BRL') : '';
      return { ...beneficio, condicao: [tiposBeneficio[beneficio.tipo] ?? 'Indeterminada', desconto].filter(Boolean).join(' · '),
        periodo: `${dataCivil(beneficio.validadeInicio)} – ${dataCivil(beneficio.validadeFim)}`,
        detalhe: beneficio.planoNome ?? (beneficio.planoId ? `Plano #${beneficio.planoId}` : 'Todos os planos') };
    }) })));
  }
}
