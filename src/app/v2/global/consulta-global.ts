import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { combineLatest, distinctUntilChanged, map, Observable, Subject, startWith, switchMap } from 'rxjs';
import { tamanhos } from '../empresa.model';
import { carregarListaPaginada } from '../v2-lista-paginada';

export interface ConsultaGlobal {
  busca: string;
  filtros: Record<string, string>;
  pagina: number;
  tamanho: number;
}
interface Pagina<T> { itens: T[]; totalItens: number; pagina: number; tamanho: number }

export function consultaGlobal<T extends { id: number | string }>(
  consultar: (consulta: ConsultaGlobal) => Observable<Pagina<T>>,
  filtrosPermitidos: Readonly<Record<string, (valor: string) => boolean>> = {},
) {
  const rota = inject(ActivatedRoute);
  const router = inject(Router);
  const revisao = new Subject<void>();
  const mais = new Subject<void>();
  const parametros = rota.queryParamMap.pipe(map(params => {
    const pagina = Number(params.get('pagina'));
    const tamanho = Number(params.get('tamanho'));
    const filtros: Record<string, string> = {};
    for (const [chave, aceita] of Object.entries(filtrosPermitidos)) {
      const valor = params.get(chave);
      if (valor && aceita(valor)) filtros[chave] = valor;
    }
    return {
      busca: params.get('busca')?.trim().slice(0, 150) ?? '', filtros,
      pagina: Number.isInteger(pagina) && pagina >= 0 && pagina <= 2147483647 ? pagina : 0,
      tamanho: tamanhos.includes(tamanho) ? tamanho : 20,
    };
  }), distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)));
  const consulta = toSignal(parametros, { requireSync: true });
  const estado = toSignal(combineLatest([parametros, revisao.pipe(startWith(undefined))]).pipe(
    switchMap(([c]) => carregarListaPaginada(c.pagina, pagina => consultar({ ...c, pagina }).pipe(
      map(p => ({ ...p, temProxima: (p.pagina + 1) * p.tamanho < p.totalItens })),
    ), mais)),
  ), { initialValue: { estado: 'carregando' } as const });
  function navegar(queryParams: Params) {
    void router.navigate([], { relativeTo: rota, queryParams, queryParamsHandling: 'merge' });
  }
  return {
    consulta, estado, tamanhos,
    pesquisar: (busca: string) => navegar({ busca: busca.trim() || null, pagina: null }),
    filtrar: (filtros: Record<string, string>) => navegar({
      ...Object.fromEntries(Object.keys(filtrosPermitidos).map(chave => [chave, filtros[chave] || null])), pagina: null,
    }),
    paginar: (evento: PageEvent) => navegar({ pagina: evento.pageIndex || null, tamanho: evento.pageSize }),
    repetir: () => revisao.next(),
    carregarMais: () => mais.next(),
  };
}
