import { HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { AdminLoginResposta, ContaAdmin } from '../models/conta-admin';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  constructor(private readonly api: ApiService) {}

  login(email: string, password: string) {
    return this.api.post<AdminLoginResposta>('admin/auth/login', { email, password });
  }

  configurarMfa(bearer: string) {
    return this.api.post<{ segredo: string; uri: string; qrCode?: string }>('api/admin/auth/mfa/configurar', {}, undefined,
      this.bearer(bearer));
  }

  confirmarMfa(bearer: string, codigo: string) {
    return this.api.post<{ sessao: AdminLoginResposta; codigosRecuperacao: string[] }>('api/admin/auth/mfa/confirmar',
      { codigo }, undefined, this.bearer(bearer));
  }

  validarMfa(bearer: string, codigo: string, recuperacao: boolean) {
    return this.api.post<AdminLoginResposta>('api/admin/auth/mfa/validar', { codigo, recuperacao }, undefined,
      this.bearer(bearer));
  }

  reautenticar(senha: string, codigo: string, metodo: string, caminho: string) {
    return this.api.post<{ prova: string }>('api/admin/auth/reauth', { senha, codigo, metodo, caminho });
  }

  regenerarMfa(prova: string) {
    return this.api.post<{ codigosRecuperacao: string[] }>('api/admin/auth/mfa/regenerar', {}, undefined,
      new HttpHeaders({ 'X-Admin-Reauth': prova }));
  }

  rotacionarMfa(prova: string) {
    return this.api.post<AdminLoginResposta>('api/admin/auth/mfa/rotacionar', {}, undefined,
      new HttpHeaders({ 'X-Admin-Reauth': prova }));
  }

  private bearer(token: string): HttpHeaders {
    return new HttpHeaders({ Authorization: 'Bearer ' + token });
  }

  me() {
    return this.api.get<ContaAdmin>('api/admin/auth/me');
  }

  logout() {
    return this.api.post<void>('api/admin/auth/logout', {});
  }

  trocarSenha(senhaAtual: string, novaSenha: string, prova?: string) {
    return this.api.put<void>('api/admin/auth/senha', { senhaAtual, novaSenha }, undefined, prova ? new HttpHeaders({ 'X-Admin-Reauth': prova }) : undefined);
  }
}
