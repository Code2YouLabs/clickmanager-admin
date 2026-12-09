import { GrupoComercial, gruposComerciais } from './comercial/grupos-comerciais';
import { ParamMap, Params } from '@angular/router';

export const cadastro = { ATIVA: 'Ativa', INATIVA: 'Inativa', NAO_DETERMINADA: 'Não determinada' };
export const assinaturas = {
  TRIAL: 'Trial', ATIVA: 'Ativa', PENDENTE: 'Pendente', INADIMPLENTE: 'Inadimplente',
  CANCELADA: 'Cancelada', EXPIRADA: 'Expirada',
};
export const onboarding = {
  CONCLUIDO: 'Concluído', IGNORADO: 'Ignorado', EM_ANDAMENTO: 'Em andamento',
  NAO_APLICAVEL: 'Não aplicável', NAO_DETERMINADO: 'Não determinado',
};
export const ativacao = {
  ATIVADA: 'Ativada', PENDENTE: 'Pendente', NAO_APLICAVEL: 'Não aplicável', NAO_DETERMINADA: 'Não determinada',
};
export const recencia = {
  ATIVIDADE_RECENTE: 'Até 7 dias', POUCA_ATIVIDADE: '8 a 15 dias', BAIXA_ATIVIDADE: '16 a 30 dias',
  SEM_ATIVIDADE_RECENTE: '31 dias ou mais', SEM_ATIVIDADE_REGISTRADA: 'Sem evento registrado', DATA_FUTURA: 'Evento futuro',
};
export const tipos = { GRAFICA: 'Gráfica', DEPOSITO: 'Depósito' };

export const dimensoesFiltro = [
  { chave: 'grupoComercial', label: 'Carteira comercial', opcoes: gruposComerciais },
  { chave: 'situacaoCadastral', label: 'Situação cadastral', opcoes: cadastro },
  { chave: 'situacaoAssinatura', label: 'Estado da assinatura', opcoes: assinaturas },
  { chave: 'semAssinatura', label: 'Presença de assinatura', opcoes: { true: 'Sem assinatura', false: 'Com assinatura' } },
  { chave: 'situacaoOnboarding', label: 'Onboarding', opcoes: onboarding },
  { chave: 'situacaoAtivacao', label: 'Ativação', opcoes: ativacao },
  { chave: 'recencia', label: 'Recência dos eventos', opcoes: recencia },
  { chave: 'tipoEmpresa', label: 'Tipo cadastral', opcoes: tipos },
] as const;

export type ChaveFiltro = typeof dimensoesFiltro[number]['chave'];
export type Filtros = Partial<Record<ChaveFiltro, string>>;
export const tamanhos = [10, 20, 50, 100];
export interface Consulta {
  busca: string;
  pagina: number;
  tamanho: number;
  filtros: Filtros;
}

export function idEmpresa(texto: string | null): number | null {
  return texto && /^[1-9]\d*$/.test(texto) && Number.isSafeInteger(Number(texto)) ? Number(texto) : null;
}

export function lerConsulta(params: ParamMap): Consulta {
  const filtros: Filtros = {};
  for (const { chave, opcoes } of dimensoesFiltro) {
    const valor = params.get(chave);
    if (valor && Object.hasOwn(opcoes, valor)) filtros[chave] = valor;
  }
  if (filtros.semAssinatura === 'true') delete filtros.situacaoAssinatura;
  const pagina = params.get('pagina') ?? '';
  const tamanho = Number(params.get('tamanho'));
  return {
    busca: (params.get('busca') ?? '').trim(),
    pagina: /^\d+$/.test(pagina) && Number(pagina) <= 2147483647 ? Number(pagina) : 0,
    tamanho: tamanhos.includes(tamanho) ? tamanho : 20,
    filtros,
  };
}

export function parametros(consulta: Consulta): Params {
  return {
    ...(consulta.busca ? { busca: consulta.busca } : {}),
    ...(consulta.pagina ? { pagina: consulta.pagina } : {}),
    ...(consulta.tamanho !== 20 ? { tamanho: consulta.tamanho } : {}),
    ...consulta.filtros,
  };
}

export interface Assinatura {
  id: number;
  status: keyof typeof assinaturas;
  plano: string | null;
  precoTabelaCentavos: number | null;
  moeda: string | null;
  periodicidade: string | null;
  inicio: string | null;
  fim: string | null;
  trialFim: string | null;
  proximaCobranca: string | null;
}

export interface Dimensoes {
  tipoEmpresa: keyof typeof tipos | null;
  situacaoCadastral: keyof typeof cadastro;
  situacaoOnboarding: keyof typeof onboarding;
  situacaoAtivacao: keyof typeof ativacao;
  situacaoFinanceira: 'NAO_DETERMINADA';
  assinatura: Assinatura | null;
  usuariosHabilitados: number;
  configuracao: {
    criteriosAplicaveis: number;
    criteriosConcluidos: number;
    percentual: number;
    concluida: boolean;
  } | null;
  recencia: { faixa: keyof typeof recencia; ultimoEventoEm: string | null; diasCompletos: number | null };
}

export interface Empresa {
  gruposComerciais?: GrupoComercial[] | null;
  id: number;
  nome: string;
  cidade: string | null;
  responsavelNome: string | null;
  responsavelEmail: string | null;
  responsavelTelefone: string | null;
  dimensoes?: Dimensoes;
}

export interface EmpresaDetalhe extends Empresa {
  email: string | null;
  telefone: string | null;
  cnpj: string | null;
  dataCriacao: string | null;
  endereco: {
    cep: string | null; logradouro: string | null; numero: string | null; complemento: string | null;
    bairro: string | null; cidade: string | null; estado: string | null;
  } | null;
}

export interface PaginaEmpresas {
  itens: Empresa[];
  totalItens: number;
  totalPaginas: number;
  pagina: number;
  tamanho: number;
}

export interface ResumoEmpresas {
  total: number;
  indicadores: {
    cadastro: Record<keyof typeof cadastro, number>;
    assinatura: Record<keyof typeof assinaturas, number>;
    semAssinatura: number;
    onboarding: Record<keyof typeof onboarding, number>;
    ativacao: Record<keyof typeof ativacao, number>;
    recencia: Record<keyof typeof recencia, number>;
  };
}

export function rotulo(opcoes: Readonly<Record<string, string>>, valor?: string | null, ausente = 'Não determinado'): string {
  return valor && Object.hasOwn(opcoes, valor) ? opcoes[valor] : ausente;
}
