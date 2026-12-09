import { DOCUMENT } from '@angular/common';
import { ComponentType } from '@angular/cdk/portal';
import { Component, inject, Injectable, input, ViewEncapsulation } from '@angular/core';
import { MatDialog, MatDialogConfig, MatDialogModule } from '@angular/material/dialog';
import { fromEvent, merge, take, takeUntil } from 'rxjs';
import { DesignSystemIconsModule } from '../shared/design-system-icons.module';

type ConfigPainel<D> = Omit<MatDialogConfig<D>, 'width' | 'maxWidth' | 'height' | 'maxHeight' | 'position'>
  & { largura?: 'padrao' | 'amplo' };

@Injectable({ providedIn: 'root' })
export class PainelLateral {
  private readonly dialog = inject(MatDialog);
  private readonly document = inject(DOCUMENT);

  abrir<T, D, R>(conteudo: ComponentType<T>, { largura = 'padrao', ...config }: ConfigPainel<D> = {}) {
    const janela = this.document.defaultView;
    const movimentoReduzido = janela?.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = largura === 'amplo' ? 'min(560px, 100%)' : 'min(432px, 100%)';
    const ref = this.dialog.open<T, D, R>(conteudo, {
      ...config,
      width, maxWidth: '100%',
      height: '100dvh', maxHeight: '100dvh',
      position: { top: '0', right: '0' },
      panelClass: 'admin-v2-painel',
      autoFocus: 'dialog',
      delayFocusTrap: false,
      restoreFocus: true,
      enterAnimationDuration: movimentoReduzido ? 0 : 250,
      exitAnimationDuration: movimentoReduzido ? 0 : 210,
    });

    ref.beforeClosed().pipe(take(1)).subscribe(() => ref.addPanelClass('admin-v2-painel--fechando'));

    const viewport = janela?.visualViewport;
    if (viewport) {
      const ajustar = () => ref.updateSize(width, `${viewport.height}px`)
        .updatePosition({ top: `${viewport.offsetTop}px`, right: '0' });
      ajustar();
      merge(fromEvent(viewport, 'resize'), fromEvent(viewport, 'scroll'))
        .pipe(takeUntil(ref.afterClosed())).subscribe(ajustar);
    }
    return ref;
  }
}

@Component({
  selector: 'app-v2-painel-lateral',
  imports: [MatDialogModule, DesignSystemIconsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="v2-painel-layout">
      <header class="v2-painel-cabecalho">
        <div class="v2-painel-identificacao">
          <h2 mat-dialog-title>{{ titulo() }}</h2>
          @if (contexto()) { <p>{{ contexto() }}</p> }
        </div>
        <button type="button" mat-dialog-close [disabled]="fechamentoBloqueado()" aria-label="Fechar painel" title="Fechar painel">
          <i-tabler name="x" aria-hidden="true" />
        </button>
      </header>
      <div class="v2-painel-corpo"><ng-content /></div>
      <footer class="v2-painel-rodape"><ng-content select="[painel-rodape]" /></footer>
    </div>
  `,
  styleUrl: './painel-lateral.scss',
})
export class PainelLateralComponent {
  readonly titulo = input.required<string>();
  readonly contexto = input('');
  readonly fechamentoBloqueado = input(false);
}
