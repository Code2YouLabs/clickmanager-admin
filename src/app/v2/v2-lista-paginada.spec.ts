import { BehaviorSubject, of, Subject, switchMap } from 'rxjs';
import { carregarListaPaginada } from './v2-lista-paginada';

describe('Paginação progressiva do Admin V2', () => {
  function pagina(indice: number, id: number, temProxima: boolean) {
    return { pagina: indice, tamanho: 1, itens: [{ id }], temProxima };
  }

  it('mantém a primeira página, bloqueia cliques duplicados e repete o lote após erro', () => {
    const pedirMais = new Subject<void>();
    const falha = new Subject<ReturnType<typeof pagina>>();
    const buscar = jasmine.createSpy('buscar').and.returnValues(of(pagina(0, 1, true)), falha, of(pagina(1, 2, false)));
    const pronto = jasmine.createSpy('pronto');
    const assinatura = carregarListaPaginada(0, buscar, pedirMais).subscribe(recurso => {
      if (recurso.estado === 'pronto') pronto(recurso.dados);
    });

    pedirMais.next();
    pedirMais.next();
    expect(buscar.calls.allArgs()).toEqual([[0], [1]]);
    falha.error({ status: 503 });
    expect(pronto.calls.mostRecent().args[0].progressoMobile).toEqual({ linhas: [{ id: 1 }], temMais: true, lote: 'erro' });
    pedirMais.next();
    pedirMais.next();
    expect(buscar.calls.allArgs()).toEqual([[0], [1], [1]]);
    expect(pronto.calls.mostRecent().args[0]).toEqual({
      ...pagina(0, 1, true), progressoMobile: { linhas: [{ id: 1 }, { id: 2 }], temMais: false, lote: 'ocioso' },
    });
    assinatura.unsubscribe();
  });

  it('cancela o lote quando a consulta de origem muda', () => {
    const consulta = new BehaviorSubject(1);
    const pedirMais = new Subject<void>();
    const loteAntigo = new Subject<ReturnType<typeof pagina>>();
    const pronto = jasmine.createSpy('pronto');
    const assinatura = consulta.pipe(switchMap(empresa => carregarListaPaginada(0,
      indice => indice ? loteAntigo : of(pagina(0, empresa, true)), pedirMais,
    ))).subscribe(recurso => { if (recurso.estado === 'pronto') pronto(recurso.dados.progressoMobile.linhas); });
    pedirMais.next();
    consulta.next(5);
    loteAntigo.next(pagina(1, 2, false));
    expect(pronto.calls.mostRecent().args[0]).toEqual([{ id: 5 }]);
    assinatura.unsubscribe();
  });
});
