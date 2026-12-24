import { Component, input, output, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'app-v2-acao-cabecalho',
  template: `
    <button type="button" [attr.aria-label]="texto()" [disabled]="desabilitada()" (click)="acionar.emit()">
      <ng-content /><span class="v2-acao-rotulo">{{ texto() }}</span>
    </button>
  `,
  encapsulation: ViewEncapsulation.None,
  styles: `
    app-v2-acao-cabecalho { display: block; }
    app-v2-acao-cabecalho button > i-tabler[aria-hidden] { display: block; width: 16px; height: 16px; }
    app-v2-acao-cabecalho button {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 38px;
      padding: 6px 10px; border: 1px solid var(--admin-border); border-radius: 6px;
      background: var(--admin-surface); color: var(--admin-link); font-size: .82rem; font-weight: 650; cursor: pointer;
    }
    app-v2-acao-cabecalho button:hover { background: var(--admin-background); }
    app-v2-acao-cabecalho button:disabled { opacity: .6; cursor: default; }
    @media (max-width: 760px) {
      app-v2-acao-cabecalho button { min-width: 44px; min-height: 44px; }
      app-v2-acao-cabecalho .v2-acao-rotulo { display: none; }
    }
  `,
})
export class V2AcaoCabecalho {
  readonly texto = input.required<string>();
  readonly desabilitada = input(false);
  readonly acionar = output<void>();
}
