import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, finalize, switchMap } from 'rxjs';
import { carregar } from '../empresas.api';
import { PainelLateralComponent } from '../painel-lateral';
import { V2Estado, V2Secao } from '../v2-ui';
import { BibliotecaCamposComponent } from './biblioteca-campos.component';
import { categoriaCompleta, dependencias, identificacaoProduto, identificacaoServico, Objeto,
  precosProduto, precosServico, raiz, tecnica, TipoModelo } from './biblioteca-template';
import { BibliotecaApi, DetalheModelo, Operacao, operacoes, tiposModelo } from './biblioteca.api';

export interface SelecaoModelo { tipo: TipoModelo; ref: number; nome: string }
export interface EntradaDetalheModelo extends SelecaoModelo { marcarAlteracao: () => void }

@Component({
  imports: [DatePipe, FormsModule, RouterLink, MatButtonModule, PainelLateralComponent, V2Secao, V2Estado, BibliotecaCamposComponent],
  styleUrl: './biblioteca.scss',
  template: `
    <app-v2-painel-lateral titulo="Detalhe do modelo" [contexto]="linha.nome" [fechamentoBloqueado]="salvando()">
      @let resultado = estado();
      @let dado = atual() ?? (resultado.estado === 'pronto' ? resultado.dados : null);
      @if (dado) {
        <app-v2-secao titulo="Identificação e disponibilidade">
          <dl class="biblioteca-dados">
            <div><dt>Nome</dt><dd>{{ dado.item.nome }}</dd></div>
            <div class="biblioteca-linha"><dt>Código</dt><dd>{{ dado.item.codigo }}</dd></div>
            <div><dt>Tipo</dt><dd>{{ tipos[dado.item.tipo] }}</dd></div>
            <div><dt>Segmento</dt><dd>Gráfica</dd></div>
            <div class="biblioteca-linha"><dt>Categoria</dt><dd>{{ caminho(dado) }}</dd></div>
            <div><dt>Atividade</dt><dd>{{ dado.item.ativo ? 'Ativo' : 'Inativo' }}</dd></div>
            <div><dt>Publicação</dt><dd>{{ dado.item.publicado ? 'Publicado' : 'Despublicado' }}</dd></div>
            <div><dt>Disponibilidade no ERP</dt><dd>{{ dado.item.ativo && dado.item.publicado ? 'Disponível' : 'Indisponível' }}</dd></div>
            @if (dado.descricao) { <div class="biblioteca-linha"><dt>Descrição</dt><dd>{{ dado.descricao }}</dd></div> }
          </dl>
        </app-v2-secao>
        @if (dado.configuracao) {
          <app-v2-secao titulo="Configuração técnica">
            <app-biblioteca-campos [dados]="dados(dado)" [campos]="dado.item.tipo === 'PRODUTO' ? identificacaoProduto : identificacaoServico" [leitura]="true" />
            @if (dado.item.tipo === 'PRODUTO') {
              <app-biblioteca-campos [dados]="grafica(dado)" [campos]="tecnica" [leitura]="true" />
              <app-biblioteca-campos [dados]="grafica(dado)" [campos]="dependencias" [leitura]="true" />
            }
          </app-v2-secao>
          <app-v2-secao titulo="Precificação">
            @let precos = dado.item.tipo === 'PRODUTO' ? grafica(dado) : dados(dado);
            @if (temPrecos(precos)) {
              <app-biblioteca-campos [dados]="precos" [campos]="dado.item.tipo === 'PRODUTO' ? precosProduto : precosServico" [leitura]="true" />
            } @else { <p class="texto-v2">Nenhuma política registrada.</p> }
          </app-v2-secao>
        } @else {
          <app-v2-estado titulo="Configuração indisponível para edição" [descricao]="dado.motivoEdicaoIndisponivel ?? ''" />
        }
        <app-v2-secao titulo="Registro">
          <dl class="biblioteca-dados">
            <div><dt>Formato do template</dt><dd>{{ dado.versao }}</dd></div>
            <div><dt>Revisão</dt><dd>{{ dado.revisao }}</dd></div>
            <div><dt>Criado em</dt><dd>{{ dado.criadoEm | date:'dd/MM/yyyy HH:mm' }}</dd></div>
            <div><dt>Alterado em</dt><dd>{{ dado.item.atualizadoEm | date:'dd/MM/yyyy HH:mm' }}</dd></div>
          </dl>
        </app-v2-secao>
        <app-v2-secao titulo="Alterar disponibilidade">
          <form id="biblioteca-disponibilidade" class="v2-painel-formulario" (ngSubmit)="aplicar(dado)">
            <label class="v2-painel-campo">Ação
              <select name="operacao" [(ngModel)]="escolha" [disabled]="salvando() || conflito()">
                <option value="">Selecione uma ação</option>
                @for (acao of elegiveis(dado); track acao) { <option [value]="acao">{{ operacoes[acao] }}</option> }
              </select>
            </label>
            @if (escolha) {
              <p class="texto-v2">Esta alteração afeta novas seleções e pode afetar importações pendentes. As cópias já importadas permanecem independentes.</p>
            }
            @if (erro()) { <p role="alert">{{ erro() }}</p> }
            @if (feedback()) { <p role="status">{{ feedback() }}</p> }
            @if (conflito()) { <button mat-stroked-button type="button" (click)="recarregar()">Recarregar modelo</button> }
          </form>
        </app-v2-secao>
      } @else if (resultado.estado === 'erro') {
        <app-v2-estado titulo="Modelo indisponível" [erro]="true" [repetir]="true" (tentativa)="recarregar()" />
      } @else { <app-v2-estado titulo="Carregando modelo…" /> }
      <ng-container painel-rodape>
        <button mat-button type="button" [disabled]="salvando()" (click)="ref.close()">Fechar</button>
        @if (dado?.editavel && !escolha && !conflito()) {
          <a mat-flat-button [routerLink]="['/v2/biblioteca', linha.tipo, linha.ref, 'editar']"
            queryParamsHandling="preserve" (click)="ref.close()">Editar</a>
        }
        @if (escolha) {
          <button mat-flat-button type="submit" form="biblioteca-disponibilidade" [disabled]="salvando() || conflito()">
            {{ salvando() ? 'Salvando…' : operacoes[escolha] + ' modelo' }}
          </button>
        }
      </ng-container>
    </app-v2-painel-lateral>
  `,
})
export class BibliotecaDetalheComponent {
  protected readonly linha = inject<EntradaDetalheModelo>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<BibliotecaDetalheComponent>);
  private readonly api = inject(BibliotecaApi);
  private readonly destroy = inject(DestroyRef);
  private readonly consulta = new BehaviorSubject<void>(undefined);
  protected readonly estado = toSignal(this.consulta.pipe(
    switchMap(() => carregar(this.api.detalhe(this.linha.tipo, this.linha.ref))),
  ), { initialValue: { estado: 'carregando' } as const });
  protected readonly atual = signal<DetalheModelo | null>(null);
  protected readonly erro = signal('');
  protected readonly feedback = signal('');
  protected readonly conflito = signal(false);
  protected readonly salvando = signal(false);
  protected readonly operacoes = operacoes;
  protected readonly tipos = tiposModelo;
  protected readonly identificacaoProduto = identificacaoProduto;
  protected readonly identificacaoServico = identificacaoServico;
  protected readonly tecnica = tecnica;
  protected readonly dependencias = dependencias;
  protected readonly precosProduto = precosProduto;
  protected readonly precosServico = precosServico;
  protected escolha: Operacao | '' = '';
  protected dados(dado: DetalheModelo) { return dado.configuracao?.[raiz(dado.item.tipo)] as Objeto ?? {}; }
  protected grafica(dado: DetalheModelo) { return dado.configuracao?.['grafica'] as Objeto ?? {}; }
  protected caminho(dado: DetalheModelo) {
    return dado.configuracao ? categoriaCompleta(this.dados(dado)['categoria'] as Objeto) : dado.item.categoria ?? 'Não informada';
  }
  protected temPrecos(dados: Objeto) { return Array.isArray(dados['politicasPreco']) && dados['politicasPreco'].length > 0; }
  protected elegiveis(dado: DetalheModelo): Operacao[] {
    const { ativo, publicado } = dado.item;
    const acoes: Operacao[] = [ativo ? 'DESATIVAR' : 'ATIVAR'];
    if (publicado) acoes.unshift('DESPUBLICAR');
    else if (ativo && dado.editavel) acoes.unshift('PUBLICAR');
    return acoes;
  }

  protected recarregar() {
    this.atual.set(null);
    this.erro.set('');
    this.conflito.set(false);
    this.escolha = '';
    this.consulta.next();
  }

  protected aplicar(dado: DetalheModelo) {
    if (!this.escolha || this.salvando() || !this.elegiveis(dado).includes(this.escolha)) return;
    this.ref.disableClose = true;
    this.salvando.set(true);
    this.erro.set('');
    this.feedback.set('');
    this.api.disponibilidade(dado, this.escolha).pipe(takeUntilDestroyed(this.destroy),
      finalize(() => { this.salvando.set(false); this.ref.disableClose = false; }),
    ).subscribe({
      next: resposta => {
        this.atual.set(resposta);
        this.linha.marcarAlteracao();
        this.escolha = '';
        this.feedback.set('Disponibilidade atualizada.');
      },
      error: erro => {
        this.conflito.set(erro.status === 409);
        this.erro.set(erro.error?.message ?? erro.userMessage ?? 'Não foi possível alterar a disponibilidade.');
      },
    });
  }
}
