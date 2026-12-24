import { KeyValuePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { PainelLateralComponent } from './painel-lateral';
import { dimensoesFiltro, ChaveFiltro, Filtros } from './empresa.model';

@Component({
  selector: 'app-v2-filtros-dialog',
  imports: [FormsModule, KeyValuePipe, PainelLateralComponent, MatButtonModule],
  template: `
    <app-v2-painel-lateral titulo="Filtros de empresas">
      <form id="v2-form-filtros" class="v2-painel-formulario" (ngSubmit)="dialog.close(filtros())">
        @for (filtro of opcoes; track filtro.chave) {
          <label class="v2-painel-campo">
            {{ filtro.label }}
            <select [ngModel]="filtros()[filtro.chave] || ''" [name]="filtro.chave" [attr.name]="filtro.chave"
              (ngModelChange)="alterar(filtro.chave, $event)"
              [disabled]="filtro.chave === 'situacaoAssinatura' && filtros().semAssinatura === 'true'">
              <option value="">Todas</option>
              @for (opcao of filtro.opcoes | keyvalue; track opcao.key) {
                <option [value]="opcao.key">{{ opcao.value }}</option>
              }
            </select>
          </label>
        }
      </form>
      <ng-container painel-rodape>
        <button mat-button type="button" (click)="filtros.set({})">Limpar</button>
        <button mat-flat-button type="submit" form="v2-form-filtros">Aplicar filtros</button>
      </ng-container>
    </app-v2-painel-lateral>
  `,

})
export class FiltrosDialogComponent {
  protected readonly dialog = inject(MatDialogRef<FiltrosDialogComponent, Filtros>);
  protected readonly filtros = signal({ ...inject<Filtros>(MAT_DIALOG_DATA) });
  protected readonly opcoes = dimensoesFiltro;

  protected alterar(chave: ChaveFiltro, valor: string): void {
    this.filtros.update(atuais => {
      const novos = { ...atuais };
      if (valor) novos[chave] = valor;
      else delete novos[chave];
      if (novos.semAssinatura === 'true') delete novos.situacaoAssinatura;
      return novos;
    });
  }
}
