import { convertToParamMap } from '@angular/router';
import { lerPeriodoComercial, parametrosPeriodoComercial } from './comercial/periodo-comercial';
import { erroIntervalo, hojeEmSaoPaulo, periodoPredefinido } from './periodo-civil';

describe('Intervalos civis do Admin V2', () => {
  const hoje = '2024-01-02';

  it('usa o dia vigente em São Paulo nas duas margens da meia-noite', () => {
    expect(hojeEmSaoPaulo(new Date('2024-02-01T02:59:59Z'))).toBe('2024-01-31');
    expect(hojeEmSaoPaulo(new Date('2024-02-01T03:00:00Z'))).toBe('2024-02-01');
  });

  it('aplica dias inclusivos, limites do mês e mudanças de ano', () => {
    expect(periodoPredefinido('hoje', hoje)).toEqual({ inicio: hoje, fim: hoje });
    expect(periodoPredefinido('ultimos7', hoje)).toEqual({ inicio: '2023-12-27', fim: hoje });
    expect(periodoPredefinido('ultimos30', hoje)).toEqual({ inicio: '2023-12-04', fim: hoje });
    expect(periodoPredefinido('ultimos90', hoje)).toEqual({ inicio: '2023-10-05', fim: hoje });
    expect(periodoPredefinido('mesAtual', hoje)).toEqual({ inicio: '2024-01-01', fim: hoje });
    expect(periodoPredefinido('mesAnterior', hoje)).toEqual({ inicio: '2023-12-01', fim: '2023-12-31' });
  });

  it('adapta o fim inclusivo ao HTTP em ano bissexto e no início do ano', () => {
    const bissexto = periodoPredefinido('mesAnterior', '2024-03-06');
    expect(bissexto).toEqual({ inicio: '2024-02-01', fim: '2024-02-29' });
    expect(parametrosPeriodoComercial(bissexto)).toEqual({ desde: '2024-02-01', ateExclusivo: '2024-03-01' });
    expect(parametrosPeriodoComercial(periodoPredefinido('mesAnterior', hoje)).ateExclusivo).toBe('2024-01-01');
  });

  it('aceita exatamente 366 dias e rejeita datas inexistentes, invertidas ou futuras', () => {
    const maximo = '2025-01-01';
    expect(erroIntervalo({ inicio: '2024-01-01', fim: '2024-12-31' }, 366, maximo)).toBeNull();
    expect(erroIntervalo({ inicio: '2024-01-01', fim: maximo }, 366, maximo)).toContain('366');
    expect(erroIntervalo({ inicio: '2023-02-29', fim: hoje }, 366, maximo)).toContain('válidas');
    expect(erroIntervalo({ inicio: '2024-01-02', fim: '2024-01-01' }, 366, maximo)).toContain('posterior');
    expect(erroIntervalo({ inicio: maximo, fim: '2025-01-02' }, 366, maximo)).toContain('até hoje');
  });

  it('reconstitui o período personalizado e usa o padrão de 30 dias se faltarem datas válidas', () => {
    const parametros = convertToParamMap({ desde: '2023-12-31', ateExclusivo: '2024-01-01' });
    expect(lerPeriodoComercial(parametros, hoje)).toEqual({
      intervalo: { inicio: '2023-12-31', fim: '2023-12-31' }, opcao: 'personalizado',
    });
    const invalido = convertToParamMap({ desde: '2023-02-29', ateExclusivo: '2024-01-01' });
    for (const params of [invalido, convertToParamMap({})]) {
      expect(lerPeriodoComercial(params, hoje)).toEqual({
        intervalo: { inicio: '2023-12-04', fim: hoje }, opcao: 'ultimos30',
      });
    }
  });
});
