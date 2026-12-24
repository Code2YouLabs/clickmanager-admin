import { FormControl } from '@angular/forms';
import { ValidadorUtil } from '../utils/validador-util';

const numeroComCentavos = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dddBrasileiro = '(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])';

export function precoDeTabela(centavos: number | null, moeda: string | null): string {
  if (centavos == null || !Number.isFinite(centavos) || !moeda?.trim()) return 'Não informado';
  const codigo = moeda.trim().toUpperCase();
  const valor = centavos / 100;
  if (!/^[A-Z]{3}$/.test(codigo)) return `${numeroComCentavos.format(valor)} · ${moeda.trim()}`;
  const formatador = new Intl.NumberFormat('pt-BR', {
    style: 'currency', currency: codigo, minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  return formatador.format(valor);
}

export function telefoneFormatado(telefone: string | null): string {
  if (!telefone?.trim()) return 'Não informado';
  const texto = telefone.trim();
  if (!/^\+?[0-9() .-]+$/.test(texto)) return telefone;
  const digitos = texto.replace(/\D/g, '');
  const comPais = /^55\d{10,11}$/.test(digitos);
  if (texto.startsWith('+') && !comPais) return telefone;
  const nacional = comPais ? digitos.slice(2) : digitos;
  const numero = new RegExp(`^(${dddBrasileiro})(9\\d{4}|[2-5]\\d{3})(\\d{4})$`).exec(nacional);
  return numero ? `${comPais ? '+55 ' : ''}(${numero[1]}) ${numero[2]}-${numero[3]}` : telefone;
}

export function cnpjFormatado(cnpj: string | null): string {
  if (!cnpj?.trim()) return 'Não informado';
  if (!/^\d{14}$/.test(cnpj) || ValidadorUtil.validarCNPJ(new FormControl(cnpj))) return cnpj;
  return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

export const rotulosCriterios: Readonly<Record<string, string>> = {
  DADOS_EMPRESA: 'Dados da empresa',
  ACABAMENTO_ATIVO: 'Acabamento ativo',
  COR_ATIVA: 'Cor ativa',
  FORMATO_ATIVO: 'Formato ativo',
  MATERIAL_ATIVO: 'Material ativo',
  SERVICO_ATIVO: 'Serviço ativo',
  CONFIGURACAO: 'Configuração',
  PRIMEIRO_PEDIDO: 'Primeiro pedido',
  PRIMEIRA_MOVIMENTACAO_PEDIDO: 'Primeira movimentação do pedido',
};

export function progressoDosCriterios(criterios: readonly { concluido: boolean }[]) {
  if (!criterios.length) return null;
  const concluidos = criterios.filter(criterio => criterio.concluido).length;
  return { concluidos, aplicaveis: criterios.length, percentual: Math.round(100 * concluidos / criterios.length) };
}
