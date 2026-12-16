import { HttpContext } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, switchMap } from 'rxjs';
import { AdminLeadsService } from '../../pages/leads/services/admin-leads.service';
import { LOCAL_HTTP_LOADING } from '../../interceptors/loading.interceptor';
import { ApiService } from '../../services/api.service';
import { carregar, EmpresasApi } from '../empresas.api';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2Indicadores } from '../v2-indicadores';
import { V2Estado, V2Secao } from '../v2-ui';

interface ResumoSuporteDashboard {
  abertos: number;
  urgentes: number;
  aguardandoCliente: number;
  semRespostaAdmin: number;
}

@Component({
  imports: [MatButtonModule, RouterLink, V2CabecalhoPagina, V2Indicadores, V2Estado, V2Secao],
  styleUrl: './global.scss',
  template: `
    <app-v2-cabecalho-pagina contexto="Plataforma" titulo="Dashboard" />
    <div class="grupos-v2">
      <app-v2-secao titulo="Carteira de empresas">
        @if (empresas(); as e) {
          @if (e.estado === 'pronto') {
            <app-v2-indicadores [itens]="[
              {label: 'Empresas cadastradas', valor: e.dados.total},
              {label: 'Cadastro ativo', valor: e.dados.indicadores.cadastro.ATIVA},
              {label: 'Onboarding em andamento', valor: e.dados.indicadores.onboarding.EM_ANDAMENTO}]" />
          } @else {
            <app-v2-estado [titulo]="e.estado === 'erro' ? 'Resumo de empresas indisponível' : 'Carregando empresas…'"
              [erro]="e.estado === 'erro'" [repetir]="e.estado === 'erro'" (tentativa)="repetirEmpresas.next()" />
          }
        }
        <a mat-button routerLink="/v2/empresas">Abrir empresas</a>
      </app-v2-secao>
      <app-v2-secao titulo="Aquisição e adoção">
        @if (leads(); as l) {
          @if (l.estado === 'pronto') {
            <app-v2-indicadores [itens]="[
              {label: 'Leads novos', valor: l.dados.novos},
              {label: 'Leads em contato', valor: l.dados.emContato},
              {label: 'Leads qualificados', valor: l.dados.qualificados}]" />
          } @else {
            <app-v2-estado [titulo]="l.estado === 'erro' ? 'Resumo de leads indisponível' : 'Carregando leads…'"
              [erro]="l.estado === 'erro'" [repetir]="l.estado === 'erro'" (tentativa)="repetirLeads.next()" />
          }
        }
        <a mat-button routerLink="/v2/leads">Abrir leads</a>
        <a mat-button routerLink="/v2/adocao">Acompanhar adoção</a>
      </app-v2-secao>
      <app-v2-secao titulo="Gestão e suporte">
        @if (suporte(); as s) {
          @if (s.estado === 'pronto') {
            <app-v2-indicadores [itens]="[
              {label: 'Chamados abertos', valor: s.dados.abertos},
              {label: 'Urgentes', valor: s.dados.urgentes},
              {label: 'Sem resposta administrativa', valor: s.dados.semRespostaAdmin}]" />
          } @else {
            <app-v2-estado [titulo]="s.estado === 'erro' ? 'Resumo de suporte indisponível' : 'Carregando suporte…'"
              [erro]="s.estado === 'erro'" [repetir]="s.estado === 'erro'" (tentativa)="repetirSuporte.next()" />
          }
        }
        <a mat-button routerLink="/v2/chamados">Abrir chamados</a>
        <a mat-button routerLink="/v2/atividades">Ver atividades</a>
      </app-v2-secao>
      <app-v2-secao titulo="Acompanhamento comercial">
        <a mat-button routerLink="/v2/comercial">Carteira e pendências</a>
        <a mat-button routerLink="/v2/experimentacao">Ver experimentação</a>
        <a mat-button routerLink="/v2/contratacoes">Ver contratações</a>
      </app-v2-secao>
    </div>
  `,
})
export class DashboardComponent {
  private readonly empresasApi = inject(EmpresasApi);
  private readonly leadsApi = inject(AdminLeadsService);
  private readonly api = inject(ApiService);
  protected readonly repetirEmpresas = new BehaviorSubject<void>(undefined);
  protected readonly repetirLeads = new BehaviorSubject<void>(undefined);
  protected readonly repetirSuporte = new BehaviorSubject<void>(undefined);
  protected readonly empresas = toSignal(this.repetirEmpresas.pipe(switchMap(() => carregar(this.empresasApi.resumo()))));
  protected readonly leads = toSignal(this.repetirLeads.pipe(switchMap(() => carregar(this.leadsApi.buscarResumo$(true)))));
  protected readonly suporte = toSignal(this.repetirSuporte.pipe(switchMap(() => carregar(this.api.get<ResumoSuporteDashboard>(
    'api/admin/dashboard/suporte', undefined, new HttpContext().set(LOCAL_HTTP_LOADING, true),
  )))));
}
