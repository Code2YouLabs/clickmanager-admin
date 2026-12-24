import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { BehaviorSubject, Observable, switchMap } from 'rxjs';
import { carregar } from './empresas.api';
import { PainelLateralComponent } from './painel-lateral';
import { mensagemErro, V2Estado } from './v2-ui';

export interface CampoDetalheV2 { label: string; valor: string }

export interface DadosDetalhePainel {
  titulo: string;
  contexto?: string;
  consultar: () => Observable<readonly CampoDetalheV2[]>;
  mensagemFalha?: (status?: number) => string;
}

@Component({
  imports: [MatButtonModule, PainelLateralComponent, V2Estado],
  styles: `
    dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(152px, 100%), 1fr)); gap: 16px; margin: 0; }
    dl div { min-width: 0; }
    dt { color: var(--admin-text-secondary); font-size: .8125rem; }
    dd { margin: 3px 0 0; font-weight: 600; }
  `,
  template: `
    <app-v2-painel-lateral [titulo]="data.titulo" [contexto]="data.contexto ?? ''">
      @let resultado = detalhe();
      @switch (resultado.estado) {
        @case ('carregando') { <app-v2-estado titulo="Carregando detalhe…" /> }
        @case ('erro') {
          <app-v2-estado titulo="Detalhe indisponível" [descricao]="erro(resultado.status)" [erro]="true"
            [repetir]="resultado.status !== 401 && resultado.status !== 403" (tentativa)="reconsulta.next()" />
        }
        @case ('pronto') {
          <dl>
            @for (campo of resultado.dados; track campo.label) {
              <div><dt>{{ campo.label }}</dt><dd>{{ campo.valor }}</dd></div>
            }
          </dl>
        }
      }
      <button painel-rodape mat-button type="button" (click)="ref.close()">Fechar</button>
    </app-v2-painel-lateral>
  `,
})
export class DetalhePainelComponent {
  protected readonly data: DadosDetalhePainel = inject(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<DetalhePainelComponent>);
  protected readonly reconsulta = new BehaviorSubject<void>(undefined);
  protected readonly detalhe = toSignal(this.reconsulta.pipe(switchMap(() => carregar(this.data.consultar()))),
    { initialValue: { estado: 'carregando' } as const });
  protected readonly erro = this.data.mensagemFalha ?? mensagemErro;
}
