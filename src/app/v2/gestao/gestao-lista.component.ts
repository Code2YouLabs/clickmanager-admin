import { DatePipe } from '@angular/common';
import { Component, DestroyRef, Injector, TemplateRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { EMPTY, Subject, distinctUntilChanged, filter, finalize, map, of, switchMap, take, takeUntil, tap } from 'rxjs';
import { DesignSystemIconsModule } from '../../shared/design-system-icons.module';
import { ComercialFiltrosComponent, CampoFiltro } from '../comercial/comercial-filtros.component';
import { EmpresaContexto } from '../empresa-contexto';
import { idEmpresa, tamanhos } from '../empresa.model';
import { DetalhePainelComponent, DadosDetalhePainel } from '../detalhe-painel.component';
import { PainelLateral } from '../painel-lateral';
import { V2AcaoCabecalho } from '../v2-acao-cabecalho';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2FerramentasFiltro } from '../v2-ferramentas-filtro';
import { ColunaV2, V2Lista } from '../v2-lista';
import { carregarListaPaginada } from '../v2-lista-paginada';
import { V2Badge, V2Busca, V2Estado, mensagemErro } from '../v2-ui';
import { ChamadoPainelComponent } from './chamado-painel.component';
import { AcompanhamentoPainelComponent } from './acompanhamento-painel.component';
import { AreaGestao, FiltrosGestao, GestaoApi, RegistroGestao, categoriaChamado, categoriasAcompanhamento,
  prioridadeChamado, rotuloGestao, statusChamado, tiposAtividade } from './gestao.api';

interface Linha {
  id: number;
  titulo: string;
  subtitulo: string;
  identificacao: string;
  situacao: string;
  detalhe: string;
  data?: string;
  empresa?: number | null;
  empresaNome?: string | null;
}

const titulos: Record<AreaGestao, string> = { usuarios: 'Usuários', chamados: 'Chamados', atividades: 'Atividades' };
const empresaFiltro: CampoFiltro = { chave: 'empresaId', rotulo: 'Identificador da empresa', tipo: 'number' };
const colunas: Record<AreaGestao, ColunaV2[]> = {
  usuarios: [{ key: 'titulo', label: 'Usuário', inteiraNoCelular: true }, { key: 'identificacao', label: 'Perfil' },
    { key: 'situacao', label: 'Habilitação' }, { key: 'detalhe', label: 'Vínculo' }],
  chamados: [{ key: 'titulo', label: 'Assunto', inteiraNoCelular: true }, { key: 'identificacao', label: 'Prioridade' },
    { key: 'situacao', label: 'Situação' }, { key: 'data', label: 'Última movimentação' }],
  atividades: [{ key: 'titulo', label: 'Atividade', inteiraNoCelular: true }, { key: 'situacao', label: 'Tipo' },
    { key: 'identificacao', label: 'Autor' }, { key: 'data', label: 'Data' }],
};

