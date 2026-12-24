import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatMenuModule } from '@angular/material/menu';
import { DesignSystemIconsModule } from '../../shared/design-system-icons.module';
import { V2AcaoCabecalho } from '../v2-acao-cabecalho';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { combineLatest, map, of, Subject, switchMap, take } from 'rxjs';
import { EmpresaContexto } from '../empresa-contexto';
import { tamanhos } from '../empresa.model';
import { carregar } from '../empresas.api';
import { PainelLateral } from '../painel-lateral';
import { V2Indicadores } from '../v2-indicadores';
import { ColunaV2, V2Lista } from '../v2-lista';
import { carregarListaPaginada } from '../v2-lista-paginada';
import { V2Badge, V2Estado, V2Secao } from '../v2-ui';
import { DiagnosticoModulo, DiagnosticoWhatsApp, DiagnosticoLinks, EventoModulo, estadosLifecycle, ModuloEmpresa, ModulosApi, motivos, OperacaoModulo, operacoes, situacoes } from './modulos.api';
import { DadosOperacaoModulo, OperacaoModuloPainelComponent } from './operacao-modulo-painel.component';

const conexoes: Record<string, string> = {
  SEM_OBSERVACAO: 'Sem conexão registrada', INDISPONIVEL: 'Indisponível', ABERTA: 'Conectada',
  FECHADA: 'Desconectada', CONECTANDO: 'Conectando', AUSENTE: 'Conexão ausente', DESCONHECIDO: 'Sem confirmação recente',
};

@Component({
  imports: [DatePipe, MatButtonModule, MatMenuModule, DesignSystemIconsModule, V2AcaoCabecalho, RouterLink, V2Badge, V2Estado, V2Indicadores, V2Lista, V2Secao],
  templateUrl: './modulos-empresa.component.html',
  styleUrls: ['../empresa-secoes.scss', './modulos-empresa.component.scss'],
})
export class ModulosEmpresaComponent {
  private readonly contexto = inject(EmpresaContexto);
  private readonly rota = inject(ActivatedRoute);
  private readonly api = inject(ModulosApi);
  private readonly painel = inject(PainelLateral);
  private readonly destroy = inject(DestroyRef);
  private readonly revisao = signal(0);
  private readonly alvo = combineLatest([
    toObservable(this.contexto.id), this.rota.paramMap.pipe(map(parametros => parametros.get('modulo'))),
    toObservable(this.revisao),
  ]);
  protected readonly codigo = toSignal(this.rota.paramMap.pipe(map(p => p.get('modulo'))));
  protected readonly lista = toSignal(this.alvo.pipe(switchMap(([id, codigo]) =>
    id !== null && !codigo ? carregar(this.api.listar(id).pipe(map(itens => itens.map(item => ({ ...item, id: item.codigo }))))) : of(null))));
  protected readonly detalhe = toSignal(this.alvo.pipe(switchMap(([id, codigo]) =>
    id !== null && codigo ? carregar(this.api.detalhe(id, codigo)) : of(null))));
  protected readonly diagnostico = toSignal(this.alvo.pipe(switchMap(([id, codigo]) =>
    id !== null && codigo ? carregar(this.api.diagnostico(id, codigo)) : of(null))));
  protected readonly tabela = signal({ pagina: 0, tamanho: 20 });
  protected readonly tamanhos = tamanhos;
  protected readonly mais = new Subject<void>();
  protected readonly historico = toSignal(combineLatest([this.alvo, toObservable(this.tabela)]).pipe(
    switchMap(([[id, codigo], { pagina, tamanho }]) => id !== null && codigo ? carregarListaPaginada(
      pagina, numero => this.api.historico(id, codigo, numero, tamanho).pipe(
        map(dados => ({ ...dados, itens: dados.itens.map(item => ({ ...item, id: item.evento.id })) }))), this.mais) : of(null)),
  ));
  protected readonly operacoes = operacoes;
  protected readonly templateAcoes = viewChild<TemplateRef<unknown>>('acoesCabecalho');
  protected readonly estadosLifecycle = estadosLifecycle;
  protected readonly motivos = motivos;
  protected readonly situacoes = situacoes;
  protected readonly conexoes = conexoes;
  protected readonly empresaAtiva = computed(() => this.contexto.empresa()?.dimensoes?.situacaoCadastral !== 'INATIVA');
  protected readonly colunas: ColunaV2[] = [
    { key: 'modulo', label: 'Módulo', inteiraNoCelular: true }, { key: 'direito', label: 'Direito de uso' },
    { key: 'operacao', label: 'Habilitação' }, { key: 'situacao', label: 'Situação' },
  ];
  protected readonly colunasHistorico: ColunaV2[] = [
    { key: 'operacao', label: 'Operação', inteiraNoCelular: true }, { key: 'data', label: 'Data' },
    { key: 'ator', label: 'Administrador' }, { key: 'efeito', label: 'Estado resultante', inteiraNoCelular: true },
  ];

