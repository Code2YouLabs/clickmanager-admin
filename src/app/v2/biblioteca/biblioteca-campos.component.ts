import { Component, forwardRef, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Campo, Objeto, Valor } from './biblioteca-template';

@Component({
  selector: 'app-biblioteca-campos',
  imports: [forwardRef(() => BibliotecaCamposComponent), FormsModule, MatButtonModule],
  styleUrl: './biblioteca.scss',
  template: `
    <div class="biblioteca-campos">
      @for (campo of campos(); track campo.chave) {
        @let valor = dados()[campo.chave];
        @if (visivel(campo, valor)) {
          @switch (campo.tipo) {
            @case ('objeto') {
              <fieldset>
                <legend>{{ campo.rotulo }}</legend>
                @if (comoObjeto(valor); as registro) {
                  <app-biblioteca-campos [campos]="campo.campos!()" [dados]="registro" [leitura]="leitura()" />
                  @if (!leitura() && !campo.obrigatorio) {
                    <button mat-button type="button" (click)="dados()[campo.chave] = null">Remover {{ campo.rotulo.toLowerCase() }}</button>
                  }
                } @else if (!leitura()) {
                  <button mat-stroked-button type="button" (click)="dados()[campo.chave] = {}">Informar {{ campo.rotulo.toLowerCase() }}</button>
                } @else { <p>Não informado.</p> }
              </fieldset>
            }
            @case ('lista') {
              <fieldset>
                <legend>{{ campo.rotulo }}</legend>
                @if (campo.ajuda && !leitura()) { <p class="texto-v2">{{ campo.ajuda }}</p> }
                @for (registro of comoLista(valor); track registro; let indice = $index) {
                  <fieldset class="biblioteca-registro">
                    <legend>{{ nomeRegistro(registro, indice) }}</legend>
                    <app-biblioteca-campos [campos]="campo.campos!()" [dados]="registro" [leitura]="leitura()" />
                    @if (!leitura()) {
                      <button mat-button type="button" (click)="remover(campo, indice)" [attr.aria-label]="'Remover ' + nomeRegistro(registro, indice)">Remover</button>
                    }
                  </fieldset>
                } @empty {
                  @if (leitura()) { <p>Nenhum registro.</p> }
                }
                @if (!leitura()) {
                  <button mat-stroked-button type="button" (click)="adicionar(campo)" [attr.aria-label]="'Adicionar em ' + campo.rotulo">Adicionar</button>
                }
              </fieldset>
            }
            @default {
              @if (leitura()) {
                <div class="biblioteca-valor"><span>{{ campo.rotulo }}</span><strong>{{ formatar(campo, valor) }}</strong></div>
              } @else {
                <label class="v2-painel-campo">{{ campo.rotulo }}
                  @if (campo.tipo === 'opcoes') {
                    <select [ngModel]="valor == null ? '' : '' + valor" [ngModelOptions]="avulso"
                      (ngModelChange)="selecionar(campo, $event)">
                      <option value="">Selecione</option>
                      @if (valor != null && !campo.opcoes?.['' + valor]) { <option [value]="valor">{{ valor }}</option> }
                      @for (opcao of entradas(campo.opcoes ?? {}); track opcao[0]) {
                        <option [value]="opcao[0]">{{ opcao[1] }}</option>
                      }
                    </select>
                  } @else {
                    <input [type]="campo.tipo === 'inteiro' ? 'number' : 'text'" [attr.step]="campo.tipo === 'inteiro' ? 1 : null"
                      [attr.inputmode]="campo.tipo === 'decimal' ? 'decimal' : null" [required]="!!campo.obrigatorio"
                      [ngModel]="valor ?? ''" [ngModelOptions]="avulso" (ngModelChange)="digitar(campo, $event)">
                  }
                </label>
              }
            }
          }
        }
      }
    </div>
  `,
})
export class BibliotecaCamposComponent {
  readonly campos = input.required<Campo[]>();
  readonly dados = input.required<Objeto>();
  readonly leitura = input(false);
  protected readonly avulso = { standalone: true };
  protected readonly entradas = Object.entries;

  protected visivel(campo: Campo, valor: Valor | undefined) {
    if (this.leitura()) return valor !== null && valor !== undefined && (!Array.isArray(valor) || valor.length > 0);
    return !campo.somente || (this.dados()['tipo'] ?? this.dados()['tipoDado']) === campo.somente
      || (valor !== null && valor !== undefined && (!Array.isArray(valor) || valor.length > 0));
  }

  protected comoObjeto(valor: Valor | undefined): Objeto | null {
    return valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : null;
  }

  protected comoLista(valor: Valor | undefined): Objeto[] {
    return Array.isArray(valor) ? valor : [];
  }

  protected nomeRegistro(registro: Objeto, indice: number): string {
    return String(registro['nome'] || registro['codigo'] || 'Item ' + (indice + 1));
  }

  protected formatar(campo: Campo, valor: Valor | undefined) {
    if (valor == null) return 'Não informado';
    const texto = String(valor);
    if (campo.tipo === 'decimal') return texto.replace('.', ',');
    return campo.opcoes?.[texto] ?? texto;
  }

  protected digitar(campo: Campo, valor: string | number | null) {
    this.dados()[campo.chave] = valor === '' || valor === null ? null
      : campo.tipo === 'decimal' ? String(valor).trim().replace(',', '.') : valor;
  }

  protected selecionar(campo: Campo, valor: string) {
    this.dados()[campo.chave] = valor === '' ? null : valor === 'true' ? true : valor === 'false' ? false : valor;
  }

  protected adicionar(campo: Campo) {
    this.dados()[campo.chave] = [...this.comoLista(this.dados()[campo.chave]), {}];
  }

  protected remover(campo: Campo, indice: number) {
    this.dados()[campo.chave] = this.comoLista(this.dados()[campo.chave]).filter((_, i) => i !== indice);
  }
}
