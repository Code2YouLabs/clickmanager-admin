import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, finalize, switchMap } from 'rxjs';
import { carregar } from '../empresas.api';
import { PainelLateralComponent } from '../painel-lateral';
import { V2Estado, V2Secao } from '../v2-ui';
import { ComercialApi, OcorrenciaComercial } from './comercial.api';

export interface DadosRevisaoFinanceira { ocorrencia: OcorrenciaComercial; tipo: string }

@Component({
  imports: [CurrencyPipe, DatePipe, FormsModule, MatButtonModule, MatCheckboxModule, RouterLink,
    PainelLateralComponent, V2Estado, V2Secao],
  template: `
    <app-v2-painel-lateral titulo="Revisão financeira" [contexto]="dados.tipo" [fechamentoBloqueado]="salvando()">
      @let recurso = consulta();
      @if (recurso?.estado === 'pronto') {
        @let detalhe = recurso.dados;
        <app-v2-secao titulo="Fatos financeiros">
          <dl class="fatos">
            <dt>Empresa</dt><dd>#{{ detalhe.ocorrencia.empresaId }}</dd>
            <dt>Estado financeiro</dt><dd>{{ estados[detalhe.compra.estado] ?? detalhe.compra.estado }}</dd>
            <dt>Valor contratado</dt><dd>{{ detalhe.compra.oferta.valorFinal / 100 | currency:detalhe.compra.oferta.moeda }}</dd>
            <dt>Confirmação</dt><dd>{{ (detalhe.fatos.confirmadaEm | date:'dd/MM/yyyy HH:mm':'-0300') ?? 'Sem confirmação registrada' }}</dd>
            <dt>Recebimento</dt><dd>{{ (detalhe.fatos.recebidaEm | date:'dd/MM/yyyy HH:mm':'-0300') ?? 'Sem recebimento registrado' }}</dd>
            @if (detalhe.ocorrencia.valorComprovado != null && detalhe.ocorrencia.moeda) {
              <dt>{{ detalhe.ocorrencia.tipo.startsWith('ESTORNO') ? 'Total estornado comprovado' : 'Valor comprovado' }}</dt>
              <dd>{{ detalhe.ocorrencia.valorComprovado / 100 | currency:detalhe.ocorrencia.moeda }}</dd>
            }
            @if (detalhe.contratacao; as contrato) {
              <dt>Contratação</dt><dd>#{{ contrato.id }}</dd>
              <dt>Cobertura contratada</dt><dd>{{ contrato.inicio | date:'dd/MM/yyyy' }} a {{ contrato.fimExclusivo | date:'dd/MM/yyyy' }} (fim exclusivo)</dd>
            } @else {
              <dt>Cobertura contratada</dt><dd>Sem contratação vinculada</dd>
            }
          </dl>
          <a mat-button [routerLink]="['/v2/empresas', detalhe.ocorrencia.empresaId, 'pagamentos']"
            [queryParams]="{ com_registro: detalhe.compra.id }" (click)="ref.close()">Abrir pagamento</a>
        </app-v2-secao>

        @if (detalhe.encerramento; as registro) {
          <app-v2-secao titulo="Revisão encerrada">
            <dl class="fatos">
              <dt>Análise</dt><dd>{{ registro.parecer.analise }}</dd>
              <dt>Motivo</dt><dd>{{ registro.parecer.motivo }}</dd>
              <dt>Evidência</dt><dd>{{ registro.parecer.evidencia }}</dd>
              <dt>Encerrada por</dt><dd>Administrador #{{ registro.administradorId }}</dd>
              <dt>Data</dt><dd>{{ registro.encerradaEm | date:'dd/MM/yyyy HH:mm':'-0300' }}</dd>
            </dl>
          </app-v2-secao>
        } @else if (detalhe.ocorrencia.revisao === 'PENDENTE') {
          <form id="form-revisao-financeira" class="v2-painel-formulario" (ngSubmit)="confirmar()">
            <label class="v2-painel-campo">Análise
              <textarea name="analise" [(ngModel)]="analise" required maxlength="1000" [disabled]="salvando()"></textarea>
            </label>
            <label class="v2-painel-campo">Motivo
              <input name="motivo" [(ngModel)]="motivo" required maxlength="300" [disabled]="salvando()" />
            </label>
            <label class="v2-painel-campo">Referência da evidência
              <input name="evidencia" [(ngModel)]="evidencia" required maxlength="500" [disabled]="salvando()" />
            </label>
            <mat-checkbox name="semEfeito" [(ngModel)]="semEfeito" [disabled]="salvando()">
              A evidência permite encerrar sem alterar a cobertura.
            </mat-checkbox>
          </form>
        }
      } @else if (recurso?.estado === 'erro') {
        <app-v2-estado titulo="Revisão indisponível" [erro]="true" [repetir]="true" (tentativa)="recarregar.next()" />
      } @else {
        <app-v2-estado titulo="Carregando revisão…" />
      }
      @if (falha(); as aviso) { <p role="alert">{{ aviso }}</p> }

      <ng-container painel-rodape>
        <button mat-button type="button" [disabled]="salvando()" (click)="ref.close()">Fechar</button>
        @if (recurso?.estado === 'pronto' && recurso.dados.ocorrencia.revisao === 'PENDENTE') {
          <button mat-flat-button type="submit" form="form-revisao-financeira" [disabled]="!podeEncerrar()">
            {{ salvando() ? 'Encerrando…' : 'Encerrar revisão' }}
          </button>
        }
      </ng-container>
    </app-v2-painel-lateral>
  `,
  styles: `
    .fatos { display: grid; gap: 4px 12px; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); }
    dd { margin: 0; overflow-wrap: anywhere; white-space: pre-wrap; }
    dt { color: var(--admin-text-secondary); }
    form, app-v2-secao + app-v2-secao { margin-top: 14px; display: grid; }
    [role="alert"] { color: var(--admin-danger); }
  `,
})
export class RevisaoFinanceiraPainelComponent {
  protected readonly dados = inject<DadosRevisaoFinanceira>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<RevisaoFinanceiraPainelComponent, boolean>);
  private readonly api = inject(ComercialApi);
  private readonly destroy = inject(DestroyRef);
  protected readonly recarregar = new BehaviorSubject<void>(undefined);
  protected readonly consulta = toSignal(this.recarregar.pipe(
    switchMap(() => carregar(this.api.revisaoFinanceira(this.dados.ocorrencia))),
  ));
  protected readonly salvando = signal(false);
  protected readonly falha = signal<string | null>(null);
  protected readonly estados: Partial<Record<string, string>> = {
    INTENCAO: 'Intenção', EMISSAO_INDETERMINADA: 'Emissão indeterminada', EMITIDA: 'Aguardando pagamento',
    VENCIDA: 'Vencida', CANCELADA: 'Cancelada', CONFIRMADA: 'Confirmada', ESTORNADA: 'Estornada', EM_DISPUTA: 'Em disputa',
  };
  protected analise = '';
  protected motivo = '';
  protected evidencia = '';
  protected semEfeito = false;

  protected podeEncerrar(): boolean {
    return !this.salvando() && this.semEfeito && !!this.analise.trim() && !!this.motivo.trim() && !!this.evidencia.trim();
  }

  protected confirmar(): void {
    if (!this.podeEncerrar()) return;
    this.falha.set(null);
    this.salvando.set(true);
    this.api.encerrarRevisaoFinanceira(this.dados.ocorrencia, {
      analise: this.analise.trim(), motivo: this.motivo.trim(), evidencia: this.evidencia.trim(),
    }).pipe(takeUntilDestroyed(this.destroy), finalize(() => this.salvando.set(false))).subscribe({
      next: () => this.ref.close(true),
      error: resposta => {
        if (resposta.status === 409) this.recarregar.next();
        this.falha.set('Não foi possível confirmar o encerramento. Confira a situação da revisão.');
      },
    });
  }
}
