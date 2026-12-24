import { HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { LOCAL_HTTP_LOADING } from '../../interceptors/loading.interceptor';
import { ApiService } from '../../services/api.service';

export type OperacaoModulo = 'CONCEDER' | 'CONCEDER_E_HABILITAR' | 'REVOGAR' | 'HABILITAR' | 'DESABILITAR';

export const operacoes: Record<OperacaoModulo, { titulo: string; efeito: string }> = {
  CONCEDER: { titulo: 'Conceder direito', efeito: 'A empresa passa a ter o direito de uso. A habilitação pode ser feita depois.' },
  CONCEDER_E_HABILITAR: { titulo: 'Conceder e habilitar', efeito: 'Concede o direito e habilita o módulo. O envio ainda depende da configuração, do acesso da empresa e das permissões.' },
  REVOGAR: { titulo: 'Revogar direito', efeito: 'Retira o direito de uso e desabilita o módulo. Novos envios são bloqueados imediatamente. A limpeza operacional fica programada. Configurações, templates e auditoria são preservados.' },
  HABILITAR: { titulo: 'Habilitar', efeito: 'Habilita o módulo. Se a limpeza já foi concluída, será necessário configurar e parear uma nova conexão.' },
  DESABILITAR: { titulo: 'Desabilitar', efeito: 'A empresa perde acesso imediatamente. Pendências elegíveis continuam por até sete dias. Depois, os dados operacionais são limpos e a instância externa é removida quando a exclusão é confirmada. Configurações, templates e auditoria são preservados.' },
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
  CONEXAO_NAO_CONFIRMADA: 'Conexão não confirmada', ENVIO_PAUSADO: 'Envios pausados', RESULTADO_INCERTO: 'Resultado incerto', OPERACIONAL: 'Acesso liberado',
} as const;

export const estadosLifecycle = {
  RETENCAO: 'Em retenção', LIMPEZA_PENDENTE: 'Limpeza pendente', LIMPANDO: 'Limpeza em processamento',
  FALHA: 'Limpeza não confirmada', CONCLUIDA: 'Limpeza concluída',
} as const;

export interface LifecycleModulo {
  estado: keyof typeof estadosLifecycle;
  desativadaEm: string;
  limparEm: string;
  segundosRestantes: number;
  drenagem: boolean;
  reativacaoDisponivel: boolean;
}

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
  lifecycle?: LifecycleModulo | null;
}

export interface DiagnosticoWhatsApp {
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

export interface DiagnosticoClickTv {
  telas: number; online: number; offline: number; aguardandoAtivacao: number;
  desativadas: number; playlists: number; midias: number;
}

export interface DiagnosticoLinks {
  paginas: number; publicadas: number; linksAtivos: number;
  visualizacoes: number; cliques: number; inicioPeriodo: string; fimPeriodo: string;
}

export type DiagnosticoModulo = DiagnosticoWhatsApp | DiagnosticoClickTv | DiagnosticoLinks;

export function operacaoParaModulo(codigo: string, operacao: OperacaoModulo) {
  if (codigo === 'CLICKWHATSAPP') return operacoes[operacao];
  const efeitos: Record<OperacaoModulo, string> = {
    CONCEDER: 'A empresa passa a ter o direito de uso. A habilitação pode ser feita depois.',
    CONCEDER_E_HABILITAR: 'Concede o direito e habilita o módulo. O acesso depende da situação da empresa e das permissões.',
    HABILITAR: 'Habilita o módulo novamente, preservando as configurações existentes.',
    DESABILITAR: 'Suspende o acesso ao módulo e seu funcionamento externo, sem excluir os dados ou configurações.',
    REVOGAR: 'Retira o direito de uso e desabilita o módulo, sem excluir os dados ou configurações.',
  };
  return { titulo: operacoes[operacao].titulo, efeito: efeitos[operacao] };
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
