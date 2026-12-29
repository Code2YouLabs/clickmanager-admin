import { computed, inject, Injectable, signal, TemplateRef } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { BehaviorSubject, combineLatest, distinctUntilChanged, filter, map, of, startWith, switchMap } from 'rxjs';
import { EmpresaDetalhe, idEmpresa } from './empresa.model';
import { carregar, EmpresasApi, Recurso } from './empresas.api';

export const paginasEmpresa = [
  { rota: 'visao-geral', titulo: 'Visão geral', icon: 'layout-dashboard' },
  { rota: 'dados', titulo: 'Dados cadastrais', icon: 'file-description' },
  { rota: 'adocao', titulo: 'Adoção', icon: 'chart-funnel' },
  { rota: 'acesso', titulo: 'Acesso e concessões', icon: 'users' },
  { rota: 'contratacoes', titulo: 'Contratações', icon: 'file-description' },
  { rota: 'pagamentos', titulo: 'Pagamentos', icon: 'receipt-2' },
  { rota: 'beneficios', titulo: 'Benefícios', icon: 'ticket' },
  { rota: 'usuarios', titulo: 'Usuários', icon: 'users' },
  { rota: 'chamados', titulo: 'Chamados', icon: 'lifebuoy' },
  { rota: 'auditoria', titulo: 'Auditoria', icon: 'file-description' },
  { rota: 'atividades', titulo: 'Atividades', icon: 'timeline' },
  { rota: 'modulos', titulo: 'Módulos', icon: 'layout-dashboard' },
] as const;

@Injectable()
export class EmpresaContexto {
  private readonly rota = inject(ActivatedRoute);
  private readonly api = inject(EmpresasApi);
  private readonly revisao = new BehaviorSubject<void>(undefined);
  private readonly selecao = inject(Router).events.pipe(
    filter(evento => evento instanceof NavigationEnd),
    startWith(null),
    map(() => {
      const empresa = this.rota.snapshot.firstChild;
      return {
        codigoModulo: empresa?.firstChild?.paramMap?.get('modulo') ?? null,
        usuarioDetalhe: empresa?.firstChild?.data?.['usuarioDetalhe'] === true,
        parametro: empresa?.paramMap.get('empresaId') ?? null,
        pagina: paginasEmpresa.find(pagina => pagina.rota === empresa?.firstChild?.routeConfig?.path?.split('/')[0]) ?? paginasEmpresa[0],
      };
    }),
  );
  private readonly parametros = this.selecao.pipe(map(selecao => selecao.parametro), distinctUntilChanged());
  private readonly atual = toSignal(this.selecao, { requireSync: true });
  readonly ativo = computed(() => this.atual().parametro !== null);
  readonly id = computed(() => idEmpresa(this.atual().parametro));
  readonly codigoModulo = computed(() => this.atual().codigoModulo);
  readonly usuarioDetalhe = computed(() => this.atual().usuarioDetalhe);
  readonly nomeUsuario = signal('');
  readonly cabecalhoAcoes = signal<TemplateRef<unknown> | null>(null);
  readonly pagina = computed(() => this.atual().pagina);
  readonly detalhe = toSignal(combineLatest([this.parametros, this.revisao]).pipe(
    switchMap(([parametro]) => {
      const id = idEmpresa(parametro);
      if (id !== null) return carregar(this.api.detalhe(id));
      return of<Recurso<EmpresaDetalhe>>(parametro === null
        ? { estado: 'carregando' }
        : { estado: 'erro', status: 404 });
    }),
  ), { requireSync: true });
  readonly empresa = computed(() => {
    const resultado = this.detalhe();
    return resultado.estado === 'pronto' ? resultado.dados : null;
  });

  repetir(): void { this.revisao.next(); }
}
