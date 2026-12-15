import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize, Subject, switchMap } from 'rxjs';
import { AdminNotificacaoHistoricoItemResponse, NivelNotificacao } from '../../pages/notificacoes-admin/models/admin-notificacao.model';
import { AdminNotificacoesService } from '../../pages/notificacoes-admin/services/admin-notificacoes.service';
import { DesignSystemIconsModule } from '../../shared/design-system-icons.module';
import { ToastrService } from '../../services/toastr.service';
import { ComercialFiltrosComponent } from '../comercial/comercial-filtros.component';
import { Empresa, idEmpresa } from '../empresa.model';
import { carregar, EmpresasApi } from '../empresas.api';
import { PainelLateral, PainelLateralComponent } from '../painel-lateral';
import { V2AcaoCabecalho } from '../v2-acao-cabecalho';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2FerramentasFiltro } from '../v2-ferramentas-filtro';
import { V2Lista } from '../v2-lista';
import { V2Badge, V2Busca, V2Estado, V2Secao } from '../v2-ui';
import { consultaGlobal } from './consulta-global';

const niveis = { INFO: 'Informação', SUCESSO: 'Sucesso', ATENCAO: 'Atenção', CRITICO: 'Crítico' };

@Component({
  imports: [FormsModule, MatButtonModule, PainelLateralComponent, V2Busca, V2Estado],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './global.scss',
  template: `
    <app-v2-painel-lateral titulo="Criar notificação" [fechamentoBloqueado]="salvando">
      <form id="notificacao-global" class="v2-painel-formulario" (ngSubmit)="enviar()">
        <label class="v2-painel-campo">Escopo
          <select name="escopo" [(ngModel)]="escopo" (ngModelChange)="confirmado = false">
            <option value="">Selecione</option><option value="empresa">Uma empresa</option><option value="todas">Todas as empresas ativas</option>
          </select>
        </label>
        @if (escopo === 'empresa') {
          <app-v2-busca rotulo="Buscar empresa destinatária" placeholder="Nome ou CNPJ" (enviar)="buscar($event)" />
          @if (encontradas(); as estado) {
            @if (estado.estado === 'pronto') {
              @if (!estado.dados.itens.length) { <app-v2-estado titulo="Nenhuma empresa encontrada" /> }
              @for (empresa of estado.dados.itens; track empresa.id) {
                <button mat-button type="button" (click)="selecionada = empresa; confirmado = false">
                  {{ empresa.nome }} · #{{ empresa.id }}
                </button>
              }
            } @else if (estado.estado === 'erro') { <app-v2-estado titulo="Busca indisponível" [erro]="true" /> }
            @else { <app-v2-estado titulo="Buscando empresas…" /> }
          }
          @if (selecionada) { <p>Destinatário: {{ selecionada.nome }} · #{{ selecionada.id }}</p> }
        }
        <label class="v2-painel-campo">Título<input name="titulo" [(ngModel)]="titulo" maxlength="180" required></label>
        <label class="v2-painel-campo">Resumo opcional<input name="resumo" [(ngModel)]="resumo" maxlength="280"></label>
        <label class="v2-painel-campo">Conteúdo<textarea name="conteudo" [(ngModel)]="conteudo" rows="4" required></textarea></label>
        <label class="v2-painel-campo">Link opcional<input name="link" [(ngModel)]="link" maxlength="400"></label>
        <label class="v2-painel-campo">Nível<select name="nivel" [(ngModel)]="nivel">
          @for (item of opcoes; track item[0]) { <option [value]="item[0]">{{ item[1] }}</option> }
        </select></label>
        <label class="v2-painel-campo">Expiração opcional<input type="datetime-local" name="expiracao" [(ngModel)]="expiraEm"></label>
        <label><input type="checkbox" name="confirmado" [(ngModel)]="confirmado"> Confirmo a criação para o escopo selecionado</label>
        @if (erro) { <p role="alert">{{ erro }}</p> }
      </form>
      <ng-container painel-rodape>
        <button mat-button type="button" (click)="ref.close()" [disabled]="salvando">Cancelar</button>
        <button mat-flat-button type="submit" form="notificacao-global" [disabled]="!podeEnviar()">{{ salvando ? 'Criando…' : 'Criar notificação' }}</button>
      </ng-container>
    </app-v2-painel-lateral>
  `,
})
class NotificacaoNovaPainel {
  private readonly api = inject(AdminNotificacoesService);
  private readonly empresas = inject(EmpresasApi);
  private readonly toast = inject(ToastrService);
  private readonly destroy = inject(DestroyRef);
  protected readonly ref = inject(MatDialogRef<NotificacaoNovaPainel, boolean>);
  private readonly busca = new Subject<string>();
  protected readonly encontradas = toSignal(this.busca.pipe(switchMap(busca =>
    carregar(this.empresas.listar({ busca, filtros: {}, pagina: 0, tamanho: 10 })),
  )));
  protected readonly opcoes = Object.entries(niveis);
  protected titulo = '';
  protected resumo = '';
  protected conteudo = '';
  protected link = '';
  protected expiraEm = '';
  protected escopo = '';
  protected nivel: NivelNotificacao = 'INFO';
  protected selecionada: Empresa | null = null;
  protected confirmado = false;
  protected salvando = false;
  protected erro = '';