  constructor() {
    effect(() => {
      const acoes = this.templateAcoes() ?? null;
      this.contexto.cabecalhoAcoes.set(acoes);
    });
    this.destroy.onDestroy(() => this.contexto.cabecalhoAcoes.set(null));
  }

  protected prazoRestante(segundos: number): string {
    if (!segundos) return 'Prazo encerrado';
    if (segundos < 3600) return 'Menos de 1 hora';
    if (segundos < 86400) return Math.ceil(segundos / 3600) + ' h';
    return Math.ceil(segundos / 86400) + ' dias';
  }

  protected situacao(modulo: ModuloEmpresa): string { return situacoes[modulo.situacao]; }
  protected rotuloOperacao(linha: EventoModulo): string { return operacoes[linha.metadados.operacao].titulo; }
  protected rotuloMotivo(linha: EventoModulo): string { return motivos[linha.metadados.motivo]; }

  protected whatsapp(dados: DiagnosticoModulo): DiagnosticoWhatsApp | null {
    return 'conexao' in dados ? dados : null;
  }
  protected links(dados: DiagnosticoModulo): DiagnosticoLinks | null {
    return 'paginas' in dados ? dados : null;
  }

  protected indicadores(dados: DiagnosticoModulo) {
    if ('telas' in dados) return [
      { label: 'Telas cadastradas', valor: dados.telas },
      { label: 'Telas online', valor: dados.online },
      { label: 'Telas offline', valor: dados.offline },
      { label: 'Aguardando ativação', valor: dados.aguardandoAtivacao },
      { label: 'Telas desativadas', valor: dados.desativadas },
      { label: 'Playlists', valor: dados.playlists },
      { label: 'Mídias cadastradas', valor: dados.midias },
    ];
    if ('paginas' in dados) return [
      { label: 'Páginas cadastradas', valor: dados.paginas },
      { label: 'Páginas publicadas', valor: dados.publicadas },
      { label: 'Links ativos', valor: dados.linksAtivos },
      { label: 'Visualizações no período', valor: dados.visualizacoes },
      { label: 'Cliques no período', valor: dados.cliques },
    ];
    return [
      { label: 'Na fila ou em processamento', valor: dados.pendentes },
      { label: 'Resultados incertos na fila', valor: dados.incertas },
      { label: 'Aceitas pelo provedor no período', valor: dados.aceitasPeloProvedor },
      { label: 'Falhas no período', valor: dados.falhas },
    ];
  }

  protected acoes(modulo: ModuloEmpresa): OperacaoModulo[] {
    if (modulo.lifecycle && !modulo.lifecycle.reativacaoDisponivel) return modulo.direitoConcedido ? ['REVOGAR'] : [];
    if (!modulo.direitoConcedido) {
      if (!this.empresaAtiva() || !modulo.compativel) return [];
      return modulo.disponivel ? ['CONCEDER_E_HABILITAR', 'CONCEDER'] : ['CONCEDER'];
    }
    if (modulo.habilitado) return ['DESABILITAR', 'REVOGAR'];
    const acoes: OperacaoModulo[] = this.empresaAtiva() && modulo.disponivel && modulo.compativel ? ['HABILITAR', 'REVOGAR'] : ['REVOGAR'];
    if (modulo.lifecycle?.drenagem) acoes.push('DESABILITAR');
    return acoes;
  }

  protected atualizar(): void { this.revisao.update(valor => valor + 1); }
  protected paginar(evento: PageEvent): void { this.tabela.set({ pagina: evento.pageIndex, tamanho: evento.pageSize }); }

  protected abrir(modulo: ModuloEmpresa, operacao: OperacaoModulo, seguranca = false): void {
    const empresa = this.contexto.empresa();
    if (!empresa) return;
    const ref = this.painel.abrir<OperacaoModuloPainelComponent, DadosOperacaoModulo, boolean>(
      OperacaoModuloPainelComponent, { data: { empresa, modulo, operacao, seguranca } });
    ref.afterClosed().pipe(take(1), takeUntilDestroyed(this.destroy)).subscribe(() => {
      if (empresa.id === this.contexto.id()) this.atualizar();
    });
  }
}
