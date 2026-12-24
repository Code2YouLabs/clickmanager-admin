import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { BehaviorSubject, switchMap } from 'rxjs';
import { Consulta, rotulo, tipos } from './empresa.model';
import { carregar, EmpresasApi } from './empresas.api';
import { PainelLateralComponent } from './painel-lateral';
import { V2Busca, V2Estado, mensagemErro } from './v2-ui';

@Component({
  selector: 'app-v2-trocar-empresa',
  imports: [PainelLateralComponent, MatButtonModule, V2Busca, V2Estado],
  template: `
    <app-v2-painel-lateral titulo="Trocar empresa">
      <app-v2-busca [valor]="consulta.value.busca" (enviar)="buscar($event)" />
      @let estado = lista();
      @switch (estado.estado) {
        @case ('carregando') { <app-v2-estado titulo="Buscando empresas…" /> }
        @case ('erro') {
          <app-v2-estado titulo="Busca indisponível" [descricao]="erro(estado.status)" [erro]="true"
            [repetir]="estado.status !== 401 && estado.status !== 403" (tentativa)="repetir()" />
        }
        @case ('pronto') {
          @if (!estado.dados.itens.length) { <app-v2-estado titulo="Nenhuma empresa encontrada" /> }
          <ul>
            @for (empresa of estado.dados.itens; track empresa.id) {
              <li>
                <button type="button" (click)="dialog.close(empresa.id)" [disabled]="empresa.id === atual">
                  <strong>{{ empresa.nome }}</strong>
                  <small>#{{ empresa.id }} · {{ rotulo(tipos, empresa.dimensoes?.tipoEmpresa, 'Tipo não informado') }}</small>
                  @if (empresa.id === atual) { <span>Empresa atual</span> }
                </button>
              </li>
            }
          </ul>
          @if (estado.dados.totalPaginas > 1) {
            <div class="paginas" aria-label="Paginação da busca">
              <button mat-button type="button" (click)="paginar(-1)" [disabled]="estado.dados.pagina === 0">Anterior</button>
              <span aria-live="polite">{{ estado.dados.pagina + 1 }} de {{ estado.dados.totalPaginas }}</span>
              <button mat-button type="button" (click)="paginar(1)" [disabled]="estado.dados.pagina + 1 >= estado.dados.totalPaginas">Próxima</button>
            </div>
          }
        }
      }
      <button painel-rodape type="button" mat-button (click)="dialog.close()">Cancelar</button>
    </app-v2-painel-lateral>
  `,
  styles: `
    ul { list-style: none; padding: 0; margin: 12px 0 0; }
    li + li { border-top: 1px solid var(--admin-border); }
    li button { display: block; text-align: left; width: 100%; padding: 8px; border: 0; background: var(--admin-surface); color: var(--admin-link); overflow-wrap: anywhere; }
    li button:hover { background: var(--admin-background); }
    li button:disabled { background: var(--admin-background); color: var(--admin-text-secondary); }
    small { display: block; color: var(--admin-text-secondary); }
    li span { display: block; font-size: .75rem; }
    .paginas { display: flex; align-items: center; justify-content: space-between; font-size: .8rem; }
  `,
})
export class TrocarEmpresaComponent {
  private readonly api = inject(EmpresasApi);
  protected readonly atual = inject<number>(MAT_DIALOG_DATA);
  protected readonly dialog = inject(MatDialogRef<TrocarEmpresaComponent, number>);
  protected readonly consulta = new BehaviorSubject<Consulta>({ busca: '', filtros: {}, pagina: 0, tamanho: 10 });
  protected readonly lista = toSignal(this.consulta.pipe(switchMap(consulta => carregar(this.api.listar(consulta)))),
    { initialValue: { estado: 'carregando' } as const });
  protected readonly rotulo = rotulo;
  protected readonly tipos = tipos;
  protected readonly erro = mensagemErro;

  protected buscar(busca: string): void {
    this.consulta.next({ ...this.consulta.value, busca: busca.trim(), pagina: 0 });
  }

  protected paginar(delta: number): void {
    this.consulta.next({ ...this.consulta.value, pagina: this.consulta.value.pagina + delta });
  }

  protected repetir(): void { this.consulta.next(this.consulta.value); }
}
