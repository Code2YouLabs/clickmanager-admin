import { afterNextRender, Component, DestroyRef, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { BehaviorSubject, finalize, of, switchMap } from 'rxjs';
import { ToastrService } from '../../services/toastr.service';
import { carregar } from '../empresas.api';
import { V2Estado } from '../v2-ui';
import { PainelLateralComponent } from '../painel-lateral';
import { ComercialApi } from './comercial.api';
import { dataCivil, mensagemComercial, mensagemConcessao } from './comercial-formatos';

export interface DadosConcessaoPainel { empresa: number; nome: string; detalhe?: number }

@Component({
  imports: [FormsModule, MatButtonModule, PainelLateralComponent, V2Estado],
  styles: `
    dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 0; }
    dl .inteiro { grid-column: 1 / -1; }
    dt { color: var(--admin-text-secondary); font-size: .8125rem; }
    dd { margin: 3px 0 0; font-weight: 600; }
    .duracao { display: grid; gap: 8px; }
    .atalhos { display: flex; flex-wrap: wrap; gap: 6px; }
    .atalhos button { min-width: 0; min-height: 36px; padding-inline: 12px; font-size: .8125rem; }
    .atalhos button[aria-pressed='true'] {
      border-color: var(--admin-primary);
      background: var(--admin-accent-light);
      color: var(--admin-shell);
    }
  `,
  template: `
    <app-v2-painel-lateral [titulo]="revogando() ? 'Revogar concessão' : data.detalhe ? 'Detalhe da concessão' : 'Nova concessão'"
      [contexto]="data.nome" [fechamentoBloqueado]="ocupado()">
      @let registro = detalhe();
      @if (data.detalhe && !revogando()) {
        @if (registro?.estado === 'pronto') {
          @let d = registro.dados;
          <dl>
            <div><dt>Registro</dt><dd>#{{ d.id }}</dd></div>
            <div><dt>Administrador</dt><dd>#{{ d.administradorId }}</dd></div>
            <div><dt>Início</dt><dd>{{ formatarData(d.inicio) }}</dd></div>
            <div><dt>Fim exclusivo</dt><dd>{{ formatarData(d.fimExclusivo) }}</dd></div>
            <div class="inteiro"><dt>Criada em</dt><dd>{{ formatarData(d.criadaEm) }}</dd></div>
            <div class="inteiro"><dt>Motivo</dt><dd>{{ d.motivo }}</dd></div>
            <div class="inteiro"><dt>Observação</dt><dd>{{ d.observacao || 'Não informada' }}</dd></div>
            @if (d.revogadaEm) {
              <div><dt>Revogada em</dt><dd>{{ formatarData(d.revogadaEm) }}</dd></div>
              <div><dt>Revogada pelo administrador</dt><dd>#{{ d.revogadaPor }}</dd></div>
              <div class="inteiro"><dt>Motivo da revogação</dt><dd>{{ d.motivoRevogacao }}</dd></div>
            }
          </dl>
        } @else if (registro?.estado === 'erro') {
          <app-v2-estado titulo="Concessão indisponível" [descricao]="erro(registro.status)" [erro]="true"
            [repetir]="registro.status !== 401 && registro.status !== 403" (tentativa)="reconsulta.next()" />
        } @else {
          <app-v2-estado titulo="Carregando concessão…" />
        }
      } @else if (!confirmando()) {
        <form id="concessao" class="v2-painel-formulario" (ngSubmit)="enviarFormulario()">
          @if (!revogando()) {
            <div class="duracao">
              <label class="v2-painel-campo">Quantidade de dias
                <input type="number" name="dias" [disabled]="ocupado()" required min="1" max="365" step="1" [(ngModel)]="quantidade">
              </label>
              <div class="atalhos" role="group" aria-label="Durações sugeridas">
                @for (dias of [7, 15, 30]; track dias) {
                  <button mat-stroked-button type="button" [attr.aria-pressed]="quantidade === dias"
                    [disabled]="ocupado()" (click)="quantidade = dias">{{ dias }} dias</button>
                }
              </div>
            </div>
          }
          <label class="v2-painel-campo">Motivo
            <textarea #campoMotivo name="motivo" [disabled]="ocupado()" maxlength="500" rows="2" required [(ngModel)]="motivo"></textarea>
          </label>
          @if (!revogando()) {
            <label class="v2-painel-campo">Observação opcional
              <textarea name="observacao" [disabled]="ocupado()" maxlength="1000" rows="2" [(ngModel)]="observacao"></textarea>
            </label>
          }
        </form>
      } @else {
        <h3 #revisao tabindex="-1">Revise a solicitação</h3>
        <p>Revogar a concessão #{{ data.detalhe }} preserva as demais origens de acesso.</p>
        <p>{{ motivo }}</p>
      }
      @if (falha(); as mensagem) { <p role="alert">{{ mensagem }}</p> }
      <ng-container painel-rodape>
        @if (data.detalhe && !revogando()) {
          <button mat-button type="button" (click)="ref.close()">Fechar</button>
          @if (registro?.estado === 'pronto' && !registro.dados.revogadaEm) {
            <button #acaoRevogar mat-stroked-button type="button" (click)="iniciarRevogacao()">Revogar concessão</button>
          }
        } @else if (confirmando()) {
          <button mat-button type="button" (click)="voltar()" [disabled]="ocupado()">Voltar</button>
          <button mat-flat-button class="admin-destructive" type="button" (click)="enviar()" [disabled]="ocupado()">
            {{ ocupado() ? 'Revogando…' : falha() ? 'Tentar novamente' : 'Confirmar revogação' }}
          </button>
        } @else {
          <button mat-button type="button" (click)="cancelarFormulario()" [disabled]="ocupado()">Cancelar</button>
          <button mat-flat-button type="submit" form="concessao" [disabled]="ocupado() || !formularioValido()">
            {{ revogando() ? 'Revisar' : ocupado() ? 'Salvando…' : 'Salvar' }}
          </button>
        }
      </ng-container>
    </app-v2-painel-lateral>
  `,
})
export class ConcessaoPainelComponent {
  protected readonly ref = inject(MatDialogRef<ConcessaoPainelComponent, number>);
  protected readonly data: DadosConcessaoPainel = inject(MAT_DIALOG_DATA);
  private readonly api = inject(ComercialApi);
  private readonly toast = inject(ToastrService);
  private readonly destroy = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly revisao = viewChild<ElementRef<HTMLElement>>('revisao');
  private readonly campoMotivo = viewChild<ElementRef<HTMLTextAreaElement>>('campoMotivo');
  private intencao: { conteudo: string; chave: string } | undefined;
  private readonly acaoRevogar = viewChild<ElementRef<HTMLButtonElement>>('acaoRevogar');
  protected readonly reconsulta = new BehaviorSubject<void>(undefined);
  protected readonly detalhe = toSignal(this.reconsulta.pipe(switchMap(() => this.data.detalhe
    ? carregar(this.api.concessao(this.data.empresa, this.data.detalhe)) : of(null))), { initialValue: null });
  protected readonly formatarData = dataCivil;
  protected readonly erro = mensagemComercial;
  protected readonly revogando = signal(false);
  protected readonly confirmando = signal(false);
  protected readonly ocupado = signal(false);
  protected readonly falha = signal<string | null>(null);
  protected quantidade = 7;
  protected motivo = '';
  protected observacao = '';

  protected formularioValido(): boolean {
    return !!this.motivo.trim() && (this.revogando() ||
      (Number.isInteger(this.quantidade) && this.quantidade >= 1 && this.quantidade <= 365));
  }

  protected iniciarRevogacao() {
    const registro = this.detalhe();
    if (registro?.estado !== 'pronto' || registro.dados.revogadaEm) return;
    this.revogando.set(true);
    afterNextRender(() => this.campoMotivo()?.nativeElement.focus(), { injector: this.injector });
  }

  protected cancelarFormulario() {
    if (!this.revogando()) {
      this.ref.close();
      return;
    }
    this.revogando.set(false);
    this.motivo = '';
    this.falha.set(null);
    afterNextRender(() => this.acaoRevogar()?.nativeElement.focus(), { injector: this.injector });
  }

  protected enviarFormulario() {
    if (this.ocupado() || !this.formularioValido()) return;
    if (!this.revogando()) {
      this.enviar();
      return;
    }
    this.falha.set(null);
    this.confirmando.set(true);
    afterNextRender(() => this.revisao()?.nativeElement.focus(), { injector: this.injector });
  }

  protected voltar() {
    this.confirmando.set(false);
    this.falha.set(null);
    afterNextRender(() => this.campoMotivo()?.nativeElement.focus(), { injector: this.injector });
  }

  protected enviar() {
    const idRevogar = this.revogando() ? this.data.detalhe : undefined;
    if (this.ocupado() || (this.data.detalhe && (!idRevogar || !this.confirmando())) || !this.formularioValido()) return;
    const dados = { dias: this.quantidade, motivo: this.motivo.trim(), observacao: this.observacao.trim() || null };
    const conteudo = JSON.stringify(dados);
    if (this.intencao?.conteudo !== conteudo) this.intencao = { conteudo, chave: crypto.randomUUID() };
    this.ocupado.set(true);
    this.ref.disableClose = true;
    this.falha.set(null);
    const operacao = idRevogar ? this.api.revogar(this.data.empresa, idRevogar, dados.motivo) :
      this.api.conceder(this.data.empresa, { ...dados, chave: this.intencao.chave });
    operacao.pipe(takeUntilDestroyed(this.destroy), finalize(() => {
      this.ocupado.set(false);
      this.ref.disableClose = false;
    })).subscribe({
      next: concessao => {
        this.toast.success(idRevogar ? 'Concessão revogada.' : 'Concessão registrada.');
        this.ref.close(concessao.id);
      },
      error: erro => this.falha.set(mensagemConcessao(erro)),
    });
  }
}
