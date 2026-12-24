import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { PainelLateralComponent } from '../painel-lateral';
import { mensagemErro, V2Estado } from '../v2-ui';
import { ModuloEmpresa, ModulosApi, MotivoModulo, motivos, OperacaoModulo, operacaoParaModulo } from './modulos.api';

export interface DadosOperacaoModulo {
  empresa: { id: number; nome: string };
  modulo: ModuloEmpresa;
  operacao: OperacaoModulo;
  seguranca?: boolean;
}

@Component({
  imports: [MatButtonModule, PainelLateralComponent, ReactiveFormsModule, V2Estado],
  template: `
    <app-v2-painel-lateral [titulo]="acao.titulo" [contexto]="dados.empresa.nome" [fechamentoBloqueado]="salvando()">
      <form id="operacao-modulo" class="v2-painel-formulario" (submit)="$event.preventDefault(); confirmar()">
        <p>{{ dados.modulo.codigo === 'CLICKWHATSAPP' && motivo.value === 'SEGURANCA' && dados.operacao === 'DESABILITAR'
          ? 'O acesso e novos despachos serão interrompidos imediatamente. Operações externas já iniciadas continuam sob acompanhamento.'
          : acao.efeito }}</p>
        <label class="v2-painel-campo">Motivo
          <select [formControl]="motivo" required>
            <option [ngValue]="null">Selecione um motivo</option>
            @for (opcao of motivos; track opcao[0]) { <option [ngValue]="opcao[0]">{{ opcao[1] }}</option> }
          </select>
        </label>
        @if (erro()) { <app-v2-estado [titulo]="erro()" [erro]="true" /> }
      </form>
      <div painel-rodape>
        <button mat-button type="button" [disabled]="salvando()" (click)="fechar()">Cancelar</button>
        <button mat-flat-button type="submit" form="operacao-modulo" [disabled]="motivo.invalid || salvando() || conflito()">
          {{ salvando() ? 'Confirmando…' : acao.titulo }}
        </button>
      </div>
    </app-v2-painel-lateral>
  `,
})
export class OperacaoModuloPainelComponent {
  private readonly api = inject(ModulosApi);
  private readonly destroy = inject(DestroyRef);
  private readonly ref = inject(MatDialogRef<OperacaoModuloPainelComponent, boolean>);
  protected readonly dados = inject<DadosOperacaoModulo>(MAT_DIALOG_DATA);
  protected readonly acao = operacaoParaModulo(this.dados.modulo.codigo, this.dados.operacao);
  protected readonly motivos = Object.entries(motivos).filter(([chave]) => !this.dados.seguranca || chave === 'SEGURANCA');
  protected readonly motivo = new FormControl<MotivoModulo | null>(this.dados.seguranca ? 'SEGURANCA' : null, Validators.required);
  protected readonly salvando = signal(false);
  protected readonly erro = signal('');
  protected readonly conflito = signal(false);

  protected fechar(): void { this.ref.close(this.conflito()); }

  protected confirmar(): void {
    const motivo = this.motivo.value;
    if (!motivo || this.salvando() || this.conflito()) return;
    this.salvando.set(true);
    this.ref.disableClose = true;
    this.erro.set('');
    const { empresa, modulo, operacao } = this.dados;
    this.api.alterar(empresa.id, modulo.codigo, operacao, motivo, modulo.versao)
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next: () => this.ref.close(true),
        error: ({ status }) => {
          this.salvando.set(false);
          this.ref.disableClose = false;
          this.conflito.set(status === 409);
          this.erro.set(status === 409
            ? 'O módulo foi atualizado. Feche o painel para consultar a situação atual.'
            : mensagemErro(status));
        },
      });
  }
}
