export type Valor = string | number | boolean | Objeto | Objeto[] | null;
export interface Objeto { [chave: string]: Valor }
export type TipoModelo = 'PRODUTO' | 'SERVICO';

export interface Campo {
  chave: string;
  rotulo: string;
  tipo?: 'texto' | 'inteiro' | 'decimal' | 'opcoes' | 'objeto' | 'lista';
  opcoes?: Record<string, string>;
  campos?: () => Campo[];
  obrigatorio?: boolean;
  somente?: string;
  ajuda?: string;
}

const texto = (chave: string, rotulo: string, obrigatorio = false): Campo => ({ chave, rotulo, obrigatorio });
const inteiro = (chave: string, rotulo: string, obrigatorio = false): Campo => ({
  chave, rotulo, tipo: 'inteiro', obrigatorio,
});
const decimal = (chave: string, rotulo: string, somente?: string): Campo => ({
  chave, rotulo, tipo: 'decimal', somente,
});
const opcoes = (chave: string, rotulo: string, valores: Record<string, string>, obrigatorio = false): Campo => ({
  chave, rotulo, tipo: 'opcoes', opcoes: valores, obrigatorio,
});
const objeto = (chave: string, rotulo: string, campos: () => Campo[], obrigatorio = false): Campo => ({
  chave, rotulo, tipo: 'objeto', campos, obrigatorio,
});
const lista = (chave: string, rotulo: string, campos: () => Campo[], somente?: string, ajuda?: string): Campo => ({
  chave, rotulo, tipo: 'lista', campos, somente, ajuda,
});

const simNao = { true: 'Sim', false: 'Não' };
const status = opcoes('ativo', 'Ativo na configuração', simNao);
const codigoNome = [texto('codigo', 'Código', true), texto('nome', 'Nome', true)];
const cadastro = () => [...codigoNome, texto('descricao', 'Descrição'), status];
const unidades = { METRO: 'Metro', CENTIMETRO: 'Centímetro', MILIMETRO: 'Milímetro' };
const dimensao = opcoes('unidadeDimensao', 'Unidade das dimensões', unidades);
export const categorias = (): Campo[] => [
  texto('nome', 'Nome', true), texto('codigo', 'Código'), texto('slug', 'Slug'),
  objeto('pai', 'Categoria superior', categorias),
];
const unico = 'FIXO';
const metro = 'POR_METRO_QUADRADO';
const faixa = 'POR_FAIXA_QUANTIDADE';
const lote = 'POR_LOTE';
const tiposPreco = {
  [unico]: 'Preço fixo', [faixa]: 'Faixas de quantidade', [lote]: 'Lotes', [metro]: 'Preço por dimensão',
};
const dimensoesPreco = [
  decimal('precoMetroQuadrado', 'Preço por metro (R$)', metro),
  decimal('minimoMetroQuadrado', 'Área mínima', metro),
  { ...texto('largurasLinearesPermitidas', 'Larguras lineares permitidas'), somente: metro },
  { ...opcoes('modoCobranca', 'Modo de cobrança', { QUADRADO: 'Metro quadrado', LINEAR: 'Metro linear' }), somente: metro },
  { ...dimensao, somente: metro },
];
const precoComponente = () => [
  opcoes('tipo', 'Tipo de preço', { FIXO: tiposPreco.FIXO, POR_METRO_QUADRADO: tiposPreco.POR_METRO_QUADRADO }, true),
  decimal('valorFixo', 'Valor fixo (R$)', unico),
  opcoes('multiplicaQuantidade', 'Multiplica pela quantidade', simNao),
  ...dimensoesPreco,
];
const selecoes = () => [texto('parametroCodigo', 'Código do parâmetro', true), texto('opcaoCodigo', 'Código da opção', true)];
const faixas = () => [inteiro('inicio', 'Quantidade inicial', true), inteiro('fim', 'Quantidade final (vazio se aberta)'),
  decimal('valorUnitario', 'Preço unitário (R$)')];
