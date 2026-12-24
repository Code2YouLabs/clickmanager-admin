import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize, Observable } from 'rxjs';
import { PainelLateralComponent } from './painel-lateral';
import { mensagemErro } from './v2-ui';

export interface DadosConfirmacaoPainel {
  titulo: string;
  contexto?: string;
  mensagem: string;
  acao: string;
  destrutiva?: boolean;
  executar: () => Observable<unknown>;
  mensagemFalha?: (status?: number) => string;
}

@Component({
  imports: [MatButtonModule, PainelLateralComponent],
  template: `
    <app-v2-painel-lateral [titulo]="data.titulo" [contexto]="data.contexto ?? ''" [fechamentoBloqueado]="ocupado()">
      <p>{{ data.mensagem }}</p>
      @if (falha(); as mensagem) { <p role="alert">{{ mensagem }}</p> }
      <ng-container painel-rodape>
        <button mat-button type="button" (click)="ref.close()" [disabled]="ocupado()">Cancelar</button>
        <button mat-flat-button type="button" [class.admin-destructive]="data.destrutiva"
          (click)="confirmar()" [disabled]="ocupado()">
          {{ ocupado() ? 'Processando…' : data.acao }}
        </button>
      </ng-container>
    </app-v2-painel-lateral>
  `,
  styles: `p { margin: 0 0 12px; } [role='alert'] { color: var(--admin-danger); }`,
})
export class ConfirmacaoPainelComponent {
  protected readonly ref = inject(MatDialogRef<ConfirmacaoPainelComponent, boolean>);
  protected readonly data: DadosConfirmacaoPainel = inject(MAT_DIALOG_DATA);
  private readonly destroy = inject(DestroyRef);
  protected readonly ocupado = signal(false);
  protected readonly falha = signal<string | null>(null);

  protected confirmar() {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.ref.disableClose = true;
    this.falha.set(null);
    this.data.executar().pipe(takeUntilDestroyed(this.destroy), finalize(() => {
      this.ocupado.set(false);
      this.ref.disableClose = false;
    })).subscribe({
      next: () => this.ref.close(true),
      error: erro => this.falha.set((this.data.mensagemFalha ?? mensagemErro)(erro.status)),
    });
  }
}
