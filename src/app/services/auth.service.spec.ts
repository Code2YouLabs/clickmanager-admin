import { of, throwError } from "rxjs";
import { AuthService } from './auth.service';

describe('AuthService acesso modular', () => {
  function createAuth(options: {
    roles?: string[];
    permissoes?: string[];
    modulos?: unknown;
    featureFallback?: boolean;
  }) {
    const token = [
      'eyJhbGciOiJub25lIn0',
      'eyJzdWIiOiJ1c3VhcmlvIiwiaWQiOjEsIm5vbWUiOiJVc3VhcmlvIiwicm9sZXMiOltdLCJleHAiOjk5OTk5OTk5OTksImlhdCI6MH0',
      ''
    ].join('.');
    const tokenStorage = {
      getToken: () => token,
      getAccessToken: () => token,
      getRefreshToken: () => null,
      getUsername: () => 'usuario',
      salvarTokens: () => undefined,
      salvarUsername: () => undefined,
      limparTokens: () => undefined,
      usarLocalStorage: () => undefined,
      usarSessionStorage: () => undefined,
    };
    const billingState = {
      snapshot: { modulos: options.modulos },
    };
    const featureFlagService = {
      isEnabled: jasmine.createSpy('isEnabled').and.returnValue(!!options.featureFallback)
    };

    const auth = new AuthService(
      {} as any,
      tokenStorage as any,
      jasmine.createSpyObj('Router', ['navigateByUrl']),
      billingState as any,
      featureFlagService as any,
      {} as any
    );

    (auth as any).jwtPayload = {
      sub: 'usuario',
      id: 1,
      nome: 'Usuario',
      roles: options.roles || [],
      permissoes: options.permissoes || [],
      exp: 0,
      iat: 0
    };

    return auth;
  }

  it('permite ADMIN_EMPRESA com modulo habilitado', () => {
    const auth = createAuth({ roles: ['ROLE_ADMIN_EMPRESA'], modulos: ['CALCULADORA_MATERIAIS'] });

    expect(auth.podeAcessarFuncionalidade('CALCULADORA_MATERIAIS', 'CONFIG_CALCULADORAS')).toBeTrue();
  });

  it('nega ADMIN_EMPRESA com modulo desabilitado', () => {
    const auth = createAuth({ roles: ['ROLE_ADMIN_EMPRESA'], modulos: [] });

    expect(auth.podeAcessarFuncionalidade('CALCULADORA_MATERIAIS', 'CONFIG_CALCULADORAS')).toBeFalse();
  });

  it('permite usuario comum com permissao e modulo habilitado', () => {
    const auth = createAuth({
      roles: ['ROLE_OPERADOR'],
      permissoes: ['CONFIG_CALCULADORAS'],
      modulos: ['CALCULADORA_MATERIAIS']
    });

    expect(auth.podeAcessarFuncionalidade('CALCULADORA_MATERIAIS', 'CONFIG_CALCULADORAS')).toBeTrue();
  });

  it('nega usuario comum sem permissao mesmo com modulo habilitado', () => {
    const auth = createAuth({
      roles: ['ROLE_OPERADOR'],
      permissoes: [],
      modulos: ['CALCULADORA_MATERIAIS']
    });

    expect(auth.podeAcessarFuncionalidade('CALCULADORA_MATERIAIS', 'CONFIG_CALCULADORAS')).toBeFalse();
  });

  it('usa o codigo real ADMIN_EMPRESA sem aceitar outro nome como equivalente', () => {
    const auth = createAuth({ roles: ['ROLE_OWNER'], modulos: ['CALCULADORA_MATERIAIS'] });

    expect(auth.podeAcessarFuncionalidade('CALCULADORA_MATERIAIS', 'CONFIG_CALCULADORAS')).toBeFalse();
  });
});

