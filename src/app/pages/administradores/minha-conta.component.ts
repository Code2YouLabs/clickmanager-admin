import { V2CabecalhoPagina } from '../../v2/v2-cabecalho-pagina';
import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize, Observable, of, switchMap } from 'rxjs';
import { MaterialModule } from '../../material.module';
import { AuthService } from '../../services/auth.service';
import { PasswordVisibilityComponent } from '../../ui/password-visibility';

@Component({
  standalone: true,
  imports: [AsyncPipe, DatePipe, MaterialModule, FormsModule, ReactiveFormsModule, PasswordVisibilityComponent, V2CabecalhoPagina],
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
    codigoOperador: '',
  });
  enviando = false;
  senhaMfa = '';
  codigoMfa = '';
  erroMfa = '';
  acaoMfa: 'regenerar' | 'rotacionar' | null = null;
  codigosMfa: string[] = [];
  mfaEnviando = false;

  selecionarMfa(acao: 'regenerar' | 'rotacionar' | null): void {
    this.acaoMfa = acao;
    this.senhaMfa = '';
    this.codigoMfa = '';
    this.erroMfa = '';
    this.codigosMfa = [];
  }

  alterarMfa(): void {
    const acao = this.acaoMfa;
    if (!acao || !this.senhaMfa || !this.codigoMfa || this.mfaEnviando) return;
    const senha = this.senhaMfa;
    const codigo = this.codigoMfa;
    this.senhaMfa = '';
    this.codigoMfa = '';
    this.erroMfa = '';
    this.mfaEnviando = true;
    this.auth.reautenticar(senha, codigo, 'POST', '/api/admin/auth/mfa/' + acao).pipe(
      switchMap(({ prova }) => acao === 'regenerar' ? this.auth.regenerarMfa(prova) : this.auth.rotacionarMfa(prova)),
      finalize(() => this.mfaEnviando = false),
    ).subscribe({
      next: resposta => {
        this.acaoMfa = null;
        if ('codigosRecuperacao' in resposta) this.codigosMfa = resposta.codigosRecuperacao;
      },
      error: () => this.erroMfa = 'Não foi possível confirmar a operação. Confira os dados e tente novamente.',
    });
  }
  erro = '';

  salvar(): void {
    if (this.enviando) return;
    const { senhaAtual, novaSenha, confirmacao, codigoOperador } = this.form.getRawValue();
    const tamanho = Array.from(novaSenha.normalize('NFC')).length;
    if (this.form.invalid || tamanho < 15 || tamanho > 128 || !novaSenha.trim() || novaSenha !== confirmacao) {
      this.erro = 'Informe a senha atual e confirme uma nova senha de 15 a 128 caracteres.';
      return;
    }
    if (!this.obrigatoria && this.auth.exigeReautenticacao && !codigoOperador) {
      this.erro = 'Informe o código atual do autenticador.';
      return;
    }
    this.erro = '';
    this.enviando = true;
    const autorizacao: Observable<string | undefined> = !this.obrigatoria && this.auth.exigeReautenticacao
      ? this.auth.reautenticar(senhaAtual, codigoOperador, 'PUT', '/api/admin/auth/senha').pipe(switchMap(r => of(r.prova)))
      : of(undefined);
    this.form.controls.codigoOperador.reset();
    autorizacao.pipe(switchMap(prova => this.auth.trocarSenha(senhaAtual, novaSenha, this.rota.queryParamMap.get('continuar'), prova)),
      finalize(() => this.enviando = false)).subscribe({
      error: erro => this.erro = erro?.userMessage || 'Não foi possível alterar a senha.',
    });
  }
}
