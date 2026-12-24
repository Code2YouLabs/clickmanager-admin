import { afterNextRender, Component, DestroyRef, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { PainelLateralComponent } from '../painel-lateral';
import { ComercialApi, Politica } from './comercial.api';
import { mensagemComercial } from './comercial-formatos';

type ComandoPolitica = Omit<Politica, 'id'>;

@Component({
  imports: [FormsModule, MatButtonModule, PainelLateralComponent],
  styles: `
    p, h3 { margin: 0; }
    form > p, h3 { margin-bottom: 12px; }
    [role='alert'] { color: var(--admin-danger); margin-top: 12px; }
  `,
  template: `
    <app-v2-painel-lateral titulo="Política de experimentação" [contexto]="'Revisão vigente ' + data.id"
      [fechamentoBloqueado]="ocupado()">
      @if (comando(); as revisao) {
        <h3 #tituloRevisao tabindex="-1">Revise a nova política</h3>
        <p>Oferta {{ revisao.habilitada ? 'habilitada' : 'desabilitada' }}, {{ revisao.dias }} dias gratuitos
          e {{ revisao.tolerancia }} dias de tolerância. A publicação vale para novas experimentações.</p>
      } @else {
        <form id="politica-trial" #form="ngForm" class="v2-painel-formulario" (ngSubmit)="form.valid && revisar()">
          <p>As mudanças valem para novas experimentações.</p>
          <label class="v2-painel-campo">Oferta automática
            <select #oferta name="habilitada" [(ngModel)]="rascunho.habilitada">
              <option [ngValue]="true">Habilitada</option><option [ngValue]="false">Desabilitada</option>
            </select>
          </label>
          <label class="v2-painel-campo">Dias gratuitos
            <input type="number" name="dias" min="1" max="365" step="1" required [(ngModel)]="rascunho.dias">
          </label>
          <label class="v2-painel-campo">Dias de tolerância
            <input type="number" name="tolerancia" min="0" max="90" step="1" required [(ngModel)]="rascunho.tolerancia">
          </label>
        </form>
      }
      @if (falha(); as mensagem) { <p role="alert">{{ mensagem }}</p> }
      <ng-container painel-rodape>
        @if (comando()) {
          <button mat-button type="button" (click)="voltar()" [disabled]="ocupado()">Voltar</button>
          <button mat-flat-button type="button" (click)="publicar()" [disabled]="ocupado()">
            {{ ocupado() ? 'Publicando…' : 'Publicar política' }}
          </button>
        } @else {
          <button mat-button type="button" (click)="ref.close()">Cancelar</button>
          <button mat-flat-button type="submit" form="politica-trial" [disabled]="!podeRevisar()">Revisar</button>
        }
      </ng-container>
    </app-v2-painel-lateral>
  `,
})
export class PoliticaTrialPainelComponent {
  protected readonly data: Politica = inject(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<PoliticaTrialPainelComponent, boolean>);
  private readonly api = inject(ComercialApi);
  private readonly destroy = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly tituloRevisao = viewChild<ElementRef<HTMLElement>>('tituloRevisao');
  private readonly oferta = viewChild<ElementRef<HTMLSelectElement>>('oferta');
  protected readonly ocupado = signal(false);
  protected readonly falha = signal<string | null>(null);
  protected readonly comando = signal<ComandoPolitica | null>(null);
  protected readonly rascunho: ComandoPolitica = {
    habilitada: this.data.habilitada, dias: this.data.dias, tolerancia: this.data.tolerancia,
  };

  protected podeRevisar(): boolean {
    const { habilitada, dias, tolerancia } = this.rascunho;
    const mudou = habilitada !== this.data.habilitada || dias !== this.data.dias || tolerancia !== this.data.tolerancia;
    return mudou && Number.isInteger(dias) && dias >= 1 && dias <= 365 &&
      Number.isInteger(tolerancia) && tolerancia >= 0 && tolerancia <= 90;
  }

  protected revisar() {
    if (!this.podeRevisar()) return;
    this.comando.set({ ...this.rascunho });
    afterNextRender(() => this.tituloRevisao()?.nativeElement.focus(), { injector: this.injector });
  }

  protected voltar() {
    this.comando.set(null);
    this.falha.set(null);
    afterNextRender(() => this.oferta()?.nativeElement.focus(), { injector: this.injector });
  }

  protected publicar() {
    const comando = this.comando();
    if (!comando || this.ocupado()) return;
    this.ocupado.set(true);
    this.ref.disableClose = true;
    this.falha.set(null);
    this.api.publicar(comando).pipe(takeUntilDestroyed(this.destroy), finalize(() => {
      this.ocupado.set(false);
      this.ref.disableClose = false;
    })).subscribe({
      next: () => this.ref.close(true),
      error: erro => this.falha.set(mensagemComercial(erro.status)),
    });
  }
}
