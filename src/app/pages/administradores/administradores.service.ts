import { HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ContaAdmin } from '../../models/conta-admin';
import { ApiService } from '../../services/api.service';

export interface PaginaAdmin {
  itens: ContaAdmin[];
  total: number;
  pagina: number;
  tamanho: number;
}

@Injectable({ providedIn: 'root' })
export class AdministradoresService {
  private readonly caminho = 'api/admin/usuarios';

  constructor(private readonly api: ApiService) {}

  listar(busca: string, ativo: string, pagina: number, tamanho: number) {
    let params = new HttpParams().set('busca', busca).set('pagina', pagina).set('tamanho', tamanho);
    if (ativo !== '') params = params.set('ativo', ativo);
    return this.api.get<PaginaAdmin>(this.caminho, params);
  }

  criar(entrada: { nome: string; email: string; senha: string; ativo: boolean }, prova?: string) {
    return this.api.post<ContaAdmin>(this.caminho, entrada, undefined, this.reauth(prova));
  }

  editar(id: number, entrada: { nome: string; email: string; confirmado: boolean; senhaOperador?: string }, prova?: string) {
    return this.api.put<ContaAdmin>(`${this.caminho}/${id}`, entrada, undefined, this.reauth(prova));
  }

  situacao(id: number, ativo: boolean, prova?: string) {
    return this.api.patch<ContaAdmin>(`${this.caminho}/${id}/ativo`, { ativo, confirmado: true }, undefined, this.reauth(prova));
  }

  redefinir(id: number, senhaOperador: string, novaSenha: string, prova?: string) {
    return this.api.put<void>(`${this.caminho}/${id}/senha`, { senhaOperador, novaSenha, confirmado: true }, undefined, this.reauth(prova));
  }
  private reauth(prova?: string): HttpHeaders | undefined {
    return prova ? new HttpHeaders({ 'X-Admin-Reauth': prova }) : undefined;
  }
}
