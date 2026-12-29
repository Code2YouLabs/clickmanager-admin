import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, switchMap } from 'rxjs';
import { carregar } from '../empresas.api';
import { PainelLateralComponent } from '../painel-lateral';
import { mensagemErro, V2Estado, V2Secao } from '../v2-ui';
import { AuditoriaApi, CamposAuditoria, DetalheAuditoria } from './auditoria.api';
import { acoes, ator, auditoriaData, categorias, formatarValor, recurso, resultados, rotulo } from './auditoria-rotulos';

const campos = {
  tipo: 'Tipo de modelo', codigo: 'Código do modelo',
  operacao: 'Operação específica', motivo: 'Motivo', estado: 'Estado do caso', caso: 'Caso de regularização',
  modulo: 'Módulo', ativo: 'Ativo', interna: 'Resposta interna', status: 'Situação',
  precoCentavos: 'Preço registrado', beneficioId: 'Identificador do benefício', compraId: 'Referência da compra',
  notificacoesCriadas: 'Notificações criadas', destinatariosCriados: 'Destinatários registrados',
} as const;
const camposModulo = {
  direitoConcedido: 'Direito concedido', habilitado: 'Habilitado', origem: 'Origem',
  gestaoAdministrativa: 'Gestão administrativa', retencao: 'Retenção', limparEm: 'Limpeza prevista',
};

function comparacao(detalhe: DetalheAuditoria) {
  const dados = detalhe.metadados;
  let antes: CamposAuditoria = {};
  let depois: CamposAuditoria = {};
  let rotulos: Record<string, string> = {};
  if (detalhe.evento.recurso === 'BIBLIOTECA') {
    antes = { ativo: dados['ativoAntes'] as boolean, publicado: dados['publicadoAntes'] as boolean,
      revisao: dados['revisaoAnterior'] as number };
    depois = { ativo: dados['ativo'] as boolean, publicado: dados['publicado'] as boolean,
      revisao: dados['revisao'] as number };
    rotulos = { ativo: 'Ativo', publicado: 'Publicado', revisao: 'Revisão do modelo' };
  } else if (detalhe.evento.acao === 'MODULO_EMPRESA_ALTERADO') {
    antes = (dados['antes'] as CamposAuditoria) ?? {};
    depois = (dados['depois'] as CamposAuditoria) ?? {};
    rotulos = camposModulo;
  } else if (detalhe.evento.acao === 'USUARIO_EMPRESA_SEGURANCA') {
    antes = { habilitado: dados['habilitadoAntes'] as boolean | null,
      trocaSenhaObrigatoria: dados['trocaSenhaObrigatoriaAntes'] as boolean | null };
    depois = { habilitado: dados['habilitadoDepois'] as boolean | null,
      trocaSenhaObrigatoria: dados['trocaSenhaObrigatoriaDepois'] as boolean | null };
    rotulos = { habilitado: 'Habilitação da conta', trocaSenhaObrigatoria: 'Troca de senha obrigatória' };
  } else if (['CHAMADO_STATUS_ALTERADO', 'LEAD_STATUS_ALTERADO'].includes(detalhe.evento.acao)) {
    antes = { status: dados['statusAnterior'] as string | null };
    depois = { status: dados['status'] as string | null };
    rotulos = { status: detalhe.evento.acao === 'LEAD_STATUS_ALTERADO' ? 'Situação do lead' : 'Situação do chamado' };
  }
  return Object.entries(rotulos).filter(([chave]) => antes[chave] !== undefined || depois[chave] !== undefined)
    .map(([chave, label]) => ({ label, antes: formatarValor(chave, antes[chave]), depois:
      depois[chave] === null && antes[chave] !== null && antes[chave] !== undefined
        ? 'Valor removido (nulo registrado)' : formatarValor(chave, depois[chave]) }));
}

