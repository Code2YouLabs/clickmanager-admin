import { HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { LOCAL_HTTP_LOADING } from '../../interceptors/loading.interceptor';
import { ApiService } from '../../services/api.service';

export type OperacaoModulo = 'CONCEDER' | 'CONCEDER_E_HABILITAR' | 'REVOGAR' | 'HABILITAR' | 'DESABILITAR';

export const operacoes: Record<OperacaoModulo, { titulo: string; efeito: string }> = {
  CONCEDER: { titulo: 'Conceder direito', efeito: 'A empresa passa a ter o direito de uso. A habilitação pode ser feita depois.' },
  CONCEDER_E_HABILITAR: { titulo: 'Conceder e habilitar', efeito: 'Concede o direito e habilita o módulo. O envio ainda depende da configuração, do acesso da empresa e das permissões.' },
  REVOGAR: { titulo: 'Revogar direito', efeito: 'Retira o direito de uso e desabilita o módulo. Mensagens ainda não transmitidas são encerradas. Conexão, configuração e histórico são preservados.' },
  HABILITAR: { titulo: 'Habilitar', efeito: 'Habilita o módulo para novas operações. Mensagens encerradas permanecem no histórico.' },
  DESABILITAR: { titulo: 'Desabilitar', efeito: 'Suspende novos envios e encerra mensagens ainda não transmitidas. A empresa mantém o direito de uso, a conexão e o histórico.' },
};

export const motivos = {
  SOLICITACAO_EMPRESA: 'Solicitação da empresa',
  REGULARIZACAO: 'Regularização',
  SEGURANCA: 'Segurança',
  ATENDIMENTO: 'Atendimento',
} as const;
export type MotivoModulo = keyof typeof motivos;

export const situacoes = {
  SEM_DIREITO: 'Sem direito de uso', DESABILITADO: 'Desabilitado', BLOQUEIO_COMERCIAL: 'Acesso à plataforma bloqueado',
  AGUARDA_CONFIGURACAO: 'Aguardando configuração', INDISPONIVEL: 'Indisponível', CONECTADO: 'Operacional',
  CONEXAO_NAO_CONFIRMADA: 'Conexão não confirmada', ENVIO_PAUSADO: 'Envios pausados', RESULTADO_INCERTO: 'Resultado incerto',
} as const;

export interface ModuloEmpresa {
  codigo: string;
  nome: string;
  descricao: string;
  disponivel: boolean;
  compativel: boolean;
  direitoConcedido: boolean;
  origem: 'LEGADO' | 'ADMINISTRATIVA' | null;
  habilitado: boolean;
  acessoPlataforma: boolean;
  gestaoAdministrativa: boolean;
  situacao: keyof typeof situacoes;
  versao: string;
}

export interface DiagnosticoModulo {
  conexao: string;
  observadaEm: string | null;
  automacoesConfiguradas: boolean;
  inicioPeriodo: string;
  fimPeriodo: string;
  pendentes: number;
  aceitasPeloProvedor: number;
  falhas: number;
  incertas: number;
}

export interface EventoModulo {
  evento: { id: number; administradorNome: string; ocorridoEm: string; correlacaoId: string };
  metadados: { operacao: OperacaoModulo; motivo: MotivoModulo;
    antes: Pick<ModuloEmpresa, 'direitoConcedido' | 'habilitado'>;
    depois: Pick<ModuloEmpresa, 'direitoConcedido' | 'habilitado'> };
}

@Injectable({ providedIn: 'root' })
export class ModulosApi {
  private readonly api = inject(ApiService);

  listar(empresa: number) { return this.get<ModuloEmpresa[]>(this.url(empresa)); }
  detalhe(empresa: number, modulo: string) { return this.get<ModuloEmpresa>(this.url(empresa, modulo)); }
  diagnostico(empresa: number, modulo: string) {
    return this.get<DiagnosticoModulo>(this.url(empresa, modulo) + '/diagnostico');
  }
  historico(empresa: number, modulo: string, pagina: number, tamanho: number) {
    return this.get<{ itens: EventoModulo[]; pagina: number; tamanho: number; temProxima: boolean }>(
      this.url(empresa, modulo) + '/historico', new HttpParams({ fromObject: { pagina, tamanho } }));
  }
  alterar(empresa: number, modulo: string, operacao: OperacaoModulo, motivo: MotivoModulo, versao: string) {
    return this.api.post<{ mudou: boolean }>(this.url(empresa, modulo) + '/operacoes',
      { operacao, motivo, versao });
  }

  private url(empresa: number, modulo?: string) {
    return 'api/admin/empresas/' + empresa + '/modulos' + (modulo ? '/' + encodeURIComponent(modulo) : '');
  }
  private get<T>(url: string, params?: HttpParams) { return this.api.get<T>(url, params, this.contexto()); }
  private contexto() { return new HttpContext().set(LOCAL_HTTP_LOADING, true); }
}
