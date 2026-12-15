import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatStepperModule } from '@angular/material/stepper';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, finalize, map, of, switchMap, tap } from 'rxjs';
import { DesignSystemIconsModule } from '../../shared/design-system-icons.module';
import { carregar } from '../empresas.api';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2Estado, V2Secao } from '../v2-ui';
import { BibliotecaCamposComponent } from './biblioteca-campos.component';
import { categoria, dependencias, identificacaoProduto, identificacaoServico, Objeto, precosProduto,
  precosServico, raiz, tecnica, TipoModelo } from './biblioteca-template';
import { BibliotecaApi, tiposModelo } from './biblioteca.api';

@Component({
  imports: [FormsModule, RouterLink, MatButtonModule, MatStepperModule, DesignSystemIconsModule, V2CabecalhoPagina, V2Estado, V2Secao, BibliotecaCamposComponent],
  templateUrl: './biblioteca-editor.component.html',
  styleUrl: './biblioteca.scss',
})
export class BibliotecaEditorComponent {
  private readonly api = inject(BibliotecaApi);
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  private readonly consulta = new BehaviorSubject<void>(undefined);
  private readonly rotaTipo = this.rota.snapshot.paramMap.get('tipo');
  private readonly rotaId = this.rota.snapshot.paramMap.get('id');
  protected readonly edicao = this.rotaId !== null;
  protected readonly orientacao = toSignal(inject(BreakpointObserver).observe('(max-width: 900px)').pipe(
    map(valor => valor.matches ? 'vertical' as const : 'horizontal' as const),
  ), { initialValue: 'vertical' as const });
  protected readonly tipos = tiposModelo;
  protected readonly categoria = categoria;
  protected readonly identificacaoProduto = identificacaoProduto;
  protected readonly identificacaoServico = identificacaoServico;
  protected readonly tecnica = tecnica;
  protected readonly dependencias = dependencias;
  protected readonly precosProduto = precosProduto;
  protected readonly precosServico = precosServico;
  protected readonly salvando = signal(false);
  protected readonly erro = signal('');
  protected readonly conflito = signal(false);
  protected tipo: TipoModelo = this.rotaTipo === 'SERVICO' ? 'SERVICO' : 'PRODUTO';
  protected codigo = '';
  protected nome = '';
  protected descricao = '';
  protected revisao: number | null = null;
  protected produto: Objeto = { categoria: {}, unidadeVenda: 'UNIDADE', exibirNoSite: false };
  protected servico: Objeto = { categoria: {}, ativo: true };
  protected grafica: Objeto = {};
  protected readonly estado = toSignal(this.consulta.pipe(switchMap(() => {
    if (!this.edicao) return of({ estado: 'novo' } as const);
    const id = Number(this.rotaId);
    if (!Number.isSafeInteger(id) || id <= 0 || this.rotaTipo !== this.tipo) return of({ estado: 'ausente' } as const);
    return carregar(this.api.detalhe(this.tipo, id).pipe(tap(modelo => {
      this.codigo = modelo.item.codigo;
      this.nome = modelo.item.nome;
      this.descricao = modelo.descricao ?? '';
      this.revisao = modelo.revisao;
      if (!modelo.configuracao) return;
      const dados = structuredClone(modelo.configuracao);
      if (this.tipo === 'PRODUTO') {
        this.produto = dados['produto'] as Objeto;
        this.grafica = dados['grafica'] as Objeto;
      } else this.servico = dados['servico'] as Objeto;
    })));
  })), { initialValue: { estado: 'carregando' } as const });

  protected get identificacao() { return this.tipo === 'PRODUTO' ? this.produto : this.servico; }
  protected get precos() { return this.tipo === 'PRODUTO' ? this.grafica : this.servico; }

  protected recarregar() {
    this.erro.set('');
    this.conflito.set(false);
    this.consulta.next();
  }

  protected salvar() {
    if (this.salvando() || this.conflito()) return;
    const categoria = this.identificacao['categoria'] as Objeto | null;
    if (!this.nome.trim() || !this.codigo.trim() || !categoria?.['nome'] || (!categoria['codigo'] && !categoria['slug'])) {
      this.erro.set('Preencha nome, código e os dados da categoria na etapa Identificação.');
      return;
    }
    this.erro.set('');
    this.salvando.set(true);
    const configuracao: Objeto = { versao: 1, [raiz(this.tipo)]: this.identificacao };
    if (this.tipo === 'PRODUTO') configuracao['grafica'] = this.grafica;
    this.api.salvar(this.tipo, this.edicao ? Number(this.rotaId) : null, {
      codigo: this.codigo, nome: this.nome.trim(), descricao: this.descricao.trim() || null, revisao: this.revisao, configuracao,
    }).pipe(takeUntilDestroyed(this.destroy), finalize(() => this.salvando.set(false))).subscribe({
      next: () => { void this.router.navigate(['/v2/biblioteca'], { queryParamsHandling: 'preserve' }); },
      error: erro => {
        this.conflito.set(this.edicao && erro.status === 409);
        this.erro.set(erro.error?.message ?? erro.userMessage ?? 'Não foi possível salvar o modelo.');
      },
    });
  }
}
