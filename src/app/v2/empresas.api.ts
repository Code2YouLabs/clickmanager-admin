import { HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, catchError, map, of, startWith } from 'rxjs';
import { LOCAL_HTTP_LOADING } from '../interceptors/loading.interceptor';
import { AdminEmpresaAdocaoResponse } from '../pages/empresas/models/admin-empresa.model';
import { ApiService } from '../services/api.service';
import { Consulta, EmpresaDetalhe, PaginaEmpresas, ResumoEmpresas } from './empresa.model';

export type Recurso<T> =
  | { estado: 'carregando' }
  | { estado: 'pronto'; dados: T }
  | { estado: 'erro'; status: number | undefined };

export function carregar<T>(origem: Observable<T>): Observable<Recurso<T>> {
  return origem.pipe(
    map((dados): Recurso<T> => ({ estado: 'pronto', dados })),
    catchError((erro: { status?: number }) => of<Recurso<T>>({ estado: 'erro', status: erro?.status })),
    startWith<Recurso<T>>({ estado: 'carregando' }),
  );
}

@Injectable({ providedIn: 'root' })
export class EmpresasApi {
  private readonly api = inject(ApiService);
  private readonly endpoint = 'api/admin/empresas';

  listar(consulta: Consulta) {
    const params = new HttpParams({ fromObject: {
      pagina: consulta.pagina, tamanho: consulta.tamanho,
      ...(consulta.busca ? { busca: consulta.busca } : {}), ...consulta.filtros,
    } });
    return this.get<PaginaEmpresas>('', params);
  }

  resumo() {
    return this.get<ResumoEmpresas>('/resumo', new HttpParams().set('incluirIndicadores', true));
  }

  detalhe(id: number) {
    return this.get<EmpresaDetalhe>(`/${id}`);
  }

  adocao(id: number) {
    return this.get<AdminEmpresaAdocaoResponse>(`/${id}/adocao`);
  }

  private get<T>(sufixo: string, params?: HttpParams): Observable<T> {
    return this.api.get<T>(`${this.endpoint}${sufixo}`, params, new HttpContext().set(LOCAL_HTTP_LOADING, true));
  }
}
