import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { PainelLateralComponent } from '../painel-lateral';
import { Filtros } from './comercial.api';

export interface CampoFiltro {
  chave: string; rotulo: string; tipo?: 'date' | 'number' | 'text'; opcoes?: Record<string, string>;
}

@Component({
  imports: [FormsModule, MatButtonModule, PainelLateralComponent],
  styleUrl: './comercial.scss',
  template: `
    <app-v2-painel-lateral titulo="Filtros">
      <form id="filtros-comerciais" class="v2-painel-formulario" (ngSubmit)="aplicar()">
        @for (campo of data.campos; track campo.chave) {
          <label class="v2-painel-campo">{{ campo.rotulo }}
            @if (campo.opcoes; as opcoes) {
              <select [name]="campo.chave" [(ngModel)]="valores[campo.chave]">
                <option value="">Todos</option>
                @for (opcao of entradas(opcoes); track opcao[0]) { <option [value]="opcao[0]">{{ opcao[1] }}</option> }
              </select>
            } @else if (campo.tipo === 'number') {
              <input type="number" min="1" step="1" [name]="campo.chave" [ngModel]="valores[campo.chave]" (ngModelChange)="valores[campo.chave] = $event == null ? '' : String($event)">
            } @else if (campo.tipo === 'text') {
              <input maxlength="150" [name]="campo.chave" [(ngModel)]="valores[campo.chave]">
            } @else {
              <input type="date" [name]="campo.chave" [(ngModel)]="valores[campo.chave]">
            }
          </label>
        }
        @if (erro) { <p role="alert">{{ erro }}</p> }
      </form>
      <ng-container painel-rodape>
        <button mat-button type="button" (click)="ref.close({})">Limpar</button>
        <button mat-flat-button type="submit" form="filtros-comerciais">Aplicar filtros</button>
      </ng-container>
    </app-v2-painel-lateral>
  `,
})
export class ComercialFiltrosComponent {
  protected readonly ref = inject(MatDialogRef<ComercialFiltrosComponent, Filtros>);
  protected readonly data: { campos: CampoFiltro[]; filtros: Filtros } = inject(MAT_DIALOG_DATA);
  protected readonly valores = Object.fromEntries(this.data.campos.map(campo => [campo.chave, this.data.filtros[campo.chave] ?? '']));
  protected readonly entradas = Object.entries;
  protected readonly String = String;
  protected erro = '';

  protected aplicar() {
    const { empresaId, inicio, fim } = this.valores;
    if (empresaId && (!/^\d+$/.test(empresaId) || !Number.isSafeInteger(Number(empresaId)) || Number(empresaId) < 1)) {
      this.erro = 'Informe um identificador de empresa válido.';
      return;
    }
    if (inicio && fim && inicio > fim) {
      this.erro = 'Informe um intervalo de datas válido.';
      return;
    }
    this.ref.close(Object.fromEntries(Object.entries(this.valores).map(([chave, valor]) => [chave, valor.trim()])));
  }
}
