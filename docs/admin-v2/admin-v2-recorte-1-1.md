# ClickManager Admin V2 · Recorte 1.1

> Registro histórico do recorte. As instruções permanentes e os guias vigentes partem do [AGENTS.md](../../AGENTS.md).

A arquitetura de menus, o cabeçalho contextual e os filtros deste relatório foram evoluídos no [Recorte 1.1.1](admin-v2-refinamento-recorte-1-1-1.md). O [Recorte 1.1.2](admin-v2-acabamento-recorte-1-1-2.md) refina o diretório e as páginas contextuais. Este documento registra a entrega original e continua sendo a referência para os contratos e a semântica.

O V2 começa no diretório de empresas e abre cada cliente em um contexto próprio. O shell agrupa os atalhos administrativos e mantém a identificação da conta, Minha conta e Sair. Na empresa, uma faixa contextual apresenta nome, ID, tipo cadastral e situação cadastral, com links para Visão geral, Dados e Adoção. O diretório usa a área de conteúdo inteira.

A branch `feature/admin-v2-recorte-1-1` parte de `c27b506a9a6e6a98fceaa028a2cf3d62794e9048`. A raiz do Admin atual continua abrindo o Dashboard, e suas rotas e menu conservam o comportamento anterior. As alterações locais de foco e visibilidade de senha pertencem à entrega anterior e ficaram fora deste commit.

## Rotas e isolamento

| Caminho | Comportamento |
|---|---|
| `/v2` | Redireciona a `/v2/empresas` |
| `/v2/empresas` | Indicadores globais, busca, filtros e tabela paginada |
| `/v2/empresas/:empresaId` | Redireciona à visão geral da empresa |
| `/v2/empresas/:empresaId/visao-geral` | Assinatura, configuração, adoção e contato |
| `/v2/empresas/:empresaId/dados` | Cadastro, contato, responsável e endereço em leitura |
| `/v2/empresas/:empresaId/adocao` | Critérios, marcos, tempo para geração de valor e jornadas individuais |

[Rotas V2](../../src/app/v2/v2.routes.ts) e telas carregam por lazy loading. O aplicativo reutiliza `AuthGuard`, `AuthService`, `ApiService`, os interceptores e o logout atuais. A autenticação continua individual, incluindo sessão revogada, expiração e troca obrigatória. Selecionar uma empresa apenas muda a URL da consulta administrativa. O `TenantContext` empresarial e a autorização permanecem a cargo das implementações existentes.

O shell lê os tokens do [Recorte 1.0](admin-identidade-visual-recorte-1-0.md). Menu lateral e cabeçalho usam o fundo `#102F35`; seleção usa `#1C454C`; indicadores de foco no shell usam `#2DD4BF`. Os componentes Material e os dialogs herdam a primária `#0F766E` e as superfícies claras. A marca original permanece em base branca por legibilidade. O SVG escuro do template não apresenta o mesmo wordmark. O layout usa menu lateral recolhível no desktop, gaveta no tablet e celular, e converte cada linha da tabela em uma apresentação rotulada nas larguras menores. Textos longos quebram nos limites dos seus campos.

## Componentes e origem

A auditoria recomendou trazer somente o núcleo genérico. O App usa Angular 19 e Material 19. O Admin usa Angular 22.1.1 e Material 22.1.1. O V2 reutiliza os padrões de API e composição abaixo, com implementações locais simplificadas para evitar dependências de permissões, guias, estados progressivos e serviços empresariais do App.

| Referência no App | Componente no Admin e adaptação |
|---|---|
| `components/data-table/` | `V2Tabela` reaproveita o modelo de colunas declarativas, projeção de células e evento de página. Há uma ação por empresa e paginação do servidor. A versão móvel usa as mesmas células com rótulos visíveis. |
| `components/list-filter-bar/` e `components/inputs/input-pesquisa/` | Ferramentas do diretório e `V2Busca` separam a edição do termo de sua aplicação. O componente emite uma busca ao enviar o formulário e também serve ao alternador de empresa. |
| `components/section-card/` | `V2Secao` conserva título e projeção, em uma só superfície compacta. |
| `components/status-badge/` | `V2Badge` recebe rótulo e tom do domínio administrativo. O significado aparece no texto. |
| `components/metric-card/` | O diretório usa uma faixa de métricas com rótulo e valor, mantendo os seis números numa só superfície. |
| `components/mobile-side-panel/` | `FiltrosDialogComponent` e `TrocarEmpresaComponent` usam MatDialog com foco e Escape. O filtro abre alinhado à direita no desktop, e a troca usa um seletor central. |
| Estados da DataTable | `V2Estado` tem mensagens de leitura, erro, vazio e opção de nova tentativa quando pertinente. |

Componentes e serviços V2 ficam em [src/app/v2](../../src/app/v2/). As folhas de estilo são encapsuladas pelas telas. Navegação contextual usa links de rota. A camada HTTP compartilhada ganhou um contexto optativo para o indicador local. O timeout de 30 segundos e o comportamento padrão do indicador global continuam vigentes para seus consumidores.

