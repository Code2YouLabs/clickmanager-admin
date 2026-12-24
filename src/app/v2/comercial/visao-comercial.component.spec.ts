import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { hojeEmSaoPaulo, periodoPredefinido, rotuloIntervalo } from '../periodo-civil';
import { PainelComercial } from './comercial.api';
import { GrupoComercial, gruposComerciais } from './grupos-comerciais';
import { parametrosPeriodoComercial } from './periodo-comercial';
import { VisaoComercialComponent } from './visao-comercial.component';

describe('Visão comercial V2', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  const hoje = hojeEmSaoPaulo();
  const painel = (carteira: Partial<PainelComercial['carteira']> = {}): PainelComercial => ({
    referencia: hoje, ...parametrosPeriodoComercial(periodoPredefinido('ultimos30', hoje)), horizonteDias: 30,
    carteira: { ...Object.fromEntries(Object.keys(gruposComerciais).map(grupo => [grupo, 0])), ...carteira } as Record<GrupoComercial, number>,
    movimentos: { trialsIniciados: 2, primeirasComprasPagas: 0, contratacoesGratuitas: 0, concessoes: 0,
      renovacoes: 0, reativacoesPagas: 0, ocorrenciasFinanceiras: 0, estornosIntegrais: 0 },
    coortes: [{ mes: '2024-01-01', trials: 2, pagas: 0, gratuitas: 0, emObservacao: 2, emExperimentacao: 2,
      encerradasSemCompra: 0, pagasAposTrial: 0, trialsMaduros: 0, pagasMaduras: 0, conversaoMadura: null,
      medianaDiasAteCompra: null }],
    financeiro: [{ moeda: 'BRL', contratado: 0, confirmado: 0, recebidoBruto: null, descontos: null, isencoes: null }],
  });
  const chamada = (url: string) => url.endsWith('/comercial/indicadores');
  const pagina = () => harness.routeNativeElement!;
  const conteudo = () => pagina().textContent ?? '';
  const requisicao = () => http.expectOne(req => chamada(req.url));

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'v2/comercial', component: VisaoComercialComponent }]),
        provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/v2/comercial');
  });

  afterEach(() => http.verify());

  async function definir(elemento: HTMLInputElement | HTMLSelectElement, valor: string, evento: string) {
    elemento.value = valor;
    elemento.dispatchEvent(new Event(evento));
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  it('carrega uma vez o período no cabeçalho e expande detalhes sem nova requisição', async () => {
    expect(conteudo()).toContain('Carregando indicadores comerciais');
    const chamadaInicial = requisicao();
    const intervalo = periodoPredefinido('ultimos30', hoje);
    expect(chamadaInicial.request.params.get('desde')).toBe(intervalo.inicio);
    expect(chamadaInicial.request.params.get('ateExclusivo')).toBe(parametrosPeriodoComercial(intervalo).ateExclusivo);
    chamadaInicial.flush(painel({
      ACESSO_REGULAR: 4, PRIMEIRA_COMPRA_PAGA: 2, ACESSO_TOLERADO: 2, TRIAL_TOLERANCIA: 1,
      CONTRATO_TOLERANCIA: 1, CONCILIACAO: 3, LEGADO_NAO_CONCILIADO: 2, BLOQUEADO: 1,
    }));
    harness.detectChanges();
    const periodo = pagina().querySelector('app-v2-cabecalho-pagina app-v2-periodo output[aria-label="Período aplicado"]');
    expect(periodo?.textContent).toContain(rotuloIntervalo(intervalo));
    expect(conteudo()).toContain('Carteira de clientes');
    const outros = pagina().querySelector('app-v2-indicadores.compacto')!;
    expect(outros.querySelector('[href$="grupoComercial=ACESSO_REGULAR"]')?.textContent).toContain('4');
    expect(outros.querySelector('[href$="grupoComercial=PRIMEIRA_COMPRA_PAGA"]')?.textContent).toContain('2');
    expect(conteudo()).not.toContain('Detalhes da carteira atual');
    expect(pagina().querySelectorAll('app-v2-indicadores.destaque a').length).toBe(4);
    expect(pagina().querySelector('[href$="grupoComercial=TRIAL_ENCERRADO_SEM_CONVERSAO"]')?.getAttribute('aria-label')).toContain('Não convertidos');
    const acompanhamento = pagina().querySelector('[aria-label="Empresas que precisam de acompanhamento"]')!;
    expect(acompanhamento.querySelector('[href$="grupoComercial=ACESSO_TOLERADO"] app-v2-badge')?.textContent?.trim()).toBe('2');
    expect(acompanhamento.textContent).toContain('Pendências de conciliação');
    expect(acompanhamento.textContent).toContain('Inclui casos do legado');
    expect(acompanhamento.querySelector('[href$="grupoComercial=LEGADO_NAO_CONCILIADO"]')).toBeNull();
    expect(acompanhamento.querySelector('[href$="grupoComercial=BLOQUEADO"]')).toBeNull();
    const diagnostico = pagina().querySelector('[aria-labelledby="comercial-diagnostico"]')!;
    expect(diagnostico.querySelector('[href$="grupoComercial=BLOQUEADO"]')?.textContent)
      .toContain('Sem cobertura identificada');
    expect(acompanhamento.querySelector('[href$="grupoComercial=TRIAL_TOLERANCIA"]')).toBeNull();
    expect(acompanhamento.querySelector('[href$="grupoComercial=CONTRATO_TOLERANCIA"]')).toBeNull();
    const detalhes = Array.from(pagina().querySelectorAll<HTMLElement>('mat-expansion-panel-header'))
      .find(elemento => elemento.textContent?.includes('Detalhes de acesso e conciliação'))!;
    expect(detalhes.getAttribute('aria-expanded')).toBe('false');
    detalhes.click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(detalhes.getAttribute('aria-expanded')).toBe('true');
    expect(pagina().querySelector('[aria-label="Detalhe da conciliação"] [href$="grupoComercial=LEGADO_NAO_CONCILIADO"]'))
      .not.toBeNull();
    expect(pagina().querySelector('[aria-label="Detalhes da tolerância"] [href$="grupoComercial=TRIAL_TOLERANCIA"]'))
      .not.toBeNull();
    http.expectNone(req => chamada(req.url));
  });

  it('omite a área de atenção quando tudo está zerado e mostra indisponibilidade separada de zero', () => {
    requisicao().flush(painel());
    harness.detectChanges();
    expect(conteudo()).toContain('Nenhuma pendência comercial identificada.');
    expect(conteudo()).toContain('Ainda não há dados suficientes para calcular a conversão.');
    expect(pagina().querySelector('apx-chart')).toBeNull();
    expect(pagina().querySelector('[aria-label="Valores financeiros por moeda"]')?.textContent).toContain('Indisponível');
    expect(conteudo()).toMatch(/R\$\s*0[,.]00/);
  });

  it('usa a última coorte madura e oferece o detalhamento mensal sem refazer a consulta', async () => {
    const dados = painel();
    const recente = dados.coortes[0];
    dados.coortes = [
      { ...recente, mes: '2023-11-01', trials: 10, trialsMaduros: 10, pagasMaduras: 3, conversaoMadura: 30 },
      { ...recente, mes: '2023-12-01', trials: 4, trialsMaduros: 4, pagasMaduras: 3,
        conversaoMadura: 75, medianaDiasAteCompra: 12 },
      recente,
    ];
    requisicao().flush(dados);
    harness.detectChanges();
    const conversao = pagina().querySelector('[aria-labelledby="comercial-conversao"]')!;
    expect(conversao.textContent).toContain('75%');
    expect(conversao.textContent).toContain('12 dias');
    expect(conversao.querySelector('apx-chart')).not.toBeNull();
    conversao.querySelector<HTMLElement>('mat-expansion-panel-header')!.click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(conversao.querySelectorAll('tbody tr').length).toBe(3);
    expect(conversao.textContent).toContain('Taxa indisponível');
    http.expectNone(req => chamada(req.url));
  });

  it('aplica um preset, valida período personalizado e restaura o intervalo pela URL', async () => {
    requisicao().flush(painel());
    harness.detectChanges();
    const seletor = pagina().querySelector('select')!;
    await definir(seletor, 'ultimos7', 'change');
    const atual = requisicao();
    expect(atual.request.params.get('desde')).toBe(periodoPredefinido('ultimos7', hoje).inicio);
    atual.flush(painel());
    harness.detectChanges();

    await definir(seletor, 'personalizado', 'change');
    http.expectNone(req => chamada(req.url));
    await definir(pagina().querySelector<HTMLInputElement>('[name="inicio"]')!, '2024-03-01', 'input');
    await definir(pagina().querySelector<HTMLInputElement>('[name="fim"]')!, '2024-02-29', 'input');
    pagina().querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();
    expect(conteudo()).toContain('igual ou posterior');
    expect(pagina().querySelector('output')?.textContent).toContain(rotuloIntervalo(periodoPredefinido('ultimos7', hoje)));
    http.expectNone(req => chamada(req.url));
    await definir(pagina().querySelector<HTMLInputElement>('[name="inicio"]')!, '2024-02-29', 'input');
    pagina().querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    const personalizado = requisicao();
    expect(personalizado.request.params.get('desde')).toBe('2024-02-29');
    expect(personalizado.request.params.get('ateExclusivo')).toBe('2024-03-01');
    personalizado.flush(painel());
    expect(TestBed.inject(Router).url).toContain('periodo=personalizado');
    await harness.navigateByUrl('/v2/comercial?desde=2024-02-29&ateExclusivo=2024-03-01');
    http.expectNone(req => chamada(req.url));
  });

  it('cancela uma resposta obsoleta e refaz apenas a consulta atual ao tentar novamente', async () => {
    const antiga = requisicao();
    await harness.navigateByUrl('/v2/comercial?desde=2024-01-01&ateExclusivo=2024-01-02');
    expect(antiga.cancelled).toBeTrue();
    requisicao().flush(null, { status: 500, statusText: 'Erro' });
    harness.detectChanges();
    expect(conteudo()).toContain('Indicadores comerciais indisponíveis');
    pagina().querySelector<HTMLButtonElement>('button[aria-label="Atualizar indicadores"]')!.click();
    const repetida = requisicao();
    expect(repetida.request.params.get('desde')).toBe('2024-01-01');
    repetida.flush(painel());
  });
});
