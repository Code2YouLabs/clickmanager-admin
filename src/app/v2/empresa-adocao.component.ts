import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, combineLatest, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { AdminEmpresaAdocaoResponse } from '../pages/empresas/models/admin-empresa.model';
import { EmpresaContexto } from './empresa-contexto';
import { progressoDosCriterios, rotulosCriterios } from './formato-empresa';
import { V2Progresso } from './v2-indicadores';
import { rotulo } from './empresa.model';
import { carregar, EmpresasApi, Recurso } from './empresas.api';
import { V2Badge, V2Estado, V2Secao, mensagemErro } from './v2-ui';

@Component({
  selector: 'app-v2-empresa-adocao',
  imports: [DatePipe, V2Secao, V2Badge, V2Estado, V2Progresso],
  templateUrl: './empresa-adocao.component.html',
  styleUrl: './empresa-secoes.scss',
})
export class EmpresaAdocaoComponent {
  private readonly contexto = inject(EmpresaContexto);
  private readonly api = inject(EmpresasApi);
  private readonly revisao = new BehaviorSubject<void>(undefined);
  private readonly idConfirmado = toObservable(this.contexto.detalhe).pipe(
    map(recurso => recurso.estado === 'pronto' ? recurso.dados.id : null),
    distinctUntilChanged(),
  );
  protected readonly adocao = toSignal(combineLatest([this.idConfirmado, this.revisao]).pipe(
    switchMap(([id]) => id === null
      ? of<Recurso<AdminEmpresaAdocaoResponse>>({ estado: 'carregando' })
      : carregar(this.api.adocao(id))),
  ), { initialValue: { estado: 'carregando' } as const });
  protected readonly erro = mensagemErro;
  protected readonly jornadas = {
    NAO_INICIADO: 'Não iniciada', EM_ANDAMENTO: 'Em andamento', CONCLUIDO: 'Concluída',
    IGNORADO: 'Ignorada', ABANDONADO: 'Abandonada',
  };
  protected readonly rotulo = rotulo;
  protected readonly progresso = progressoDosCriterios;
  protected readonly criterios = rotulosCriterios;

  protected repetir(): void { this.revisao.next(); }

  protected humanizar(codigo: string): string {
    const texto = codigo.replaceAll('_', ' ').toLocaleLowerCase('pt-BR');
    return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
  }

  protected duracao(segundos: number | null): string {
    if (segundos == null) return 'Não disponível';
    if (segundos < 60) return `${segundos} s`;
    const minutos = Math.floor(segundos / 60);
    const horas = Math.floor(minutos / 60);
    if (horas >= 24) return `${Math.floor(horas / 24)} d ${horas % 24} h`;
    return horas ? `${horas} h ${minutos % 60} min` : `${minutos} min`;
  }
}
