import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { BehaviorSubject, finalize, switchMap } from 'rxjs';
import { carregar } from '../empresas.api';
import { PainelLateralComponent } from '../painel-lateral';
import { V2Estado } from '../v2-ui';
import { ComercialApi, Pagina } from './comercial.api';

export interface DadosBeneficioContextual { empresa: number; nome: string; acao: 'aplicar' | 'revogar' }

@Component({
  imports: [FormsModule, MatButtonModule, PainelLateralComponent, V2Estado],
  template: `
    <app-v2-painel-lateral [titulo]="titulo" [contexto]="dados.nome" [fechamentoBloqueado]="ocupado()">
      @if (lista(); as consulta) {
        @if (consulta.estado === 'pronto') {
          <form id="form-beneficio-contextual" class="v2-painel-formulario" (ngSubmit)="confirmar()">
            <label class="v2-painel-campo">
              {{ aplicar ? 'Benefício' : 'Aplicação' }}
              <select name="recurso" [ngModel]="selecionado()" (ngModelChange)="selecionar($event)" [disabled]="ocupado()">
                <option [ngValue]="null">Selecione</option>
                @for (item of consulta.dados.itens; track item.id) {
                  <option [ngValue]="item.id">{{ item.nome }} · {{ item.codigo }}</option>
                }
              </select>
            </label>
            @if (consulta.dados.temProxima || pagina()) {
              <div class="paginacao">
                <button mat-button type="button" [disabled]="!pagina() || ocupado()" (click)="paginar(-1)">Anterior</button>
                <button mat-button type="button" [disabled]="!consulta.dados.temProxima || ocupado()" (click)="paginar(1)">Próxima</button>
              </div>
            }
            @if (aplicar) {
              <label class="v2-painel-campo">Observação opcional
                <textarea name="observacao" maxlength="500" [(ngModel)]="observacao" [disabled]="ocupado()"></textarea>
              </label>
            } @else if (selecionado()) {
              <p>Confirme a revogação da aplicação selecionada.</p>
            }
          </form>
        } @else if (consulta.estado === 'erro') {
          <app-v2-estado titulo="Não foi possível consultar os benefícios" [repetir]="true" (tentativa)="paginar(0)" />
        } @else { <app-v2-estado titulo="Carregando benefícios…" /> }
      }
      @if (falha(); as mensagem) { <p role="alert">{{ mensagem }}</p> }
      @else if (aplicar && elegivel()) { <p role="status">Benefício elegível para esta empresa.</p> }

      <ng-container painel-rodape>
        <button mat-button type="button" (click)="ref.close()" [disabled]="ocupado()">Cancelar</button>
        <button mat-flat-button type="submit" form="form-beneficio-contextual"
          [disabled]="ocupado() || !selecionado() || (aplicar && !elegivel())">{{ titulo }}</button>
      </ng-container>
    </app-v2-painel-lateral>
  `,
  styles: `.paginacao { display: flex; justify-content: end; } [role='alert'] { color: var(--admin-danger); }`,
})
export class BeneficioContextualPainelComponent {
  protected readonly dados: DadosBeneficioContextual = inject(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<BeneficioContextualPainelComponent, boolean>);
  private readonly api = inject(ComercialApi);
  private readonly destroy = inject(DestroyRef);
  protected readonly aplicar = this.dados.acao === 'aplicar';
  protected readonly titulo = this.aplicar ? 'Aplicar benefício' : 'Revogar aplicação';
  private readonly indice = new BehaviorSubject(0);
  protected readonly lista = toSignal(this.indice.pipe(switchMap(pagina => carregar<Pagina<{ id: number; nome: string; codigo: string }>>(
    this.aplicar ? this.api.catalogoBeneficios(pagina) : this.api.aplicacoes(this.dados.empresa, pagina),
  ))));
  protected readonly pagina = toSignal(this.indice, { requireSync: true });
  protected readonly selecionado = signal<number | null>(null);
  protected readonly elegivel = signal(false);
  protected readonly falha = signal<string | null>(null);
  protected readonly ocupado = signal(false);
  protected observacao = '';
  private tentativa?: { id: number; nota: string; chave: string };

  protected paginar(direcao: number): void {
    this.selecionar(null);
    this.indice.next(Math.max(0, this.pagina() + direcao));
  }

  protected selecionar(id: number | null): void {
    this.selecionado.set(id);
    this.elegivel.set(false);
    this.falha.set(null);
    if (!id || !this.aplicar) return;

    this.api.elegibilidadeBeneficio(this.dados.empresa, id).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: resultado => {
        if (this.selecionado() !== id) return;
        this.elegivel.set(resultado.elegivel);
        this.falha.set(resultado.motivo);
      },
      error: () => {
        if (this.selecionado() === id) this.falha.set('Não foi possível consultar a elegibilidade.');
      },
    });
  }

  protected confirmar(): void {
    const id = this.selecionado();
    if (!id || this.ocupado() || (this.aplicar && !this.elegivel())) return;
    const nota = this.observacao.trim();
    if (this.tentativa?.id !== id || this.tentativa.nota !== nota) this.tentativa = { id, nota, chave: crypto.randomUUID() };
    const envio = this.aplicar ? this.api.aplicarBeneficio(this.dados.empresa, id, this.tentativa.chave, nota)
      : this.api.revogarBeneficio(this.dados.empresa, id);
    this.falha.set(null);
    this.ocupado.set(true);
    this.ref.disableClose = true;
    envio.pipe(takeUntilDestroyed(this.destroy), finalize(() => {
      this.ocupado.set(false);
      this.ref.disableClose = false;
    })).subscribe({
      next: () => this.ref.close(true),
      error: erro => this.falha.set(erro.error?.message || 'Não foi possível concluir a operação.'),
    });
  }
}
