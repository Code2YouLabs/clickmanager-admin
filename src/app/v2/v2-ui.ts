import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DesignSystemIconsModule } from '../shared/design-system-icons.module';

@Component({
  selector: 'app-v2-estado',
  imports: [DesignSystemIconsModule],
  template: `
    <div [attr.role]="erro() ? 'alert' : 'status'">
      <i-tabler [name]="erro() ? 'alert-circle' : 'info-circle'" aria-hidden="true" />
      <div><strong>{{ titulo() }}</strong>@if (descricao()) { <p>{{ descricao() }}</p> }</div>
      @if (repetir()) { <button type="button" (click)="tentativa.emit()">Tentar novamente</button> }
    </div>
  `,
  styles: `
    :host { display: block; }
    div { min-width: 0; }
    :host > div { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; padding: 20px; }
    i-tabler { width: 18px; height: 18px; color: var(--admin-primary); }
    [role="alert"] i-tabler { color: var(--admin-danger); }
    strong { font-size: .9rem; }
    p { margin: 3px 0 0; color: var(--admin-text-secondary); font-size: .82rem; }
    button { padding: 6px 10px; border: 1px solid var(--admin-border); border-radius: 6px; background: var(--admin-surface); color: var(--admin-link); }
  `,
})
export class V2Estado {
  readonly titulo = input.required<string>();
  readonly descricao = input('');
  readonly erro = input(false);
  readonly repetir = input(false);
  readonly tentativa = output<void>();
}

export function mensagemErro(status?: number): string {
  switch (status) {
    case 400: return 'A solicitação contém parâmetros inválidos.';
    case 401: return 'Sua sessão não está disponível. Entre novamente.';
    case 403: return 'Sua conta não tem acesso a este recurso.';
    case 404: return 'A empresa não foi encontrada.';
    case 0: return 'Verifique sua conexão e tente novamente.';
    default: return 'Não foi possível consultar os dados agora.';
  }
}

@Component({
  selector: 'app-v2-busca',
  imports: [FormsModule, DesignSystemIconsModule],
  template: `
    <form (ngSubmit)="enviar.emit(campo.value)">
      <label>
        <i-tabler name="search" aria-hidden="true" />
        <input #campo type="search" [attr.aria-label]="rotulo()" [attr.maxlength]="limite()"
          [value]="valor()" [placeholder]="placeholder()">
      </label>
      <button type="submit" aria-label="Buscar" title="Buscar">
        <span>Buscar</span><i-tabler name="search" aria-hidden="true" />
      </button>
    </form>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    form { display: flex; gap: 8px; }
    label { flex: 1; min-width: 0; position: relative; }
    i-tabler { position: absolute; inset: 11px auto auto 10px; width: 17px; height: 17px; color: var(--admin-text-secondary); pointer-events: none; }
    input, button { min-height: 39px; border: 1px solid var(--admin-input-border); border-radius: 7px; background: var(--admin-surface); font: inherit; }
    input { width: 100%; padding: 7px 10px 7px 34px; color: var(--admin-text); }
    button { padding: 7px 14px; color: var(--admin-link); cursor: pointer; font-weight: 600; }
    button:hover { background: var(--admin-background); }
    button i-tabler { display: none; }
    @media (max-width: 760px) {
      :host(.busca-diretorio) button { width: 42px; padding: 0; display: grid; place-items: center; }
      :host(.busca-diretorio) button span { display: none; }
      :host(.busca-diretorio) button i-tabler { display: block; position: static; color: inherit; }
      :host(.busca-diretorio) label i-tabler { display: none; }
      :host(.busca-diretorio) input { padding-inline-start: 10px; }
      :host(.busca-diretorio) input::placeholder { text-overflow: ellipsis; }
    }
  `,
})
export class V2Busca {
  readonly valor = input('');
  readonly placeholder = input('Nome, CNPJ, contato, cidade ou plano');
  readonly rotulo = input('Buscar empresa');
  readonly limite = input<number | null>(null);
  readonly enviar = output<string>();
}

@Component({
  selector: 'app-v2-secao',
  template: `<section><h2>{{ titulo() }}</h2><div class="corpo"><ng-content /></div></section>`,
  styles: `
    :host { display: block; min-width: 0; }
    section { border: 1px solid var(--admin-border); border-radius: 9px; background: var(--admin-surface); overflow-wrap: anywhere; }
    h2 { margin: 0; padding: 12px 14px; border-bottom: 1px solid var(--admin-border); font-size: .9rem; font-weight: 700; }
    .corpo { padding: 13px 14px; }
  `,
})
export class V2Secao {
  readonly titulo = input.required<string>();
}

@Component({
  selector: 'app-v2-badge',
  template: `<span [class]="tom()">{{ texto() }}</span>`,
  styles: `
    span { display: inline-block; max-width: 100%; padding: 2px 7px; border-radius: 5px; background: var(--admin-background); color: var(--admin-text-secondary); font-size: .73rem; font-weight: 600; overflow-wrap: anywhere; }
    .positivo { background: #ecfdf3; color: #166534; }
    .atencao { background: #fff7e6; color: #854d0e; }
  `,
})
export class V2Badge {
  readonly texto = input.required<string>();
  readonly tom = input<'neutro' | 'positivo' | 'atencao'>('neutro');
}
