import { environment } from '../../../environments/environment';
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { BehaviorSubject, finalize, switchMap } from 'rxjs';
import { carregar } from '../empresas.api';
import { PainelLateralComponent } from '../painel-lateral';
import { V2Estado, V2Secao, mensagemErro } from '../v2-ui';
import { GestaoApi, MotivoSeguranca, OperacaoSeguranca, SegurancaUsuario } from './gestao.api';

const operacoes: Record<OperacaoSeguranca, string> = {
  HABILITAR: 'Habilitar usuário',
  DESABILITAR: 'Desabilitar usuário',
  REVOGAR_SESSOES: 'Revogar todas as sessões',
  SOLICITAR_RECUPERACAO: 'Solicitar recuperação',
};

@Component({
  imports: [DatePipe, FormsModule, MatButtonModule, MatCheckboxModule, PainelLateralComponent, V2Estado, V2Secao],
  templateUrl: './usuario-seguranca-painel.component.html',
  styles: `
    .diagnostico { display: grid; gap: 12px; }
    dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 0; }
    dt { color: var(--admin-text-secondary); }
    dd { margin: 3px 0 0; overflow-wrap: anywhere; }
    .campo-largo { grid-column: 1 / -1; }
  `,
})
export class UsuarioSegurancaPainelComponent {
  protected readonly dados: { empresa: number; id: number; nome?: string } = inject(MAT_DIALOG_DATA);
  private readonly api = inject(GestaoApi);
  protected readonly ref = inject(MatDialogRef<UsuarioSegurancaPainelComponent>);
  private readonly destroy = inject(DestroyRef);
  protected readonly modoIsolado = environment.identidadeErpIsolada;
  private readonly reconsulta = new BehaviorSubject<void>(undefined);
  protected readonly detalhe = toSignal(this.reconsulta.pipe(
    switchMap(() => carregar(this.api.usuario(this.dados.empresa, this.dados.id))),
  ), { initialValue: { estado: 'carregando' } as const });
  protected readonly seguranca = this.modoIsolado ? toSignal(this.reconsulta.pipe(
    switchMap(() => carregar(this.api.segurancaUsuario(this.dados.empresa, this.dados.id))),
  ), { initialValue: { estado: 'carregando' } as const }) : () => ({ estado: 'legado' } as const);

  protected readonly enviando = signal(false);
  protected readonly falha = signal('');
  protected readonly retorno = signal('');
  protected readonly erro = mensagemErro;
  protected readonly rotulos = operacoes;
  protected readonly motivos: [MotivoSeguranca, string][] = [
    ['SOLICITACAO_TITULAR', 'Solicitação do titular'],
    ['INCIDENTE', 'Incidente de segurança'],
    ['REGULARIZACAO', 'Regularização'],
    ['ADMINISTRACAO', 'Administração'],
  ];
  protected operacao: OperacaoSeguranca | '' = '';
  protected motivo: MotivoSeguranca | '' = '';
  protected confirmado = false;

  protected disponiveis(dados: SegurancaUsuario): OperacaoSeguranca[] {
    const acoes: OperacaoSeguranca[] = [];
    if (!dados.habilitado) acoes.push('HABILITAR');
    if (dados.desabilitacaoDisponivel === true && dados.habilitado && !dados.proprietario) acoes.push('DESABILITAR');
    acoes.push('REVOGAR_SESSOES');
    if (dados.recuperacaoDisponivel) acoes.push('SOLICITAR_RECUPERACAO');
    return acoes;
  }

  protected atualizar() { this.reconsulta.next(); }

  protected redefinirConfirmacao() {
    this.confirmado = false;
    this.motivo = '';
  }

  protected salvar(dados: SegurancaUsuario) {
    const { operacao, motivo } = this;
    if (this.enviando() || !operacao || !motivo || !this.confirmado || !this.disponiveis(dados).includes(operacao)) return;
    this.enviando.set(true);
    this.ref.disableClose = true;
    this.falha.set('');
    this.retorno.set('');
    this.api.operarSeguranca(this.dados.empresa, this.dados.id, dados.versao, operacao, motivo).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => {
        this.enviando.set(false);
        this.ref.disableClose = false;
      }),
    ).subscribe({
      next: () => {
        this.retorno.set(operacao === 'SOLICITAR_RECUPERACAO' ? 'Solicitação registrada.' : 'Operação de segurança concluída.');
        this.operacao = '';
        this.redefinirConfirmacao();
        this.atualizar();
      },
      error: e => {
        this.falha.set(e.error?.message || mensagemErro(e.status));
        this.redefinirConfirmacao();

        if (e.status === 409) {
          this.operacao = '';
          this.atualizar();
        }
      },
    });
  }
}