  protected buscar(busca: string) { this.selecionada = null; this.confirmado = false; this.busca.next(busca.trim()); }
  protected podeEnviar() {
    return !this.salvando && this.confirmado && !!this.titulo.trim() && !!this.conteudo.trim()
      && (this.escopo === 'todas' || (this.escopo === 'empresa' && this.selecionada !== null));
  }
  protected enviar() {
    if (!this.podeEnviar()) return;
    this.erro = '';
    const todasEmpresas = this.escopo === 'todas';
    this.salvando = this.ref.disableClose = true;
    this.api.criar$({
      titulo: this.titulo.trim(), resumo: this.resumo.trim() || null, conteudo: this.conteudo.trim(),
      link: this.link.trim() || null, nivel: this.nivel, expiraEm: this.expiraEm || null, todasEmpresas,
      empresaId: todasEmpresas ? null : this.selecionada?.id,
    }).pipe(takeUntilDestroyed(this.destroy), finalize(() => this.salvando = this.ref.disableClose = false)).subscribe({
      next: dados => {
        this.toast.success(`Notificações criadas: ${dados.notificacoesCriadas}. Destinatários: ${dados.destinatariosCriados}.`);
        this.ref.close(true);
      },
      error: erro => this.erro = erro?.userMessage || 'Não foi possível criar a notificação.',
    });
  }
}

@Component({
  imports: [DatePipe, MatButtonModule, PainelLateralComponent, V2Secao],
  styleUrl: './global.scss',
  template: `
    <app-v2-painel-lateral titulo="Detalhe da notificação" [contexto]="item.titulo">
      <app-v2-secao titulo="Informações do envio">
        <dl class="dados-v2">
          <div><dt>Escopo</dt><dd>{{ item.empresaNome || (item.empresaId ? '#' + item.empresaId : 'Todas as empresas') }}</dd></div>
          <div><dt>Destinatários registrados</dt><dd>{{ item.destinatariosCriados }}</dd></div>
          <div><dt>Criada em</dt><dd>{{ item.criadaEm | date:'dd/MM/yyyy HH:mm' }}</dd></div>
          <div><dt>Expira em</dt><dd>{{ (item.expiraEm | date:'dd/MM/yyyy HH:mm') || 'Sem expiração' }}</dd></div>
        </dl>
      </app-v2-secao>
      <app-v2-secao titulo="Conteúdo">
        @if (item.resumo) { <p class="texto-v2"><strong>{{ item.resumo }}</strong></p> }
        <p class="texto-v2">{{ item.conteudo }}</p>
        @if (item.link) { <p class="texto-v2">{{ item.link }}</p> }
      </app-v2-secao>
      <button mat-button painel-rodape (click)="ref.close()">Fechar</button>
    </app-v2-painel-lateral>
  `,
})
class NotificacaoDetalhePainel {
  protected readonly item = inject<AdminNotificacaoHistoricoItemResponse>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<NotificacaoDetalhePainel>);
}

