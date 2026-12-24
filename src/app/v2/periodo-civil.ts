export interface IntervaloCivil {
  inicio: string;
  fim: string;
}

export const opcoesPeriodo = {
  hoje: 'Hoje',
  ultimos7: 'Últimos 7 dias',
  ultimos30: 'Últimos 30 dias',
  ultimos90: 'Últimos 90 dias',
  mesAtual: 'Este mês',
  mesAnterior: 'Mês anterior',
  personalizado: 'Personalizado',
} as const;

export type OpcaoPeriodo = keyof typeof opcoesPeriodo;

const diaEmSaoPaulo = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
});
const diaMs = 86_400_000;

export function hojeEmSaoPaulo(agora = new Date()): string {
  return diaEmSaoPaulo.format(agora);
}

// UTC serve de calendário para aritmética civil, sem conversão ao fuso do navegador.
function dataCalendario(dia: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || dia.startsWith('0000-')) return null;
  const data = new Date(dia + 'T00:00:00Z');
  return Number.isFinite(data.getTime()) && data.toISOString().slice(0, 10) === dia ? data : null;
}

export function deslocarDia(dia: string, dias: number): string | null {
  const data = dataCalendario(dia);
  if (!data) return null;
  data.setUTCDate(data.getUTCDate() + dias);
  const resultado = data.toISOString().slice(0, 10);
  return dataCalendario(resultado) ? resultado : null;
}

export function periodoPredefinido(opcao: Exclude<OpcaoPeriodo, 'personalizado'>, hoje: string): IntervaloCivil {
  const primeiroDiaDoMes = hoje.slice(0, 7) + '-01';
  switch (opcao) {
    case 'hoje': return { inicio: hoje, fim: hoje };
    case 'ultimos7': return { inicio: deslocarDia(hoje, -6)!, fim: hoje };
    case 'ultimos30': return { inicio: deslocarDia(hoje, -29)!, fim: hoje };
    case 'ultimos90': return { inicio: deslocarDia(hoje, -89)!, fim: hoje };
    case 'mesAtual': return { inicio: primeiroDiaDoMes, fim: hoje };
    case 'mesAnterior': {
      const fim = deslocarDia(primeiroDiaDoMes, -1)!;
      return { inicio: fim.slice(0, 7) + '-01', fim };
    }
  }
}

export function erroIntervalo(intervalo: IntervaloCivil, limiteDias: number, maximo: string): string | null {
  const inicio = dataCalendario(intervalo.inicio);
  const fim = dataCalendario(intervalo.fim);
  if (!inicio || !fim) return 'Informe duas datas válidas.';
  const dias = (fim.getTime() - inicio.getTime()) / diaMs + 1;
  if (dias < 1) return 'A data final deve ser igual ou posterior à inicial.';
  if (intervalo.fim > maximo) return 'Escolha datas até hoje.';
  return dias > limiteDias ? `Escolha um período de até ${limiteDias} dias.` : null;
}

export function rotuloIntervalo({ inicio, fim }: IntervaloCivil): string {
  const formatar = (dia: string) => dia.split('-').reverse().join('/');
  return inicio === fim ? formatar(inicio) : `${formatar(inicio)} a ${formatar(fim)}`;
}
