import { V2CabecalhoPagina } from '../../v2/v2-cabecalho-pagina';
import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { MaterialModule } from '../../material.module';
import { AuthService } from '../../services/auth.service';
import { PasswordVisibilityComponent } from '../../ui/password-visibility';

@Component({
  standalone: true,
  imports: [AsyncPipe, DatePipe, MaterialModule, ReactiveFormsModule, PasswordVisibilityComponent, V2CabecalhoPagina],
  templateUrl: './minha-conta.component.html',
  styleUrl: './administradores.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class MinhaContaComponent {
  readonly auth = inject(AuthService);
  private readonly rota = inject(ActivatedRoute).snapshot;
  private readonly dadosRota = this.rota.data;
  readonly obrigatoria = this.dadosRota['trocaObrigatoria'] === true;
  readonly v2 = this.dadosRota['v2'] === true;
  readonly form = inject(NonNullableFormBuilder).group({
    senhaAtual: ['', Validators.required],
    novaSenha: ['', Validators.required],
    confirmacao: ['', Validators.required],
  });
  enviando = false;
  erro = '';

  salvar(): void {
    if (this.enviando) return;
    const { senhaAtual, novaSenha, confirmacao } = this.form.getRawValue();
    const tamanho = Array.from(novaSenha.normalize('NFC')).length;
    if (this.form.invalid || tamanho < 15 || tamanho > 128 || !novaSenha.trim() || novaSenha !== confirmacao) {
      this.erro = 'Informe a senha atual e confirme uma nova senha de 15 a 128 caracteres.';
      return;
    }
    this.erro = '';
    this.enviando = true;
    this.auth.trocarSenha(senhaAtual, novaSenha, this.rota.queryParamMap.get('continuar')).pipe(finalize(() => this.enviando = false)).subscribe({
      error: erro => this.erro = erro?.userMessage || 'Não foi possível alterar a senha.',
    });
  }
}
