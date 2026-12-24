import { DatePipe, formatDate } from '@angular/common';
import { Component, computed, inject, LOCALE_ID } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { of, switchMap } from 'rxjs';
import { GestaoApi } from './gestao/gestao.api';
import { ComercialApi } from './comercial/comercial.api';
import { dataCivil, estadosAcesso, estadosFinanceiros, fasesCompra, origens } from './comercial/comercial-formatos';
import { carregar } from './empresas.api';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmpresaContexto } from './empresa-contexto';
import { assinaturas, ativacao, cadastro, onboarding, recencia, rotulo, tipos } from './empresa.model';
import { cnpjFormatado, precoDeTabela, telefoneFormatado } from './formato-empresa';
import { deslocarDia } from './periodo-civil';
import { IndicadorV2, V2Indicadores, V2Progresso } from './v2-indicadores';
import { V2Badge, V2Estado, V2Secao } from './v2-ui';

@Component({
  selector: 'app-v2-empresa-perfil',
  imports: [V2Secao, V2Badge, V2Estado, V2Indicadores, V2Progresso, DatePipe, RouterLink],
  templateUrl: './empresa-perfil.component.html',
  styleUrl: './empresa-secoes.scss',
})
export class EmpresaPerfilComponent {
  private readonly locale = inject(LOCALE_ID);
  protected readonly contexto = inject(EmpresaContexto);
  protected readonly cadastral = inject(ActivatedRoute).snapshot.data['cadastral'] === true;
  private readonly comercial = inject(ComercialApi);
  private readonly gestao = inject(GestaoApi);
  protected readonly resumoGestao = toSignal(toObservable(this.contexto.id).pipe(
    switchMap(id => !this.cadastral && id ? carregar(this.gestao.resumo(id)) : of(null)),
  ), { initialValue: null });
  protected readonly resumoComercial = toSignal(toObservable(this.contexto.id).pipe(
    switchMap(id => !this.cadastral && id ? carregar(this.comercial.visaoEmpresa(id)) : of(null)),
  ), { initialValue: null });
  protected readonly dataCivil = dataCivil;
  protected ultimoDiaTrial(fimExclusivo: string): string { return dataCivil(deslocarDia(fimExclusivo, -1)); }
  protected readonly estadosAcesso = estadosAcesso;
  protected readonly estadosFinanceiros = estadosFinanceiros;
  protected readonly origens = origens;
  protected readonly fasesCompra = fasesCompra;
  protected readonly rotulo = rotulo;
  protected readonly tipos = tipos;
  protected readonly cadastro = cadastro;
  protected readonly assinaturas = assinaturas;
  protected readonly onboarding = onboarding;
  protected readonly ativacao = ativacao;
  protected readonly telefone = telefoneFormatado;
  protected readonly cnpj = cnpjFormatado;
  protected readonly preco = precoDeTabela;
  protected readonly periodos = {
    MENSAL: 'Mensal', TRIMESTRAL: 'Trimestral', SEMESTRAL: 'Semestral', ANUAL: 'Anual',
  };
  protected readonly indicadores = computed<IndicadorV2[]>(() => {
    const dimensoes = this.contexto.empresa()?.dimensoes;
    const assinatura = dimensoes?.assinatura;
    const configuracao = dimensoes?.configuracao;
    const ultimoEvento = dimensoes?.recencia?.ultimoEventoEm;
    return [
      { label: 'Assinatura legada', valor: assinatura?.plano || (assinatura ? 'Plano não informado' : dimensoes ? 'Sem assinatura' : 'Não determinada'),
        detalhe: assinatura ? rotulo(assinaturas, assinatura.status) : undefined },
      { label: 'Usuários habilitados', valor: dimensoes?.usuariosHabilitados ?? 'Não informado' },
      { label: 'Configuração efetiva', valor: configuracao ? `${configuracao.percentual}%` :
          dimensoes?.tipoEmpresa === 'DEPOSITO' ? 'Não aplicável' : 'Não determinada',
        detalhe: configuracao ? `${configuracao.criteriosConcluidos} de ${configuracao.criteriosAplicaveis} critérios` : undefined },
      { label: 'Último evento registrado', valor: ultimoEvento ? formatDate(ultimoEvento, 'dd/MM/yyyy HH:mm', this.locale) : 'Sem data registrada',
        detalhe: rotulo(recencia, dimensoes?.recencia?.faixa, 'Não determinada') },
    ];
  });
}
