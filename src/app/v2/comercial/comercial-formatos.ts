export const estadosFinanceiros: Record<string, string> = {
  INTENCAO: 'Intenção', EMISSAO_INDETERMINADA: 'Emissão indeterminada', EMITIDA: 'Emitida',
  CONFIRMADA: 'Confirmada', CANCELADA: 'Cancelada', VENCIDA: 'Vencida', ESTORNADA: 'Estornada', EM_DISPUTA: 'Em disputa',
};
export const origens: Partial<Record<string, string>> = {
  EXPERIMENTACAO: 'Experimentação', PAGA: 'Compra paga', ISENCAO: 'Compra gratuita', CONCESSAO: 'Concessão', LEGADA: 'Legado',
};
export const estadosAcesso: Partial<Record<string, string>> = {
  REGULAR: 'Regular', TOLERANCIA: 'Em tolerância', BLOQUEADO: 'Bloqueado',
};
export const motivosAcesso: Partial<Record<string, string>> = {
  SEM_COBERTURA: 'Sem cobertura', FIM_DA_COBERTURA: 'Cobertura encerrada', COBERTURA_FUTURA: 'Cobertura futura',
};
export const tiposBeneficio: Record<string, string> = {
  DESCONTO_PERCENTUAL: 'Desconto percentual', DESCONTO_VALOR_FIXO: 'Desconto fixo', ISENCAO: 'Isenção',
};
export const periodos: Record<string, string> = { MENSAL: 'Mensal', TRIMESTRAL: 'Trimestral', SEMESTRAL: 'Semestral', ANUAL: 'Anual' };
export const mesesPlano: Record<string, number> = { MENSAL: 1, TRIMESTRAL: 3, SEMESTRAL: 6, ANUAL: 12 };
export function dataCivil(valor: string | null | undefined): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor ?? '');
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : 'Não informada';
}
export function mensagemComercial(status?: number): string {
  switch (status) {
    case 400: return 'Revise os dados e tente novamente.';
    case 401: return 'Entre novamente para continuar.';
    case 403: return 'Sua conta não tem acesso a esta operação.';
    case 404: return 'Registro indisponível. Confira o vínculo e a habilitação dos contratos comerciais.';
    case 409: return 'Os dados mudaram. Atualize a página antes de tentar novamente.';
    default: return 'A operação está indisponível. Tente novamente.';
  }
}

export const fasesCompra: Record<string, string> = { ATUAL: 'Vigente', FUTURA: 'Futura', ENCERRADA: 'Encerrada' };

export function mensagemConcessao(erro: { status?: number; error?: { message?: unknown } }): string {
  const mensagem = erro.error?.message;
  return erro.status === 400 && typeof mensagem === 'string' && mensagem.trim()
    ? mensagem
    : mensagemComercial(erro.status);
}
