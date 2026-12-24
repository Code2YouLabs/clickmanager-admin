import { EMPTY, exhaustMap, map, Observable, of, startWith, switchMap } from 'rxjs';
import { carregar, Recurso } from './empresas.api';
import type { ProgressoListaV2 } from './v2-lista';

interface PaginaV2<T> {
  itens: T[];
  pagina: number;
  tamanho: number;
  temProxima: boolean;
  totalItens?: number;
}

type PaginaProgressiva<T> = PaginaV2<T> & { progressoMobile: ProgressoListaV2<T> };

export function carregarListaPaginada<T extends { id: string | number }>(
  paginaInicial: number,
  buscar: (pagina: number) => Observable<PaginaV2<T>>,
  pedirMais: Observable<void>,
): Observable<Recurso<PaginaProgressiva<T>>> {
  return carregar(buscar(paginaInicial)).pipe(switchMap(primeira => {
    if (primeira.estado !== 'pronto') return of(primeira);

    const pagina = primeira.dados;
    let ultimaPagina = pagina.pagina;
    let progresso: ProgressoListaV2<T> = { linhas: pagina.itens, temMais: pagina.temProxima, lote: 'ocioso' };
    const pronta = (): Recurso<PaginaProgressiva<T>> => ({ estado: 'pronto', dados: { ...pagina, progressoMobile: progresso } });
    return pedirMais.pipe(
      exhaustMap(() => {
        if (!progresso.temMais || progresso.lote === 'lista-alterada') return EMPTY;
        const proxima = ultimaPagina + 1;
        return carregar(buscar(proxima)).pipe(map(resultado => {
          if (resultado.estado === 'erro' && (resultado.status === 401 || resultado.status === 403)) {
            progresso = { ...progresso, temMais: false };
            return resultado;
          }
          if (resultado.estado !== 'pronto') {
            progresso = { ...progresso, lote: resultado.estado };
            return pronta();
          }
          const lote = resultado.dados;
          const linhas = [...progresso.linhas, ...lote.itens];
          if (lote.pagina !== proxima || lote.tamanho !== pagina.tamanho || lote.totalItens !== pagina.totalItens ||
            (lote.temProxima && !lote.itens.length) ||
            new Set(linhas.map(linha => linha.id)).size !== linhas.length) {
            progresso = { ...progresso, lote: 'lista-alterada' };
            return pronta();
          }
          ultimaPagina = lote.pagina;
          progresso = { linhas, temMais: lote.temProxima, lote: 'ocioso' };
          return pronta();
        }));
      }),
      startWith(pronta()),
    );
  }));
}
