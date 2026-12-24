import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { distinctUntilChanged, EMPTY, finalize, map, Observable, of, Subject, switchMap, tap } from 'rxjs';
import { EmpresaContexto } from '../empresa-contexto';
import { idEmpresa, tamanhos } from '../empresa.model';
import { CampoDetalheV2, DadosDetalhePainel, DetalhePainelComponent } from '../detalhe-painel.component';
import { precoDeTabela } from '../formato-empresa';
import { PainelLateral } from '../painel-lateral';
import { V2Badge, V2Busca, V2Estado } from '../v2-ui';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2FerramentasFiltro } from '../v2-ferramentas-filtro';
import { V2Lista } from '../v2-lista';
import { carregarListaPaginada } from '../v2-lista-paginada';
import { Aplicacao, ComercialApi, Compra, Contratacao, Evidencia, Experimentacao, Filtros, Pagina } from './comercial.api';
import { CampoFiltro, ComercialFiltrosComponent } from './comercial-filtros.component';
import { dataCivil, estadosFinanceiros, mensagemComercial, origens, tiposBeneficio } from './comercial-formatos';
import { PoliticaTrialComponent } from './politica-trial.component';

type Tipo = 'experimentacao' | 'contratacoes' | 'pagamentos' | 'beneficios';
type Linha = { id: number | string; nome: string; nota: string; status: string; periodo: string; valor: string; empresa?: number; dados?: CampoDetalheV2[] };

const titulos = {
  experimentacao: 'Experimentação', contratacoes: 'Contratações', pagamentos: 'Pagamentos', beneficios: 'Benefícios',
};
const fasesTrial: Record<string, string> = { REGULAR: 'Regular', TOLERANCIA: 'Em tolerância', ENCERRADA: 'Encerrada', FUTURA: 'Futura' };
const fasesCompra: Record<string, string> = { ATUAL: 'Atual', FUTURA: 'Futura', ENCERRADA: 'Encerrada' };
const campoEmpresa: CampoFiltro = { chave: 'empresaId', rotulo: 'Identificador da empresa', tipo: 'number' };

