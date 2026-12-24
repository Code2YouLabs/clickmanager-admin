import { Component, ChangeDetectionStrategy } from '@angular/core';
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
export class AppBoxedLoginComponent {
  options = this.settings.getOptions();
  carregando = false;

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
