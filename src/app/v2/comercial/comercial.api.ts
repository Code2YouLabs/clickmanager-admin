import { GrupoComercial } from './grupos-comerciais';
import { HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { LOCAL_HTTP_LOADING } from '../../interceptors/loading.interceptor';
import { AdminPlanoResponse, AdminSalvarPlanoRequest } from '../../pages/planos/models/admin-plano.model';
import { AdminBeneficioCobrancaResponse } from '../../pages/cobranca-beneficios/models/admin-cobranca-beneficio.model';
import { ApiService } from '../../services/api.service';

export interface Pagina<T> { itens: T[]; pagina: number; tamanho: number; temProxima: boolean; totalItens?: number }
export interface Politica { id: number; habilitada: boolean; dias: number; tolerancia: number }
export interface Experimentacao {
  empresaId: number; empresaNome?: string; politicaId: number | null; inicio: string; fimExclusivo: string;
  tolerancia: number; fase: string; assinaturaLegadaId: number | null; convertidaComPagamento: boolean;
}
export interface Compra {
  id: string; empresaId: number; criadaEm: string; estado: string;
  referenciaExterna: string | null; requerConciliacao: boolean;
  oferta: {
    planoId: number; codigo: string; nome: string; descricao: string | null;
    valorOriginal: number; valorFinal: number; moeda: string; meses: number;
    tolerancia: number; codigoBeneficio: string | null; tipoBeneficio: string | null;
  };
}
export interface Contratacao {
  id: number; empresaId: number; compra: Compra | null; origem: string;
  inicio: string; fimExclusivo: string; tolerancia: number; confirmadaEm: string; fase: string;
}
export interface Evidencia { confirmadaEm: string | null; recebidaEm: string | null; contratacaoId: number | null }
export interface Aplicacao {
  id: number; codigo: string; nome: string; tipo: string; descontoCentavos: number | null; percentual: number | null;
  validadeInicio: string | null; validadeFim: string | null; planoId: number | null; plano: string | null;
  aplicadoPor: string | null; observacao: string | null; aplicadoEm: string; utilizadoEm: string | null;
  ativo: boolean; reservada: boolean;
}
export interface Diagnostico {
  possuiLegado: boolean; possuiLegadoNaoConciliado: boolean;
  decisao: {
    estado: string; origens: string[]; ultimoDiaRegular: string | null; ultimoDiaTolerado: string | null;
    proximoBloqueio: string | null; diasParaVencer: number; aviso: boolean; motivo: string | null;
  };
}
export interface ResumoComercial { acesso: Diagnostico; experimentacao: Experimentacao | null }
export interface VisaoEmpresaComercial extends ResumoComercial {
  ultimaContratacao: Contratacao | null;
  ultimaCompra: Compra | null;
  requerConciliacao: boolean;
  jornadaHabilitada: boolean;
}
export interface CoorteComercial {
  mes: string; trials: number; pagas: number; gratuitas: number; emObservacao: number;
  emExperimentacao: number; encerradasSemCompra: number; pagasAposTrial: number;
  trialsMaduros: number; pagasMaduras: number; conversaoMadura: number | null; medianaDiasAteCompra: number | null;
}
export interface FinanceiroComercial {
  moeda: string; contratado: number | null; confirmado: number | null; recebidoBruto: number | null;
  descontos: number | null; isencoes: number | null;
}
export interface OcorrenciaComercial {
  id: string; empresaId: number; compraId: string; contratacaoId: number | null; tipo: string;
  ocorridaEm: string; valorComprovado: number | null; moeda: string | null; revisao: string;
}
export interface ParecerFinanceiro { analise: string; motivo: string; evidencia: string }
export interface RevisaoFinanceira {
  ocorrencia: OcorrenciaComercial; compra: Compra; fatos: Evidencia; contratacao: Contratacao | null;
  encerramento: { parecer: ParecerFinanceiro; administradorId: number; encerradaEm: string } | null;
}
export interface PainelComercial {
  referencia: string; desde: string; ateExclusivo: string; horizonteDias: number;
  carteira: Record<GrupoComercial, number>; movimentos: Record<string, number>;
  coortes: CoorteComercial[]; financeiro: FinanceiroComercial[];
}
export interface Concessao {
  id: number; empresaId: number; inicio: string; fimExclusivo: string; motivo: string; observacao: string | null;
  administradorId: number; criadaEm: string; revogadaEm: string | null; revogadaPor: number | null; motivoRevogacao: string | null;
}
export interface NovaConcessao { chave: string; dias: number; motivo: string; observacao: string | null }
export type PlanoComercial = AdminPlanoResponse & { tolerancia: number | null };
export type Filtros = Readonly<Record<string, string>>;

@Injectable({ providedIn: 'root' })
export class ComercialApi {
  private readonly api = inject(ApiService);
  private readonly base = 'api/admin/comercial';

  capacidadeBeneficios(empresa: number) {
    return this.get<{ habilitada: boolean }>(`/empresas/${empresa}/beneficios/capacidade`);
  }
  elegibilidadeBeneficio(empresa: number, beneficioId: number) {
    return this.get<{ elegivel: boolean; motivo: string | null }>(`/empresas/${empresa}/beneficios/elegibilidade`,
      new HttpParams().set('beneficioId', beneficioId));
  }
  aplicarBeneficio(empresa: number, beneficioId: number, chave: string, observacao: string) {
    return this.api.post(`${this.base}/empresas/${empresa}/beneficios`, { beneficioId, chave, observacao });
  }
  revogarBeneficio(empresa: number, aplicacao: number) {
    return this.api.post(`${this.base}/empresas/${empresa}/beneficios/${aplicacao}/revogacao`, {});
  }
  ocorrencias(filtros: Filtros, pagina: number, tamanho: number) {
    return this.get<Pagina<OcorrenciaComercial>>('/indicadores/ocorrencias', new HttpParams({ fromObject: { ...filtros, pagina, tamanho } }));
  }
  revisaoFinanceira(evento: OcorrenciaComercial) {
    return this.get<RevisaoFinanceira>(this.rotaRevisao(evento), new HttpParams().set('evento', evento.id));
  }
  encerrarRevisaoFinanceira(evento: OcorrenciaComercial, parecer: ParecerFinanceiro) {
    return this.api.put<RevisaoFinanceira>(this.base + this.rotaRevisao(evento),
      { ...parecer, semEfeitoNaCobertura: true }, new HttpParams().set('evento', evento.id));
  }
  private rotaRevisao(evento: OcorrenciaComercial): string {
    return `/empresas/${evento.empresaId}/pagamentos/${encodeURIComponent(evento.compraId)}/revisao`;
  }
  indicadores(filtros: Filtros) {
    return this.get<PainelComercial>('/indicadores', new HttpParams({ fromObject: filtros }));
  }
  visaoEmpresa(empresa: number) { return this.get<VisaoEmpresaComercial>(`/indicadores/empresas/${empresa}`); }
  politica() { return this.get<Politica>('/experimentacao/politica'); }
  publicar(politica: Omit<Politica, 'id'>) { return this.api.put<Politica>(this.base + '/experimentacao/politica', politica); }
  experimentacoes(pagina: number, filtros: Filtros, tamanho = 20) {
    return this.get<Pagina<Experimentacao>>('/experimentacoes', this.pagina(pagina, filtros, tamanho));
  }
  contratacoes(pagina: number, filtros: Filtros, empresa: number | null, tamanho = 20) {
    return this.get<Pagina<Contratacao>>('/contratacoes', this.pagina(pagina,
      empresa === null ? filtros : { ...filtros, empresaId: String(empresa) }, tamanho));
  }
  pagamentos(pagina: number, filtros: Filtros, empresa: number | null, tamanho = 20) {
    return this.get<Pagina<Compra>>('/pagamentos', this.pagina(pagina,
      empresa === null ? filtros : { ...filtros, empresaId: String(empresa) }, tamanho));
  }
  contratacao(empresa: number, id: number) {
    return this.get<Contratacao>(`/empresas/${empresa}/contratacoes/${id}`);
  }
  pagamento(empresa: number, id: string) {
    const caminho = `/empresas/${empresa}/pagamentos/${id}`;
    return forkJoin({ compra: this.get<Compra>(caminho), evidencia: this.get<Evidencia>(caminho + '/evidencia') });
  }
  aplicacoes(empresa: number, pagina: number, tamanho = 20) {
    return this.get<Pagina<Aplicacao>>(`/empresas/${empresa}/beneficios`, this.pagina(pagina, {}, tamanho));
  }
  resumo(empresa: number) { return this.get<ResumoComercial>(`/empresas/${empresa}/resumo`); }
  concessoes(empresa: number, pagina: number, tamanho = 20, filtros: Filtros = {}) {
    return this.get<Pagina<Concessao>>(`/empresas/${empresa}/concessoes`, this.pagina(pagina, filtros, tamanho));
  }
  concessao(empresa: number, id: number) { return this.get<Concessao>(`/empresas/${empresa}/concessoes/${id}`); }
  conceder(empresa: number, comando: NovaConcessao) {
    return this.api.post<Concessao>(`${this.base}/empresas/${empresa}/concessoes`, comando);
  }
  revogar(empresa: number, id: number, motivo: string) {
    return this.api.post<Concessao>(`${this.base}/empresas/${empresa}/concessoes/${id}/revogacao`, { motivo });
  }
  planos(pagina: number, tamanho = 20, filtros: Filtros = {}) {
    return this.get<Pagina<{ plano: AdminPlanoResponse; tolerancia: number }>>('/planos', this.pagina(pagina, filtros, tamanho))
      .pipe(map(p => ({ ...p, itens: p.itens.map(item => ({ ...item.plano, tolerancia: item.tolerancia })) })));
  }
  catalogoBeneficios(pagina: number, tamanho = 20, filtros: Filtros = {}) {
    return this.get<Pagina<AdminBeneficioCobrancaResponse>>('/beneficios', this.pagina(pagina, filtros, tamanho));
  }
  salvarPlano(id: number | null, dados: AdminSalvarPlanoRequest, tolerancia: number) {
    return id === null ? this.api.post(`${this.base}/planos`, { dados, tolerancia }) :
      this.api.put(`${this.base}/planos/${id}`, { dados, tolerancia });
  }
  alternarPlano(id: number, ativo: boolean) { return this.api.patch(`api/admin/planos/${id}/ativo`, { ativo }); }

  private pagina(pagina: number, filtros: Filtros = {}, tamanho = 20) {
    return new HttpParams({ fromObject: { ...filtros, pagina, tamanho } });
  }
  private get<T>(caminho: string, params?: HttpParams) {
    return this.api.get<T>(this.base + caminho, params, this.contexto());
  }
  private contexto() { return new HttpContext().set(LOCAL_HTTP_LOADING, true); }
}
