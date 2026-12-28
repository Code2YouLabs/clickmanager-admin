import { NgTemplateOutlet } from '@angular/common';
import { PainelLateralComponent } from '../../v2/painel-lateral';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize, Observable, of, switchMap } from 'rxjs';
import { MaterialModule } from '../../material.module';
import { AuthService } from '../../services/auth.service';
import { ContaAdmin } from '../../models/conta-admin';
import { AdministradoresService } from './administradores.service';
import { PasswordVisibilityComponent } from '../../ui/password-visibility';

export type AdminAcao = { tipo: 'novo' } | { tipo: 'editar' | 'situacao' | 'senha'; conta: ContaAdmin };

@Component({
  standalone: true,
  imports: [MaterialModule, ReactiveFormsModule, PasswordVisibilityComponent, NgTemplateOutlet, PainelLateralComponent],
  templateUrl: './admin-dialog.component.html',
  styleUrl: './administradores.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminDialogComponent {
  readonly acao = inject<AdminAcao & { lateral?: boolean }>(MAT_DIALOG_DATA);
  readonly conta = this.acao.tipo === 'novo' ? null : this.acao.conta;
  private readonly dialog = inject<MatDialogRef<AdminDialogComponent, { emailAlterado: boolean }>>(MatDialogRef);
  private readonly api = inject(AdministradoresService);
  readonly auth = inject(AuthService);
  readonly form = inject(NonNullableFormBuilder).group({
    nome: [this.conta?.nome ?? '', [Validators.required, Validators.maxLength(150)]],
    email: [this.conta?.email ?? '', [Validators.required, Validators.email, Validators.maxLength(254)]],
    senha: '',
    confirmacaoSenha: '',
    senhaOperador: '',
    codigoOperador: '',
    confirmado: false,
    ativo: true,
  });
  enviando = false;
  erro = '';

  get titulo(): string {
    switch (this.acao.tipo) {
      case 'novo': return 'Novo administrador';
      case 'editar': return 'Editar administrador';
      case 'senha': return 'Redefinir senha';
      case 'situacao': return this.conta?.ativo ? 'Desativar administrador' : 'Ativar administrador';
    }
  }

  get emailAlterado(): boolean {
    return this.acao.tipo === 'editar'
      && this.form.controls.email.value.trim().toLowerCase() !== this.conta?.email;
  }

  salvar(): void {
    if (this.enviando) return;
    const { nome, email, senha, confirmacaoSenha, senhaOperador, codigoOperador, confirmado, ativo } = this.form.getRawValue();
    const tipo = this.acao.tipo;
    if ((tipo === 'novo' || tipo === 'editar') && !this.form.valid) {
      this.form.markAllAsTouched();
      this.erro = 'Confira o nome e o e-mail.';
      return;
    }
    if (tipo === 'novo' || tipo === 'senha') {
      const tamanho = Array.from(senha.normalize('NFC')).length;
      if (tamanho < 15 || tamanho > 128 || !senha.trim() || senha !== confirmacaoSenha) {
        this.erro = 'Informe uma senha de 15 a 128 caracteres e confirme o mesmo valor.';
        return;
      }
    }
    const emailAlterado = this.emailAlterado;
    if ((tipo === 'situacao' || tipo === 'senha' || emailAlterado) && !confirmado) {
      this.erro = 'Confirme a operação para continuar.';
      return;
    }
    if ((tipo === 'senha' || emailAlterado) && !senhaOperador) {
      this.erro = 'Informe a senha da sua conta.';
      return;
    }

    if (this.auth.exigeReautenticacao && (!senhaOperador || !codigoOperador)) {
      this.erro = 'Informe sua senha e o código do autenticador.';
      return;
    }
    const id = this.conta?.id;
    const caminho = '/api/admin/usuarios' + (tipo === 'novo' ? '' : '/' + id + (tipo === 'situacao' ? '/ativo' : tipo === 'senha' ? '/senha' : ''));
    const metodo = tipo === 'novo' ? 'POST' : tipo === 'situacao' ? 'PATCH' : 'PUT';
    const autorizado: Observable<string | undefined> = this.auth.exigeReautenticacao
      ? this.auth.reautenticar(senhaOperador, codigoOperador, metodo, caminho).pipe(switchMap(r => of(r.prova)))
      : of(undefined);
    const requisicao: Observable<unknown> = autorizado.pipe(switchMap((prova): Observable<unknown> => {
      switch (this.acao.tipo) {
        case 'novo': return this.api.criar({ nome, email, senha, ativo }, prova);
        case 'editar': return this.api.editar(this.acao.conta.id,
          { nome, email, confirmado, ...(emailAlterado ? { senhaOperador } : {}) }, prova);
        case 'situacao': return this.api.situacao(this.acao.conta.id, !this.acao.conta.ativo, prova);
        case 'senha': return this.api.redefinir(this.acao.conta.id, senhaOperador, senha, prova);
      }
    }));
    this.form.controls.codigoOperador.reset();
    this.form.controls.senhaOperador.reset();
    this.erro = '';
    this.enviando = this.dialog.disableClose = true;
    requisicao.pipe(finalize(() => this.enviando = this.dialog.disableClose = false)).subscribe({
      next: () => this.dialog.close({ emailAlterado }),
      error: erro => this.erro = erro?.userMessage || 'Não foi possível salvar. Tente novamente.',
    });
  }
}
