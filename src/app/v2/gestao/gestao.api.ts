import { HttpContext, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { ApiService } from '../../services/api.service';
import { LOCAL_HTTP_LOADING } from '../../interceptors/loading.interceptor';

export type AreaGestao = 'usuarios' | 'chamados' | 'atividades';
export type FiltrosGestao = Record<string, string>;

interface Pagina<T> {
  itens: T[];
  pagina: number;
  tamanho: number;
  totalItens: number;
  temProxima?: boolean;
  totalPaginas?: number;
}

export interface UsuarioEmpresa {
  id: number;
  empresaId: number;
  nome: string;
  email: string | null;
  perfil: string | null;
  habilitado: boolean;
  proprietario: boolean;
}

export interface DetalheUsuario {
  usuario: UsuarioEmpresa;
  empresaAtiva: boolean;
  acessoComercial: boolean;
  permissoesDoPerfil: string[];
  autenticacao: string;
  sessoes: string;
}

export type OperacaoSeguranca = 'HABILITAR' | 'DESABILITAR' | 'REVOGAR_SESSOES' | 'SOLICITAR_RECUPERACAO' | 'EXIGIR_TROCA_SENHA' | 'SOLICITAR_VERIFICACAO_EMAIL';
export type MotivoSeguranca = 'SOLICITACAO_TITULAR' | 'INCIDENTE' | 'REGULARIZACAO' | 'ADMINISTRACAO';

export type ImpedimentoRecuperacao = 'IDENTIDADE_INATIVA' | 'SEM_VINCULO_EMPRESARIAL' |
  'EMPRESA_INATIVA' | 'SEM_CREDENCIAL_LOCAL' | 'EMAIL_AUSENTE' | 'EMAIL_NAO_VERIFICADO' |
  'EMAIL_NAO_EXCLUSIVO' | 'CANAL_EMAIL_INDISPONIVEL' |
  'RECUPERACAO_EM_ANDAMENTO' | 'INTERVALO_RECUPERACAO';

export type EstadoEnvioRecuperacao = 'PENDENTE' | 'PROCESSANDO' | 'FALHA_TEMPORARIA' |
  'FALHA_DEFINITIVA' | 'INCERTA' | 'ACEITA_SMTP' | 'EXPIRADA' | 'INVALIDADA';

export interface SegurancaUsuario {
  verificacaoEmail?: {
    disponivel: boolean;
    provaVigente: boolean;
    destinoMascarado: string | null;
    ultimoEnvio: EstadoEnvioRecuperacao | null;
  };
  versao: number;
  habilitado: boolean;
  proprietario: boolean;
  metodos: ('SENHA' | 'GOOGLE')[];
  ultimoLogin: string | null;
  sessoesVigentes?: number | null;
  recuperacaoDisponivel: boolean;
  impedimentosRecuperacao?: ImpedimentoRecuperacao[];
  ultimoEnvioRecuperacao?: EstadoEnvioRecuperacao;
  desabilitacaoDisponivel?: boolean;
  emailVerificado?: boolean;
  canalEmailDisponivel?: boolean;
  trocaSenhaObrigatoria?: boolean;
  exigenciaTrocaDisponivel?: boolean;
  destinoRecuperacaoMascarado?: string;
}

export type CanalRegularizacao = 'EMAIL_CADASTRADO' | 'USERNAME_CADASTRADO' | 'NOVO_EMAIL';
export type AcaoRegularizacao = 'REGISTRAR' | 'APROVAR' | 'EMITIR' | 'CANCELAR';
export type MotivoRegularizacao = 'GOOGLE_LEGADO' | 'COLISAO' | 'SEM_METODO' | 'SEM_CANAL_VERIFICADO' | 'PERDA_ACESSO_EMAIL';
export type EstadoRegularizacao = 'DISPONIVEL' | 'REGISTRADO' | 'APROVADO' | 'PROVA_EMITIDA' |
  'CONCLUIDO' | 'EXPIRADO' | 'BLOQUEADO' | 'NAO_NECESSARIA' | 'CANCELADO';
export interface RegularizacaoUsuario {
  caso: string | null;
  versao: number;
  estado: EstadoRegularizacao;
  problema: string | null;
  canais: CanalRegularizacao[];
  acaoDisponivel: AcaoRegularizacao | null;
  expiraEm: string | null;
  alteracaoEmailDisponivel?: boolean;
  cancelamentoDisponivel?: boolean;
  novoEmailProposto?: string;
}

export interface ComandoRegularizacao {
  acao: AcaoRegularizacao;
  caso: string | null;
  versao: number;
  confirmado: boolean;
  motivo?: MotivoRegularizacao;
  canal?: CanalRegularizacao;
  titularidade?: string;
  vinculo?: string;
  evidenciaIndependente?: string;
  aprovacao?: string;
  novoEmail?: string;
}

export interface EventoSeguranca {
  tipo: string;
  ocorreuEm: string;
  correlacao?: string;
  estadoEnvio?: EstadoEnvioRecuperacao;
}

export interface Chamado {
  id: number;
  empresaId: number;
  empresaNome: string | null;
  assunto: string;
  categoria: string;
  prioridade: string;
  status: string;
  usuarioSolicitanteId: number;
  usuarioSolicitanteNome: string | null;
  atualizadoEm: string;
  criadoEm: string;
}

export interface Conversa extends Chamado {
  mensagens: { id: number; autorNome: string; autorTipo: string; interna: boolean; criadaEm: string; mensagem: string }[];
}
export interface MudancaChamado {
  evento: { id: number; ocorridoEm: string; administradorNome: string };
  metadados: { status: string; statusAnterior?: string };
}

export interface Atividade {
  id: number;
  empresaId: number | null;
  empresaNome: string | null;
  titulo: string;
  detalhe: string;
  tipo: string;
  categoriaAcompanhamento: string | null;
  usuarioNome: string | null;
  ocorreuEm: string;
}

export interface ResumoGestao {
  chamadosAbertos: number;
  ultimoAcompanhamento: { titulo: string; ocorreuEm: string } | null;
}

export interface NovoAcompanhamento {
  categoria: string;
  titulo: string;
  descricao: string;
  ocorreuEm: string;
}

export type RegistroGestao = UsuarioEmpresa | Chamado | Atividade;

@Injectable({ providedIn: 'root' })
export class GestaoApi {
  private readonly api = inject(ApiService);
  private readonly contexto = new HttpContext().set(LOCAL_HTTP_LOADING, true);

  listar(area: AreaGestao, empresa: number | null, pagina: number, tamanho: number, busca: string, filtros: FiltrosGestao) {
    const url = area === 'atividades' && empresa === null ? 'api/admin/atividades/pagina' : this.rota(area, empresa);
    const params = new HttpParams({ fromObject: { ...filtros, pagina, tamanho, ...(busca ? { busca } : {}) } });
    return this.api.get<Pagina<RegistroGestao>>(url, params, this.contexto).pipe(map(dados => ({
      ...dados, temProxima: dados.temProxima ?? dados.pagina + 1 < (dados.totalPaginas ?? 0),
    })));
  }

  usuario(empresa: number, usuario: number) {
    return this.api.get<DetalheUsuario>(this.rota('usuarios', empresa) + '/' + usuario, undefined, this.contexto);
  }

  segurancaUsuario(empresa: number, usuario: number) {
    return this.api.get<SegurancaUsuario>(this.rota('usuarios', empresa) + '/' + usuario + '/seguranca', undefined, this.contexto);
  }

  operarSeguranca(empresa: number, usuario: number, versao: number, operacao: OperacaoSeguranca, motivo: MotivoSeguranca, prova?: string) {
    return this.api.post<{ antes: boolean; depois: boolean; versao: number; correlacao: string }>(
      this.rota('usuarios', empresa) + '/' + usuario + '/operacoes-seguranca', { versao, operacao, motivo, confirmado: true }, undefined, prova ? new HttpHeaders({ 'X-Admin-Reauth': prova }) : undefined,
    );
  }

  regularizacaoUsuario(empresa: number, usuario: number) {
    return this.api.get<RegularizacaoUsuario>(this.rota('usuarios', empresa) + '/' + usuario + '/regularizacao-assistida',
      undefined, this.contexto);
  }

  operarRegularizacao(empresa: number, usuario: number, comando: ComandoRegularizacao, prova?: string) {
    return this.api.post<{ caso: string; estado: EstadoRegularizacao; correlacao: string }>(
      this.rota('usuarios', empresa) + '/' + usuario + '/regularizacao-assistida', comando, undefined,
      prova ? new HttpHeaders({ 'X-Admin-Reauth': prova }) : undefined);
  }

  historicoSeguranca(empresa: number, usuario: number, pagina: number) {
    return this.api.get<EventoSeguranca[]>(this.rota('usuarios', empresa) + '/' + usuario + '/historico-seguranca',
      new HttpParams({ fromObject: { pagina, limite: 30 } }), this.contexto);
  }

  chamado(empresa: number | null, chamado: number) {
    return this.api.get<Conversa>(this.rota('chamados', empresa) + '/' + chamado, undefined, this.contexto);
  }

  historico(empresa: number | null, chamado: number) {
    return this.api.get<MudancaChamado[]>(this.rota('chamados', empresa) + '/' + chamado + '/historico', undefined, this.contexto);
  }

  responder(empresa: number | null, chamado: number, mensagem: string, interna: boolean) {
    return this.api.post<Conversa>(this.rota('chamados', empresa) + '/' + chamado + '/mensagens', { mensagem, interna });
  }

  mudarSituacao(empresa: number | null, chamado: number, statusAnterior: string, status: string) {
    return this.api.patch<Conversa>(this.rota('chamados', empresa) + '/' + chamado + '/status', { statusAnterior, status });
  }

  registrar(empresa: number, dados: NovoAcompanhamento) {
    return this.api.post<Atividade>(this.rota('atividades', empresa), dados);
  }

  resumo(empresa: number) {
    return this.api.get<ResumoGestao>(`api/admin/empresas/${empresa}/gestao/resumo`, undefined, this.contexto);
  }

  private rota(area: AreaGestao, empresa: number | null): string {
    return empresa === null ? 'api/admin/suporte/chamados' : `api/admin/empresas/${empresa}/${area}`;
  }
}

export const statusChamado = {
  ABERTO: 'Aberto', EM_ANALISE: 'Em análise', AGUARDANDO_CLIENTE: 'Aguardando cliente',
  RESPONDIDO: 'Respondido', RESOLVIDO: 'Resolvido', FECHADO: 'Fechado',
};
export const prioridadeChamado = { BAIXA: 'Baixa', MEDIA: 'Média', ALTA: 'Alta', URGENTE: 'Urgente' };
export const categoriaChamado = {
  DUVIDA: 'Dúvida', ERRO: 'Erro', FINANCEIRO: 'Financeiro', SUGESTAO: 'Sugestão', ACESSO: 'Acesso', OUTRO: 'Outro',
};
export const tiposAtividade = {
  ACOMPANHAMENTO: 'Acompanhamento manual', COMERCIAL: 'Evento comercial', SUPORTE: 'Evento de suporte',
  ONBOARDING: 'Onboarding', ACESSO: 'Acesso', DEPLOY: 'Atualização',
};
export const categoriasAcompanhamento = {
  CONTATO: 'Contato', DEMONSTRACAO: 'Demonstração', ACOMPANHAMENTO: 'Acompanhamento', OBSERVACAO: 'Observação',
};
export const rotuloGestao = (opcoes: Record<string, string>, codigo: string): string => opcoes[codigo] ?? codigo;
