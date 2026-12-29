import { EventoAuditoria, ValorAuditoria } from './auditoria.api';

export const acoes: Record<string, string> = {
  BIBLIOTECA_CRIADA: 'Modelo cadastrado e publicado', BIBLIOTECA_EDITADA: 'Modelo editado',
  BIBLIOTECA_PUBLICADA: 'Modelo publicado', BIBLIOTECA_DESPUBLICADA: 'Modelo despublicado',
  BIBLIOTECA_ATIVADA: 'Modelo ativado', BIBLIOTECA_DESATIVADA: 'Modelo desativado',
  LEAD_STATUS_ALTERADO: 'Situação do lead alterada',
  ADMIN_BOOTSTRAP: 'Primeiro administrador criado', ADMIN_LOGIN_SUCESSO: 'Acesso ao Admin',
  ADMIN_LOGIN_FALHA: 'Acesso ao Admin recusado', ADMIN_LOGOUT: 'Sessão administrativa encerrada',
  ADMIN_CRIADO: 'Administrador criado', ADMIN_ALTERADO: 'Administrador atualizado',
  ADMIN_EMAIL_ALTERADO: 'E-mail do administrador atualizado', ADMIN_ATIVADO: 'Administrador ativado',
  ADMIN_DESATIVADO: 'Administrador desativado', ADMIN_AUTODESATIVACAO_REJEITADA: 'Autodesativação recusada',
  ADMIN_ULTIMO_ATIVO_PROTEGIDO: 'Último administrador protegido', ADMIN_SENHA_ALTERADA: 'Senha administrativa alterada',
  ADMIN_TROCA_OBRIGATORIA_CONCLUIDA: 'Troca de senha obrigatória concluída', ADMIN_SENHA_REDEFINIDA: 'Senha administrativa redefinida',
  ADMIN_MFA_CONFIGURADO: 'Autenticador configurado', ADMIN_MFA_CODIGO_UTILIZADO: 'Código de recuperação utilizado',
  ADMIN_MFA_ROTACAO_INICIADA: 'Substituição do autenticador iniciada',
  ADMIN_MFA_CODIGOS_REGENERADOS: 'Códigos de recuperação regenerados', ADMIN_REAUTENTICADO: 'Reautenticação administrativa',
  POLITICA_TRIAL_PUBLICADA: 'Política de experimentação publicada', CONCESSAO_COMERCIAL_CRIADA: 'Concessão registrada',
  CONCESSAO_COMERCIAL_REVOGADA: 'Concessão revogada', PLANO_TOLERANCIA_ALTERADA: 'Tolerância do plano alterada',
  PLANO_CRIADO: 'Plano criado', PLANO_ALTERADO: 'Plano atualizado', PLANO_SITUACAO_ALTERADA: 'Disponibilidade do plano alterada',
  BENEFICIO_CRIADO: 'Benefício criado', BENEFICIO_ALTERADO: 'Benefício atualizado',
  BENEFICIO_SITUACAO_ALTERADA: 'Disponibilidade do benefício alterada', PAGAMENTO_VINCULO_CONCILIADO: 'Pagamento conciliado',
  PAGAMENTO_REVISAO_ENCERRADA: 'Revisão financeira encerrada',
  BENEFICIO_APLICADO: 'Benefício aplicado', BENEFICIO_REMOVIDO: 'Benefício removido',
  USUARIO_EMPRESA_SEGURANCA: 'Operação de segurança de usuário', ATIVIDADE_REGISTRADA: 'Acompanhamento registrado',
  CHAMADO_RESPONDIDO: 'Resposta no chamado registrada', CHAMADO_STATUS_ALTERADO: 'Situação do chamado alterada',
  MODULO_EMPRESA_ALTERADO: 'Módulo da empresa alterado', NOTIFICACAO_PERSISTIDA: 'Notificação registrada',
};
export const categorias: Record<string, string> = {
  ADMINISTRACAO: 'Administração', SEGURANCA: 'Segurança', COMERCIAL: 'Comercial', MODULOS: 'Módulos',
  IDENTIDADE: 'Identidade', ATENDIMENTO: 'Atendimento',
};
export const recursos: Record<string, string> = {
  BIBLIOTECA: 'Biblioteca', LEAD: 'Lead', ADMINISTRADOR: 'Administrador', SESSAO: 'Sessão', PLANO: 'Plano', BENEFICIO: 'Benefício',
  APLICACAO_BENEFICIO: 'Aplicação de benefício', CHAMADO: 'Chamado', NOTIFICACAO: 'Notificação',
  POLITICA_TRIAL: 'Política de experimentação', CONCESSAO_COMERCIAL: 'Concessão', PAGAMENTO_COMERCIAL: 'Pagamento',
  MODULO_EMPRESA: 'Módulo', ATIVIDADE: 'Atividade', USUARIO_EMPRESA: 'Usuário da empresa',
};
export const resultados: Record<string, string> = { CONCLUIDO: 'Concluído', REJEITADO: 'Rejeitado', PERSISTIDO: 'Persistido' };
const valores: Record<string, string> = {
  PRODUTO: 'Produto', SERVICO: 'Serviço', NOVO: 'Novo', EM_CONTATO: 'Em contato', QUALIFICADO: 'Qualificado', CONVERTIDO: 'Convertido', DESCARTADO: 'Descartado',
  HABILITAR: 'Habilitar', DESABILITAR: 'Desabilitar', REVOGAR: 'Revogar direito', CONCEDER: 'Conceder direito',
  CONCEDER_E_HABILITAR: 'Conceder e habilitar', REVOGAR_SESSOES: 'Revogar sessões',
  SOLICITAR_RECUPERACAO: 'Solicitar recuperação', SOLICITAR_VERIFICACAO_EMAIL: 'Enviar verificação de e-mail',
  EXIGIR_TROCA_SENHA: 'Exigir troca de senha', REGULARIZACAO_ASSISTIDA: 'Regularização assistida',
  REGISTRADO: 'Registrado', APROVADO: 'Aprovado', PROVA_EMITIDA: 'Prova solicitada', CANCELADO: 'Cancelado',
  SOLICITACAO_TITULAR: 'Solicitação do titular', SOLICITACAO_EMPRESA: 'Solicitação da empresa', INCIDENTE: 'Incidente',
  REGULARIZACAO: 'Regularização', GOOGLE_LEGADO: 'Google legado', COLISAO: 'Colisão', SEM_METODO: 'Sem método comprovado',
  SEM_CANAL_VERIFICADO: 'Sem canal verificado', PERDA_ACESSO_EMAIL: 'Perda de acesso ao e-mail', LEGADO: 'Legado', ADMINISTRATIVA: 'Administrativa',
  RETENCAO: 'Em retenção', LIMPANDO: 'Limpeza em andamento', FALHA: 'Falha', CONCLUIDA: 'Concluída',
  REATIVADA: 'Reativada', LIMPEZA_PENDENTE: 'Limpeza pendente', CLICKWHATSAPP: 'ClickWhatsApp', CLICKTV: 'ClickTV', LINKS: 'ClickLinks',
  ABERTO: 'Aberto', EM_ANALISE: 'Em análise', AGUARDANDO_CLIENTE: 'Aguardando cliente',
  RESPONDIDO: 'Respondido', RESOLVIDO: 'Resolvido', FECHADO: 'Fechado',
  ...categorias,
};
const horario = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });

