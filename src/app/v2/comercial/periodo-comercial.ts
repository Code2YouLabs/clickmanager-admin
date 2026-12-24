import { ParamMap } from '@angular/router';
import { deslocarDia, erroIntervalo, IntervaloCivil, OpcaoPeriodo, opcoesPeriodo, periodoPredefinido } from '../periodo-civil';

export const limitePeriodoComercial = 366;

export function parametrosPeriodoComercial(intervalo: IntervaloCivil) {
  return { desde: intervalo.inicio, ateExclusivo: deslocarDia(intervalo.fim, 1)! };
}

export function lerPeriodoComercial(params: ParamMap, hoje: string): { intervalo: IntervaloCivil; opcao: OpcaoPeriodo } {
  const intervalo = {
    inicio: params.get('desde') ?? '',
    fim: deslocarDia(params.get('ateExclusivo') ?? '', -1) ?? '',
  };
  if (erroIntervalo(intervalo, limitePeriodoComercial, hoje)) {
    return { intervalo: periodoPredefinido('ultimos30', hoje), opcao: 'ultimos30' };
  }
  const opcao = params.get('periodo') as OpcaoPeriodo;
  if (opcao && opcao !== 'personalizado' && Object.hasOwn(opcoesPeriodo, opcao)) {
    const predefinido = periodoPredefinido(opcao, hoje);
    if (predefinido.inicio === intervalo.inicio && predefinido.fim === intervalo.fim) return { intervalo, opcao };
  }
  return { intervalo, opcao: 'personalizado' };
}
