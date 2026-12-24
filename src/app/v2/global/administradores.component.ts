import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { map } from 'rxjs';
import { AdminAcao, AdminDialogComponent } from '../../pages/administradores/admin-dialog.component';
import { AdministradoresService } from '../../pages/administradores/administradores.service';
import { AuthService } from '../../services/auth.service';
import { DesignSystemIconsModule } from '../../shared/design-system-icons.module';
import { ComercialFiltrosComponent } from '../comercial/comercial-filtros.component';
import { PainelLateral } from '../painel-lateral';
import { V2AcaoCabecalho } from '../v2-acao-cabecalho';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2FerramentasFiltro } from '../v2-ferramentas-filtro';
import { V2Lista } from '../v2-lista';
import { V2Badge, V2Busca, V2Estado } from '../v2-ui';
import { consultaGlobal } from './consulta-global';

@Component({
  imports: [DatePipe, MatButtonModule, DesignSystemIconsModule, V2AcaoCabecalho, V2CabecalhoPagina,
    V2FerramentasFiltro, V2Lista, V2Badge, V2Busca, V2Estado],
  styleUrl: './global.scss',
  template: `
    <app-v2-cabecalho-pagina contexto="Administração" titulo="Administradores">
      <app-v2-acao-cabecalho cabecalho-acao texto="Cadastrar administrador" (acionar)="abrir({tipo: 'novo'})">
        <i-tabler name="plus" aria-hidden="true" />
      </app-v2-acao-cabecalho>
    </app-v2-cabecalho-pagina>
    @let estado = lista.estado();
    @let dados = estado.estado === 'pronto' ? estado.dados : null;
    @let consulta = lista.consulta();
    <app-v2-lista rotulo="Administradores da plataforma" [colunas]="colunas" [celula]="celula" [navegavel]="false"
      [linhas]="dados?.itens ?? null" [total]="dados?.totalItens ?? null" [progressoMobile]="dados?.progressoMobile ?? null"
      [pagina]="consulta.pagina" [tamanho]="consulta.tamanho" [tamanhos]="lista.tamanhos"
      (paginar)="lista.paginar($event)" (carregarMais)="lista.carregarMais()" (reiniciar)="lista.repetir()">
      <app-v2-busca lista-ferramenta class="busca-diretorio" rotulo="Buscar administradores" placeholder="Nome ou e-mail"
        [valor]="consulta.busca" [limite]="150" (enviar)="lista.pesquisar($event)" />
      <app-v2-ferramentas-filtro lista-ferramenta [quantidade]="consulta.filtros['ativo'] ? 1 : 0"
        [mostrarLimpar]="!!consulta.filtros['ativo']" (filtrar)="filtros()" (limpar)="lista.filtrar({})" />
      <ng-container lista-estado>
        @if (estado.estado === 'carregando') { <app-v2-estado titulo="Carregando administradores…" /> }
        @else if (estado.estado === 'erro') { <app-v2-estado titulo="Administradores indisponíveis" [erro]="true" [repetir]="true" (tentativa)="lista.repetir()" /> }
        @else if (!dados?.itens?.length) { <app-v2-estado titulo="Nenhum administrador encontrado" /> }
      </ng-container>
    </app-v2-lista>
    <ng-template #celula let-conta let-coluna="coluna">
      @switch (coluna) {
        @case ('nome') { <strong>{{ conta.nome }}</strong><small data-v2-detalhe>{{ conta.email }}</small> }
        @case ('situacao') {
          <app-v2-badge [texto]="conta.ativo ? 'Ativo' : 'Inativo'" [tom]="conta.ativo ? 'positivo' : 'neutro'" />
          @if (conta.trocaObrigatoria) { <small data-v2-detalhe>Troca de senha pendente</small> }
        }
        @case ('ultimoLogin') { {{ (conta.ultimoLoginEm | date:'dd/MM/yyyy HH:mm') || 'Não registrado' }} }
        @case ('acoes') {
          <button mat-button (click)="abrir({tipo:'editar', conta})">Editar</button>
          @if (conta.id !== auth.getJwtId()) {
            <button mat-button (click)="abrir({tipo:'situacao', conta})">{{ conta.ativo ? 'Desativar' : 'Ativar' }}</button>
            <button mat-button (click)="abrir({tipo:'senha', conta})">Redefinir senha</button>
          }
        }
      }
    </ng-template>
  `,
})
export class AdministradoresV2Component {
  private readonly api = inject(AdministradoresService);
  private readonly painel = inject(PainelLateral);
  private readonly destroy = inject(DestroyRef);
  protected readonly auth = inject(AuthService);
  protected readonly lista = consultaGlobal(c => this.api.listar(c.busca, c.filtros['ativo'] ?? '', c.pagina, c.tamanho).pipe(
    map(p => ({ ...p, totalItens: p.total })),
  ), { ativo: v => ['true', 'false'].includes(v) });
  protected readonly colunas = [{ key: 'nome', label: 'Administrador' }, { key: 'situacao', label: 'Situação' },
    { key: 'ultimoLogin', label: 'Último acesso' }, { key: 'acoes', label: 'Ações' }];

  protected filtros() {
    this.painel.abrir<ComercialFiltrosComponent, unknown, Record<string, string>>(ComercialFiltrosComponent, {
      data: { campos: [{ chave: 'ativo', rotulo: 'Situação', opcoes: { true: 'Ativos', false: 'Inativos' } }],
        filtros: this.lista.consulta().filtros },
    }).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(filtros => {
      if (filtros) this.lista.filtrar(filtros);
    });
  }

  protected abrir(acao: AdminAcao) {
    this.painel.abrir<AdminDialogComponent, AdminAcao & { lateral: boolean }, { emailAlterado: boolean }>(
      AdminDialogComponent, { data: { ...acao, lateral: true } },
    ).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(resultado => {
      if (!resultado) return;
      if (acao.tipo === 'editar' && resultado.emailAlterado && acao.conta.id === this.auth.getJwtId()) {
        this.auth.encerrarSessaoLocal();
      } else this.lista.repetir();
    });
  }
}
