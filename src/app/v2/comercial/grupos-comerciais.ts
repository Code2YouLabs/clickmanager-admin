export const gruposComerciais = {
  TRIAL_REGULAR: 'Em experimentação',
  TRIAL_VENCENDO: 'Trials próximos do vencimento',
  TRIAL_TOLERANCIA: 'Trials em tolerância',
  TRIAL_ENCERRADO_SEM_CONVERSAO: 'Trial encerrado sem compra paga',
  PAGO_VIGENTE: 'Clientes pagantes vigentes',
  CONTRATO_TOLERANCIA: 'Tolerância contratual',
  CORTESIA_VIGENTE: 'Cortesias ativas',
  BLOQUEADO: 'Acesso bloqueado no núcleo',
  CONCILIACAO: 'Pendentes de conciliação',
  NAO_RENOVADO: 'Sem renovação paga em 30 dias',
  ACESSO_REGULAR: 'Acesso regular',
  ACESSO_TOLERADO: 'Acesso em tolerância',
  LEGADO_NAO_CONCILIADO: 'Legado pendente de conciliação',
  PRIMEIRA_COMPRA_PAGA: 'Empresas com primeira compra paga',
} as const;

export type GrupoComercial = keyof typeof gruposComerciais;
