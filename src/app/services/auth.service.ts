import { Injectable } from '@angular/core';
import { AdminLoginResposta, ContaAdmin, EtapaAdmin } from '../models/conta-admin';
import { ToastrService } from './toastr.service';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { Usuario } from '../models/usuario/usuario.model';
import { AuthApiService } from './auth-api.service';
import { AuthTokenStorageService } from './auth-token-storage.service';
import { AuthTokens } from '../models/auth-tokens.interface';
import { decodeToken } from '../utils/token.util';
import { JwtPayload } from '../pages/authentication/jwt-payload.interface';
import { BillingStateService } from '../pages/billing/services/billing-state.service';
import { FeatureFlagService } from './feature-flag.service';
import { DESTINO_ADMIN, destinoAdmin, entradaAdmin } from './destino-admin';

const ADMIN_EMPRESA = 'ADMIN_EMPRESA';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private jwtPayload: JwtPayload | null = null;
  private contaSubject = new BehaviorSubject<ContaAdmin | null>(null);
  readonly conta$ = this.contaSubject.asObservable();
  private usuarioSubject = new BehaviorSubject<Usuario | null>(null);
  readonly usuario$ = this.usuarioSubject.asObservable();

  private pendente: { sessao: AdminLoginResposta; lembrar: boolean; destino: string } | null = null;

  get etapaMfa(): EtapaAdmin | null {
    return this.pendente?.sessao.etapa ?? null;
  }

  get exigeReautenticacao(): boolean {
    const conta = this.contaSubject.value;
    return conta?.mfaObrigatorio === true || conta?.mfaConfigurado === true;
  }

  constructor(
    private authApi: AuthApiService,
    private tokenStorage: AuthTokenStorageService,
    private router: Router,
    private billingState: BillingStateService,
    private featureFlagService: FeatureFlagService,
    private toastr: ToastrService
  ) {
    this.initJwt();
  }

  login(email: string, password: string, lembrar = false, destino = DESTINO_ADMIN): Observable<ContaAdmin> {
    return this.authApi.login(email, password).pipe(
      map(tokens => {
        this.receberLogin(tokens, lembrar, destino);
        return tokens.conta;
      })
    );
  }

  receberLogin(tokens: AdminLoginResposta, lembrar = false, destino = DESTINO_ADMIN): void {
    this.limparSessao();
    if (tokens.etapa === 'CONFIGURAR_MFA' || tokens.etapa === 'VALIDAR_MFA' || tokens.etapa === 'RECUPERAR_MFA') {
      this.pendente = { sessao: tokens, lembrar, destino };
      return;
    }
    this.pendente = null;
    lembrar ? this.tokenStorage.usarLocalStorage() : this.tokenStorage.usarSessionStorage();
    this.tokenStorage.salvarTokens(tokens.accessToken);
    this.initJwt();
    this.atualizarConta(tokens.conta);
    const rota = destinoAdmin(destino);
    void this.router.navigateByUrl(tokens.conta.trocaObrigatoria ? entradaAdmin('/alterar-senha', rota) : rota);
  }

  configurarMfa() {
    return this.authApi.configurarMfa(this.provaMfa());
  }

  validarMfa(codigo: string, recuperacao: boolean) {
    return this.authApi.validarMfa(this.provaMfa(), codigo, recuperacao).pipe(tap(tokens => {
      const pendente = this.pendente;
      if (pendente) this.receberLogin(tokens, pendente.lembrar, pendente.destino);
    }));
  }

  confirmarMfa(codigo: string) {
    return this.authApi.confirmarMfa(this.provaMfa(), codigo);
  }

  concluirMfa(sessao: AdminLoginResposta): void {
    const pendente = this.pendente;
    if (pendente) this.receberLogin(sessao, pendente.lembrar, pendente.destino);
  }

  cancelarMfa(): void {
    this.pendente = null;
  }

  reautenticar(senha: string, codigo: string, metodo: string, caminho: string) {
    return this.authApi.reautenticar(senha, codigo, metodo, caminho);
  }

  regenerarMfa(prova: string) {
    return this.authApi.regenerarMfa(prova);
  }

  rotacionarMfa(prova: string) {
    return this.authApi.rotacionarMfa(prova).pipe(tap(tokens => {
      this.receberLogin(tokens);
      void this.router.navigateByUrl('/login');
    }));
  }

  private provaMfa(): string {
    if (!this.pendente) throw new Error('Sessão de verificação indisponível.');
    return this.pendente.sessao.accessToken;
  }

  carregarConta(): Observable<ContaAdmin | null> {
    const token = this.getToken();
    if (!token || this.isAccessTokenExpired(token)) {
      this.limparSessao();
      return of(null);
    }
    return this.authApi.me().pipe(map(conta => {
      if (this.getToken() !== token) return null;
      this.atualizarConta(conta);
      return conta;
    }));
  }

  carregarUsuarioCompleto(): Observable<Usuario | null> {
    return this.carregarConta().pipe(map(conta => conta ? this.usuarioSubject.value : null));
  }

  logout(): void {
    if (!this.getToken()) {
      this.encerrarSessaoLocal();
      return;
    }
    this.authApi.logout().subscribe({
      next: () => this.encerrarSessaoLocal(),
      error: (erro) => {
        if (erro?.status !== 401) {
          this.toastr.error('Não foi possível encerrar a sessão. Tente novamente.');
        }
      },
    });
  }

  trocarSenha(senhaAtual: string, novaSenha: string, continuar?: string | null, prova?: string): Observable<void> {
    const troca = prova ? this.authApi.trocarSenha(senhaAtual, novaSenha, prova) : this.authApi.trocarSenha(senhaAtual, novaSenha);
    return troca.pipe(
      tap(() => {
        this.encerrarSessaoLocal(continuar);
        this.toastr.success('Senha alterada. Entre novamente.');
      })
    );
  }

  encerrarSessaoLocal(continuar?: string | null): void {
    this.limparSessao();
    void this.router.navigateByUrl(entradaAdmin('/login', continuar));
  }

  private limparSessao(): void {
    this.pendente = null;
    this.tokenStorage.limparTokens();
    this.jwtPayload = null;
    this.contaSubject.next(null);
    this.usuarioSubject.next(null);
  }

  private atualizarConta(conta: ContaAdmin): void {
    this.contaSubject.next(conta);
    this.usuarioSubject.next(this.criarUsuarioAdmin());
  }

  temPermissao(permissao: string): boolean {
    if (!this.isAuthenticated()) return false;
    if (this.isAdminEmpresa()) return true;
    const chave = this.normalizeCode(permissao);
    if (!chave) return false;
    return this.getPermissionCodes().some(p => this.normalizeCode(p) === chave);
  }

  temAlgumaPermissao(permissoes: string[]): boolean {
    if (!this.isAuthenticated()) return false;
    return (permissoes || []).some(permissao => this.temPermissao(permissao));
  }

  podeAcessarFuncionalidade(moduloCodigo: string, permissao?: string): boolean {
    if (!this.isAuthenticated()) return false;
    if (!this.isModuloHabilitado(moduloCodigo)) return false;
    if (this.isAdminEmpresa()) return true;
    if (!permissao) return true;
    return this.temPermissao(permissao);
  }

  isAdminEmpresa(): boolean {
    return this.getRoleCodes().some(role => this.normalizeRole(role) === ADMIN_EMPRESA);
  }

  isModuloHabilitado(moduloCodigo: string): boolean {
    const expected = this.normalizeCode(moduloCodigo);
    if (!expected) return false;

    const modules = this.extractEnabledModules(this.billingState.snapshot)
      ?? this.extractEnabledModules(this.jwtPayload);

    if (modules) {
      return modules.some(module => this.normalizeCode(module) === expected);
    }

    return this.featureFlagService.isEnabled(moduloCodigo);
  }

  isAuthenticated(): boolean {
    const token = this.tokenStorage.getToken();
    return !!token && !this.isAccessTokenExpired(token);
  }

  getUsuario(): Usuario {
    const usuario = this.usuarioSubject.value ?? this.criarUsuarioAdmin();
    this.usuarioSubject.next(usuario);
    return usuario;
  }

  getUsuarioNome(): string | null {
    return this.contaSubject.value?.nome ?? null;
  }

  getJwtPayload(): JwtPayload | null {
    return this.jwtPayload;
  }

  getJwtId(): number | null {
    return this.contaSubject.value?.id ?? null;
  }

  getToken(): string | null {
    return this.tokenStorage.getAccessToken();
  }

  getRefreshToken(): string | null {
    return this.tokenStorage.getRefreshToken();
  }

  register(_: string, __: string, ___: string): Observable<any> {
    return throwError(() => new Error('Cadastro admin não disponível neste front.'));
  }

  recuperarSenha(_: string): Observable<void> {
    return throwError(() => new Error('Recuperação de senha admin não disponível neste front.'));
  }

  resetarSenha(_: string, __: string): Observable<void> {
    return throwError(() => new Error('Reset de senha admin não disponível neste front.'));
  }

  verificarSeTemUsuarios(): Observable<boolean> {
    return of(true);
  }

  refreshToken(): Observable<AuthTokens> {
    return throwError(() => new Error('Refresh token admin não disponível.'));
  }

  isAccessTokenExpired(token: string): boolean {
    try {
      const payload = decodeToken(token);
      if (!payload?.exp) {
        return true;
      }

      const now = Math.floor(Date.now() / 1000);
      return payload.exp <= now;
    } catch {
      return true;
    }
  }

  hasValidRefreshToken(): boolean {
    return false;
  }

  private initJwt(): void {
    const token = this.tokenStorage.getToken();
    if (!token) {
      this.jwtPayload = null;
      this.usuarioSubject.next(null);
      return;
    }

    try {
      this.jwtPayload = decodeToken(token);
    } catch {
      this.jwtPayload = null;
    }

  }

  private criarUsuarioAdmin(): Usuario {
    const conta = this.contaSubject.value;
    const nome = conta?.nome || 'Admin';
    const perfilNome = this.getPerfilNome() || 'Administrador';
    return {
      id: conta?.id,
      nome,
      email: conta?.email,
      username: conta?.email,
      perfil: {
        id: 0,
        nome: perfilNome,
        permissoes: this.getPermissionCodes().map((chave, index) => ({
          id: index,
          chave,
          titulo: chave,
          grupo: ''
        }))
      },
      proprietario: this.jwtPayload?.proprietario ?? this.isAdminEmpresa()
    };
  }

  private getPerfilNome(): string | null {
    const perfil = this.jwtPayload?.perfil;
    if (typeof perfil === 'string') return perfil;
    if (perfil && typeof perfil === 'object') {
      return perfil.nome || perfil.codigo || perfil.chave || null;
    }
    return this.getRoleCodes().find(role => this.normalizeRole(role) === ADMIN_EMPRESA) ?? null;
  }

  private getRoleCodes(): string[] {
    const payload = this.jwtPayload as any;
    const roles = [
      ...(Array.isArray(payload?.roles) ? payload.roles : []),
      ...(Array.isArray(payload?.authorities) ? payload.authorities : []),
      payload?.role,
      typeof payload?.perfil === 'string' ? payload.perfil : null,
      payload?.perfil?.nome,
      payload?.perfil?.codigo,
      payload?.perfil?.chave,
    ];

    return roles
      .filter((role): role is string => typeof role === 'string' && !!role.trim())
      .map(role => this.normalizeRole(role));
  }

  private getPermissionCodes(): string[] {
    const payload = this.jwtPayload as any;
    return [
      ...this.extractCodes(payload?.permissoes),
      ...this.extractCodes(payload?.permissions),
      ...this.extractCodes(payload?.authorities)
    ];
  }

  private extractCodes(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value
      .map(item => {
        if (typeof item === 'string') return item;
        if (!item || typeof item !== 'object') return '';
        const raw = item as Record<string, unknown>;
        return String(raw['chave'] ?? raw['codigo'] ?? raw['code'] ?? raw['key'] ?? raw['nome'] ?? '');
      })
      .filter(Boolean);
  }

  private extractEnabledModules(source: unknown): string[] | null {
    if (!source || typeof source !== 'object') return null;
    const raw = source as Record<string, unknown>;
    const candidate =
      raw['modulos'] ??
      raw['modulosHabilitados'] ??
      raw['modules'] ??
      raw['enabledModules'] ??
      raw['features'];

    if (Array.isArray(candidate)) {
      return this.extractCodes(candidate);
    }

    if (candidate && typeof candidate === 'object') {
      return Object.entries(candidate)
        .filter(([, enabled]) => enabled === true)
        .map(([code]) => code);
    }

    return null;
  }

  private normalizeCode(value: string): string {
    return (value || '').trim().toUpperCase().replace(/[-\s]+/g, '_');
  }

  private normalizeRole(value: string): string {
    return this.normalizeCode(value).replace(/^ROLE_/, '');
  }
}
