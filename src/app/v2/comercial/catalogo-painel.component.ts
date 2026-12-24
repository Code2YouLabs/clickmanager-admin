import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize, Observable, of } from 'rxjs';
import { AdminCobrancaBeneficiosService } from '../../pages/cobranca-beneficios/services/admin-cobranca-beneficios.service';
import { AdminBeneficioCobrancaResponse, TipoBeneficioCobranca } from '../../pages/cobranca-beneficios/models/admin-cobranca-beneficio.model';
import { AdminPlanoPeriodicidade, AdminSalvarPlanoRequest, AdminPlanoResponse } from '../../pages/planos/models/admin-plano.model';
import { ApiService } from '../../services/api.service';
import { ToastrService } from '../../services/toastr.service';
import { carregar } from '../empresas.api';
import { PainelLateralComponent } from '../painel-lateral';
import { ComercialApi, PlanoComercial } from './comercial.api';
import { mensagemComercial, periodos, tiposBeneficio } from './comercial-formatos';

export type DadosCatalogo = { tipo: 'plano'; atual: PlanoComercial | null } |
  { tipo: 'beneficio'; atual: AdminBeneficioCobrancaResponse | null };

@Component({
  imports: [FormsModule, MatButtonModule, PainelLateralComponent],
  templateUrl: './catalogo-painel.component.html',
  styles: `
    fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
    .campos { grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); }
    .linha-inteira { grid-column: 1 / -1; }
    details > div { margin-top: 12px; }
    summary { cursor: pointer; }
    [role='alert'] { color: var(--admin-danger); }
  `,
})
export class CatalogoPainelComponent {
  protected readonly data: DadosCatalogo = inject(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<CatalogoPainelComponent, boolean>);
  private readonly comercial = inject(ComercialApi);
  private readonly beneficios = inject(AdminCobrancaBeneficiosService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastrService);
  private readonly destroy = inject(DestroyRef);
  protected readonly titulo = (this.data.atual ? 'Editar ' : 'Cadastrar ') +
    (this.data.tipo === 'plano' ? 'plano' : 'cupom');
  protected readonly periodos = Object.entries(periodos);
  protected readonly tipos = Object.entries(tiposBeneficio);
  protected readonly ocupado = signal(false);
  protected readonly falha = signal<string | null>(null);
  private readonly p = this.data.tipo === 'plano' ? this.data.atual : null;
  private readonly b = this.data.tipo === 'beneficio' ? this.data.atual : null;
  protected readonly comum = { codigo: this.data.atual?.codigo ?? '', nome: this.data.atual?.nome ?? '',
    descricao: this.data.atual?.descricao ?? '', ativo: this.data.atual?.ativo ?? true };
  protected readonly plano = {
    periodicidade: (this.p?.periodicidade ?? 'MENSAL') as AdminPlanoPeriodicidade,
    preco: (this.p?.precoCentavos ?? 0) / 100, tolerancia: this.p?.tolerancia ?? 5,
    moeda: this.p?.moeda ?? 'BRL', ordemExibicao: this.p?.ordemExibicao ?? null,
    limitesJson: this.p?.limitesJson ?? '', beneficiosJson: this.p?.beneficiosJson ?? '',
    vantagem: this.p?.vantagem ?? '', destaque: this.p?.destaque ?? '', mercadoPagoPlanId: this.p?.mercadoPagoPlanId ?? '',
  };
  protected readonly beneficio = {
    tipo: (this.b?.tipo ?? 'DESCONTO_PERCENTUAL') as TipoBeneficioCobranca,
    planoId: this.b?.planoId ?? null, percentual: this.b?.percentualDesconto ?? null,
    fixo: this.b?.valorDescontoCentavos == null ? null : this.b.valorDescontoCentavos / 100,
    inicio: this.b?.validadeInicio ?? '', fim: this.b?.validadeFim ?? '',
  };
  protected readonly selecaoPlanos = toSignal(carregar(this.data.tipo === 'beneficio'
    ? this.api.get<AdminPlanoResponse[]>('api/admin/planos') : of([])), { initialValue: { estado: 'carregando' } as const });

  protected salvar() {
    if (this.ocupado() || (this.data.tipo === 'beneficio' && this.selecaoPlanos().estado !== 'pronto')) return;
    if (!this.comum.nome.trim() || !this.comum.codigo.trim()) { this.falha.set('Preencha o código e o nome.'); return; }
    this.falha.set(null);
    if (this.data.tipo === 'plano') {
      if (!Number.isInteger(this.plano.tolerancia)) { this.falha.set('Informe a tolerância em dias inteiros.'); return; }
      for (const json of [this.plano.limitesJson, this.plano.beneficiosJson]) {
        if (json.trim()) {
          try { JSON.parse(json); } catch { this.falha.set('Revise o JSON dos campos de apresentação.'); return; }
        }
      }
      const dados: AdminSalvarPlanoRequest = { ...this.comum, descricao: this.comum.descricao.trim() || null,
        periodicidade: this.plano.periodicidade, precoCentavos: Math.round(this.plano.preco * 100),
        moeda: this.plano.moeda.trim().toUpperCase(), ordemExibicao: this.plano.ordemExibicao,
        limitesJson: this.plano.limitesJson.trim() || null, beneficiosJson: this.plano.beneficiosJson.trim() || null,
        vantagem: this.plano.vantagem.trim() || null, destaque: this.plano.destaque.trim() || null,
        mercadoPagoPlanId: this.plano.mercadoPagoPlanId.trim() || null };
      this.enviar(this.comercial.salvarPlano(this.p?.id ?? null, dados, this.plano.tolerancia));
      return;
    }
    const b = this.beneficio;
    if (b.inicio && b.fim && b.inicio > b.fim) { this.falha.set('A data final deve ser igual ou posterior à inicial.'); return; }
    if (b.tipo === 'DESCONTO_PERCENTUAL' && !Number.isInteger(b.percentual)) { this.falha.set('Informe um percentual inteiro.'); return; }
    const dados = { ...this.comum, descricao: this.comum.descricao.trim() || null, planoId: b.planoId, tipo: b.tipo,
      percentualDesconto: b.tipo === 'DESCONTO_PERCENTUAL' ? b.percentual : null,
      valorDescontoCentavos: b.tipo === 'DESCONTO_VALOR_FIXO' && b.fixo !== null ? Math.round(b.fixo * 100) : null,
      validadeInicio: b.inicio || null, validadeFim: b.fim || null };
    this.enviar(this.b ? this.beneficios.atualizar$(this.b.id, dados) : this.beneficios.criar$(dados));
  }

  private enviar(operacao: Observable<unknown>) {
    this.ocupado.set(true);
    this.ref.disableClose = true;
    operacao.pipe(takeUntilDestroyed(this.destroy), finalize(() => {
      this.ocupado.set(false);
      this.ref.disableClose = false;
    })).subscribe({
      next: resposta => {
        if (resposta === null) { this.falha.set('O servidor não confirmou a gravação.'); return; }
        this.toast.success('Catálogo atualizado.');
        this.ref.close(true);
      },
      error: erro => this.falha.set(mensagemComercial(erro.status)),
    });
  }
}
