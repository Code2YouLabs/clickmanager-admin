import { Component, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { erroIntervalo, IntervaloCivil, OpcaoPeriodo, opcoesPeriodo, periodoPredefinido, rotuloIntervalo } from './periodo-civil';

@Component({
  selector: 'app-v2-periodo',
  imports: [FormsModule, MatButtonModule],
  template: `
    <div class="seletor">
      <select aria-label="Período" [ngModel]="escolha()" (ngModelChange)="selecionar($event)">
        @for (opcao of opcoes; track opcao[0]) { <option [value]="opcao[0]">{{ opcao[1] }}</option> }
      </select>
      <output aria-label="Período aplicado">{{ rotuloIntervalo(intervalo()) }}</output>
    </div>
    @if (escolha() === 'personalizado') {
      <form (ngSubmit)="aplicar()" novalidate>
        <label>Data inicial
          <input type="date" name="inicio" [ngModel]="inicio()" (ngModelChange)="inicio.set($event)" [max]="hoje()" />
        </label>
        <label>Data final
          <input type="date" name="fim" [ngModel]="fim()" (ngModelChange)="fim.set($event)" [max]="hoje()" />
        </label>
        <button mat-stroked-button type="submit">Aplicar período</button>
        @if (erro(); as mensagem) { <p role="alert">{{ mensagem }}</p> }
      </form>
    }
  `,
  styles: `
    :host { display: grid; gap: 8px; min-width: 0; }
    .seletor { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; min-width: 0; }
    label { display: grid; gap: 4px; min-width: 0; font-size: .81rem; font-weight: 650; }
    select, input {
      min-width: 0; min-height: 40px; padding: 5px 8px; border: 1px solid var(--admin-input-border);
      border-radius: 6px; background: var(--admin-surface); color: var(--admin-text); font: inherit;
    }
    output { color: var(--admin-text-secondary); font-size: .81rem; font-variant-numeric: tabular-nums; }
    form { display: flex; flex-wrap: wrap; align-items: end; gap: 8px; }
    p { width: 100%; margin: 0; font-size: .82rem; color: var(--admin-danger); }
    @media (max-width: 480px) {
      form label { flex: 1 1 125px; }
      select, input, button { min-height: 44px; }
    }
  `,
})
export class V2Periodo {
  readonly intervalo = input.required<IntervaloCivil>();
  readonly opcao = input.required<OpcaoPeriodo>();
  readonly hoje = input.required<string>();
  readonly limiteDias = input.required<number>();
  readonly alterar = output<{ intervalo: IntervaloCivil; opcao: OpcaoPeriodo }>();

  protected readonly opcoes = Object.entries(opcoesPeriodo);
  protected readonly rotuloIntervalo = rotuloIntervalo;
  protected readonly escolha = linkedSignal(() => this.opcao());
  protected readonly inicio = linkedSignal(() => this.intervalo().inicio);
  protected readonly fim = linkedSignal(() => this.intervalo().fim);
  protected readonly erro = signal<string | null>(null);

  protected selecionar(opcao: OpcaoPeriodo): void {
    this.escolha.set(opcao);
    this.erro.set(null);
    if (opcao === 'personalizado') {
      this.inicio.set(this.intervalo().inicio);
      this.fim.set(this.intervalo().fim);
      return;
    }
    this.alterar.emit({ intervalo: periodoPredefinido(opcao, this.hoje()), opcao });
  }

  protected aplicar(): void {
    const intervalo = { inicio: this.inicio(), fim: this.fim() };
    const erro = erroIntervalo(intervalo, this.limiteDias(), this.hoje());
    this.erro.set(erro);
    if (!erro) this.alterar.emit({ intervalo, opcao: 'personalizado' });
  }
}
