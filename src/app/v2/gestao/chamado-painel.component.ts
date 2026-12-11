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
import { V2Badge, V2Estado, V2Secao, mensagemErro } from '../v2-ui';
import { Conversa, GestaoApi, categoriaChamado, prioridadeChamado, rotuloGestao, statusChamado } from './gestao.api';

@Component({
  imports: [DatePipe, RouterLink, FormsModule, MatButtonModule, PainelLateralComponent, V2Badge, V2Estado, V2Secao],
  templateUrl: './chamado-painel.component.html',
  styles: `
    .chamado { display: grid; gap: 12px; }
    dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 0; }
    dd { margin: 3px 0 0; overflow-wrap: anywhere; }
    dt, time { color: var(--admin-text-secondary); }
    ul { list-style: none; margin: 0; padding: 0; }
    li + li { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--admin-border); }
    li p { margin: 5px 0 0; overflow-wrap: anywhere; white-space: pre-wrap; }
    .mensagem-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
    form { margin-top: 4px; }
  `,
})
export class ChamadoPainelComponent {
  protected readonly dados: { empresa: number | null; id: number } = inject(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<ChamadoPainelComponent>);
  private readonly api = inject(GestaoApi);
  private readonly destroy = inject(DestroyRef);
  private readonly recarregar = new BehaviorSubject<void>(undefined);
  protected readonly remoto = toSignal(this.recarregar.pipe(switchMap(() => carregar(this.api.chamado(this.dados.empresa, this.dados.id)))),
    { initialValue: { estado: 'carregando' } as const });
  protected readonly historico = toSignal(this.recarregar.pipe(switchMap(() => carregar(this.api.historico(this.dados.empresa, this.dados.id)))),
    { initialValue: { estado: 'carregando' } as const });
  protected readonly enviando = signal(false);
  protected readonly falha = signal('');
  protected readonly retorno = signal('');
  protected readonly status = statusChamado;
  protected readonly categoria = categoriaChamado;
  protected readonly prioridade = prioridadeChamado;
  protected readonly opcoes = Object.entries(statusChamado);
  protected readonly rotulo = rotuloGestao;
  protected readonly mensagemErro = mensagemErro;
  protected operacao: 'publica' | 'interna' | 'situacao' = 'publica';
  protected texto = '';
  protected destino = '';

  protected atualizar() { this.recarregar.next(); }
  protected fechado(chamado: Conversa) { return chamado.status === 'FECHADO'; }

  protected salvar(chamado: Conversa) {
    if (this.enviando()) return;
    const mudaSituacao = this.operacao === 'situacao';
    if (mudaSituacao ? !this.destino || this.destino === chamado.status : this.fechado(chamado) || !this.texto.trim()) return;
    const internamente = this.operacao === 'interna';
    this.enviando.set(true);
    this.ref.disableClose = true;
    this.falha.set('');
    this.retorno.set('');
    const requisicao = mudaSituacao ? this.api.mudarSituacao(this.dados.empresa, this.dados.id, chamado.status, this.destino)
      : this.api.responder(this.dados.empresa, this.dados.id, this.texto.trim(), internamente);
    requisicao.pipe(takeUntilDestroyed(this.destroy), finalize(() => {
      this.enviando.set(false);
      this.ref.disableClose = false;
    })).subscribe({
      next: () => {
        this.texto = '';
        this.destino = '';
        this.retorno.set(mudaSituacao ? 'Situação atualizada.' : internamente ? 'Nota interna registrada.' : 'Resposta publicada.');
        this.atualizar();
      },
      error: e => {
        this.falha.set(e.status === 409 ? 'O chamado mudou. Confira a situação atual antes de confirmar novamente.'
          : e.error?.message || mensagemErro(e.status));
        if (e.status === 409) this.atualizar();
      },
    });
  }
}
