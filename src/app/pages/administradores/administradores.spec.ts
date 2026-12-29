import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { AdministradoresService } from './administradores.service';
import { AdminDialogComponent } from './admin-dialog.component';
import { AdministradoresComponent } from './administradores.component';

describe('Gerenciamento de administradores', () => {
  const conta = {
    id: 9, nome: 'Pessoa de teste', email: 'teste@example.test', ativo: true, trocaObrigatoria: false,
    criadaEm: '', atualizadaEm: '', ultimoLoginEm: null, senhaAlteradaEm: '',
  };

  it('consulta página, busca e situação no servidor', () => {
    const api = jasmine.createSpyObj('AdministradoresService', ['listar']);
    api.listar.and.returnValue(of({ itens: [conta], total: 1, pagina: 0, tamanho: 20 }));
    TestBed.configureTestingModule({
      imports: [AdministradoresComponent],
      providers: [{ provide: AdministradoresService, useValue: api },
        { provide: AuthService, useValue: { getJwtId: () => conta.id } }],
    });
    const fixture = TestBed.createComponent(AdministradoresComponent);
    const componente = fixture.componentInstance;
    expect(api.listar).toHaveBeenCalledWith('', '', 0, 20);
    expect(componente.isMinhaConta(conta)).toBeTrue();
    componente.busca = ' teste ';
    componente.ativo = 'true';
    componente.pesquisar();
    componente.paginar({ pageIndex: 1, pageSize: 10, length: 12 });
    expect(api.listar).toHaveBeenCalledWith('teste', 'true', 1, 10);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(conta.nome);
  });

  for (const tipo of ['novo', 'editar', 'situacao', 'senha'] as const) {
    it('exige os campos adequados para ' + tipo, () => {
      const api = jasmine.createSpyObj('AdministradoresService', ['criar', 'editar', 'situacao', 'redefinir']);
      for (const nome of ['criar', 'editar', 'situacao', 'redefinir']) api[nome].and.returnValue(of(null));
      TestBed.configureTestingModule({
        providers: [
          { provide: MAT_DIALOG_DATA, useValue: tipo === 'novo' ? { tipo } : { tipo, conta } },
          { provide: AdministradoresService, useValue: api },
          { provide: AuthService, useValue: { exigeReautenticacao: false } },
          { provide: MatDialogRef, useValue: jasmine.createSpyObj('MatDialogRef', ['close']) },
        ]
      });
      const dialog = TestBed.runInInjectionContext(() => new AdminDialogComponent());
      if (tipo === 'editar') dialog.form.controls.email.setValue('novo@example.test');
      dialog.salvar();
      expect(dialog.erro).not.toBe('');
      dialog.form.patchValue({
        nome: conta.nome, email: 'novo@example.test', senha: 'frase sintetica 99',
        confirmacaoSenha: 'frase sintetica 99', senhaOperador: 'fixture atual', confirmado: true,
      });
      dialog.salvar();
      switch (tipo) {
        case 'novo': expect(api.criar).toHaveBeenCalledOnceWith({
          nome: conta.nome, email: 'novo@example.test', senha: 'frase sintetica 99', ativo: true,
        }, undefined); break;
        case 'editar': expect(api.editar).toHaveBeenCalledOnceWith(conta.id, {
          nome: conta.nome, email: 'novo@example.test', confirmado: true, senhaOperador: 'fixture atual',
        }, undefined); break;
        case 'situacao': expect(api.situacao).toHaveBeenCalledOnceWith(conta.id, false, undefined); break;
        case 'senha': expect(api.redefinir).toHaveBeenCalledOnceWith(conta.id, 'fixture atual', 'frase sintetica 99', undefined); break;
      }
    });
  }
});