describe('AuthService identidade individual', () => {
  const conta = {
    id: 42, nome: 'Operadora de teste', email: 'operadora@example.test', ativo: true,
    trocaObrigatoria: true, criadaEm: '', atualizadaEm: '', ultimoLoginEm: null, senhaAlteradaEm: '',
  };
  const fixtureToken = () => 'e30.' + btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 60 })) + '.fixture';

  function montar() {
    let token: string | null = null;
    const estado = jasmine.createSpyObj('AuthTokenStorageService', [
      'getToken', 'getAccessToken', 'getRefreshToken', 'salvarTokens', 'limparTokens',
      'usarLocalStorage', 'usarSessionStorage',
    ]);
    estado.getToken.and.callFake(() => token);
    estado.getAccessToken.and.callFake(() => token);
    estado.salvarTokens.and.callFake((valor: string) => token = valor);
    estado.limparTokens.and.callFake(() => token = null);
    const rota = jasmine.createSpyObj('Router', ['navigateByUrl']);
    const toasts = jasmine.createSpyObj('ToastrService', ['success', 'error']);
    const api = jasmine.createSpyObj('AuthApiService', ['login', 'me', 'trocarSenha', 'logout', 'validarMfa', 'configurarMfa', 'confirmarMfa']);
    const servico = new AuthService(api, estado, rota, {} as any, {} as any, toasts);
    api.login.and.returnValue(of({ accessToken: fixtureToken(), conta }));
    api.me.and.returnValue(of(conta));
    return { servico, api, rota, estado, toasts };
  }

  it('usa o e-mail e envia conta temporária diretamente à troca de senha', () => {
    const { servico, api, rota } = montar();
    servico.login(conta.email, 'fixture-inicial', false, '/empresas').subscribe();
    expect(api.login).toHaveBeenCalledWith(conta.email, 'fixture-inicial');
    expect(rota.navigateByUrl).toHaveBeenCalledOnceWith('/alterar-senha?continuar=%2Fempresas');
    expect(servico.getUsuarioNome()).toBe(conta.nome);
    expect(servico.getJwtId()).toBe(conta.id);
  });

  it('resolve deep link de sessão plena e atualiza a identidade pelo servidor', () => {
    const { servico, api, rota } = montar();
    api.login.and.returnValue(of({ accessToken: fixtureToken(), conta: { ...conta, trocaObrigatoria: false } }));
    servico.login(conta.email, 'fixture', false, '/administradores').subscribe();
    expect(rota.navigateByUrl).toHaveBeenCalledOnceWith('/administradores');
    api.me.and.returnValue(of({ ...conta, nome: 'Nome atualizado' }));
    servico.carregarConta().subscribe();
    expect(servico.getUsuarioNome()).toBe('Nome atualizado');
  });

  it('mantém prova MFA restrita apenas em memória e só estabelece sessão após validar o fator', () => {
    const { servico, api, rota, estado } = montar();
    const plena = { ...conta, trocaObrigatoria: false, mfaObrigatorio: true, mfaConfigurado: true };
    const restrita = 'desafio-restrito-sintetico';
    api.login.and.returnValue(of({ accessToken: restrita, conta: plena, etapa: 'VALIDAR_MFA' }));
    servico.login(conta.email, 'fixture').subscribe();
    expect(servico.etapaMfa).toBe('VALIDAR_MFA');
    expect(estado.salvarTokens).not.toHaveBeenCalled();
    expect(rota.navigateByUrl).not.toHaveBeenCalled();
    const accessToken = fixtureToken();
    api.validarMfa.and.returnValue(of({ accessToken, conta: plena, etapa: 'SESSAO_COMPLETA' }));
    servico.validarMfa('codigo-sintetico', false).subscribe();
    expect(api.validarMfa).toHaveBeenCalledOnceWith(restrita, 'codigo-sintetico', false);
    expect(estado.salvarTokens).toHaveBeenCalledOnceWith(accessToken);
    expect(servico.etapaMfa).toBeNull();
    expect(servico.exigeReautenticacao).toBeTrue();
  });

  it('somente persiste a sessão ao concluir o armazenamento dos códigos de recuperação', () => {
    const { servico, api, rota, estado } = montar();
    const plena = { ...conta, trocaObrigatoria: false, mfaObrigatorio: true, mfaConfigurado: true };
    api.login.and.returnValue(of({ accessToken: 'desafio-sintetico', conta: plena, etapa: 'CONFIGURAR_MFA' }));
    servico.login(conta.email, 'fixture', true, '/empresas').subscribe();
    const sessao = { accessToken: fixtureToken(), tokenType: 'Bearer', expiresInMinutes: 15, conta: plena, etapa: 'SESSAO_COMPLETA' as const };
    api.confirmarMfa.and.returnValue(of({ sessao, codigosRecuperacao: ['codigo-sintetico'] }));
    servico.confirmarMfa('codigo-de-teste').subscribe();
    expect(estado.salvarTokens).not.toHaveBeenCalled();
    expect(rota.navigateByUrl).not.toHaveBeenCalled();
    servico.concluirMfa(sessao);
    expect(estado.salvarTokens).toHaveBeenCalledOnceWith(sessao.accessToken);
    expect(rota.navigateByUrl).toHaveBeenCalledOnceWith('/empresas');
  });

  it('limpa a sessão após confirmar logout no servidor e preserva-a em falha de rede', () => {
    const { servico, api, toasts } = montar();
    servico.login(conta.email, 'fixture').subscribe();
    api.logout.and.returnValue(throwError(() => ({ status: 0 })));
    servico.logout();
    expect(servico.getToken()).not.toBeNull();
    expect(toasts.error).toHaveBeenCalled();
    api.logout.and.returnValue(of(undefined));
    servico.logout();
    expect(servico.getToken()).toBeNull();
    expect(servico.getUsuarioNome()).toBeNull();
  });

  it('revoga a sessão local após alterar senha e não consulta API com token expirado', () => {
    const { servico, api, rota, estado } = montar();
    servico.login(conta.email, 'fixture').subscribe();
    api.trocarSenha.and.returnValue(of(undefined));
    servico.trocarSenha('fixture', 'fixture nova senha').subscribe();
    expect(servico.getToken()).toBeNull();
    expect(rota.navigateByUrl).toHaveBeenCalledWith('/login');
    estado.salvarTokens('e30.' + btoa(JSON.stringify({ exp: 1 })) + '.fixture');
    servico.carregarConta().subscribe(contaAtual => expect(contaAtual).toBeNull());
    expect(api.me).not.toHaveBeenCalled();
  });
});
