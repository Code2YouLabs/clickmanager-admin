import { Component, ChangeDetectionStrategy, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormControl } from '@angular/forms';
import { Router } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';
import { CardHeaderComponent } from 'src/app/components/card-header/card-header.component';
import { EmailServidorConfig, EmailServidorConfigRequest, EmailServidorService, EmailServidorTesteRequest } from './email-servidor.service';
import { ToastrService } from 'src/app/services/toastr.service';
import { MatDialog } from '@angular/material/dialog';
import { EmailServidorTesteDialogComponent } from './email-servidor-teste-dialog.component';
import { AuthService } from 'src/app/services/auth.service';
import { DsButtonComponent } from 'src/app/ui/button';
import { DsFieldComponent } from 'src/app/ui/field';
import { DsInputDirective } from 'src/app/ui/input';
import { DsCheckboxComponent } from 'src/app/ui/checkbox';
import { PasswordVisibilityComponent } from 'src/app/ui/password-visibility';

type CampoEmail = 'host' | 'porta' | 'usuario' | 'senha' | 'remetente';

@Component({
  selector: 'app-email-servidor',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MaterialModule,
    CardHeaderComponent,
    DsButtonComponent,
    DsFieldComponent,
    DsInputDirective,
    DsCheckboxComponent,
    PasswordVisibilityComponent,
  ],
  templateUrl: './email-servidor.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./email-servidor.component.scss']
})
export class EmailServidorComponent {
  private readonly destroyRef = inject(DestroyRef);
  form: FormGroup;
  senhaConfigurada = false;
  private conexaoSalva: EmailServidorConfig | null = null;
  private emailUsuario?: string;
  submitted = false;
  private mensagemPadraoTeste = 'E-mail de teste do servidor de e-mail do ClickManager. Se você recebeu esta mensagem, sua configuração está funcionando.';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private emailService: EmailServidorService,
    private toastr: ToastrService,
    private dialog: MatDialog,
    private authService: AuthService
  ) {
    this.form = this.fb.group({
      host: ['', Validators.required],
      porta: [587, [Validators.required, Validators.min(1)]],
      usuario: ['', [Validators.required, Validators.email]],
      senha: ['', Validators.required],
      remetente: ['', [Validators.required, Validators.email]],
      usarSsl: [true]
    });
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.validarObrigatoriedadeSenha());
    this.carregar();
    this.authService.usuario$.subscribe(usuario => {
      this.emailUsuario = usuario?.email || undefined;
    });
  }

  salvar(): void {
    this.submitted = true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const payload = this.buildConfig();
    this.emailService.atualizar(payload).subscribe({
      next: (config) => {
        this.atualizarEstadoSenha(config);
        this.toastr.success('Configuração de e-mail salva');
      },
      error: (err) => this.exibirErro(err, 'Erro ao salvar configuração de e-mail'),
    });
  }

  cancelar(): void {
    this.router.navigate(['/dashboards/dashboard1']);
  }

  testar(): void {
    this.submitted = true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.warning('Preencha a configuração antes de testar.');
      return;
    }

    const dialogRef = this.dialog.open(EmailServidorTesteDialogComponent, {
      width: '600px',
      data: {
        emailDestino: this.emailUsuario ?? '',
        mensagemPadrao: this.mensagemPadraoTeste
      }
    });

    dialogRef.afterClosed().subscribe((result: { emailDestino: string; mensagem: string } | undefined) => {
      if (!result) return;
      this.dispararTeste(result);
    });
  }

  private dispararTeste(result: { emailDestino: string; mensagem: string }): void {
    const payload: EmailServidorTesteRequest = { ...this.buildConfig(), ...result };

    this.emailService.testarEnvio(payload).subscribe({
      next: () => {
        this.toastr.success(`E-mail de teste enviado. Verifique a caixa de entrada de ${payload.emailDestino}.`);
      },
      error: (err) => this.exibirErro(err, 'Não foi possível enviar o e-mail de teste.')
    });
  }

  invalid(campo: CampoEmail): boolean {
    const control = this.form.get(campo) as FormControl;
    return control.invalid && (control.touched || this.submitted);
  }

  error(campo: CampoEmail): string {
    if (!this.invalid(campo)) return '';
    const control = this.form.get(campo) as FormControl;
    if (control.hasError('required')) return 'Campo obrigatório';
    if (control.hasError('email')) return 'E-mail inválido';
    if (control.hasError('min')) {
      const requiredMin = control.getError('min')?.min;
      return `Valor mínimo permitido é ${requiredMin}`;
    }
    if (control.hasError('maxlength')) {
      return `Máximo de ${control.getError('maxlength')?.requiredLength} caracteres`;
    }
    return 'Valor inválido';
  }

  get hostControl() {
    return this.form.get('host') as FormControl;
  }

  get portaControl() {
    return this.form.get('porta') as FormControl;
  }

  get usuarioControl() {
    return this.form.get('usuario') as FormControl;
  }

  get senhaControl() {
    return this.form.get('senha') as FormControl;
  }

  get remetenteControl() {
    return this.form.get('remetente') as FormControl;
  }

  private carregar(): void {
    this.emailService.obter().subscribe({
      next: (cfg) => {
        if (cfg) {
          const { host, porta, usuario, remetente, usarSsl } = cfg;
          this.form.patchValue({ host, porta, usuario, remetente, usarSsl });
        }
        this.atualizarEstadoSenha(cfg);
      },
      error: (err) => this.exibirErro(err, 'Não foi possível carregar configuração de e-mail'),
    });
  }

  private buildConfig(): EmailServidorConfigRequest {
    const { host, porta, usuario, senha, remetente, usarSsl } = this.form.getRawValue();
    return { host, porta: Number(porta), usuario, remetente, usarSsl, ...(senha ? { senha } : {}) };
  }

  private atualizarEstadoSenha(config: EmailServidorConfig | null): void {
    this.conexaoSalva = config;
    this.senhaConfigurada = config?.senhaConfigurada === true;
    this.senhaControl.reset('', { emitEvent: false });
    this.validarObrigatoriedadeSenha();
  }

  get conexaoAlterada(): boolean {
    if (!this.conexaoSalva) {
      return false;
    }
    const { host, porta, usuario, usarSsl } = this.buildConfig();
    return host.trim().toLowerCase() !== this.conexaoSalva.host.trim().toLowerCase()
      || Number(porta) !== this.conexaoSalva.porta
      || usuario.trim() !== this.conexaoSalva.usuario.trim()
      || usarSsl !== this.conexaoSalva.usarSsl;
  }

  get senhaObrigatoria(): boolean {
    return !this.senhaConfigurada || this.conexaoAlterada;
  }

  private validarObrigatoriedadeSenha(): void {
    this.senhaControl.setValidators(this.senhaObrigatoria ? [Validators.required, Validators.pattern(/\S/)] : null);
    this.senhaControl.updateValueAndValidity({ emitEvent: false });
  }

  private exibirErro(err: any, fallback: string): void {
    const mensagem = err?.userMessage || fallback;
    this.toastr.error(mensagem);
  }
}
