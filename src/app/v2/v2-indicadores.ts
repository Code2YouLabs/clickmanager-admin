import { DecimalPipe } from '@angular/common';
import { Component, input, signal } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { DesignSystemIconsModule } from '../shared/design-system-icons.module';

export interface IndicadorV2 {
  label: string;
  valor: string | number;
  detalhe?: string;
  link?: string;
  parametros?: Params;
}

@Component({
  selector: 'app-v2-indicadores',
  imports: [DecimalPipe, RouterLink, DesignSystemIconsModule],
  template: `
    @if (grupoCompactavel()) {
      <button type="button" [attr.aria-controls]="grupoCompactavel()" [attr.aria-expanded]="expandido()"
        [attr.aria-label]="expandido() ? 'Ver menos indicadores' : 'Ver mais indicadores'"
        (click)="expandido.update(valor => !valor)">
        {{ expandido() ? 'Ver menos' : 'Ver mais' }}
        <i-tabler name="chevron-right" aria-hidden="true" />
      </button>
    }
    <dl [attr.id]="grupoCompactavel() || null" [class.diretorio]="grupoCompactavel()" [class.recolhido]="grupoCompactavel() && !expandido()"
      [style.--colunas-resumo]="itens().length">
      @for (item of itens(); track item.label) {
        <div>
          <dt>{{ item.label }}</dt>
          <dd>
            @if (item.link) {
              <a [routerLink]="item.link" [queryParams]="item.parametros"
                [attr.aria-label]="item.label + ', ' + item.valor">
                <strong>{{ numerico(item.valor) ? (item.valor | number) : item.valor }}</strong>
              </a>
            } @else {
              <strong>{{ numerico(item.valor) ? (item.valor | number) : item.valor }}</strong>
            }
            @if (item.detalhe) { <small>{{ item.detalhe }}</small> }
          </dd>
        </div>
      }
    </dl>
  `,
  styles: `
    :host { display: block; min-width: 0; container-type: inline-size; }
    dl { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: 0; }
    :host(.faixa-ampla) dl { grid-template-columns: repeat(6, minmax(0, 1fr)); }
    dl.diretorio { grid-template-columns: repeat(clamp(1, var(--colunas-resumo), 6), minmax(0, 1fr)); }
    dl > div { min-width: 0; padding: 11px 13px; box-shadow: inset -1px 0 var(--admin-border); }
    dl > div:last-child { box-shadow: none; }
    dt, small { display: block; color: var(--admin-text-secondary); font-size: .77rem; }
    dd { margin: 2px 0 0; overflow-wrap: anywhere; }
    strong { font-size: 1.12rem; line-height: 1.3; font-variant-numeric: tabular-nums; font-weight: 750; }
    small { margin-top: 2px; }
    a { display: inline-flex; align-items: center; min-height: 44px; color: var(--admin-link); }
    a:hover { text-decoration: underline; }
    :host(.destaque) dl {
      border: 1px solid var(--admin-border); border-radius: 8px; background: var(--admin-background);
    }
    :host(.destaque) dl > div { padding-block: 8px; }
    :host(.destaque) strong { font-size: 1.6rem; }
    :host(.destaque) dt { font-size: .84rem; }
    :host(.compacto) dl { grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 0 16px; }
    :host(.compacto) dl > div {
      display: flex; align-items: center; justify-content: space-between; gap: 4px 12px;
      padding: 0 2px; box-shadow: none;
    }
    :host(.compacto) dd { margin: 0; text-align: end; }
    :host(.compacto) strong { font-size: .94rem; }
    button { display: none; }
    @container (max-width: 900px) {
      :host(.faixa-ampla) dl { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      dl.diretorio { grid-template-columns: repeat(min(var(--colunas-resumo), 3), minmax(0, 1fr)); }
      dl.diretorio > div { box-shadow: inset -1px -1px var(--admin-border); }
    }
    @container (max-width: 650px) {
      :host(.faixa-ampla) dl { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      dl { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      dl > div { box-shadow: inset -1px -1px var(--admin-border); }
    }
    @container (max-width: 300px) {
      :host(.destaque) dt { min-height: 2.65em; }
    }
    @media (max-width: 760px) {
      dl.diretorio { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      dl > div, dl > div:last-child { box-shadow: inset -1px -1px var(--admin-border); }
      dl.recolhido { display: none; }
      button { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 44px;
        padding: 6px 12px; border: none; border-radius: 0 0 8px 8px; background: var(--admin-surface);
        color: var(--admin-link); font: inherit; font-size: .8rem; font-weight: 650; cursor: pointer; }
      button:hover { background: var(--admin-background); }
      button:focus-visible { outline-offset: -2px; }
      button[aria-expanded="true"] { border-radius: 0; border-bottom: 1px solid var(--admin-border); }
      i-tabler { display: block; width: 16px; height: 16px; transform: rotate(90deg); }
      button[aria-expanded="true"] i-tabler { transform: rotate(-90deg); }
    }
  `,
})
export class V2Indicadores {
  readonly itens = input.required<readonly IndicadorV2[]>();
  readonly grupoCompactavel = input('');
  protected readonly expandido = signal(false);
  protected numerico(valor: string | number): valor is number { return typeof valor === 'number'; }
}

@Component({
  selector: 'app-v2-progresso',
  template: `
    <div><strong>{{ percentual() }}%</strong><span>{{ concluidos() }} de {{ aplicaveis() }} critérios concluídos</span></div>
    <progress max="100" [value]="percentual()" aria-label="Configuração efetiva"></progress>
  `,
  styles: `
    :host { display: block; margin: 8px 0 12px; }
    div { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 3px 10px; margin-bottom: 5px; }
    strong { color: var(--admin-link); font-variant-numeric: tabular-nums; }
    span { color: var(--admin-text-secondary); font-size: .8rem; }
    progress {
      appearance: none;
      display: block;
      width: 100%;
      height: 8px;
      overflow: hidden;
      border: 0;
      border-radius: 4px;
      background: var(--admin-border);
    }
    progress::-webkit-progress-bar { background: var(--admin-border); }
    progress::-webkit-progress-value { border-radius: 4px; background: var(--admin-primary); }
    progress::-moz-progress-bar { border-radius: 4px; background: var(--admin-primary); }
  `,
})
export class V2Progresso {
  readonly percentual = input.required<number>();
  readonly concluidos = input.required<number>();
  readonly aplicaveis = input.required<number>();
}