@Component({
  selector: 'app-v2-comercial-lista',
  imports: [RouterLink, MatButtonModule, V2Badge, V2Busca, V2Estado, V2CabecalhoPagina, V2Lista, V2FerramentasFiltro, PoliticaTrialComponent],
  templateUrl: './comercial-lista.component.html',
  styleUrl: './comercial.scss',
})
export class ComercialListaComponent {
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ComercialApi);
  private readonly contexto = inject(EmpresaContexto);
  private readonly painel = inject(PainelLateral);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly tipo = this.rota.snapshot.data['comercial'] as Tipo;
  protected readonly titulo = titulos[this.tipo];
  private readonly parametros = toSignal(this.rota.queryParamMap, { initialValue: this.rota.snapshot.queryParamMap });
  protected readonly empresa = toSignal(this.rota.parent!.paramMap.pipe(map(p => idEmpresa(p.get('empresaId')))),
    { initialValue: idEmpresa(this.rota.parent!.snapshot.paramMap.get('empresaId')) });
  private readonly revisao = signal(0);
  protected readonly pedirMais = new Subject<void>();
  protected readonly erro = mensagemComercial;
  protected readonly filtros = computed(() => Object.fromEntries(this.campos().flatMap(campo => {
    const valor = this.parametros().get('com_' + campo.chave);
    return valor ? [[campo.chave, valor]] : [];
  })));
  protected readonly busca = computed(() => this.tipo === 'experimentacao' ? (this.parametros().get('com_busca') ?? '').trim().slice(0, 200) : '');
  protected readonly quantidadeFiltros = computed(() => Object.keys(this.filtros()).length);
  protected readonly tamanhos = tamanhos;
  private readonly tamanho = computed(() => {
    const tamanho = Number(this.parametros().get('com_tamanho'));
    return tamanhos.includes(tamanho) ? tamanho : 20;
  });
  protected readonly pagina = computed(() => {
    const pagina = Number(this.parametros().get('com_pagina') ?? '0');
    return Number.isInteger(pagina) && pagina >= 0 && pagina <= 2_147_483_647 ? pagina : 0;
  });
  private readonly registro = computed(() => this.parametros().get('com_registro'));
  protected readonly campos = computed<CampoFiltro[]>(() => {
    switch (this.tipo) {
      case 'experimentacao': return [campoEmpresa, { chave: 'fase', rotulo: 'Fase', opcoes: fasesTrial },
        { chave: 'convertida', rotulo: 'Conversão paga', opcoes: { true: 'Sim', false: 'Ainda não' } },
        { chave: 'inicio', rotulo: 'Iniciada a partir de', tipo: 'date' }, { chave: 'fim', rotulo: 'Iniciada até', tipo: 'date' }];
      case 'contratacoes': return [...(this.empresa() === null ? [campoEmpresa] : []),
        { chave: 'fase', rotulo: 'Período', opcoes: fasesCompra },
        { chave: 'origem', rotulo: 'Origem', opcoes: { PAGA: 'Compra paga', ISENCAO: 'Compra gratuita', LEGADA: 'Legado' } }];
      case 'pagamentos': return [...(this.empresa() === null ? [campoEmpresa] : []),
        { chave: 'estado', rotulo: 'Estado financeiro', opcoes: estadosFinanceiros }];
      case 'beneficios': return [];
    }
  });
  protected readonly colunas = [
    { key: 'nome', label: this.tipo === 'experimentacao' ? 'Empresa' : 'Oferta' },
    { key: 'status', label: 'Situação' },
    { key: 'periodo', label: this.tipo === 'pagamentos' ? 'Criado em' : 'Período' },
    { key: 'valor', label: this.tipo === 'experimentacao' ? 'Conversão' : 'Condição' },
  ];
  private readonly consulta = computed(() => ({ empresa: this.empresa(), pagina: this.pagina(), tamanho: this.tamanho(), busca: this.busca(), filtros: this.filtros(), revisao: this.revisao() }));
  protected readonly lista = toSignal(toObservable(this.consulta).pipe(
    distinctUntilChanged((a, b) => a.empresa === b.empresa && a.pagina === b.pagina && a.tamanho === b.tamanho && a.revisao === b.revisao && a.busca === b.busca &&
      JSON.stringify(a.filtros) === JSON.stringify(b.filtros)),
    switchMap(({ empresa, pagina, tamanho, busca, filtros }) => carregarListaPaginada(
      pagina, indice => this.carregarLista(empresa, indice, tamanho, busca ? { ...filtros, busca } : filtros), this.pedirMais,
    )),
  ), { initialValue: { estado: 'carregando' } as const });

  private readonly selecaoDetalhe = computed(() => ({ empresa: this.empresa(), registro: this.registro() }));

  constructor() {
    toObservable(this.selecaoDetalhe).pipe(
      distinctUntilChanged((a, b) => a.empresa === b.empresa && a.registro === b.registro),
      switchMap(({ empresa, registro }) => {
        if (!empresa || !registro) return EMPTY;
        const dados = this.dadosDetalhe(empresa, registro);
        if (!dados) return EMPTY;
        const ref = this.abrirDetalhe(dados);
        return ref.afterClosed().pipe(
          tap(() => {
            if (this.empresa() !== empresa || this.registro() !== registro) return;
            void this.router.navigate([], {
              relativeTo: this.rota, queryParams: { com_registro: null }, queryParamsHandling: 'merge', replaceUrl: true,
            });
          }),
          finalize(() => ref.close()),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe();
  }

  protected abrirBeneficio(linha: Linha) {
    if (!linha.dados) return;
    const campos = linha.dados;
    this.abrirDetalhe({ titulo: 'Detalhe do benefício', contexto: linha.nome, consultar: () => of(campos) });
  }

  private abrirDetalhe(data: DadosDetalhePainel) {
    return this.painel.abrir<DetalhePainelComponent, DadosDetalhePainel, void>(DetalhePainelComponent, { data });
  }

  private dadosDetalhe(empresa: number, registro: string): DadosDetalhePainel | null {
    const contexto = this.contexto.empresa()?.nome ?? `Empresa #${empresa}`;
    const id = idEmpresa(registro);
    if (this.tipo === 'contratacoes' && id) {
      return {
        titulo: 'Detalhe da contratação', contexto, mensagemFalha: mensagemComercial,
        consultar: () => this.api.contratacao(empresa, id).pipe(map(c => this.detalharContrato(c))),
      };
    }
    if (this.tipo === 'pagamentos' && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(registro)) {
      return {
        titulo: 'Detalhe do pagamento', contexto, mensagemFalha: mensagemComercial,
        consultar: () => this.api.pagamento(empresa, registro).pipe(map(p => this.detalharPagamento(p.compra, p.evidencia))),
      };
    }
    return null;
  }

  protected destino(linha: Linha): string[] {
    return ['/v2/empresas', String(linha.empresa), this.tipo === 'experimentacao' ? 'acesso' : this.tipo];
  }

  protected parametrosDestino(linha: Linha) {
    return this.empresa() === null || this.tipo === 'experimentacao'
      ? { ...Object.fromEntries(this.parametros().keys.filter(k => !k.startsWith('com_')).map(k => [k, this.parametros().get(k)])),
          ...(this.tipo === 'experimentacao' ? {} : { com_registro: linha.id }) }
      : { ...Object.fromEntries(this.parametros().keys.map(k => [k, this.parametros().get(k)])), com_registro: linha.id };
  }

  protected abrirFiltros() {
    const empresa = this.empresa();
    this.painel.abrir<ComercialFiltrosComponent, { campos: CampoFiltro[]; filtros: Filtros }, Filtros>(
      ComercialFiltrosComponent, { data: { campos: this.campos(), filtros: this.filtros() } },
    ).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(filtros => {
      if (filtros && this.empresa() === empresa) this.aplicarFiltros(filtros);
    });
  }
  protected buscar(termo: string) { this.navegar({ com_busca: termo.trim() || null, com_pagina: null }); }
  protected limparFiltros() { this.aplicarFiltros({}, { com_busca: null }); }
  protected paginar(pagina: number) { this.navegar({ com_pagina: pagina || null }); }
  protected mudarPagina(evento: PageEvent) {
    this.navegar({
      com_pagina: evento.pageSize === this.tamanho() ? evento.pageIndex || null : null,
      com_tamanho: evento.pageSize === 20 ? null : evento.pageSize,
    });
  }
  repetir() { this.revisao.update(v => v + 1); }

  private aplicarFiltros(filtros: Filtros, adicionais: Record<string, unknown> = {}) {
    const parametros = Object.fromEntries(this.campos().map(campo => ['com_' + campo.chave, filtros[campo.chave] || null]));
    this.navegar({ ...parametros, ...adicionais, com_pagina: null, com_registro: null });
  }

  private navegar(queryParams: Record<string, unknown>) {
    void this.router.navigate([], { relativeTo: this.rota, queryParams, queryParamsHandling: 'merge' });
  }

  private carregarLista(empresa: number | null, pagina: number, tamanho: number, filtros: Filtros): Observable<Pagina<Linha>> {
    switch (this.tipo) {
      case 'experimentacao': return this.api.experimentacoes(pagina, filtros, tamanho).pipe(map(p => this.mapear(p, e => this.trial(e))));
      case 'contratacoes': return this.api.contratacoes(pagina, filtros, empresa, tamanho).pipe(map(p => this.mapear(p, c => this.contrato(c))));
      case 'pagamentos': return this.api.pagamentos(pagina, filtros, empresa, tamanho).pipe(map(p => this.mapear(p, c => this.pagamento(c))));
      case 'beneficios': return this.api.aplicacoes(empresa!, pagina, tamanho).pipe(map(p => this.mapear(p, a => this.aplicacao(a))));
    }
  }
  private mapear<T>(pagina: Pagina<T>, projetar: (item: T) => Linha): Pagina<Linha> {
    return { ...pagina, itens: pagina.itens.map(projetar) };
  }
  private trial(e: Experimentacao): Linha {
    const nome = e.empresaNome?.trim();
    const origem = e.politicaId ? 'Revisão ' + e.politicaId : 'Origem legada';
    return { id: e.empresaId, empresa: e.empresaId, nome: nome || 'Empresa #' + e.empresaId,
      nota: nome ? `#${e.empresaId} · ${origem}` : origem, status: fasesTrial[e.fase] ?? 'Indeterminada',
      periodo: this.intervalo(e.inicio, e.fimExclusivo), valor: e.convertidaComPagamento ? 'Conversão paga' : 'Sem conversão paga' };
  }
  private contrato(c: Contratacao): Linha {
    return { id: c.id, empresa: c.empresaId, nome: c.compra?.oferta.nome ?? 'Cobertura legada',
      nota: `Empresa #${c.empresaId} · ${origens[c.origem] ?? 'Origem indeterminada'}`,
      status: fasesCompra[c.fase] ?? 'Indeterminada', periodo: this.intervalo(c.inicio, c.fimExclusivo),
      valor: precoDeTabela(c.compra?.oferta.valorFinal ?? null, c.compra?.oferta.moeda ?? null) };
  }
  private pagamento(c: Compra): Linha {
    return { id: c.id, empresa: c.empresaId, nome: c.oferta.nome, nota: 'Empresa #' + c.empresaId,
      status: estadosFinanceiros[c.estado] ?? 'Estado indeterminado', periodo: dataCivil(c.criadaEm),
      valor: precoDeTabela(c.oferta.valorFinal, c.oferta.moeda) };
  }
  private aplicacao(a: Aplicacao): Linha {
    const valor = a.tipo === 'ISENCAO' ? 'Isenção' : a.tipo === 'DESCONTO_PERCENTUAL'
      ? (a.percentual === null ? 'Não informado' : `${a.percentual}%`) : precoDeTabela(a.descontoCentavos, 'BRL');
    return { id: a.id, nome: a.nome, nota: a.codigo, status: a.utilizadoEm ? 'Consumido' : a.reservada ? 'Reservado' :
      a.ativo ? 'Aplicado' : 'Inativo', periodo: `${dataCivil(a.validadeInicio)} – ${dataCivil(a.validadeFim)}`, valor,
      dados: [{ label: 'Tipo', valor: tiposBeneficio[a.tipo] ?? 'Não informado' },
        { label: 'Plano elegível', valor: a.plano ?? (a.planoId ? `#${a.planoId}` : 'Todos os planos') },
        { label: 'Aplicado em', valor: dataCivil(a.aplicadoEm) }, { label: 'Aplicado por', valor: a.aplicadoPor ?? 'Não informado' },
        { label: 'Consumo registrado', valor: dataCivil(a.utilizadoEm) }, { label: 'Observação', valor: a.observacao ?? 'Não informada' }] };
  }
  private detalharContrato(c: Contratacao): CampoDetalheV2[] {
    const oferta = c.compra?.oferta;
    return [
      { label: 'Oferta', valor: oferta?.nome ?? 'Cobertura legada' }, { label: 'Código congelado', valor: oferta?.codigo ?? 'Não informado' },
      { label: 'Descrição', valor: oferta?.descricao ?? 'Não informada' }, { label: 'Origem', valor: origens[c.origem] ?? 'Indeterminada' },
      { label: 'Período', valor: fasesCompra[c.fase] ?? 'Indeterminado' }, { label: 'Início', valor: dataCivil(c.inicio) },
      { label: 'Fim exclusivo', valor: dataCivil(c.fimExclusivo) }, { label: 'Tolerância', valor: `${c.tolerancia} dias` },
      { label: 'Duração da oferta', valor: oferta ? `${oferta.meses} meses` : 'Não informada' },
      { label: 'Valor original', valor: precoDeTabela(oferta?.valorOriginal ?? null, oferta?.moeda ?? null) },
      { label: 'Valor final', valor: precoDeTabela(oferta?.valorFinal ?? null, oferta?.moeda ?? null) },
      { label: 'Confirmação da contratação', valor: dataCivil(c.confirmadaEm) },
      { label: 'Benefício', valor: oferta?.codigoBeneficio ?? 'Não informado' },
      { label: 'Estado financeiro', valor: c.compra ? estadosFinanceiros[c.compra.estado] ?? 'Indeterminado' : 'Não disponível' },
    ];
  }
  private detalharPagamento(c: Compra, evidencia: Evidencia): CampoDetalheV2[] {
    return [
      { label: 'Oferta', valor: c.oferta.nome }, { label: 'Identificador', valor: c.id },
      { label: 'Estado financeiro', valor: estadosFinanceiros[c.estado] ?? 'Indeterminado' },
      { label: 'Criação', valor: dataCivil(c.criadaEm) }, { label: 'Confirmação financeira', valor: dataCivil(evidencia.confirmadaEm) },
      { label: 'Recebimento comprovado', valor: dataCivil(evidencia.recebidaEm) },
      { label: 'Contratação relacionada', valor: evidencia.contratacaoId ? '#' + evidencia.contratacaoId : 'Não disponível' },
      { label: 'Valor original', valor: precoDeTabela(c.oferta.valorOriginal, c.oferta.moeda) },
      { label: 'Desconto', valor: precoDeTabela(c.oferta.valorOriginal - c.oferta.valorFinal, c.oferta.moeda) },
      { label: 'Valor final', valor: precoDeTabela(c.oferta.valorFinal, c.oferta.moeda) },
      { label: 'Referência externa', valor: c.referenciaExterna ?? 'Não disponível' },
      { label: 'Conciliação', valor: c.requerConciliacao || c.estado === 'EMISSAO_INDETERMINADA' ? 'Requer revisão' : 'Sem revisão registrada' },
      { label: 'Forma, parcelas e vencimento', valor: 'Não disponíveis' },
    ];
  }
  private intervalo(inicio: string, fim: string) { return `${dataCivil(inicio)} – ${dataCivil(fim)} (fim exclusivo)`; }
}