@Component({
  selector: 'app-v2-gestao-lista',
  imports: [DatePipe, RouterLink, MatButtonModule, DesignSystemIconsModule, V2AcaoCabecalho,
    V2CabecalhoPagina, V2FerramentasFiltro, V2Lista, V2Busca, V2Estado, V2Badge],
  templateUrl: './gestao-lista.component.html',
  styles: ':host { display: grid; gap: 16px; min-width: 0; }',
})
export class GestaoListaComponent {
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly contexto = inject(EmpresaContexto);
  private readonly api = inject(GestaoApi);
  private readonly painel = inject(PainelLateral);
  private readonly destroy = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly acoes = viewChild<TemplateRef<unknown>>('acoes');
  protected readonly area: AreaGestao = this.rota.snapshot.data['gestao'];
  protected readonly titulo = titulos[this.area];
  protected readonly empresa = toSignal(this.rota.parent!.paramMap.pipe(map(p => idEmpresa(p.get('empresaId')))),
    { initialValue: idEmpresa(this.rota.parent!.snapshot.paramMap.get('empresaId')) });
  private readonly contextual = this.rota.parent!.snapshot.routeConfig?.path === 'empresas/:empresaId';
  private readonly params = toSignal(this.rota.queryParamMap, { initialValue: this.rota.snapshot.queryParamMap });
  protected readonly prefixo = 'gestao_' + this.area + '_';
  private readonly revisao = signal(0);
  protected readonly pedirMais = new Subject<void>();
  protected readonly tamanhos = tamanhos;
  protected readonly mensagemErro = mensagemErro;
  protected readonly busca = computed(() => (this.params().get(this.prefixo + 'busca') ?? '').trim().slice(0, 120));
  protected readonly pagina = computed(() => {
    const valor = Number(this.params().get(this.prefixo + 'pagina'));
    return Number.isInteger(valor) && valor >= 0 && valor <= 2147483647 ? valor : 0;
  });
  protected readonly tamanho = computed(() => {
    const valor = Number(this.params().get(this.prefixo + 'tamanho'));
    return tamanhos.includes(valor) ? valor : 20;
  });
  protected readonly campos = computed<CampoFiltro[]>(() => {
    const escopo = this.contextual ? [] : [empresaFiltro];
    if (this.area === 'usuarios') return [
      { chave: 'habilitado', rotulo: 'Habilitação', opcoes: { true: 'Habilitados', false: 'Desabilitados' } },
      { chave: 'proprietario', rotulo: 'Vínculo', opcoes: { true: 'Proprietários', false: 'Demais usuários' } },
    ];
    if (this.area === 'chamados') return [
      ...escopo, { chave: 'status', rotulo: 'Situação', opcoes: { ...statusChamado, ABERTO: 'Em aberto' } },
      { chave: 'prioridade', rotulo: 'Prioridade', opcoes: prioridadeChamado },
      { chave: 'categoria', rotulo: 'Categoria', opcoes: categoriaChamado },
      { chave: 'maisAntigos', rotulo: 'Ordenação', opcoes: { false: 'Mais recentes primeiro', true: 'Mais antigos primeiro' } },
    ];
    return [...escopo, { chave: 'tipo', rotulo: 'Tipo', opcoes: tiposAtividade },
      { chave: 'administrador', rotulo: 'Identificador do administrador', tipo: 'number' },
      { chave: 'inicio', rotulo: 'A partir de', tipo: 'date' }, { chave: 'fim', rotulo: 'Até', tipo: 'date' }];
  });
  protected readonly filtros = computed<FiltrosGestao>(() => Object.fromEntries(this.campos().flatMap(campo => {
    const valor = this.params().get(this.prefixo + campo.chave);
    if (!valor || (campo.opcoes && !Object.hasOwn(campo.opcoes, valor))) return [];
    if (campo.tipo === 'number' && idEmpresa(valor) === null) return [];
    if (campo.tipo === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return [];
    return [[campo.chave, valor]];
  })));
  protected readonly quantidade = computed(() => Object.keys(this.filtros()).length);
  protected readonly colunas = computed(() => this.contextual ? colunas[this.area]
    : [colunas[this.area][0], { key: 'empresa', label: 'Empresa' }, ...colunas[this.area].slice(1)]);
  private readonly consulta = computed(() => ({ empresa: this.empresa(), busca: this.busca(), filtros: this.filtros(),
    pagina: this.pagina(), tamanho: this.tamanho(), revisao: this.revisao() }));
  protected readonly lista = toSignal(toObservable(this.consulta).pipe(
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
    switchMap(c => this.contextual && c.empresa === null ? EMPTY : carregarListaPaginada(c.pagina, pagina =>
      this.api.listar(this.area, c.empresa, pagina, c.tamanho, c.busca, c.filtros).pipe(
        map(dados => ({ ...dados, itens: dados.itens.map(registro => this.linha(registro)) })),
      ), this.pedirMais)),
  ), { initialValue: { estado: 'carregando' } as const });
  private readonly selecionado = computed(() => ({ empresa: this.empresa(), id: idEmpresa(this.params().get(this.prefixo + 'id')) }));

  constructor() {
    if (this.contextual && this.area === 'atividades') {
      effect(() => this.contexto.cabecalhoAcoes.set(this.acoes() ?? null));
      this.destroy.onDestroy(() => this.contexto.cabecalhoAcoes.set(null));
    }
    toObservable(this.selecionado).pipe(
      distinctUntilChanged((a, b) => a.id === b.id && a.empresa === b.empresa),
      switchMap(({ id, empresa }) => {
        if (id === null || (this.contextual && empresa === null) || this.area === 'atividades') return EMPTY;
        const ref = this.area === 'chamados'
          ? this.painel.abrir(ChamadoPainelComponent, { data: { empresa, id }, largura: 'amplo' })
          : this.painel.abrir(DetalhePainelComponent, { data: this.detalheUsuario(empresa!, id) });
        return ref.afterClosed().pipe(tap(() => {
          if (this.selecionado().id === id && this.selecionado().empresa === empresa) {
            this.alterar({ id: null });
            this.repetir();
          }
        }), finalize(() => ref.close()));
      }),
      takeUntilDestroyed(this.destroy),
    ).subscribe();
  }

  protected selecionar(id: number) { this.alterar({ id }); }
  protected buscar(busca: string) { this.alterar({ busca: busca.trim() || null, pagina: null }); }
  protected paginar(evento: PageEvent) { this.alterar({ pagina: evento.pageIndex || null, tamanho: evento.pageSize }); }
  protected repetir() { this.revisao.update(revisao => revisao + 1); }

  protected abrirFiltros() {
    this.painel.abrir<ComercialFiltrosComponent, { campos: CampoFiltro[]; filtros: FiltrosGestao }, FiltrosGestao>(
      ComercialFiltrosComponent, { data: { campos: this.campos(), filtros: this.filtros() } },
    ).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(valores => { if (valores) this.aplicarFiltros(valores); });
  }

  protected aplicarFiltros(valores: FiltrosGestao) {
    this.alterar({ ...Object.fromEntries(this.campos().map(c => [c.chave, valores[c.chave] || null])), pagina: null });
  }

  protected abrirAtividade(linha: Linha) {
    const dados: DadosDetalhePainel = { titulo: linha.titulo, contexto: linha.empresaNome ?? '',
      consultar: () => of([{ label: 'Descrição', valor: linha.detalhe }, { label: 'Autor', valor: linha.identificacao }]) };
    this.painel.abrir(DetalhePainelComponent, { data: dados });
  }

  protected registrar() {
    const empresa = this.empresa();
    if (empresa === null) return;
    const ref = this.painel.abrir(AcompanhamentoPainelComponent, { data: { empresa, nome: this.contexto.empresa()?.nome ?? '' } });
    ref.afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(salvou => { if (salvou) this.repetir(); });
    toObservable(this.empresa, { injector: this.injector }).pipe(
      filter(atual => atual !== empresa), take(1), takeUntil(ref.afterClosed()), takeUntilDestroyed(this.destroy),
    ).subscribe(() => ref.close());
  }

  private alterar(valores: Params) {
    void this.router.navigate([], { relativeTo: this.rota, queryParamsHandling: 'merge',
      queryParams: Object.fromEntries(Object.entries(valores).map(([chave, valor]) => [this.prefixo + chave, valor])) });
  }

  private linha(dados: RegistroGestao): Linha {
    if ('assunto' in dados) return {
      id: dados.id, titulo: dados.assunto, subtitulo: '#' + dados.id + ' · ' + rotuloGestao(categoriaChamado, dados.categoria),
      situacao: rotuloGestao(statusChamado, dados.status), identificacao: rotuloGestao(prioridadeChamado, dados.prioridade),
      detalhe: '', data: dados.atualizadoEm, empresa: dados.empresaId, empresaNome: dados.empresaNome,
    };
    if ('habilitado' in dados) return {
      id: dados.id, titulo: dados.nome || 'Nome não informado', subtitulo: dados.email || 'E-mail não informado',
      identificacao: dados.perfil ?? 'Perfil indisponível', situacao: dados.habilitado ? 'Habilitado' : 'Desabilitado',
      detalhe: dados.proprietario ? 'Proprietário' : 'Usuário da empresa',
    };
    return {
      id: dados.id, titulo: dados.titulo, subtitulo: dados.categoriaAcompanhamento ? rotuloGestao(categoriasAcompanhamento, dados.categoriaAcompanhamento) : '',
      identificacao: dados.usuarioNome ?? 'Sem autor informado', situacao: rotuloGestao(tiposAtividade, dados.tipo),
      detalhe: dados.detalhe, data: dados.ocorreuEm, empresa: dados.empresaId, empresaNome: dados.empresaNome,
    };
  }

  private detalheUsuario(empresa: number, id: number): DadosDetalhePainel {
    return { titulo: 'Usuário da empresa', contexto: this.contexto.empresa()?.nome,
      consultar: () => this.api.usuario(empresa, id).pipe(map(d => [
        { label: 'Identificador', valor: '#' + d.usuario.id },
        { label: 'Nome', valor: d.usuario.nome || 'Não informado' },
        { label: 'E-mail', valor: d.usuario.email || 'Não informado' },
        { label: 'Cadastro', valor: d.usuario.habilitado ? 'Habilitado' : 'Desabilitado' },
        { label: 'Vínculo', valor: d.usuario.proprietario ? 'Proprietário' : 'Usuário da empresa' },
        { label: 'Perfil', valor: d.usuario.perfil || 'Indisponível' },
        { label: 'Empresa', valor: d.empresaAtiva ? 'Cadastro ativo' : 'Cadastro inativo' },
        { label: 'Acesso comercial', valor: d.acessoComercial ? 'Permitido para a empresa' : 'Bloqueado para a empresa' },
        { label: 'Permissões do perfil', valor: d.permissoesDoPerfil.join(', ') || 'Sem permissões administrativas entre as consultadas' },
        { label: 'Autenticação', valor: 'Não determinada por conta' },
        { label: 'Último acesso e sessões', valor: 'Sem fonte confiável' },
      ])) };
  }
}
