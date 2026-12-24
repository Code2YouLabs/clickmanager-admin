import { Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { DesignSystemIconsModule } from '../../shared/design-system-icons.module';
import { BehaviorSubject, switchMap } from 'rxjs';
import { ToastrService } from '../../services/toastr.service';
import { carregar } from '../empresas.api';
import { PainelLateral } from '../painel-lateral';
import { V2Estado } from '../v2-ui';
import { V2AcaoCabecalho } from '../v2-acao-cabecalho';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { IndicadorV2, V2Indicadores } from '../v2-indicadores';
import { ComercialApi, Politica } from './comercial.api';
import { mensagemComercial } from './comercial-formatos';
import { PoliticaTrialPainelComponent } from './politica-trial-painel.component';

@Component({
  selector: 'app-v2-politica-trial',
  imports: [DesignSystemIconsModule, V2Estado, V2CabecalhoPagina, V2AcaoCabecalho, V2Indicadores],
  template: `
    @let consulta = politica();
    <app-v2-cabecalho-pagina titulo="Experimentação" contexto="Comercial">
      <app-v2-acao-cabecalho cabecalho-acao texto="Editar política" [desabilitada]="consulta.estado !== 'pronto'"
        (acionar)="editar()">
        <i-tabler name="pencil" aria-hidden="true" />
      </app-v2-acao-cabecalho>
      <div cabecalho-resumo role="region" aria-label="Política vigente">
        @switch (consulta.estado) {
          @case ('carregando') { <app-v2-estado titulo="Carregando política…" /> }
          @case ('erro') { <app-v2-estado titulo="Política indisponível" [descricao]="erro(consulta.status)" [erro]="true"
            [repetir]="consulta.status !== 401 && consulta.status !== 403" (tentativa)="revisao.next()" /> }
          @case ('pronto') {
            <app-v2-indicadores [itens]="indicadores()" grupoCompactavel="v2-politica-vigente" />
          }
        }
      </div>
    </app-v2-cabecalho-pagina>
  `,
})
export class PoliticaTrialComponent {
  private readonly api = inject(ComercialApi);
  private readonly painel = inject(PainelLateral);
  private readonly toast = inject(ToastrService);
  private readonly destroy = inject(DestroyRef);
  protected readonly revisao = new BehaviorSubject<void>(undefined);
  protected readonly erro = mensagemComercial;
  protected readonly politica = toSignal(this.revisao.pipe(
    switchMap(() => carregar(this.api.politica())),
  ), { initialValue: { estado: 'carregando' } as const });

  protected readonly indicadores = computed<IndicadorV2[]>(() => {
    const consulta = this.politica();
    if (consulta.estado !== 'pronto') return [];
    const { habilitada, id, dias, tolerancia } = consulta.dados;
    return [
      { label: 'Política vigente', valor: habilitada ? 'Habilitada' : 'Desabilitada', detalhe: 'Revisão ' + id },
      { label: 'Dias gratuitos', valor: dias },
      { label: 'Dias de tolerância', valor: tolerancia },
      { label: 'Antecedência do aviso', valor: '5 dias' },
    ];
  });

  protected editar() {
    const consulta = this.politica();
    if (consulta.estado !== 'pronto') return;
    const politica = consulta.dados;
    this.painel.abrir<PoliticaTrialPainelComponent, Politica, boolean>(PoliticaTrialPainelComponent, { data: politica })
      .afterClosed().pipe(takeUntilDestroyed(this.destroy)).subscribe(publicada => {
        if (publicada) {
          this.toast.success('Política publicada.');
          this.revisao.next();
        }
      });
  }
}