@Component({
  imports: [MatButtonModule, RouterLink, PainelLateralComponent, V2Estado, V2Secao],
  styles: `
    dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr)); gap: 12px; margin: 0; }
    dt { color: var(--admin-text-secondary); }
    dd { margin: 4px 0 0; overflow-wrap: anywhere; }
    .largo { grid-column: 1 / -1; }
    article + article { border-top: 1px solid var(--admin-border); margin-top: 12px; padding-top: 12px; }
    article h3 { margin: 0 0 6px; font-size: .875rem; }
  `,
  template: `
    <app-v2-painel-lateral titulo="Detalhe da auditoria" [contexto]="'Evento #' + data.id">
      @let estado = detalhe();
      @switch (estado.estado) {
        @case ('carregando') { <app-v2-estado titulo="Carregando evento…" /> }
        @case ('erro') {
          <app-v2-estado titulo="Evento indisponível" [descricao]="mensagemErro(estado.status)" [erro]="true"
            [repetir]="estado.status !== 401 && estado.status !== 403 && estado.status !== 404" (tentativa)="reconsulta.next()" />
        }
        @case ('pronto') {
          @let evento = estado.dados.evento;
          <app-v2-secao [titulo]="rotulo(acoes, evento.acao, 'Operação legada')">
            <dl>
              <div><dt>Data e hora</dt><dd>{{ dataHora(evento.ocorridoEm) }}</dd></div>
              <div><dt>Categoria</dt><dd>{{ rotulo(categorias, evento.categoria, 'Sem classificação') }}</dd></div>
              <div><dt>Ator registrado</dt><dd>{{ ator(evento) }}{{ evento.administradorId ? ' · #' + evento.administradorId : '' }}</dd></div>
              <div><dt>Empresa</dt><dd>
                @if (estado.dados.empresaDisponivel && evento.empresaId) {
                  <a [routerLink]="['/v2/empresas', evento.empresaId, 'visao-geral']" queryParamsHandling="preserve"
                    (click)="ref.close(false)">Abrir empresa #{{ evento.empresaId }}</a>
                } @else { {{ evento.empresaId === null ? 'Não aplicável · Plataforma' : '#' + evento.empresaId }} }
              </dd></div>
              <div><dt>Recurso</dt><dd>{{ recurso(evento) }}</dd></div>
              <div><dt>Resultado</dt><dd>{{ rotulo(resultados, evento.resultado) }}</dd></div>
              <div class="largo"><dt>Código da operação</dt><dd>{{ evento.acao }}</dd></div>
              <div class="largo"><dt>Correlação</dt><dd>{{ evento.correlacaoId ?? 'Não registrada' }}</dd>
                @if (evento.correlacaoId) { <button mat-button type="button" (click)="copiar(evento.correlacaoId)">Copiar correlação</button> }
                @if (copia()) { <p role="status">{{ copia() }}</p> }
              </div>
            </dl>
          </app-v2-secao>
          @if (atributos().length) {
            <app-v2-secao titulo="Dados registrados"><dl>
              @for (campo of atributos(); track campo.label) { <div><dt>{{ campo.label }}</dt><dd>{{ campo.valor }}</dd></div> }
            </dl></app-v2-secao>
          }
          <app-v2-secao titulo="Estados registrados">
            @for (campo of alteracoes(); track campo.label) {
              <article><h3>{{ campo.label }}</h3><dl>
                <div><dt>Antes</dt><dd>{{ campo.antes }}</dd></div>
                <div><dt>Depois</dt><dd>{{ campo.depois }}</dd></div>
              </dl></article>
            } @empty { <p>Comparação não registrada para este evento.</p> }
          </app-v2-secao>
        }
      }
      <button mat-button painel-rodape type="button" (click)="ref.close()">Fechar</button>
    </app-v2-painel-lateral>
  `,
})
export class AuditoriaDetalheComponent {
  protected readonly data: { empresa: number | null; id: number } = inject(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<AuditoriaDetalheComponent>);
  private readonly api = inject(AuditoriaApi);
  protected readonly reconsulta = new BehaviorSubject<void>(undefined);
  protected readonly detalhe = toSignal(this.reconsulta.pipe(
    switchMap(() => carregar(this.api.detalhe(this.data.empresa, this.data.id))),
  ), { initialValue: { estado: 'carregando' } as const });
  protected readonly acoes = acoes;
  protected readonly categorias = categorias;
  protected readonly resultados = resultados;
  protected readonly rotulo = rotulo;
  protected readonly ator = ator;
  protected readonly recurso = recurso;
  protected readonly dataHora = auditoriaData;
  protected readonly mensagemErro = mensagemErro;
  protected readonly copia = signal('');
  protected readonly alteracoes = computed(() => {
    const resultado = this.detalhe();
    return resultado.estado === 'pronto' ? comparacao(resultado.dados) : [];
  });
  protected readonly atributos = computed(() => {
    const resultado = this.detalhe();
    if (resultado.estado !== 'pronto') return [];
    return Object.entries(campos).flatMap(([chave, label]) => {
      const v = resultado.dados.metadados[chave];
      if (chave === 'status' && resultado.dados.evento.acao === 'CHAMADO_STATUS_ALTERADO') return [];
      return v === undefined || (v !== null && typeof v === 'object') ? [] : [{ label, valor: formatarValor(chave, v) }];
    });
  });

  protected async copiar(valor: string) {
    try {
      await navigator.clipboard.writeText(valor);
      this.copia.set('Correlação copiada.');
    } catch {
      this.copia.set('Selecione a correlação para copiá-la.');
    }
  }
}