export function auditoriaData(data: string): string {
  const instante = new Date(data);
  return Number.isFinite(instante.getTime()) ? horario.format(instante) : 'Data não reconhecida';
}
export function rotulo(opcoes: Record<string, string>, codigo: string | null, fallback = 'Não registrado'): string {
  return codigo && Object.hasOwn(opcoes, codigo) ? opcoes[codigo] : fallback;
}
export function ator(evento: EventoAuditoria): string {
  if (evento.tipoAtor === 'SISTEMA') return 'Sistema';
  if (evento.tipoAtor === 'ANONIMO') return 'Anônimo';
  return evento.administradorNome || 'Nome não registrado';
}
export function recurso(evento: EventoAuditoria): string {
  const tipo = rotulo(recursos, evento.recurso, 'Recurso legado');
  return evento.recursoId === null ? tipo : `${tipo} #${evento.recursoId}`;
}
export function formatarValor(chave: string, valor: ValorAuditoria | undefined): string {
  if (valor === undefined) return 'Não registrado';
  if (valor === null) return 'Nulo registrado';
  if (typeof valor === 'boolean') return valor ? 'Sim' : 'Não';
  if (chave === 'precoCentavos' && typeof valor === 'number') {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor / 100);
  }
  if (chave === 'limparEm' && typeof valor === 'string') return auditoriaData(valor);
  return typeof valor === 'string' ? rotulo(valores, valor, valor) : String(valor);
}
