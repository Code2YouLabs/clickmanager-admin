export interface ContaAdmin {
  id: number;
  nome: string;
  email: string;
  ativo: boolean;
  trocaObrigatoria: boolean;
  mfaConfigurado?: boolean;
  mfaObrigatorio?: boolean;
  criadaEm: string;
  atualizadaEm: string;
  ultimoLoginEm: string | null;
  senhaAlteradaEm: string;
}

export type EtapaAdmin = 'SENHA_OBRIGATORIA' | 'CONFIGURAR_MFA' | 'VALIDAR_MFA' | 'SESSAO_COMPLETA' | 'RECUPERAR_MFA';

export interface AdminLoginResposta {
  accessToken: string;
  tokenType: string;
  expiresInMinutes: number;
  conta: ContaAdmin;
  etapa?: EtapaAdmin;
}