@Component({
  imports: [DatePipe, MatButtonModule, DesignSystemIconsModule, V2AcaoCabecalho, V2CabecalhoPagina, V2FerramentasFiltro,
    V2Lista, V2Badge, V2Busca, V2Estado],
  styleUrl: './global.scss',
  template: `
    <app-v2-cabecalho-pagina contexto="Administração" titulo="Notificações">
      <app-v2-acao-cabecalho cabecalho-acao texto="Criar notificação" (acionar)="criar()"><i-tabler name="plus" aria-hidden="true" /></app-v2-acao-cabecalho>
    </app-v2-cabecalho-pagina>
    @let estado = lista.estado();
    @let dados = estado.estado === 'pronto' ? estado.dados : null;
    @let consulta = lista.consulta();
    <app-v2-lista rotulo="Histórico de notificações" [colunas]="colunas" [celula]="celula" [navegavel]="false"
      [linhas]="dados?.itens ?? null" [total]="dados?.totalItens ?? null" [progressoMobile]="dados?.progressoMobile ?? null"
      [pagina]="consulta.pagina" [tamanho]="consulta.tamanho" [tamanhos]="lista.tamanhos"
      (paginar)="lista.paginar($event)" (carregarMais)="lista.carregarMais()" (reiniciar)="lista.repetir()">
      <app-v2-busca lista-ferramenta class="busca-diretorio" rotulo="Buscar notificações" placeholder="Título da notificação"
        [valor]="consulta.busca" [limite]="150" (enviar)="lista.pesquisar($event)" />
      <app-v2-ferramentas-filtro lista-ferramenta [quantidade]="consulta.filtros['empresaId'] ? 1 : 0"
        [mostrarLimpar]="!!consulta.filtros['empresaId']" (filtrar)="filtros()" (limpar)="lista.filtrar({})" />
      <ng-container lista-estado>
        @if (estado.estado === 'carregando') { <app-v2-estado titulo="Carregando notificações…" /> }
        @else if (estado.estado === 'erro') { <app-v2-estado titulo="Notificações indisponíveis" [erro]="true" [repetir]="true" (tentativa)="lista.repetir()" /> }
        @else if (!dados?.itens?.length) { <app-v2-estado titulo="Nenhuma notificação encontrada" /> }
      </ng-container>
    </app-v2-lista>
    <ng-template #celula let-item let-coluna="coluna">
      @switch (coluna) {
        @case ('titulo') { <button mat-button (click)="abrir(item)">{{ item.titulo }}</button> }
        @case ('escopo') { {{ item.empresaNome || (item.empresaId ? '#' + item.empresaId : 'Todas as empresas') }} }
        @case ('nivel') { <app-v2-badge [texto]="$any(niveis)[item.nivel] || 'Não determinado'" /> }
        @case ('data') { {{ item.criadaEm | date:'dd/MM/yyyy HH:mm' }} }
        @case ('destinatarios') { {{ item.destinatariosCriados }} }
      }
    </ng-template>
  `,
})
export class NotificacoesV2Component {
  private readonly api = inject(AdminNotificacoesService);
  private readonly painel = inject(PainelLateral);
  private readonly destroy = inject(DestroyRef);
  protected readonly niveis = niveis;
  protected readonly colunas = [{ key: 'titulo', label: 'Notificação' }, { key: 'escopo', label: 'Escopo' }, { key: 'nivel', label: 'Nível' },
    { key: 'data', label: 'Criada em' }, { key: 'destinatarios', label: 'Destinatários' }];
  protected readonly lista = consultaGlobal(c => this.api.listar$({
    titulo: c.busca, empresaId: idEmpresa(c.filtros['empresaId']), pagina: c.pagina, tamanho: c.tamanho,
  }), { empresaId: v => idEmpresa(v) !== null });

  protected abrir(item: AdminNotificacaoHistoricoItemResponse) { this.painel.abrir(NotificacaoDetalhePainel, { data: item }); }
  protected criar() {
    this.painel.abrir<NotificacaoNovaPainel, unknown, boolean>(NotificacaoNovaPainel)
      .afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(criada => { if (criada) this.lista.repetir(); });
  }
  protected filtros() {
    this.painel.abrir<ComercialFiltrosComponent, unknown, Record<string, string>>(ComercialFiltrosComponent, {
      data: { campos: [{ chave: 'empresaId', rotulo: 'Identificador da empresa', tipo: 'number' }],
        filtros: this.lista.consulta().filtros },
    }).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(filtros => {
      if (filtros) this.lista.filtrar(filtros);
    });
  }
}
