import { environment } from '../../../environments/environment';
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { BehaviorSubject, finalize, Observable, switchMap } from 'rxjs';
import { carregar } from '../empresas.api';
import { PainelLateralComponent } from '../painel-lateral';
import { V2Estado, V2Secao, mensagemErro } from '../v2-ui';
import {
  AcaoRegularizacao, CanalRegularizacao, ComandoRegularizacao, EstadoRegularizacao,
  EstadoEnvioRecuperacao, GestaoApi, ImpedimentoRecuperacao, MotivoRegularizacao, MotivoSeguranca,
  OperacaoSeguranca, RegularizacaoUsuario, SegurancaUsuario,
} from './gestao.api';

type OperacaoPainel = OperacaoSeguranca | 'REGULARIZACAO_ASSISTIDA';

const operacoes: Record<OperacaoPainel, string> = {
  HABILITAR: 'Habilitar usuário',
  DESABILITAR: 'Desabilitar usuário',
  REVOGAR_SESSOES: 'Revogar todas as sessões',
  SOLICITAR_RECUPERACAO: 'Solicitar recuperação',
  REGULARIZACAO_ASSISTIDA: 'Regularização assistida',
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

  protected readonly regularizacao = this.modoIsolado ? toSignal(this.reconsulta.pipe(
    switchMap(() => carregar(this.api.regularizacaoUsuario(this.dados.empresa, this.dados.id))),
  ), { initialValue: { estado: 'carregando' } as const }) : () => ({ estado: 'legado' } as const);

  protected readonly motivosRecuperacao: Record<ImpedimentoRecuperacao, string> = {
    IDENTIDADE_INATIVA: 'Usuário inativo',
    SEM_VINCULO_EMPRESARIAL: 'Usuário sem vínculo com a empresa',
    EMPRESA_INATIVA: 'Empresa inativa',
    SEM_CREDENCIAL_LOCAL: 'Usuário sem senha comprovada',
    EMAIL_AUSENTE: 'E-mail de autenticação ausente',
    EMAIL_NAO_VERIFICADO: 'E-mail de autenticação sem verificação',
    EMAIL_NAO_EXCLUSIVO: 'E-mail de autenticação compartilhado',
    CANAL_EMAIL_INDISPONIVEL: 'Canal de e-mail indisponível',
    RECUPERACAO_EM_ANDAMENTO: 'Já existe um link vigente',
    INTERVALO_RECUPERACAO: 'Aguarde o intervalo entre solicitações',
  };
  protected readonly estadosEnvio: Record<EstadoEnvioRecuperacao, string> = {
    PENDENTE: 'Aguardando envio',
    PROCESSANDO: 'Envio em andamento',
    FALHA_TEMPORARIA: 'Falha temporária. Aguardando nova tentativa.',
    FALHA_DEFINITIVA: 'Envio encerrado por falha',
    INCERTA: 'O servidor de e-mail pode ter aceitado a mensagem',
    ACEITA_SMTP: 'Aceita pelo servidor de e-mail',
    EXPIRADA: 'Prazo do link encerrado antes do envio',
    INVALIDADA: 'O link deixou de estar vigente antes do envio',
  };

  protected readonly estadosRegularizacao: Record<EstadoRegularizacao, string> = {
    DISPONIVEL: 'Aguardando registro', REGISTRADO: 'Aguardando aprovação', APROVADO: 'Aguardando emissão da prova',
    PROVA_EMITIDA: 'Aguardando conclusão pelo titular', CONCLUIDO: 'Concluída',
    EXPIRADO: 'Caso anterior expirado ou substituído', BLOQUEADO: 'Indisponível', NAO_NECESSARIA: 'Não necessária',
  };
  protected readonly acoesRegularizacao: Record<AcaoRegularizacao, string> = {
    REGISTRAR: 'Registrar caso', APROVAR: 'Aprovar caso', EMITIR: 'Solicitar envio da prova',
  };
  protected readonly canaisRegularizacao: Record<CanalRegularizacao, string> = {
    EMAIL_CADASTRADO: 'E-mail cadastrado', USERNAME_CADASTRADO: 'Endereço do login cadastrado',
  };
  protected readonly motivosRegularizacao: [MotivoRegularizacao, string][] = [
    ['GOOGLE_LEGADO', 'Google legado'], ['COLISAO', 'Colisão de autenticação'],
    ['SEM_METODO', 'Método sem comprovação'], ['SEM_CANAL_VERIFICADO', 'Canal sem verificação'],
  ];
  protected motivoRegularizacao: MotivoRegularizacao | '' = '';
  protected canal: CanalRegularizacao | '' = '';
  protected titularidade = '';
  protected vinculo = '';
  protected evidenciaIndependente = '';
  protected aprovacao = '';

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
  protected operacao: OperacaoPainel | '' = '';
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
    this.motivoRegularizacao = '';
    this.canal = '';
    this.titularidade = '';
    this.vinculo = '';
    this.evidenciaIndependente = '';
    this.aprovacao = '';
  }

  protected podeRegularizar(dados?: RegularizacaoUsuario): boolean {
    if (!dados?.acaoDisponivel || !this.confirmado || this.enviando()) return false;
    const referencia = /^[A-Z][A-Z0-9]{1,15}-[0-9]{1,20}$/;
    if (dados.acaoDisponivel === 'APROVAR') return referencia.test(this.aprovacao);
    if (dados.acaoDisponivel === 'EMITIR') return true;
    const evidencias = [this.titularidade, this.vinculo, this.evidenciaIndependente];
    return !!this.motivoRegularizacao && !!this.canal && dados.canais.includes(this.canal)
      && evidencias.every(valor => referencia.test(valor)) && new Set(evidencias).size === evidencias.length;
  }

  protected salvar(dados: SegurancaUsuario, caso?: RegularizacaoUsuario) {
    const { operacao, motivo } = this;
    if (operacao === 'REGULARIZACAO_ASSISTIDA') {
      const acao = caso?.acaoDisponivel;
      if (!caso || !acao || !this.podeRegularizar(caso)) return;
      const comando: ComandoRegularizacao = { acao, caso: caso.caso, versao: caso.versao, confirmado: true };
      if (acao === 'REGISTRAR' && this.canal && this.motivoRegularizacao) {
        Object.assign(comando, { canal: this.canal, motivo: this.motivoRegularizacao, titularidade: this.titularidade,
          vinculo: this.vinculo, evidenciaIndependente: this.evidenciaIndependente });
      }
      if (acao === 'APROVAR') comando.aprovacao = this.aprovacao;
      this.executar(this.api.operarRegularizacao(this.dados.empresa, this.dados.id, comando),
        acao === 'EMITIR' ? 'Solicitação de envio registrada. Aguarde a conclusão pelo titular.'
          : acao === 'APROVAR' ? 'Aprovação registrada.' : 'Caso registrado. Outro administrador deve aprová-lo.');
      return;
    }
    if (this.enviando() || !operacao || !motivo || !this.confirmado || !this.disponiveis(dados).includes(operacao)) return;
    this.executar(this.api.operarSeguranca(this.dados.empresa, this.dados.id, dados.versao, operacao, motivo),
      operacao === 'SOLICITAR_RECUPERACAO' ? 'Solicitação registrada.' : 'Operação de segurança concluída.');
  }

  private executar(operacao: Observable<unknown>, mensagem: string) {
    this.enviando.set(true);
    this.ref.disableClose = true;
    this.falha.set('');
    this.retorno.set('');
    operacao.pipe(
      takeUntilDestroyed(this.destroy), finalize(() => {
        this.enviando.set(false);
        this.ref.disableClose = false;
      }),
    ).subscribe({
      next: () => {
        this.retorno.set(mensagem);
        this.operacao = '';
        this.redefinirConfirmacao();
        this.atualizar();
      },
      error: e => {
        this.falha.set(e.error?.message || mensagemErro(e.status));
        this.redefinirConfirmacao();

        if (e.status === 409 || e.status === 403) {
          this.operacao = '';
          this.atualizar();
        }
      },
    });
  }
}
