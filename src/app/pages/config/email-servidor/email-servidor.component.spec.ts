import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { EmailServidorComponent } from './email-servidor.component';
import { EmailServidorConfig, EmailServidorService } from './email-servidor.service';
import { ToastrService } from 'src/app/services/toastr.service';
import { AuthService } from 'src/app/services/auth.service';

describe('EmailServidorComponent (Design System pilot)', () => {
  let component: EmailServidorComponent;
  let html: HTMLElement;
  let fixture: ComponentFixture<EmailServidorComponent>;
  let email: jasmine.SpyObj<EmailServidorService>;
  let toastr: jasmine.SpyObj<ToastrService>;

  const campos = {
    host: 'smtp.example.test',
    porta: 587,
    usuario: 'smtp@example.test',
    remetente: 'remetente@example.test',
    usarSsl: true,
  };
  const salva: EmailServidorConfig = { ...campos, senhaConfigurada: true };

  function abrir(): void {
    fixture = TestBed.createComponent(EmailServidorComponent);
    fixture.detectChanges();
    component = fixture.componentInstance;
    html = fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    email = jasmine.createSpyObj('EmailServidorService', ['obter', 'atualizar', 'testarEnvio']);
    email.obter.and.returnValue(of(null));
    email.atualizar.and.returnValue(of(salva));
    email.testarEnvio.and.returnValue(of(undefined));
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error', 'warning', 'info']);
    spyOn(MatDialog.prototype, 'open').and.returnValue({
      afterClosed: () => of({ emailDestino: 'destino@example.test', mensagem: 'Mensagem de teste' }),
    } as any);

    await TestBed.configureTestingModule({
      imports: [EmailServidorComponent],
      providers: [
        { provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } },
        { provide: ActivatedRoute, useValue: { snapshot: { params: {} } } },
        { provide: EmailServidorService, useValue: email },
        { provide: ToastrService, useValue: toastr },
        { provide: AuthService, useValue: { usuario$: of({ email: 'admin@clickmanager.com.br' }) } },
      ],
    }).compileComponents();
  });

  it('renders the migrated Design System form controls', () => {
    abrir();
    expect(html.querySelectorAll('[data-slot="field"]').length).toBeGreaterThanOrEqual(5);
    expect(html.querySelectorAll('input[dsInput]').length).toBeGreaterThanOrEqual(5);
    expect(html.querySelector('[data-slot="checkbox"]')).toBeTruthy();
    expect(html.querySelectorAll('ds-button').length).toBeGreaterThanOrEqual(3);
  });

  it('starts with the SMTP defaults loaded', () => {
    abrir();
    expect(component.form.get('porta')?.value).toBe(587);
    expect(component.form.get('usarSsl')?.value).toBe(true);
    expect(html.querySelectorAll('[data-slot="button"]').length).toBeGreaterThanOrEqual(3);
  });

  it('tracks invalid state on the migrated fields', () => {
    abrir();
    component.form.get('host')?.setValue('');
    component.form.markAllAsTouched();
    expect(component.form.invalid).toBe(true);
    expect(component.invalid('host')).toBe(true);
  });

  it('mostra o indicador sem preencher a senha', () => {
    const respostaLegada = { ...salva, senha: 'fixture-legada-nao-preencher' };
    email.obter.and.returnValue(of(respostaLegada));
    abrir();

    expect((html.querySelector('#senha') as HTMLInputElement).value).toBe('');
    expect(html.textContent).toContain('Senha configurada.');
    expect(component.form.valid).toBeTrue();
  });

  it('permite editar remetente sem enviar senha', () => {
    email.obter.and.returnValue(of(salva));
    abrir();
    const alteracoes = { remetente: 'novo@example.test' };
    component.form.patchValue(alteracoes);
    component.salvar();

    expect(email.atualizar).toHaveBeenCalledWith({ ...campos, ...alteracoes });
    expect(component.senhaControl.value).toBe('');
  });

  it('exige senha nova ao trocar a conexão e volta a aceitar a senha salva ao restaurar', () => {
    email.obter.and.returnValue(of(salva));
    abrir();
    component.form.patchValue({ porta: 2525 });
    component.salvar();
    fixture.detectChanges();
    expect(email.atualizar).not.toHaveBeenCalled();
    expect(html.textContent).toContain('informe novamente a senha');
    component.form.patchValue({ porta: '587' });
    expect(component.senhaObrigatoria).toBeFalse();
  });

  it('cria configuração com senha e permite substituição explícita sem trim', () => {
    abrir();
    component.form.patchValue(campos);
    component.salvar();
    expect(email.atualizar).not.toHaveBeenCalled();

    component.senhaControl.setValue('  fixture-temporaria  ');
    component.salvar();
    expect(email.atualizar).toHaveBeenCalledWith({ ...campos, senha: '  fixture-temporaria  ' });
    expect(component.senhaControl.value).toBe('');

    component.senhaControl.setValue('fixture-substituta');
    component.salvar();
    expect(email.atualizar).toHaveBeenCalledWith({ ...campos, senha: 'fixture-substituta' });
  });

  it('testa com a senha salva sem fazer round-trip da credencial', () => {
    email.obter.and.returnValue(of(salva));
    abrir();
    component.testar();

    expect(email.testarEnvio).toHaveBeenCalledWith({
      ...campos, emailDestino: 'destino@example.test', mensagem: 'Mensagem de teste',
    });
  });

  it('mantém a nova senha digitada para retentativa em erro de gravação', () => {
    email.obter.and.returnValue(of(salva));
    email.atualizar.and.returnValue(throwError(() => ({ userMessage: 'Falha no SMTP' })));
    abrir();
    component.senhaControl.setValue('fixture-substituta');
    component.salvar();

    expect(component.senhaControl.value).toBe('fixture-substituta');
    expect(toastr.error).toHaveBeenCalledWith('Falha no SMTP');
  });
});
