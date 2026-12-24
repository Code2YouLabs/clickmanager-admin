import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { AdminLoginResposta, ContaAdmin } from '../models/conta-admin';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  constructor(private readonly api: ApiService) {}

  login(email: string, password: string) {
    return this.api.post<AdminLoginResposta>('admin/auth/login', { email, password });
  }

  me() {
    return this.api.get<ContaAdmin>('api/admin/auth/me');
  }

  logout() {
    return this.api.post<void>('api/admin/auth/logout', {});
  }

  trocarSenha(senhaAtual: string, novaSenha: string) {
    return this.api.put<void>('api/admin/auth/senha', { senhaAtual, novaSenha });
  }
}
