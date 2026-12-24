import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginatorIntl, PageEvent } from '@angular/material/paginator';
import { BehaviorSubject, catchError, of, switchMap } from 'rxjs';
import { ContaAdmin } from '../../models/conta-admin';
import { MaterialModule } from '../../material.module';
import { AuthService } from '../../services/auth.service';
import { AdminAcao, AdminDialogComponent } from './admin-dialog.component';
import { AdministradoresService, PaginaAdmin } from './administradores.service';

function paginacaoAdmin(): MatPaginatorIntl {
  const labels = new MatPaginatorIntl();
  labels.itemsPerPageLabel = 'Itens por página';
  labels.previousPageLabel = 'Página anterior';
  labels.nextPageLabel = 'Próxima página';
  labels.getRangeLabel = (pagina, tamanho, total) => total === 0 ? '0 de 0'
    : `${pagina * tamanho + 1}–${Math.min((pagina + 1) * tamanho, total)} de ${total}`;
  return labels;
}

@Component({
  standalone: true,
  imports: [DatePipe, FormsModule, MaterialModule],
  providers: [{ provide: MatPaginatorIntl, useFactory: paginacaoAdmin }],
  templateUrl: './administradores.component.html',
  styleUrl: './administradores.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdministradoresComponent {
  private readonly api = inject(AdministradoresService);
  private readonly dialog = inject(MatDialog);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly consulta = new BehaviorSubject<void>(undefined);
  busca = '';
  ativo = '';
  pagina = 0;
  tamanho = 20;
  resultado: PaginaAdmin | null = null;
  erro = '';
  carregando = true;

  constructor() {
    this.consulta.pipe(
      switchMap(() => {
        this.carregando = true;
        this.erro = '';
        return this.api.listar(this.busca.trim(), this.ativo, this.pagina, this.tamanho).pipe(
          catchError(erro => {
            this.erro = erro?.userMessage || 'Não foi possível carregar os administradores.';
            return of(null);
          })
        );
      }),
      takeUntilDestroyed()
    ).subscribe(resultado => {
      this.resultado = resultado;
      this.carregando = false;
    });
  }

  pesquisar(): void {
    this.pagina = 0;
    this.consulta.next();
  }

  paginar(evento: PageEvent): void {
    this.pagina = evento.pageIndex;
    this.tamanho = evento.pageSize;
    this.consulta.next();
  }

  isMinhaConta(conta: ContaAdmin): boolean {
    return conta.id === this.auth.getJwtId();
  }

  abrir(acao: AdminAcao): void {
    this.dialog.open(AdminDialogComponent, { width: '480px', maxWidth: '95vw', data: acao })
      .afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(resultado => {
        if (!resultado) return;
        if (acao.tipo === 'editar' && resultado.emailAlterado && this.isMinhaConta(acao.conta)) {
          this.auth.encerrarSessaoLocal();
        } else {
          this.consulta.next();
        }
      });
  }
}
