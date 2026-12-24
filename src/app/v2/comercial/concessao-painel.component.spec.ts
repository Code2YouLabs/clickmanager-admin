import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { OverlayContainer } from '@angular/cdk/overlay';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ToastrService } from '../../services/toastr.service';
import { PainelLateral } from '../painel-lateral';
import { ComercialApi } from './comercial.api';
import { ConcessaoPainelComponent } from './concessao-painel.component';

@Component({
  template: '<button id="abrir-concessao" (click)="abrir()">Nova concessão</button>',
})
class PaginaTeste {
  private readonly painel = inject(PainelLateral);

  protected abrir() {
    this.painel.abrir(ConcessaoPainelComponent, { data: { empresa: 12, nome: 'Empresa de teste' } });
  }
}

describe('Concessões no painel lateral', () => {
  it('salva a concessão diretamente pelo rodapé do painel', async () => {
    const api = jasmine.createSpyObj('ComercialApi', ['conceder']);
    api.conceder.and.returnValue(of({ id: 42 }));
    TestBed.configureTestingModule({
      providers: [provideNoopAnimations(), { provide: ComercialApi, useValue: api },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success']) }],
    });
    const fixture = TestBed.createComponent(PaginaTeste);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button').click();
    const overlay = TestBed.inject(OverlayContainer).getContainerElement();
    fixture.detectChanges();
    await fixture.whenStable();

    const painel = overlay.querySelector('.admin-v2-painel app-v2-painel-lateral')!;
    expect(painel.querySelector('header h2')?.textContent).toContain('Nova concessão');
    expect(painel.querySelector('header p')?.textContent).toContain('Empresa de teste');
    expect(painel.querySelector('header button')?.getAttribute('aria-label')).toBe('Fechar painel');
    expect(painel.querySelector('.v2-painel-corpo form')).not.toBeNull();
    const rodape = painel.querySelector('footer')!;
    const superficie = painel.closest('.mat-mdc-dialog-surface')!;
    const corpo = painel.querySelector('.v2-painel-corpo')!;
    expect(Math.abs(rodape.getBoundingClientRect().bottom - superficie.getBoundingClientRect().bottom)).toBeLessThan(2);
    TestBed.inject(MatDialog).openDialogs[0].updateSize(undefined, '300px');
    fixture.detectChanges();
    expect(corpo.scrollHeight).toBeGreaterThan(corpo.clientHeight);
    expect(Math.abs(rodape.getBoundingClientRect().bottom - superficie.getBoundingClientRect().bottom)).toBeLessThan(2);
    const motivo = painel.querySelector<HTMLTextAreaElement>('textarea[name="motivo"]')!;
    motivo.value = 'Teste de concessão';
    motivo.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const salvar = painel.querySelector<HTMLButtonElement>('footer button[type="submit"]')!;
    expect(salvar.textContent?.trim()).toBe('Salvar');
    expect(salvar.disabled).toBeFalse();
    expect(api.conceder).not.toHaveBeenCalled();
    salvar.click();
    expect(api.conceder).toHaveBeenCalledOnceWith(12, jasmine.objectContaining({ dias: 7, motivo: 'Teste de concessão' }));
  });
});
