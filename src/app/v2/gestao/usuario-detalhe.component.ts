import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { afterNextRender, Component, DestroyRef, effect, ElementRef, inject, Injector, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { BehaviorSubject, combineLatest, filter, finalize, map, Observable, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { carregar } from '../empresas.api';
import { EmpresaContexto } from '../empresa-contexto';
import { idEmpresa } from '../empresa.model';
import { V2Badge, V2Estado, V2Secao, mensagemErro } from '../v2-ui';
import {
  AcaoRegularizacao, CanalRegularizacao, ComandoRegularizacao, EstadoRegularizacao,
  EstadoEnvioRecuperacao, EventoSeguranca, GestaoApi, ImpedimentoRecuperacao, MotivoRegularizacao, MotivoSeguranca,
  OperacaoSeguranca, RegularizacaoUsuario, SegurancaUsuario,
} from './gestao.api';

type OperacaoPainel = OperacaoSeguranca | 'REGULARIZACAO_ASSISTIDA';
type AcaoDeAcesso = 'SOLICITAR_RECUPERACAO' | 'REVOGAR_SESSOES' | 'EXIGIR_TROCA_SENHA' | 'SOLICITAR_VERIFICACAO_EMAIL';

const operacoes: Record<OperacaoPainel, string> = {
  HABILITAR: 'Habilitar usuário',
  DESABILITAR: 'Desabilitar usuário',
  REVOGAR_SESSOES: 'Encerrar todas as sessões',
  SOLICITAR_RECUPERACAO: 'Enviar link de redefinição',
  SOLICITAR_VERIFICACAO_EMAIL: 'Enviar verificação de e-mail',
  REGULARIZACAO_ASSISTIDA: 'Regularização assistida',
  EXIGIR_TROCA_SENHA: 'Exigir troca de senha',
};

const motivosRecuperacao: Record<ImpedimentoRecuperacao, string> = {
  IDENTIDADE_INATIVA: 'O usuário precisa estar ativo para recuperar a senha.',
  SEM_VINCULO_EMPRESARIAL: 'O usuário precisa ter um vínculo com a empresa.',
  EMPRESA_INATIVA: 'A empresa precisa estar ativa para permitir a recuperação.',
  SEM_CREDENCIAL_LOCAL: 'Este usuário não possui uma senha local disponível para recuperação.',
  EMAIL_AUSENTE: 'O usuário não tem um e-mail de autenticação cadastrado.',
  EMAIL_NAO_VERIFICADO: 'O e-mail de autenticação precisa ser verificado antes da recuperação.',
  EMAIL_NAO_EXCLUSIVO: 'Existe uma inconsistência no e-mail de autenticação. Confira a regularização assistida.',
  CANAL_EMAIL_INDISPONIVEL: 'O serviço de envio de e-mails de segurança está indisponível no momento.',
  RECUPERACAO_EM_ANDAMENTO: 'Já existe um link de recuperação vigente para este usuário.',
  INTERVALO_RECUPERACAO: 'Aguarde o intervalo entre solicitações e atualize a consulta.',
};

const estadosEnvio: Record<EstadoEnvioRecuperacao, { texto: string; tom: 'neutro' | 'positivo' | 'atencao' }> = {
  PENDENTE: { texto: 'Solicitação registrada, aguardando envio', tom: 'neutro' },
  PROCESSANDO: { texto: 'Processando envio', tom: 'neutro' },
  FALHA_TEMPORARIA: { texto: 'Falha temporária, nova tentativa programada', tom: 'atencao' },
  FALHA_DEFINITIVA: { texto: 'Não foi possível enviar o e-mail', tom: 'atencao' },
  INCERTA: { texto: 'Resultado do envio ainda sem confirmação', tom: 'atencao' },
  ACEITA_SMTP: { texto: 'E-mail aceito pelo servidor', tom: 'positivo' },
  EXPIRADA: { texto: 'Prazo de envio encerrado', tom: 'neutro' },
  INVALIDADA: { texto: 'Link invalidado antes do fim do envio', tom: 'neutro' },
};

@Component({
  selector: 'app-v2-usuario-detalhe',
  imports: [DatePipe, NgTemplateOutlet, FormsModule, MatButtonModule, MatCheckboxModule, V2Badge, V2Estado, V2Secao],
  templateUrl: './usuario-detalhe.component.html',
  styleUrl: './usuario-detalhe.component.scss',
})
export class UsuarioDetalheComponent {
  readonly dados = input.required<{ empresa: number; id: number }>();
  private readonly alvo = toObservable(this.dados);
  private readonly contexto = inject(EmpresaContexto);
  private readonly api = inject(GestaoApi);
  protected readonly auth = inject(AuthService);
  protected senhaOperador = '';
  protected codigoOperador = '';
  protected novoEmail = '';
  protected cancelarCaso = false;
  protected readonly eventos = signal<EventoSeguranca[] | null>(null);
  protected readonly historicoCarregando = signal(false);
  protected readonly historicoErro = signal(false);
  protected readonly maisEventos = signal(true);
  private paginaHistorico = 0;
  private readonly destroy = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly acaoRecuperacao = viewChild<string, ElementRef<HTMLButtonElement>>('acaoRecuperacao', { read: ElementRef });
  private readonly acaoVerificacao = viewChild<string, ElementRef<HTMLButtonElement>>('acaoVerificacao', { read: ElementRef });
  private readonly acaoSessoes = viewChild<string, ElementRef<HTMLButtonElement>>('acaoSessoes', { read: ElementRef });
  private readonly acaoTroca = viewChild<string, ElementRef<HTMLButtonElement>>('acaoTroca', { read: ElementRef });
  private readonly campoMotivo = viewChild<ElementRef<HTMLSelectElement>>('campoMotivo');
  private readonly formularioOperacao = viewChild<ElementRef<HTMLElement>>('formularioOperacao');
  private readonly regiaoSeguranca = viewChild<ElementRef<HTMLElement>>('regiaoSeguranca');
  private readonly reconsulta = new BehaviorSubject<void>(undefined);
  private readonly reconsultaSeguranca = new BehaviorSubject<void>(undefined);
  private readonly reconsultaRegularizacao = new BehaviorSubject<void>(undefined);
  protected readonly detalhe = toSignal(combineLatest([this.alvo, this.reconsulta]).pipe(
    switchMap(([alvo]) => carregar(this.api.usuario(alvo.empresa, alvo.id))),
  ), { initialValue: { estado: 'carregando' } as const });
  protected readonly seguranca = toSignal(combineLatest([this.alvo, this.reconsultaSeguranca]).pipe(
    switchMap(([alvo]) => carregar(this.api.segurancaUsuario(alvo.empresa, alvo.id))),
  ), { initialValue: { estado: 'carregando' } as const });

  protected readonly regularizacao = toSignal(combineLatest([this.alvo, this.reconsultaRegularizacao]).pipe(
    switchMap(([alvo]) => carregar(this.api.regularizacaoUsuario(alvo.empresa, alvo.id))),
  ), { initialValue: { estado: 'carregando' } as const });

  protected readonly estadosRegularizacao: Record<EstadoRegularizacao, string> = {
    DISPONIVEL: 'Aguardando registro', REGISTRADO: 'Aguardando aprovação', APROVADO: 'Aguardando emissão da prova',
    PROVA_EMITIDA: 'Aguardando conclusão pelo titular', CONCLUIDO: 'Concluída',
    EXPIRADO: 'Caso anterior expirado ou substituído', BLOQUEADO: 'Indisponível', NAO_NECESSARIA: 'Não necessária', CANCELADO: 'Cancelada',
  };
  protected readonly acoesRegularizacao: Record<AcaoRegularizacao, string> = {
    REGISTRAR: 'Registrar caso', APROVAR: 'Aprovar caso', EMITIR: 'Solicitar envio da prova', CANCELAR: 'Cancelar regularização',
  };
  protected readonly canaisRegularizacao: Record<CanalRegularizacao, string> = {
    EMAIL_CADASTRADO: 'E-mail cadastrado', USERNAME_CADASTRADO: 'Endereço do login cadastrado', NOVO_EMAIL: 'Novo e-mail a verificar',
  };
  protected readonly motivosRegularizacao: [MotivoRegularizacao, string][] = [
    ['GOOGLE_LEGADO', 'Google legado'], ['COLISAO', 'Colisão de autenticação'],
    ['SEM_METODO', 'Método sem comprovação'], ['SEM_CANAL_VERIFICADO', 'Canal sem verificação'],
    ['PERDA_ACESSO_EMAIL', 'Perda de acesso ao e-mail'],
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
  protected readonly confirmacaoAcesso = signal<AcaoDeAcesso | null>(null);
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

  constructor() {
    effect(() => {
      const cadastro = this.detalhe();
      this.contexto.nomeUsuario.set(cadastro.estado === 'pronto' ? cadastro.dados.usuario.nome || '' : '');
    });
    this.destroy.onDestroy(() => this.contexto.nomeUsuario.set(''));
  }

  protected operacoesCadastro(dados: SegurancaUsuario): OperacaoSeguranca[] {
    const acoes: OperacaoSeguranca[] = [];
    if (!dados.habilitado) acoes.push('HABILITAR');
    if (dados.desabilitacaoDisponivel === true && dados.habilitado && !dados.proprietario) acoes.push('DESABILITAR');
    return acoes;
  }

  protected podeRecuperar(dados: SegurancaUsuario): boolean {
    return dados.recuperacaoDisponivel === true && !dados.impedimentosRecuperacao?.length;
  }

  protected motivosIndisponibilidade(dados: SegurancaUsuario): string[] {
    const impedimentos = dados.impedimentosRecuperacao ?? [];
    const motivos = impedimentos
      .filter(codigo => codigo !== 'EMAIL_NAO_VERIFICADO' || !impedimentos.includes('EMAIL_AUSENTE'))
      .map(codigo =>
      Object.hasOwn(motivosRecuperacao, codigo) ? motivosRecuperacao[codigo] : 'Motivo de indisponibilidade não reconhecido.');
    return [...new Set(motivos)];
  }

  protected estadoEnvio(codigo: EstadoEnvioRecuperacao) {
    return Object.hasOwn(estadosEnvio, codigo)
      ? estadosEnvio[codigo] : { texto: 'Estado do envio não disponível', tom: 'neutro' as const };
  }

  protected metodoAutenticacao(metodo: string): string {
    if (metodo === 'SENHA') return 'Senha';
    if (metodo === 'GOOGLE') return 'Google';
    return 'Método não identificado';
  }

  protected atualizar() {
    this.reconsulta.next();
    this.atualizarSeguranca();
    this.reconsultaRegularizacao.next();
  }

  protected atualizarSeguranca() {
    if (this.seguranca().estado !== 'carregando') this.reconsultaSeguranca.next();
  }

  protected abrirConfirmacao(acao: AcaoDeAcesso, dados: SegurancaUsuario) {
    if (this.enviando() || !this.acaoDisponivel(acao, dados)) return;
    this.redefinirConfirmacao();
    this.operacao = '';
    this.falha.set('');
    this.retorno.set('');
    this.confirmacaoAcesso.set(acao);
    afterNextRender(() => this.campoMotivo()?.nativeElement.focus(), { injector: this.injector });
  }

  protected cancelarConfirmacao() {
    const acao = this.confirmacaoAcesso();
    this.confirmacaoAcesso.set(null);
    this.redefinirConfirmacao();
    afterNextRender(() => {
      const botoes = {
        SOLICITAR_RECUPERACAO: this.acaoRecuperacao,
        SOLICITAR_VERIFICACAO_EMAIL: this.acaoVerificacao,
        EXIGIR_TROCA_SENHA: this.acaoTroca,
        REVOGAR_SESSOES: this.acaoSessoes,
      };
      const botao = acao ? botoes[acao]() : undefined;
      (botao?.nativeElement ?? this.regiaoSeguranca()?.nativeElement)?.focus();
    }, { injector: this.injector });
  }

  protected confirmarAcesso() {
    const acao = this.confirmacaoAcesso();
    const diagnostico = this.seguranca();
    if (this.enviando() || !acao || !this.motivo || !this.confirmado || !this.reauthPronta() || diagnostico.estado !== 'pronto') return;
    const dados = diagnostico.dados;
    if (!this.acaoDisponivel(acao, dados)) return;
    const motivo = this.motivo;
    const mensagens: Record<AcaoDeAcesso, string> = {
      SOLICITAR_RECUPERACAO: 'Solicitação registrada. Acompanhe o estado do envio.',
      SOLICITAR_VERIFICACAO_EMAIL: 'Verificação solicitada. Após a confirmação pelo titular, atualize o diagnóstico para liberar a recuperação.',
      EXIGIR_TROCA_SENHA: 'Troca de senha exigida. O titular deverá recuperar o acesso.',
      REVOGAR_SESSOES: 'Sessões encerradas para este usuário.',
    };
    this.executar(this.proteger('operacoes-seguranca', prova => this.api.operarSeguranca(this.dados().empresa, this.dados().id, dados.versao, acao, motivo, prova)),
      mensagens[acao], true);
  }

  private acaoDisponivel(acao: AcaoDeAcesso, dados: SegurancaUsuario): boolean {
    switch (acao) {
      case 'SOLICITAR_RECUPERACAO': return this.podeRecuperar(dados);
      case 'SOLICITAR_VERIFICACAO_EMAIL': return dados.verificacaoEmail?.disponivel === true;
      case 'EXIGIR_TROCA_SENHA': return dados.exigenciaTrocaDisponivel === true;
      case 'REVOGAR_SESSOES': return true;
    }
  }

  protected redefinirConfirmacao() {
    this.confirmado = false;
    this.motivo = '';
    this.motivoRegularizacao = '';
    this.canal = '';
    this.titularidade = '';
    this.vinculo = '';
    this.evidenciaIndependente = '';
    this.aprovacao = '';
    this.novoEmail = '';
    this.cancelarCaso = false;
    this.senhaOperador = '';
    this.codigoOperador = '';
  }

  protected iniciarOperacao(operacao: OperacaoPainel, cancelarCaso = false) {
    this.redefinirConfirmacao();
    this.falha.set('');
    this.retorno.set('');
    this.operacao = operacao;
    this.cancelarCaso = cancelarCaso;
    afterNextRender(() => this.formularioOperacao()?.nativeElement.focus(), { injector: this.injector });
  }

  protected cancelarOperacao() {
    this.operacao = '';
    this.redefinirConfirmacao();
    afterNextRender(() => this.regiaoSeguranca()?.nativeElement.focus(), { injector: this.injector });
  }

  protected podeRegularizar(dados?: RegularizacaoUsuario): boolean {
    if (this.cancelarCaso) return !!dados?.cancelamentoDisponivel && this.confirmado && !this.enviando();
    if ((!dados?.acaoDisponivel && !dados?.alteracaoEmailDisponivel) || !this.confirmado || this.enviando()) return false;
    const referencia = /^[A-Z][A-Z0-9]{1,15}-[0-9]{1,20}$/;
    if (dados.acaoDisponivel === 'APROVAR') return referencia.test(this.aprovacao);
    if (dados.acaoDisponivel === 'EMITIR' || dados.acaoDisponivel === 'CANCELAR') return true;
    const evidencias = [this.titularidade, this.vinculo, this.evidenciaIndependente];
    return !!this.motivoRegularizacao && !!this.canal && (dados.canais.includes(this.canal) || (this.canal === 'NOVO_EMAIL' && dados.alteracaoEmailDisponivel === true))
      && (this.canal !== 'NOVO_EMAIL' || (this.motivoRegularizacao === 'PERDA_ACESSO_EMAIL' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(this.novoEmail)))
      && evidencias.every(valor => referencia.test(valor)) && new Set(evidencias).size === evidencias.length;
  }

  protected salvar(dados: SegurancaUsuario, caso?: RegularizacaoUsuario) {
    if (!this.reauthPronta()) return;
    const { operacao, motivo } = this;
    if (operacao === 'REGULARIZACAO_ASSISTIDA') {
      const acao = this.cancelarCaso ? 'CANCELAR' : caso?.acaoDisponivel ?? (caso?.alteracaoEmailDisponivel ? 'REGISTRAR' : null);
      if (!caso || !acao || !this.podeRegularizar(caso)) return;
      const comando: ComandoRegularizacao = { acao, caso: caso.caso, versao: caso.versao, confirmado: true };
      if (acao === 'REGISTRAR' && this.canal && this.motivoRegularizacao) {
        Object.assign(comando, { canal: this.canal, motivo: this.motivoRegularizacao, titularidade: this.titularidade,
          vinculo: this.vinculo, evidenciaIndependente: this.evidenciaIndependente });
      }
      if (acao === 'APROVAR') comando.aprovacao = this.aprovacao;
      if (acao === 'REGISTRAR' && this.canal === 'NOVO_EMAIL') comando.novoEmail = this.novoEmail;
      this.executar(this.proteger('regularizacao-assistida', prova => this.api.operarRegularizacao(this.dados().empresa, this.dados().id, comando, prova)),
        acao === 'EMITIR' ? 'Solicitação de envio registrada. Aguarde a conclusão pelo titular.'
          : acao === 'APROVAR' ? 'Aprovação registrada.' : acao === 'CANCELAR' ? 'Regularização cancelada.' : 'Caso registrado. Outro administrador deve aprová-lo.');
      return;
    }
    if (this.enviando() || !operacao || !motivo || !this.confirmado || !this.operacoesCadastro(dados).includes(operacao)) return;
    this.executar(this.proteger('operacoes-seguranca', prova => this.api.operarSeguranca(this.dados().empresa, this.dados().id, dados.versao, operacao, motivo, prova)),
      'Operação de segurança concluída.');
  }

  protected reauthPronta(): boolean {
    return !this.auth.exigeReautenticacao || (!!this.senhaOperador && !!this.codigoOperador);
  }

  private proteger(sufixo: string, operar: (prova?: string) => Observable<unknown>): Observable<unknown> {
    if (!this.auth.exigeReautenticacao) return operar();
    const senha = this.senhaOperador;
    const codigo = this.codigoOperador;
    this.senhaOperador = '';
    this.codigoOperador = '';
    return this.auth.reautenticar(senha, codigo, 'POST',
      `/api/admin/empresas/${this.dados().empresa}/usuarios/${this.dados().id}/${sufixo}`)
      .pipe(switchMap(({ prova }) => operar(prova)));
  }

  protected carregarHistorico(reiniciar = false): void {
    if (this.historicoCarregando()) return;
    if (reiniciar) { this.paginaHistorico = 0; this.eventos.set(null); this.maisEventos.set(true); }
    if (!this.maisEventos()) return;
    this.historicoCarregando.set(true);
    this.historicoErro.set(false);
    this.api.historicoSeguranca(this.dados().empresa, this.dados().id, this.paginaHistorico).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => this.historicoCarregando.set(false))).subscribe({
      next: eventos => {
        this.eventos.update(anteriores => [...(anteriores ?? []), ...eventos]);
        this.paginaHistorico++;
        this.maisEventos.set(eventos.length === 30);
      },
      error: () => this.historicoErro.set(true),
    });
  }

  protected rotuloEvento(tipo: string): string {
    const nomes: Record<string,string> = {
      RECUPERACAO_SOLICITADA: 'Recuperação solicitada', SENHA_RECUPERADA: 'Senha redefinida',
      SENHA_ALTERADA: 'Senha alterada', SESSOES_REVOGADAS: 'Sessões encerradas', TROCA_SENHA_EXIGIDA: 'Troca de senha exigida',
      EMAIL_ALTERADO: 'E-mail alterado', EMAIL_VERIFICADO: 'E-mail verificado', ENVIO_VERIFICAR_EMAIL: 'Envio de verificação de e-mail',
      REGULARIZACAO_REGISTRADA: 'Regularização registrada',
      REGULARIZACAO_APROVADA: 'Regularização aprovada', REGULARIZACAO_CONCLUIDA: 'Regularização concluída',
      REGULARIZACAO_CANCELADA: 'Regularização cancelada', EMAIL_ASSISTIDO_PROVA_EMITIDA: 'Verificação de novo e-mail solicitada',
      EMAIL_ASSISTIDO_ALTERADO: 'E-mail de acesso regularizado', EMAIL_ASSISTIDO_AVISO_ANTERIOR: 'Aviso ao e-mail anterior', ENVIO: 'Envio de mensagem'
    };
    return nomes[tipo] ?? (tipo.startsWith('ENVIO_') ? 'Envio de mensagem de segurança' : 'Evento de segurança');
  }

  private executar(operacao: Observable<unknown>, mensagem: string, acesso = false) {
    this.enviando.set(true);
    this.falha.set('');
    this.retorno.set('');
    operacao.pipe(
      takeUntilDestroyed(this.destroy), finalize(() => {
        this.enviando.set(false);
      }),
    ).subscribe({
      next: () => {
        this.retorno.set(mensagem);
        this.operacao = '';
        this.redefinirConfirmacao();
        if (acesso) {
          this.retornarAoDiagnostico();
        } else {
          this.atualizar();
        }
      },
      error: e => {
        this.falha.set(this.erroOperacao(e.status));
        this.redefinirConfirmacao();

        if (acesso) {
          this.retornarAoDiagnostico(e.status !== 401);
        } else if (e.status === 409 || e.status === 403) {
          this.operacao = '';
          this.atualizar();
        }
      },
    });
  }

  private retornarAoDiagnostico(atualizar = true) {
    const acao = this.confirmacaoAcesso();
    this.confirmacaoAcesso.set(null);
    if (atualizar) {
      this.atualizarSeguranca();
      if (acao === 'REVOGAR_SESSOES' || acao === 'EXIGIR_TROCA_SENHA') this.reconsultaRegularizacao.next();
    }
    afterNextRender(() => this.regiaoSeguranca()?.nativeElement.focus(), { injector: this.injector });
  }

  private erroOperacao(status?: number): string {
    switch (status) {
      case 404: return 'Usuário não encontrado nesta empresa.';
      case 409: return 'A situação do usuário mudou. Confira o diagnóstico atualizado antes de solicitar novamente.';
      case 429: return 'Limite de solicitações atingido. Aguarde antes de tentar novamente.';
      case 0: return 'A conexão foi interrompida. Confira o diagnóstico antes de solicitar novamente.';
      case 503: return 'O serviço está indisponível. Confira o diagnóstico quando a conexão voltar.';
      case 400:
      case 401:
      case 403: return mensagemErro(status);
      default: return 'Não foi possível confirmar o resultado. Confira o diagnóstico antes de solicitar novamente.';
    }
  }
}

@Component({
  imports: [UsuarioDetalheComponent, V2Estado],
  template: `
    @for (alvo of alvos(); track alvo.chave) {
      <app-v2-usuario-detalhe [dados]="alvo" />
    } @empty {
      <app-v2-estado titulo="Usuário não encontrado" [erro]="true" />
    }
  `,
})
export class UsuarioDetalheRotaComponent {
  private readonly rota = inject(ActivatedRoute);
  protected readonly alvos = toSignal(inject(Router).events.pipe(
    filter(evento => evento instanceof NavigationEnd),
    startWith(null),
    map(() => {
      const empresa = idEmpresa(this.rota.parent?.snapshot.paramMap.get('empresaId') ?? null);
      const id = idEmpresa(this.rota.snapshot.paramMap.get('usuarioId'));
      return empresa === null || id === null ? [] : [{ empresa, id, chave: empresa + '/' + id }];
    }),
  ), { requireSync: true });
}
