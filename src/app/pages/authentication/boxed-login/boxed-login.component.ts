import { Component, ChangeDetectionStrategy, DestroyRef, ElementRef, Injector, inject, OnInit, ViewChild, afterNextRender } from '@angular/core';
import { CoreService } from 'src/app/services/core.service';
import {
  FormGroup,
  FormControl,
  Validators,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MaterialModule } from '../../../material.module';
import { BrandingComponent } from '../../../layouts/full/vertical/sidebar/branding.component';
import { AuthService } from '../../../services/auth.service';
import { ToastrService } from 'src/app/services/toastr.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AdminLoginResposta } from '../../../models/conta-admin';
import { PasswordVisibilityComponent } from '../../../ui/password-visibility';

@Component({
  selector: 'app-boxed-login',
  standalone: true,
  imports: [
    RouterModule,
    MaterialModule,
    FormsModule,
    ReactiveFormsModule,
    BrandingComponent,
    PasswordVisibilityComponent,
  ],
  templateUrl: './boxed-login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './boxed-login.component.scss',
})
export class AppBoxedLoginComponent implements OnInit {
  private readonly destroy = inject(DestroyRef);
  private readonly injector = inject(Injector);
  @ViewChild('tituloMfa') private tituloMfa?: ElementRef<HTMLHeadingElement>;
  options = this.settings.getOptions();
  carregando = false;
  codigo = '';
  recuperacao = false;
  configuracao: { segredo: string; uri: string; qrCode?: string } | null = null;
  codigosRecuperacao: string[] = [];
  sessaoConfirmada: AdminLoginResposta | null = null;
  codigosGuardados = false;
  erroMfa = '';

  get etapa() { return this.authService.etapaMfa; }

  ngOnInit(): void {
    if (this.etapa === 'CONFIGURAR_MFA' || this.etapa === 'RECUPERAR_MFA') this.iniciarConfiguracao();
    this.destroy.onDestroy(() => {
      this.configuracao = null;
      this.codigosRecuperacao = [];
      this.codigo = '';
      this.sessaoConfirmada = null;
    });
  }

  iniciarConfiguracao(): void {
    if (this.carregando || this.configuracao) return;
    this.carregando = true;
    this.erroMfa = '';
    this.authService.configurarMfa().pipe(takeUntilDestroyed(this.destroy),
      finalize(() => this.carregando = false)).subscribe({
      next: valor => { this.configuracao = valor; this.focarEtapa(); },
      error: erro => this.erroMfa = this.mensagem(erro?.status),
    });
  }

  alterarMetodo(): void {
    this.recuperacao = !this.recuperacao;
    this.codigo = '';
    this.erroMfa = '';
  }

  confirmarSegundoFator(): void {
    if (this.carregando || !this.codigo.trim() || this.sessaoConfirmada) return;
    const codigo = this.codigo.trim();
    this.codigo = '';
    this.erroMfa = '';
    this.carregando = true;
    if (this.etapa === 'VALIDAR_MFA') {
      this.authService.validarMfa(codigo, this.recuperacao).pipe(takeUntilDestroyed(this.destroy),
        finalize(() => this.carregando = false)).subscribe({
        next: () => {
          if (this.etapa === 'RECUPERAR_MFA') {
            this.recuperacao = false;
            this.carregando = false;
            this.iniciarConfiguracao();
          }
        },
        error: erro => this.erroMfa = this.mensagem(erro?.status),
      });
      return;
    }
    this.authService.confirmarMfa(codigo).pipe(takeUntilDestroyed(this.destroy),
      finalize(() => this.carregando = false)).subscribe({
      next: resposta => {
        this.configuracao = null;
        this.sessaoConfirmada = resposta.sessao;
        this.codigosRecuperacao = resposta.codigosRecuperacao;
        this.focarEtapa();
      },
      error: erro => this.erroMfa = this.mensagem(erro?.status),
    });
  }

  concluirConfiguracao(): void {
    if (!this.codigosGuardados || !this.sessaoConfirmada) return;
    const sessao = this.sessaoConfirmada;
    this.sessaoConfirmada = null;
    this.codigosRecuperacao = [];
    this.authService.concluirMfa(sessao);
  }

  voltarLogin(): void {
    this.authService.cancelarMfa();
    this.configuracao = null;
    this.sessaoConfirmada = null;
    this.codigosRecuperacao = [];
    this.codigosGuardados = false;
    this.codigo = '';
    this.recuperacao = false;
    this.erroMfa = '';
  }

  private focarEtapa(): void {
    afterNextRender(() => this.tituloMfa?.nativeElement.focus(), { injector: this.injector });
  }

  private mensagem(status: number): string {
    if (status === 429) return 'Muitas tentativas. Aguarde antes de tentar novamente.';
    if (status === 401 || status === 400 || status === 409) return 'Não foi possível validar o código. Confira o código atual ou volte ao login.';
    return 'Não foi possível completar a verificação. Tente novamente.';
  }

  constructor(
    private settings: CoreService,
    private authService: AuthService,
    private toastr: ToastrService,
    private route: ActivatedRoute) {}

  form = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
    lembrar: new FormControl(true)
  });

  get f() {
    return this.form.controls;
  }

  submit() {
    if (this.form.invalid || this.carregando) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, password, lembrar } = this.form.value;
    this.carregando = true;

    this.authService.login(email!, password!, lembrar!, this.route.snapshot.queryParamMap.get('continuar') ?? undefined).subscribe({
      next: () => {
        this.f.password.reset();
        this.carregando = false;
        if (this.etapa === 'CONFIGURAR_MFA' || this.etapa === 'RECUPERAR_MFA') this.iniciarConfiguracao();
        else if (this.etapa === 'VALIDAR_MFA') this.focarEtapa();
      },
      error: (erro) => {
        this.carregando = false;
        this.toastr.error(erro?.status === 429 ? 'Muitas tentativas. Tente novamente em um minuto.'
          : erro?.status === 401 || erro?.status === 400 ? 'E-mail ou senha inválidos.'
          : 'Não foi possível autenticar agora. Tente novamente.');
      }
    });
  }
}
