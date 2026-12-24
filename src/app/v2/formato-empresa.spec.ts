import { cnpjFormatado, precoDeTabela, progressoDosCriterios, telefoneFormatado } from './formato-empresa';

describe('Admin V2 · apresentação de dados empresariais', () => {
  it('formata centavos na moeda recebida e mantém zero como valor conhecido', () => {
    const normalizarEspacos = (texto: string) => texto.replace(/\s/g, ' ');
    expect(normalizarEspacos(precoDeTabela(11990, 'BRL'))).toBe('R$ 119,90');
    expect(normalizarEspacos(precoDeTabela(11990, 'USD'))).toBe('US$ 119,90');
    expect(normalizarEspacos(precoDeTabela(0, 'BRL'))).toBe('R$ 0,00');
  });

  it('exibe códigos monetários desconhecidos e trata valores ausentes', () => {
    expect(precoDeTabela(100, 'ZZZ')).toContain('ZZZ');
    expect(precoDeTabela(100, 'outra moeda')).toBe('1,00 · outra moeda');
    expect(precoDeTabela(null, 'BRL')).toBe('Não informado');
    expect(precoDeTabela(100, null)).toBe('Não informado');
  });

  it('formata celulares e fixos brasileiros, inclusive com código do país', () => {
    expect(telefoneFormatado('31999990000')).toBe('(31) 99999-0000');
    expect(telefoneFormatado('3133330000')).toBe('(31) 3333-0000');
    expect(telefoneFormatado('+553133330000')).toBe('+55 (31) 3333-0000');
    expect(telefoneFormatado('5531999990000')).toBe('+55 (31) 99999-0000');
  });

  it('preserva telefones internacionais, incompletos ou não reconhecidos', () => {
    expect(telefoneFormatado('+1 202 555 0100')).toBe('+1 202 555 0100');
    expect(telefoneFormatado('3199')).toBe('3199');
    expect(telefoneFormatado('ramal 42')).toBe('ramal 42');
    expect(telefoneFormatado(null)).toBe('Não informado');
  });

  it('aplica máscara somente a CNPJ numérico válido sem formatação', () => {
    expect(cnpjFormatado('12345678000195')).toBe('12.345.678/0001-95');
    expect(cnpjFormatado('12.345.678/0001-95')).toBe('12.345.678/0001-95');
    expect(cnpjFormatado('12345678000190')).toBe('12345678000190');
    expect(cnpjFormatado('A2345678000195')).toBe('A2345678000195');
    expect(cnpjFormatado(null)).toBe('Não informado');
  });

  it('deriva progresso dos critérios explícitos e distingue ausência de zero', () => {
    expect(progressoDosCriterios([{ concluido: true }, { concluido: false }, { concluido: false }]))
      .toEqual({ concluidos: 1, aplicaveis: 3, percentual: 33 });
    expect(progressoDosCriterios([{ concluido: false }])).toEqual({ concluidos: 0, aplicaveis: 1, percentual: 0 });
    expect(progressoDosCriterios([{ concluido: true }])).toEqual({ concluidos: 1, aplicaveis: 1, percentual: 100 });
    expect(progressoDosCriterios([])).toBeNull();
  });
});
