import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { PainelLateralComponent } from '../painel-lateral';
import { mensagemErro } from '../v2-ui';
import { GestaoApi, categoriasAcompanhamento } from './gestao.api';

@Component({
  imports: [FormsModule, MatButtonModule, PainelLateralComponent],
  template: `
    <app-v2-painel-lateral titulo="Registrar acompanhamento" [contexto]="data.nome" [fechamentoBloqueado]="salvando()">
      <form id="registrar-acompanhamento" class="v2-painel-formulario" #formulario="ngForm" (ngSubmit)="salvar()">
        <label class="v2-painel-campo">Tipo
          <select name="categoria" [(ngModel)]="categoria" required>
            <option value="">Selecione</option>
            @for (opcao of categorias; track opcao[0]) { <option [value]="opcao[0]">{{ opcao[1] }}</option> }
          </select>
        </label>
        <label class="v2-painel-campo">Assunto<input name="titulo" [(ngModel)]="titulo" required maxlength="180"></label>
        <label class="v2-painel-campo">Descrição<textarea name="descricao" [(ngModel)]="descricao" required maxlength="4000" rows="4"></textarea></label>
        <label class="v2-painel-campo">Realizado em<input name="ocorreuEm" type="datetime-local" [(ngModel)]="ocorreuEm" required></label>
        @if (erro()) { <p role="alert">{{ erro() }}</p> }
      </form>
      <ng-container painel-rodape>
        <button mat-button type="button" (click)="ref.close()" [disabled]="salvando()">Cancelar</button>
        <button mat-flat-button type="submit" form="registrar-acompanhamento" [disabled]="formulario.invalid || salvando() || !titulo.trim() || !descricao.trim()">
          {{ salvando() ? 'Salvando…' : 'Registrar' }}
        </button>
      </ng-container>
    </app-v2-painel-lateral>
  `,
})
export class AcompanhamentoPainelComponent {
  protected readonly data: { empresa: number; nome: string } = inject(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<AcompanhamentoPainelComponent, boolean>);
  private readonly api = inject(GestaoApi);
  private readonly destroy = inject(DestroyRef);
  protected readonly categorias = Object.entries(categoriasAcompanhamento);
  protected readonly salvando = signal(false);
  protected readonly erro = signal('');
  protected categoria = '';
  protected titulo = '';
  protected descricao = '';
  protected ocorreuEm = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  protected salvar() {
    if (this.salvando() || !this.categoria || !this.titulo.trim() || !this.descricao.trim() || !this.ocorreuEm) return;
    this.salvando.set(true);
    this.ref.disableClose = true;
    this.erro.set('');
    this.api.registrar(this.data.empresa, { categoria: this.categoria, titulo: this.titulo.trim(),
      descricao: this.descricao.trim(), ocorreuEm: this.ocorreuEm }).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => {
        this.salvando.set(false);
        this.ref.disableClose = false;
      }),
    ).subscribe({
      next: () => this.ref.close(true),
      error: e => this.erro.set(e.error?.message || mensagemErro(e.status)),
    });
  }
}
