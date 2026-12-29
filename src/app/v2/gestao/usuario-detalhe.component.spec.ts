import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { EmpresaContexto } from '../empresa-contexto';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';
import { DetalheUsuario, ImpedimentoRecuperacao, SegurancaUsuario } from './gestao.api';
import { UsuarioDetalheComponent } from './usuario-detalhe.component';

describe('Segurança e acesso na página do usuário', () => {
  const usuarioUrl = environment.apiUrl + '/api/admin/empresas/12/usuarios/37';
  const segurancaUrl = usuarioUrl + '/seguranca';
  const comandoUrl = usuarioUrl + '/operacoes-seguranca';
  const detalhe: DetalheUsuario = {
    usuario: { id: 37, empresaId: 12, nome: 'Titular de teste', email: 'contato@example.invalid',
      perfil: 'Financeiro', habilitado: true, proprietario: false },
    empresaAtiva: true, acessoComercial: true, permissoesDoPerfil: [],
    autenticacao: 'NAO_DETERMINADA', sessoes: 'SEM_FONTE_CONFIAVEL',
  };
  const diagnostico: SegurancaUsuario = {
    versao: 8, habilitado: true, proprietario: false, metodos: ['SENHA', 'GOOGLE'], ultimoLogin: null,
    sessoesVigentes: 0, recuperacaoDisponivel: true, impedimentosRecuperacao: [],
    emailVerificado: true, canalEmailDisponivel: true,
  };
  let fixture: ComponentFixture<UsuarioDetalheComponent>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { exigeReautenticacao: false } },
        { provide: EmpresaContexto, useValue: { nomeUsuario: signal('') } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  function iniciar() {
    fixture = TestBed.createComponent(UsuarioDetalheComponent);
    fixture.componentRef.setInput('dados', { empresa: 12, id: 37 });
    fixture.detectChanges();
  }

  function consultar(dados: Partial<SegurancaUsuario> = {}) {
    iniciar();
    http.expectOne(usuarioUrl).flush(detalhe);
    http.expectOne(segurancaUrl).flush({ ...diagnostico, ...dados });
    http.expectOne(usuarioUrl + '/regularizacao-assistida').flush({ estado: 'NAO_NECESSARIA' });
    fixture.detectChanges();
  }

  function elemento<T extends HTMLElement>(seletor: string): T {
    return fixture.nativeElement.querySelector(seletor);
  }

  function botao(texto: string): HTMLButtonElement {
    const botoes = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>);
    return botoes.find(item => item.textContent?.trim() === texto)!;
  }

  function texto() {
    return fixture.nativeElement.textContent as string;
  }

  async function estabilizar() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function confirmar(acao: string) {
    botao(acao).click();
    await estabilizar();
    const motivo = elemento<HTMLSelectElement>('select[name="motivoAcesso"]');
    const aceite = elemento<HTMLInputElement>('mat-checkbox[name="confirmadoAcesso"] input');
    const comando = elemento<HTMLButtonElement>('button[form="confirmacao-acesso-usuario"]');
    expect(document.activeElement).toBe(motivo);
    expect(comando.disabled).toBeTrue();
    motivo.value = 'SOLICITACAO_TITULAR';
    motivo.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(comando.disabled).toBeTrue();
    aceite.click();
    fixture.detectChanges();
    expect(comando.disabled).toBeFalse();
    return comando;
  }

  it('disponibiliza a recuperação no Admin padrão e distingue zero de informação ausente', () => {
    expect(environment.identidadeErpIsolada).toBeFalse();
    consultar();
    expect(texto()).toContain('Segurança e acesso');
    expect(texto()).toContain('Senha, Google');
    expect(texto()).toContain('E-mail de autenticação');
    expect(texto()).toContain('Sem registro confirmado');
    expect(texto()).toMatch(/Sessões vigentes\s*0/);
    expect(botao('Enviar link de redefinição').disabled).toBeFalse();
    botao('Atualizar diagnóstico').click();
    http.expectOne(segurancaUrl).flush({ ...diagnostico, sessoesVigentes: null });
    fixture.detectChanges();
    expect(texto()).toMatch(/Sessões vigentes\s*Indisponível/);
  });

  for (const [codigo, mensagem] of [
    ['SEM_CREDENCIAL_LOCAL', 'não possui uma senha local'],
    ['EMAIL_AUSENTE', 'não tem um e-mail de autenticação'],
    ['EMAIL_NAO_VERIFICADO', 'precisa ser verificado'],
    ['EMAIL_NAO_EXCLUSIVO', 'inconsistência no e-mail'],
    ['IDENTIDADE_INATIVA', 'usuário precisa estar ativo'],
    ['SEM_VINCULO_EMPRESARIAL', 'vínculo com a empresa'],
    ['EMPRESA_INATIVA', 'empresa precisa estar ativa'],
    ['CANAL_EMAIL_INDISPONIVEL', 'e-mails de segurança está indisponível'],
    ['RECUPERACAO_EM_ANDAMENTO', 'link de recuperação vigente'],
    ['INTERVALO_RECUPERACAO', 'intervalo entre solicitações'],
  ] as const) {
    it('explica a ação indisponível para ' + codigo, () => {
      consultar({ recuperacaoDisponivel: false, impedimentosRecuperacao: [codigo],
        metodos: codigo === 'SEM_CREDENCIAL_LOCAL' ? ['GOOGLE'] : ['SENHA'] });
      expect(botao('Enviar link de redefinição').disabled).toBeTrue();
      expect(texto()).toContain(mensagem);
      http.expectNone(comandoUrl);
    });
  }

  it('bloqueia recuperação com motivo desconhecido mesmo quando o booleano é contraditório', () => {
    consultar({ recuperacaoDisponivel: true,
      impedimentosRecuperacao: ['constructor' as ImpedimentoRecuperacao] });
    expect(botao('Enviar link de redefinição').disabled).toBeTrue();
    expect(texto()).toContain('Motivo de indisponibilidade não reconhecido');
    expect(texto()).not.toContain('constructor');
  });

  for (const [codigo, mensagem] of [
    ['PENDENTE', 'Solicitação registrada, aguardando envio'],
    ['PROCESSANDO', 'Processando envio'],
    ['FALHA_TEMPORARIA', 'nova tentativa programada'],
    ['FALHA_DEFINITIVA', 'Não foi possível enviar o e-mail'],
    ['INCERTA', 'Resultado do envio ainda sem confirmação'],
    ['ACEITA_SMTP', 'E-mail aceito pelo servidor'],
    ['EXPIRADA', 'Prazo de envio encerrado'],
    ['INVALIDADA', 'Link invalidado'],
  ] as const) {
    it('apresenta apenas a evidência de transporte para ' + codigo, () => {
      consultar({ ultimoEnvioRecuperacao: codigo });
      expect(texto()).toContain(mensagem);
      expect(texto()).not.toMatch(/entregue|mensagem lida|senha redefinida/i);
    });
  }

  it('cancela sem enviar comando e devolve o foco à ação', async () => {
    consultar();
    botao('Enviar link de redefinição').click();
    await estabilizar();
    expect(texto()).toContain('30 minutos a partir da emissão');
    expect(texto()).toContain('A senha atual permanece válida');
    expect(texto()).toContain('Titular de teste');
    expect(texto()).not.toContain('contato@example.invalid');
    expect(elemento('input[type="password"]')).toBeNull();
    botao('Cancelar').click();
    await estabilizar();
    expect(document.activeElement).toBe(botao('Enviar link de redefinição'));
    http.expectNone(comandoUrl);
  });

  it('preserva motivo, versão e confirmação no envio e recarrega o diagnóstico', async () => {
    consultar();
    const comando = await confirmar('Enviar link de redefinição');
    comando.click();
    const envio = http.expectOne(comandoUrl);
    expect(envio.request.method).toBe('POST');
    expect(envio.request.body).toEqual({
      operacao: 'SOLICITAR_RECUPERACAO', versao: 8, motivo: 'SOLICITACAO_TITULAR', confirmado: true,
    });
    fixture.detectChanges();
    expect(comando.disabled).toBeTrue();
    expect(botao('Cancelar').disabled).toBeTrue();
    envio.flush({ antes: true, depois: true, versao: 8, correlacao: 'correlacao-de-teste' });
    http.expectOne(segurancaUrl).flush({ ...diagnostico, recuperacaoDisponivel: false, ultimoEnvioRecuperacao: 'PENDENTE' });
    fixture.detectChanges();
    expect(texto()).toContain('Solicitação registrada');
    expect(texto()).not.toContain('correlacao-de-teste');
  });

  it('solicita a verificação pelo endereço existente e mantém a recuperação bloqueada até a confirmação', async () => {
    const verificacao = { disponivel: true, provaVigente: false,
      destinoMascarado: 'c***@example.invalid', ultimoEnvio: null };
    consultar({ emailVerificado: false, recuperacaoDisponivel: false,
      impedimentosRecuperacao: ['EMAIL_NAO_VERIFICADO'], verificacaoEmail: verificacao });
    const comando = await confirmar('Enviar verificação de e-mail');
    expect(texto()).toContain(verificacao.destinoMascarado);
    expect(elemento('input[type="email"]')).toBeNull();
    comando.click();
    const envio = http.expectOne(comandoUrl);
    expect(envio.request.body).toEqual({
      operacao: 'SOLICITAR_VERIFICACAO_EMAIL', versao: 8, motivo: 'SOLICITACAO_TITULAR', confirmado: true,
    });
    envio.flush({ antes: true, depois: true, versao: 8 });
    http.expectOne(segurancaUrl).flush({ ...diagnostico, emailVerificado: false, recuperacaoDisponivel: false,
      impedimentosRecuperacao: ['EMAIL_NAO_VERIFICADO'],
      verificacaoEmail: { ...verificacao, disponivel: false, provaVigente: true, ultimoEnvio: 'PENDENTE' } });
    fixture.detectChanges();
    expect(botao('Enviar link de redefinição').disabled).toBeTrue();
    expect(botao('Enviar verificação de e-mail').disabled).toBeTrue();
    expect(texto()).toContain('Aguardando a confirmação do e-mail pelo titular');
  });

  it('encerra sessões pelo comando existente e atualiza as informações afetadas', async () => {
    consultar();
    const comando = await confirmar('Encerrar todas as sessões');
    expect(texto()).toContain('todos os dispositivos vinculados');
    comando.click();
    const envio = http.expectOne(comandoUrl);
    expect(envio.request.body.operacao).toBe('REVOGAR_SESSOES');
    envio.flush({ antes: true, depois: true, versao: 9, correlacao: 'correlacao-de-teste' });
    http.expectOne(segurancaUrl).flush({ ...diagnostico, versao: 9, sessoesVigentes: 0 });
    http.expectOne(usuarioUrl + '/regularizacao-assistida').flush({ estado: 'NAO_NECESSARIA' });
    fixture.detectChanges();
    expect(texto()).toContain('Sessões encerradas para este usuário');
  });

  for (const [status, mensagem] of [
    [401, 'Entre novamente'],
    [403, 'não tem acesso'],
    [404, 'Usuário não encontrado nesta empresa'],
    [409, 'Confira o diagnóstico atualizado'],
    [429, 'Limite de solicitações atingido'],
    [503, 'O serviço está indisponível'],
    [500, 'Não foi possível confirmar o resultado'],
  ] as const) {
    it('orienta após HTTP ' + status + ' sem repetir o comando', async () => {
      consultar();
      (await confirmar('Enviar link de redefinição')).click();
      http.expectOne(comandoUrl).flush({ message: 'detalhe interno de teste' }, { status, statusText: 'Erro simulado' });
      if (status !== 401) {
        http.expectOne(segurancaUrl).flush({ ...diagnostico, recuperacaoDisponivel: false, versao: 9,
          impedimentosRecuperacao: ['RECUPERACAO_EM_ANDAMENTO'] });
      }
      fixture.detectChanges();
      expect(texto()).toContain(mensagem);
      expect(texto()).not.toContain('detalhe interno de teste');
      if (status !== 401) expect(botao('Enviar link de redefinição').disabled).toBeTrue();
      http.expectNone(comandoUrl);
    });
  }

  it('reconsulta após interrupção de rede e preserva a incerteza', async () => {
    consultar();
    (await confirmar('Enviar link de redefinição')).click();
    http.expectOne(comandoUrl).error(new ProgressEvent('error'));
    http.expectOne(segurancaUrl).flush(diagnostico);
    fixture.detectChanges();
    expect(texto()).toContain('A conexão foi interrompida');
    expect(texto()).not.toContain('Solicitação registrada');
    http.expectNone(comandoUrl);
  });

  it('mantém uma única consulta manual e cancela a leitura ao sair da página', () => {
    consultar();
    const atualizar = botao('Atualizar diagnóstico');
    atualizar.click();
    atualizar.click();
    fixture.detectChanges();
    expect(botao('Atualizar diagnóstico').getAttribute('aria-disabled')).toBe('true');
    const leitura = http.expectOne(segurancaUrl);
    fixture.destroy();
    expect(leitura.cancelled).toBeTrue();
  });
});