## Contratos, consultas e estado

| Entrada ou evento | Requisições de empresas |
|---|---|
| Entrar no diretório | `GET /api/admin/empresas` e `GET /api/admin/empresas/resumo?incluirIndicadores=true`, em paralelo. |
| Busca, filtro, limpeza, paginação ou histórico do diretório | `GET /api/admin/empresas`, com página iniciando em zero e tamanho inicial de 20. |
| Atualizar indicadores | Somente o resumo ampliado. |
| Entrar ou trocar de empresa | `GET /api/admin/empresas/{empresaId}`. O mesmo detalhe alimenta o cabeçalho, Visão geral e Dados. |
| Abrir Adoção | `GET /api/admin/empresas/{empresaId}/adocao`, depois que o contexto foi carregado. Erros ficam restritos à página. |
| Abrir o alternador de empresa | Listagem real com 10 registros por página. Busca e paginação pertencem ao dialog. |

As contagens globais e a seleção da página são independentes. A consulta da tabela aceita `busca`, `pagina`, `tamanho`, `situacaoCadastral`, `situacaoAssinatura`, `semAssinatura`, `situacaoOnboarding`, `situacaoAtivacao`, `recencia` e `tipoEmpresa`. Os mesmos parâmetros do diretório permanecem nas URLs contextuais e restauram a listagem ao voltar. Valores inválidos na URL são normalizados. A combinação de ausência de assinatura com estado contratual elimina o estado contratual, conforme a incompatibilidade do Backend.

O serviço [EmpresaContexto](../../src/app/v2/empresa-contexto.ts) pertence ao shell parametrizado. Ao mudar o ID, `switchMap` cancela a leitura anterior e publica carregamento com os dados limpos. O alternador preserva a seção aplicável e ignora uma escolha se o contexto mudou enquanto o dialog estava aberto. A página de Adoção tem seu próprio cancelamento e tentativa. Query params e segmentos do router são a fonte do estado. Não há polling ou cache persistente.

As telas distinguem erro de validação (400), sessão indisponível (401, tratada pela infraestrutura atual), falta de autorização (403), empresa ausente (404) e falha de conexão. O diretório não consulta detalhes em lote.

## Semântica do Recorte 0.5

- Tipo representa classificação cadastral. Gráfica, Depósito e tipo ausente têm rótulos distintos.
- Usuários habilitados têm habilitação cadastral. Zero vindo do contrato é exibido como zero.
- Recência corresponde a eventos do feed. O V2 distingue ausência de eventos, último evento e data futura. O indicador “Sem evento recente” reúne apenas duas faixas disjuntas, 31 dias ou mais e sem evento registrado.
- O contrato selecionado pelo proprietário determina assinatura, estado gravado, plano e preço de tabela com moeda. A situação financeira permanece não determinada. As dimensões globais podem se sobrepor.
- A configuração usa critérios efetivos. Onboarding ignorado continua distinto de configuração concluída. Depósito respeita a não aplicabilidade, e tipo desconhecido mantém o estado indeterminado.
- Os marcos e a régua de tempo usam somente os valores fornecidos. As jornadas pertencem a cada usuário habilitado.

O dicionário de dados é o relatório `clickmanager-backend/docs/auditorias/admin-qualidade-informacoes-recorte-0-5.md`. Os nomes e estados foram confrontados com `AdminEmpresaController`, `AdminEmpresaFiltros`, `AdminEmpresaDimensoes` e `AdminEmpresaAdocaoResponse` em `5c9ff55c`.

## Matriz de navegação

Os atalhos com seta navegam para o Admin atual. Os caminhos contextuais abaixo usam a empresa presente na URL.

| Funcionalidade | Rota atual | Rota V2 | Situação | Backend e próximo recorte |
|---|---|---|---|---|
| Empresas | `/empresas` | `/v2/empresas` | Implementada | Leitura de empresas e resumo |
| Visão geral e Dados | Detalhe em `/empresas` | `/v2/empresas/:empresaId/{visao-geral,dados}` | Implementadas | Detalhe administrativo |
| Adoção da empresa | Aba em `/empresas` | `/v2/empresas/:empresaId/adocao` | Implementada | Adoção individual |
| Dashboard | `/dashboard` | Atalho | Legado | Dashboard administrativo, migração posterior |
| Leads | `/leads` | Atalho | Legado | Leads administrativos, migração posterior |
| Adoção global | `/adocao` | Atalho | Legado | Funil global, migração posterior |
| Chamados | `/chamados` | Atalho | Legado | Suporte, contexto depende de vínculo contratual |
| Atividades | `/atividades` | Atalho | Legado | Feed, contexto depende de filtro |
| Planos, Cupons e Pagamentos | `/planos`, `/cupons`, `/pagamentos` | Atalhos | Legado | Contratos comerciais, migração posterior |
| Administradores e Minha conta | `/administradores`, `/minha-conta` | Atalhos | Legado | Identidade administrativa |
| Notificações e Configurações | `/notificacoes`, `/configuracoes` | Atalhos | Legado | Notificações e configuração existente |
| Landing Analytics | `/landing-acessos` | Atalho | Legado | Analytics, migração posterior |
| Meu Site | `/page/site/home-sections`; Banners sem rota montada | — | Conservado no legado | Seções dependem de permissão e tenant empresarial. Validar contrato administrativo antes de expor. |
| Onboarding e Demo SmartCalc | `/onboarding/catalogo`, `/demo-smartcalc` | Atalhos | Legado | Catálogo e analytics existentes |
| Auditoria, módulos e usuários no contexto | — | — | Posterior | Depende dos contratos administrativos e da decisão de escopo |

