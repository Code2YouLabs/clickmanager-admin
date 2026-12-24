import { HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { LOCAL_HTTP_LOADING } from '../../interceptors/loading.interceptor';
import { ApiService } from '../../services/api.service';
import { IntervaloCivil } from '../periodo-civil';

export interface EventoAuditoria {
  id: number;
  administradorId: number | null;
  administradorNome: string | null;
  tipoAtor: 'ADMINISTRADOR' | 'SISTEMA' | 'ANONIMO';
  empresaId: number | null;
  acao: string;
  categoria: string | null;
  recurso: string;
  recursoId: number | null;
  resultado: string;
  ocorridoEm: string;
  correlacaoId: string | null;
}
export type ValorAuditoria = boolean | string | number | null;
export type CamposAuditoria = Record<string, ValorAuditoria>;
export interface DetalheAuditoria {
  evento: EventoAuditoria;
  empresaDisponivel: boolean;
  metadados: Record<string, ValorAuditoria | CamposAuditoria>;
}

@Injectable({ providedIn: 'root' })
export class AuditoriaApi {
  private readonly api = inject(ApiService);
  private readonly contexto = new HttpContext().set(LOCAL_HTTP_LOADING, true);

  listar(empresa: number | null, periodo: IntervaloCivil, pagina: number, tamanho: number,
    busca: string, filtros: Record<string, string>) {
    const params = new HttpParams({ fromObject: { ...filtros, de: periodo.inicio, ate: periodo.fim, pagina, tamanho,
      ...(busca ? { busca } : {}) } });
    return this.api.get<{ itens: EventoAuditoria[]; pagina: number; tamanho: number; total: number }>(
      this.rota(empresa), params, this.contexto,
    ).pipe(map(dados => ({ ...dados, totalItens: dados.total, temProxima: (dados.pagina + 1) * dados.tamanho < dados.total })));
  }

  detalhe(empresa: number | null, id: number) {
    return this.api.get<DetalheAuditoria>(this.rota(empresa) + '/' + id, undefined, this.contexto);
  }

  private rota(empresa: number | null): string {
    return empresa === null ? 'api/admin/auditoria' : `api/admin/empresas/${empresa}/auditoria`;
  }
}
