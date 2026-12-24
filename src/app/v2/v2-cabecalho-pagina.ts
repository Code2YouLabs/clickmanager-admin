import { Component, input } from '@angular/core';

@Component({
  selector: 'app-v2-cabecalho-pagina',
  template: `
    <header>
      <div class="principal">
        <div class="identificacao">
          @if (contexto()) {
            <p [class.ocultar-contexto-compacto]="ocultarContextoCompacto()">{{ contexto() }}</p>
          }
          <div class="caminho"><ng-content select="[cabecalho-caminho]" /></div>
          <h1>{{ titulo() }}</h1>
        </div>
        <div class="ferramentas"><ng-content select="[cabecalho-ferramenta]" /></div>
        <div class="acoes"><ng-content select="[cabecalho-acao]" /></div>
      </div>
      <div class="resumo"><ng-content select="[cabecalho-resumo]" /></div>
    </header>
  `,
  styles: `
    :host { display: block; min-width: 0; container: cabecalho / inline-size; }
    header { border: 1px solid var(--admin-border); border-radius: 9px; background: var(--admin-surface); }
    .principal {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 10px 16px; padding: 14px 16px; border-radius: 8px 8px 0 0; background: var(--admin-background);
    }
    .principal:has(.ferramentas:not(:empty)) {
      display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, auto) auto;
    }
    .principal:has(+ .resumo:empty) { border-radius: 8px; }
    .identificacao { min-width: 0; overflow-wrap: anywhere; }
    p { margin: 0 0 3px; color: var(--admin-text-secondary); font-size: .76rem; }
    .caminho:empty { display: none; }
    .caminho { color: var(--admin-text-secondary); font-size: .76rem; margin-bottom: 3px; }
    h1 { margin: 0; color: var(--admin-text); font-size: clamp(1.5rem, 2.4vw, 1.9rem); font-weight: 750; letter-spacing: -.025em; }
    .acoes { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
    .resumo { border-top: 1px solid var(--admin-border); }
    .ferramentas { min-width: 0; }
    .acoes:empty, .ferramentas:empty, .resumo:empty { display: none; }
    @container cabecalho (max-width: 700px) {
      .principal:has(.ferramentas:not(:empty)) { grid-template-columns: minmax(0, 1fr) auto; }
      .ferramentas { grid-area: 2 / 1 / auto / -1; }
      .acoes { grid-area: 1 / 2; }
    }
    @media (max-width: 900px) { .ocultar-contexto-compacto { display: none; } }
    @media (max-width: 760px) { .principal { padding: 12px; } }
  `,
})
export class V2CabecalhoPagina {
  readonly titulo = input.required<string>();
  readonly contexto = input('');
  readonly ocultarContextoCompacto = input(false);
}
