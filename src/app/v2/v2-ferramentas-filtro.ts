import { Component, input, output } from '@angular/core';
import { DesignSystemIconsModule } from '../shared/design-system-icons.module';

@Component({
  selector: 'app-v2-ferramentas-filtro',
  imports: [DesignSystemIconsModule],
  template: `
    <button type="button" (click)="filtrar.emit()" title="Filtros"
      [attr.aria-label]="quantidade() ? 'Filtros, ' + quantidade() + ' aplicados' : 'Filtros'">
      <i-tabler name="adjustments-alt" aria-hidden="true" /><span class="texto">Filtros</span>
      @if (quantidade()) { <span class="contador">{{ quantidade() }}</span> }
    </button>
    @if (mostrarLimpar()) {
      <button type="button" (click)="limpar.emit()" aria-label="Limpar pesquisa e filtros" title="Limpar pesquisa e filtros">
        <i-tabler class="icone-limpar" name="x" aria-hidden="true" /><span class="texto">Limpar</span>
      </button>
    }
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 8px; }
    button {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      min-height: 38px; padding: 6px 10px; border: 1px solid var(--admin-border); border-radius: 6px;
      background: var(--admin-surface); color: var(--admin-link); font-size: .82rem; font-weight: 650; cursor: pointer;
    }
    button:hover { background: var(--admin-background); }
    i-tabler { width: 16px; height: 16px; }
    .contador { border-radius: 4px; background: var(--admin-accent-light); padding: 1px 5px; }
    .icone-limpar { display: none; }
    @media (max-width: 760px) {
      :host { gap: 6px; }
      button { min-width: 40px; min-height: 40px; padding-inline: 7px; gap: 3px; }
      .texto { display: none; }
      .icone-limpar { display: inline-block; }
    }
  `,
})
export class V2FerramentasFiltro {
  readonly quantidade = input(0);
  readonly mostrarLimpar = input(false);
  readonly filtrar = output<void>();
  readonly limpar = output<void>();
}