## Validação e evidências

| Verificação | Resultado |
|---|---|
| Baseline local | 145 testes Angular e 5 testes de ícones aprovados. Build com 96 avisos existentes. |
| Frontend V2 | 153 testes Angular, incluindo 8 novos casos de consulta, cancelamento e erros. 5 testes de ícones. Build com 96 avisos, todos do baseline. |
| Backend de referência | 50 testes existentes de controller, leitura, adoção e autorização aprovados em cópia temporária com PostgreSQL descartável. |
| Evidência visual | Chrome em loopback HTTPS, com API simulada e dados sintéticos. Nenhuma conexão com a produção. |

No Chrome, o roteiro conferiu listagem antes do resumo, pesquisa explícita, filtro por tipo, limpeza, paginação, retorno com a consulta anterior, histórico, links diretos, ausência de dados da empresa anterior, indisponibilidade só de Adoção, 404, 403 sem logout, 401 após revogação, expiração e troca obrigatória. Também confirmou uma única consulta de Adoção para o novo contexto ao trocar de empresa, foco de teclado, menus claros, menu móvel e nome longo em 390 px. O roteiro do legado abriu Login, Dashboard, Minha conta, gestão de administradores e o diretório original.

A validação do Backend comprova os contratos e as regras de autorização no ambiente isolado. As capturas exercitam o frontend de ponta a ponta com respostas simuladas do mesmo formato. Elas não equivalem a uma implantação integrada com o Backend em execução.

| Captura | Viewport |
|---|---|
| [Diretório desktop](evidencias/admin-v2-recorte-1-1/01-diretorio-desktop.png) | 1920 × 1080 |
| [Diretório com filtros](evidencias/admin-v2-recorte-1-1/02-diretorio-filtros.png) | 1440 × 900 |
| [Diretório tablet](evidencias/admin-v2-recorte-1-1/03-diretorio-tablet.png) | 768 × 900 |
| [Diretório mobile](evidencias/admin-v2-recorte-1-1/04-diretorio-mobile.png) | 390 × 844 |
| [Visão geral de Gráfica](evidencias/admin-v2-recorte-1-1/05-visao-grafica.png) | 1280 × 800 |
| [Visão geral de Depósito](evidencias/admin-v2-recorte-1-1/06-visao-deposito.png) | 1280 × 800 |
| [Dados cadastrais](evidencias/admin-v2-recorte-1-1/07-dados.png) | 1280 × 800 |
| [Adoção](evidencias/admin-v2-recorte-1-1/08-adocao.png) | 1280 × 800 |
| [Troca de empresa](evidencias/admin-v2-recorte-1-1/09-trocar-empresa.png) | 1280 × 800 |
| [Estado vazio](evidencias/admin-v2-recorte-1-1/10-vazio.png) | 1440 × 900 |
| [Erro de consulta](evidencias/admin-v2-recorte-1-1/11-erro.png) | 1440 × 900 |
| [Carregamento contextual](evidencias/admin-v2-recorte-1-1/12-carregamento-contexto.png) | 1440 × 900 |
| [Menu móvel](evidencias/admin-v2-recorte-1-1/13-menu-mobile.png) | 390 × 844 |
| [Menu recolhido e foco de teclado](evidencias/admin-v2-recorte-1-1/14-menu-recolhido.png) | 1440 × 900 |
| [Menu da conta](evidencias/admin-v2-recorte-1-1/15-menu-conta.png) | 1440 × 900 |
| [Nome longo no contexto móvel](evidencias/admin-v2-recorte-1-1/16-texto-longo-mobile.png) | 390 × 844 |

## Limites e decisão

O V2 entrega leitura contextual. Edição cadastral, ferramentas comerciais, suporte contextual, diagnóstico de módulos e auditoria visual ficam para recortes posteriores. Meu Site permanece com suas rotas legadas e depende de um contrato administrativo para ganhar entrada no V2. Rotas montadas de funcionalidades empresariais conservam seus guards atuais.

O Backend de referência é `5c9ff55c35c0dfb582e59b054556fc0f37c30b4c`. O App de referência é `d2a0d277f976502a146268495017292c3d79ec10`. A entrega está limitada ao repositório Admin.

**GO para homologação controlada do V2.** Em um ambiente integrado, repetir a matriz com a API administrativa e a migration 161. Validar os atalhos legados sob a política de acesso do ambiente antes de ampliar o piloto.
