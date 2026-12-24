export interface ContaAdmin {
  id: number;
  nome: string;
  email: string;
  ativo: boolean;
  trocaObrigatoria: boolean;
  criadaEm: string;
  atualizadaEm: string;
  ultimoLoginEm: string | null;
  senhaAlteradaEm: string;
}

export interface AdminLoginResposta {
  accessToken: string;
  tokenType: string;
  expiresInMinutes: number;
  conta: ContaAdmin;
}
