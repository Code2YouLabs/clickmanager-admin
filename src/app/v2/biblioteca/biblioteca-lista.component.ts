import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { DesignSystemIconsModule } from '../../shared/design-system-icons.module';
import { CampoFiltro, ComercialFiltrosComponent } from '../comercial/comercial-filtros.component';
import { consultaGlobal } from '../global/consulta-global';
import { PainelLateral } from '../painel-lateral';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2FerramentasFiltro } from '../v2-ferramentas-filtro';
import { V2Lista } from '../v2-lista';
import { V2Badge, V2Busca, V2Estado } from '../v2-ui';
import { BibliotecaApi, tiposModelo } from './biblioteca.api';
import { BibliotecaDetalheComponent, EntradaDetalheModelo, SelecaoModelo } from './biblioteca-detalhe.component';

const simNao = { true: 'Sim', false: 'Não' };
const campos: CampoFiltro[] = [
  { chave: 'tipo', rotulo: 'Tipo', opcoes: tiposModelo },
  { chave: 'categoria', rotulo: 'Nome da categoria', tipo: 'text' },
  { chave: 'segmento', rotulo: 'Segmento', opcoes: { GRAFICA: 'Gráfica' } },
  { chave: 'ativo', rotulo: 'Ativo', opcoes: simNao },
  { chave: 'publicado', rotulo: 'Publicado', opcoes: simNao },
  { chave: 'disponivel', rotulo: 'Disponível no ERP', opcoes: simNao },
];

@Component({
  imports: [DatePipe, MatButtonModule, RouterLink, DesignSystemIconsModule, V2CabecalhoPagina, V2FerramentasFiltro,
    V2Lista, V2Badge, V2Busca, V2Estado],
  styleUrl: './biblioteca.scss',
  template: `
    <app-v2-cabecalho-pagina contexto="Plataforma" titulo="Biblioteca">
      <a cabecalho-acao mat-stroked-button routerLink="novo" queryParamsHandling="preserve">
        <i-tabler name="plus" aria-hidden="true" /> Cadastrar modelo
      </a>
    </app-v2-cabecalho-pagina>
    @let estado = lista.estado();
    @let dados = estado.estado === 'pronto' ? estado.dados : null;
    @let consulta = lista.consulta();
    <app-v2-lista rotulo="Biblioteca" [colunas]="colunas" [celula]="celula"
      [linhas]="dados?.itens ?? null" [total]="dados?.totalItens ?? null" [progressoMobile]="dados?.progressoMobile ?? null"
      [pagina]="consulta.pagina" [tamanho]="consulta.tamanho" [tamanhos]="lista.tamanhos"
      (paginar)="lista.paginar($event)" (carregarMais)="lista.carregarMais()" (reiniciar)="lista.repetir()">
      <app-v2-busca lista-ferramenta class="busca-diretorio" rotulo="Buscar modelos" placeholder="Nome ou código" [limite]="150"
        [valor]="consulta.busca" (enviar)="lista.pesquisar($event)" />
      <app-v2-ferramentas-filtro lista-ferramenta [quantidade]="contar(consulta.filtros)"
        [mostrarLimpar]="contar(consulta.filtros) > 0" (filtrar)="filtros()" (limpar)="lista.filtrar({})" />
      <ng-container lista-estado>
        @if (estado.estado === 'carregando') { <app-v2-estado titulo="Carregando Biblioteca…" /> }
        @else if (estado.estado === 'erro') {
          <app-v2-estado titulo="Biblioteca indisponível" [erro]="true" [repetir]="true" (tentativa)="lista.repetir()" />
        } @else if (!dados?.itens?.length) { <app-v2-estado titulo="Nenhum modelo encontrado" /> }
      </ng-container>
    </app-v2-lista>
    <ng-template #celula let-item let-coluna="coluna">
      @switch (coluna) {
        @case ('nome') {
          <button data-v2-linha type="button" (click)="abrir(item)">{{ item.nome }}</button>
          <small data-v2-detalhe>{{ item.codigo }}</small>
        }
        @case ('tipo') { {{ tipo(item.tipo) }} <small data-v2-detalhe>Gráfica</small> }
        @case ('categoria') { {{ item.categoria ?? 'Não informada' }} }
        @case ('situacao') {
          <app-v2-badge [tom]="item.ativo ? 'positivo' : 'neutro'" [texto]="item.ativo ? 'Ativo' : 'Inativo'" />
          <small data-v2-detalhe>{{ item.publicado ? 'Publicado' : 'Despublicado' }}</small>
        }
        @case ('disponivel') { <app-v2-badge [tom]="item.ativo && item.publicado ? 'positivo' : 'neutro'" [texto]="item.ativo && item.publicado ? 'Disponível' : 'Indisponível'" /> }
        @case ('atualizado') { {{ item.atualizadoEm | date:'dd/MM/yyyy' }} }
      }
    </ng-template>
  `,
})
export class BibliotecaListaComponent {
  private readonly api = inject(BibliotecaApi);
  private readonly painel = inject(PainelLateral);
  private readonly destroy = inject(DestroyRef);
  protected readonly lista = consultaGlobal(consulta => this.api.listar(consulta), {
    tipo: valor => Object.hasOwn(tiposModelo, valor), categoria: valor => valor.length <= 150,
    segmento: valor => valor === 'GRAFICA',
    ativo: valor => Object.hasOwn(simNao, valor), publicado: valor => Object.hasOwn(simNao, valor),
    disponivel: valor => Object.hasOwn(simNao, valor),
  });
  protected readonly colunas = [
    { key: 'nome', label: 'Modelo' }, { key: 'tipo', label: 'Tipo' }, { key: 'categoria', label: 'Categoria' },
    { key: 'situacao', label: 'Situação' }, { key: 'disponivel', label: 'Disponibilidade no ERP' },
    { key: 'atualizado', label: 'Atualizado em' },
  ];
  protected tipo(tipo: keyof typeof tiposModelo) { return tiposModelo[tipo]; }
  protected contar(filtros: Record<string, string>) { return Object.keys(filtros).length; }

  protected filtros() {
    this.painel.abrir<ComercialFiltrosComponent, unknown, Record<string, string>>(ComercialFiltrosComponent,
      { data: { campos, filtros: this.lista.consulta().filtros } }).afterClosed()
      .pipe(takeUntilDestroyed(this.destroy)).subscribe(filtros => { if (filtros) this.lista.filtrar(filtros); });
  }

  protected abrir(item: SelecaoModelo) {
    let alterado = false;
    this.painel.abrir<BibliotecaDetalheComponent, EntradaDetalheModelo, void>(BibliotecaDetalheComponent,
      { data: { ...item, marcarAlteracao: () => { alterado = true; } } },
    ).afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(() => {
      if (alterado) this.lista.repetir();
    });
  }
}
