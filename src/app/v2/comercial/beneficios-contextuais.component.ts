import { Component, DestroyRef, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { catchError, map, of, switchMap } from 'rxjs';
import { EmpresaContexto } from '../empresa-contexto';
import { PainelLateral } from '../painel-lateral';
import { ComercialApi } from './comercial.api';
import { ComercialListaComponent } from './comercial-lista.component';
import {
  BeneficioContextualPainelComponent, DadosBeneficioContextual,
} from './beneficio-contextual-painel.component';

@Component({
  imports: [MatButtonModule, ComercialListaComponent],
  template: `
    @if (habilitada()) {
      <div class="acoes">
        <button mat-stroked-button type="button" (click)="abrir('aplicar')">Aplicar benefício</button>
        <button mat-stroked-button type="button" (click)="abrir('revogar')">Revogar aplicação</button>
      </div>
    }
    <app-v2-comercial-lista />
  `,
  styles: `.acoes { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }`,
})
export class BeneficiosContextuaisComponent {
  private readonly api = inject(ComercialApi);
  private readonly contexto = inject(EmpresaContexto);
  private readonly painel = inject(PainelLateral);
  private readonly destroy = inject(DestroyRef);
  private readonly lista = viewChild(ComercialListaComponent);
  private readonly empresaHabilitada = toSignal(toObservable(this.contexto.id).pipe(
    switchMap(id => id ? this.api.capacidadeBeneficios(id).pipe(
      map(resposta => resposta.habilitada ? id : null), catchError(() => of(null)),
    ) : of(null)),
  ));

  protected habilitada(): boolean {
    return !!this.contexto.id() && this.empresaHabilitada() === this.contexto.id();
  }

  protected abrir(acao: DadosBeneficioContextual['acao']): void {
    const empresa = this.contexto.empresa();
    if (!empresa || !this.habilitada()) return;
    this.painel.abrir<BeneficioContextualPainelComponent, DadosBeneficioContextual, boolean>(
      BeneficioContextualPainelComponent, { data: { empresa: empresa.id, nome: empresa.nome, acao } },
    ).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(alterado => {
      if (alterado && this.contexto.id() === empresa.id) this.lista()?.repetir();
    });
  }
}
