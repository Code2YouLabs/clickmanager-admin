import { HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { LOCAL_HTTP_LOADING } from '../../interceptors/loading.interceptor';
import { ApiService } from '../../services/api.service';
import { ConsultaGlobal } from '../global/consulta-global';
import { Objeto, TipoModelo } from './biblioteca-template';

export const tiposModelo = { PRODUTO: 'Produto', SERVICO: 'Serviço' };
export const operacoes = { PUBLICAR: 'Publicar', DESPUBLICAR: 'Despublicar', ATIVAR: 'Ativar', DESATIVAR: 'Desativar' };
export type Operacao = keyof typeof operacoes;

export interface Modelo {
  id: number;
  tipo: TipoModelo;
  codigo: string;
  nome: string;
  segmento: 'GRAFICA';
  categoria: string | null;
  ativo: boolean;
  publicado: boolean;
  atualizadoEm: string;
}
export interface DetalheModelo {
  item: Modelo;
  descricao: string | null;
  versao: number;
  revisao: number;
  criadoEm: string;
  configuracao: Objeto | null;
  editavel: boolean;
  motivoEdicaoIndisponivel: string | null;
}
export interface ConteudoModelo {
  codigo: string;
  nome: string;
  descricao: string | null;
  revisao: number | null;
  configuracao: Objeto;
}

@Injectable({ providedIn: 'root' })
export class BibliotecaApi {
  private readonly api = inject(ApiService);
  private readonly base = 'api/admin/biblioteca';
  private readonly local = new HttpContext().set(LOCAL_HTTP_LOADING, true);

  listar(consulta: ConsultaGlobal) {
    const params = new HttpParams({ fromObject: {
      ...consulta.filtros, busca: consulta.busca, pagina: consulta.pagina, tamanho: consulta.tamanho,
    } });
    return this.api.get<{ itens: Modelo[]; totalItens: number; pagina: number; tamanho: number }>(
      this.base + '/itens', params, this.local,
    ).pipe(map(pagina => ({
      ...pagina, itens: pagina.itens.map(item => ({ ...item, ref: item.id, id: `${item.tipo}:${item.id}` })),
    })));
  }

  detalhe(tipo: TipoModelo, id: number) {
    return this.api.get<DetalheModelo>(`${this.base}/${tipo}/${id}`, undefined, this.local);
  }

  salvar(tipo: TipoModelo, id: number | null, conteudo: ConteudoModelo) {
    return id === null ? this.api.post<DetalheModelo>(`${this.base}/${tipo}`, conteudo)
      : this.api.put<DetalheModelo>(`${this.base}/${tipo}/${id}`, conteudo);
  }

  disponibilidade(modelo: DetalheModelo, operacao: Operacao) {
    const { id, tipo } = modelo.item;
    return this.api.patch<DetalheModelo>(`${this.base}/${tipo}/${id}/disponibilidade`, { operacao, revisao: modelo.revisao });
  }
}
