import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { BehaviorSubject, finalize, switchMap, tap } from 'rxjs';
import { AdminLeadDetalheResponse, AdminLeadResumo, AdminLeadStatus } from '../../pages/leads/models/admin-lead.model';
import { AdminLeadsService } from '../../pages/leads/services/admin-leads.service';
import { carregar } from '../empresas.api';
import { ComercialFiltrosComponent } from '../comercial/comercial-filtros.component';
import { PainelLateral, PainelLateralComponent } from '../painel-lateral';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2FerramentasFiltro } from '../v2-ferramentas-filtro';
import { V2Indicadores } from '../v2-indicadores';
import { V2Lista } from '../v2-lista';
import { V2Badge, V2Busca, V2Estado, V2Secao } from '../v2-ui';
import { consultaGlobal } from './consulta-global';

export const statusLead = { NOVO: 'Novo', EM_CONTATO: 'Em contato', QUALIFICADO: 'Qualificado', CONVERTIDO: 'Convertido', DESCARTADO: 'Descartado' };
const origens = { NEWSLETTER: 'Newsletter', FORM_CONTATO: 'Formulário de contato', CTA_DEMO: 'Demonstração', WHATSAPP: 'WhatsApp' };
const campos = [{ chave: 'status', rotulo: 'Situação', opcoes: statusLead }, { chave: 'origem', rotulo: 'Origem', opcoes: origens }];