const lotes = () => [inteiro('quantidade', 'Quantidade do lote', true), decimal('valor', 'Preço do lote (R$)')];

export function politicas(comSelecoes: boolean): Campo[] {
  return [
    ...codigoNome, opcoes('tipo', 'Política de preço', tiposPreco, true), status,
    opcoes('multiplicaQuantidade', 'Multiplica pela quantidade', simNao),
    decimal('valorFixo', 'Valor fixo (R$)', unico), ...dimensoesPreco,
    decimal('alturaMaxima', 'Altura máxima', metro), decimal('larguraMaxima', 'Largura máxima', metro),
    ...(comSelecoes ? [lista('selecoes', 'Seleções de parâmetros', selecoes)] : []),
    lista('faixas', 'Faixas de quantidade', faixas, faixa, 'Comece em 1, sem lacunas. Apenas a última faixa pode ser aberta.'),
    lista('lotes', 'Lotes', lotes, lote, 'Informe uma quantidade diferente para cada lote.'),
  ];
}
export const precosProduto = [lista('politicasPreco', 'Políticas de preço', () => politicas(true))];
export const precosServico = [lista('politicasPreco', 'Políticas de preço', () => politicas(false))];
export const identificacaoProduto = [
  texto('unidadeVenda', 'Unidade de venda'), opcoes('exibirNoSite', 'Exibir no site', simNao),
];
export const identificacaoServico = [status];
export const categoria = [objeto('categoria', 'Categoria', categorias, true)];
export const tecnica = [
  objeto('material', 'Material', cadastro),
  objeto('formato', 'Formato', () => [...cadastro(), decimal('largura', 'Largura'), decimal('altura', 'Altura'),
    decimal('larguraUtil', 'Largura útil'), decimal('alturaUtil', 'Altura útil'), dimensao]),
  objeto('cor', 'Cor', cadastro),
  lista('acabamentos', 'Acabamentos', () => [
    ...cadastro(), texto('materialCodigo', 'Código do material'), texto('formatoCodigo', 'Código do formato'),
    texto('aplicacao', 'Aplicação'), objeto('precoConfiguracao', 'Preço do acabamento', precoComponente),
    ...precosProduto, decimal('restricaoLarguraUtil', 'Restrição de largura útil'), decimal('restricaoAlturaUtil', 'Restrição de altura útil'),
  ]),
  lista('servicos', 'Serviços vinculados', () => [...cadastro(), objeto('precoConfiguracao', 'Preço do serviço', precoComponente)]),
];
export const dependencias = [
  lista('parametros', 'Parâmetros', () => [
    ...codigoNome, opcoes('tipoDado', 'Tipo de dado', { SELECAO: 'Seleção', NUMERO_INTEIRO: 'Inteiro',
      NUMERO_DECIMAL: 'Decimal', TEXTO: 'Texto' }, true),
    inteiro('ordem', 'Ordem'), opcoes('obrigatorio', 'Obrigatório', simNao), status,
    lista('opcoes', 'Opções', () => [...codigoNome, inteiro('ordem', 'Ordem'), status], 'SELECAO'),
  ]),
  lista('dependencias', 'Dependências entre opções', () => [
    texto('parametroOrigemCodigo', 'Código do parâmetro de origem', true), texto('opcaoOrigemCodigo', 'Código da opção de origem', true),
    texto('parametroDestinoCodigo', 'Código do parâmetro de destino', true), texto('opcaoDestinoCodigo', 'Código da opção de destino', true), status,
  ]),
];


export function raiz(tipo: TipoModelo): 'produto' | 'servico' {
  return tipo === 'PRODUTO' ? 'produto' : 'servico';
}

export function categoriaCompleta(item: Objeto | null): string {
  if (!item) return 'Não informada';
  const caminho: string[] = [];
  for (let categoria: Objeto | null = item; categoria; categoria = categoria['pai'] as Objeto | null) {
    if (categoria['nome']) caminho.unshift(String(categoria['nome']));
  }
  return caminho.join(' › ') || 'Não informada';
}