@Component({
  imports: [DatePipe, FormsModule, MatButtonModule, PainelLateralComponent, V2Estado, V2Secao],
  template: `
    <app-v2-painel-lateral titulo="Detalhe do lead" [contexto]="linha.nome" [fechamentoBloqueado]="salvando">
      @let dado = atual ?? (estado().estado === 'pronto' ? pronto() : null);
      @if (dado) {
        <app-v2-secao titulo="Contato">
          <dl class="dados-v2">
            <div><dt>E-mail</dt><dd>{{ dado.email }}</dd></div>
            <div><dt>Telefone</dt><dd>{{ dado.telefone || 'Não informado' }}</dd></div>
            <div><dt>Empresa informada</dt><dd>{{ dado.empresa || 'Não informada' }}</dd></div>
            <div><dt>Interesse</dt><dd>{{ dado.interesse || 'Não informado' }}</dd></div>
            <div><dt>Responsável</dt><dd>{{ dado.responsavelNome || 'Não registrado' }}</dd></div>
            <div><dt>Recebido em</dt><dd>{{ dado.criadoEm | date:'dd/MM/yyyy HH:mm' }}</dd></div>
          </dl>
          @if (dado.mensagem) { <p class="texto-v2">{{ dado.mensagem }}</p> }
        </app-v2-secao>
        <app-v2-secao titulo="Acompanhamento">
          <ol class="texto-v2">@for (item of dado.observacoes; track $index) { <li>{{ item }}</li> } @empty { <li>Nenhuma observação registrada.</li> }</ol>
          <form class="v2-painel-formulario" (ngSubmit)="observar(dado.id)">
            <label class="v2-painel-campo">Nova observação<textarea name="observacao" rows="3" maxlength="2000" [(ngModel)]="observacao"></textarea></label>
            <button mat-stroked-button type="submit" [disabled]="salvando || !observacao.trim()">Adicionar observação</button>
          </form>
        </app-v2-secao>
        <form id="situacao-lead" class="v2-painel-formulario" (ngSubmit)="salvarSituacao(dado.id)">
          <label class="v2-painel-campo">Situação
            <select name="status" [(ngModel)]="status" [disabled]="salvando">
              @for (item of opcoes; track item[0]) { <option [value]="item[0]">{{ item[1] }}</option> }
            </select>
          </label>
        </form>
      } @else if (estado().estado === 'erro') {
        <app-v2-estado titulo="Lead indisponível" [erro]="true" [repetir]="true" (tentativa)="recarregar.next()" />
      } @else {
        <app-v2-estado titulo="Carregando lead…" />
      }
      @if (erro) { <p role="alert">{{ erro }}</p> }
      @if (feedback) { <p role="status">{{ feedback }}</p> }
      <ng-container painel-rodape>
        <button mat-button type="button" (click)="ref.close()" [disabled]="salvando">Fechar</button>
        <button mat-flat-button type="submit" form="situacao-lead" [disabled]="!dado || dado.status === status || salvando">Salvar situação</button>
      </ng-container>
    </app-v2-painel-lateral>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './global.scss',
})
class LeadPainel {
  protected readonly linha = inject<AdminLeadResumo>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<LeadPainel, boolean>);
  private readonly api = inject(AdminLeadsService);
  private readonly destroy = inject(DestroyRef);
  protected readonly recarregar = new BehaviorSubject<void>(undefined);
  protected readonly estado = toSignal(this.recarregar.pipe(switchMap(() => carregar(this.api.buscarPorId$(this.linha.id, true).pipe(tap(dado => this.status = dado.status))))),
    { initialValue: { estado: 'carregando' } as const });
  protected readonly opcoes = Object.entries(statusLead);
  protected status: AdminLeadStatus = this.linha.status;
  protected atual: AdminLeadDetalheResponse | null = null;
  protected observacao = '';
  protected erro = '';
  protected feedback = '';
  protected salvando = false;

  protected pronto() {
    const estado = this.estado();
    return estado.estado === 'pronto' ? estado.dados : null;
  }

  protected salvarSituacao(id: number) { this.enviar(this.api.atualizarStatus$(id, this.status), 'Situação atualizada.'); }
  protected observar(id: number) { this.enviar(this.api.adicionarObservacao$(id, this.observacao.trim()), 'Observação registrada.'); }

  private enviar(requisicao: ReturnType<AdminLeadsService['atualizarStatus$']>, mensagem: string) {
    if (this.salvando) return;
    this.erro = this.feedback = '';
    this.salvando = this.ref.disableClose = true;
    requisicao.pipe(takeUntilDestroyed(this.destroy), finalize(() => this.salvando = this.ref.disableClose = false)).subscribe({
      next: dado => {
        if (dado) {
          this.atual = dado;
          this.status = dado.status;
          this.feedback = mensagem;
          if (mensagem === 'Observação registrada.') this.observacao = '';
        }
      },
      error: erro => this.erro = erro?.userMessage || 'Não foi possível salvar a alteração.',
    });
  }
}

@Component({
  imports: [DatePipe, MatButtonModule, V2CabecalhoPagina, V2FerramentasFiltro, V2Indicadores, V2Lista, V2Badge, V2Busca, V2Estado],
  templateUrl: './leads.component.html',
  styleUrl: './global.scss',
})
export class LeadsComponent {
  private readonly api = inject(AdminLeadsService);
  private readonly painel = inject(PainelLateral);
  private readonly destroy = inject(DestroyRef);
  private readonly atualizacao = new BehaviorSubject<void>(undefined);
  protected readonly lista = consultaGlobal(c => this.api.listar$({
    busca: c.busca, pagina: c.pagina, tamanho: c.tamanho,
    status: c.filtros['status'] as AdminLeadResumo['status'], origem: c.filtros['origem'] as AdminLeadResumo['origem'],
  }, true), { status: v => Object.hasOwn(statusLead, v), origem: v => Object.hasOwn(origens, v) });
  protected readonly resumo = toSignal(this.atualizacao.pipe(switchMap(() => carregar(this.api.buscarResumo$(true)))));
  protected readonly colunas = [{ key: 'nome', label: 'Lead' }, { key: 'origem', label: 'Origem' },
    { key: 'status', label: 'Situação' }, { key: 'atualizado', label: 'Atualizado em' }];
  protected readonly status = statusLead;
  protected readonly origens = origens;

  protected filtros() {
    this.painel.abrir<ComercialFiltrosComponent, unknown, Record<string, string>>(ComercialFiltrosComponent,
      { data: { campos, filtros: this.lista.consulta().filtros } }).afterClosed()
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(filtros => { if (filtros) this.lista.filtrar(filtros); });
  }

  protected abrir(lead: AdminLeadResumo) {
    this.painel.abrir<LeadPainel, AdminLeadResumo, boolean>(LeadPainel, { data: lead }).afterClosed()
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(() => {
        this.lista.repetir();
        this.atualizacao.next();
      });
  }
}
