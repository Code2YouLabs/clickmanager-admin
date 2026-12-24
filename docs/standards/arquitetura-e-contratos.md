# Arquitetura e contratos do Admin

## Angular e organização

O lockfile fixa Angular e Material/CDK 22.1.1, CLI 22.1.3, TypeScript 6.0.3, RxJS 7.5.7, Tailwind 4.3.3 e Sass 1.101.0. O manifesto estabelece as faixas suportadas. [Manifesto](../../package.json) · [Lockfile](../../package-lock.json)

O bootstrap chama `bootstrapApplication`. O `ApplicationConfig` registra router, HTTP, locale `pt-BR`, traduções, máscaras, Material, change detection com Zone e service worker fora de desenvolvimento. O código combina componentes standalone e módulos usados pelo legado. O V2 usa imports por componente e rotas lazy. Alguns consumidores legados usam `ChangeDetectionStrategy.Eager` para manter o comportamento diagnosticado. A mudança de estratégia deve ser testada no consumidor. [Bootstrap](../../src/main.ts) · [Providers](../../src/app/app.config.ts) · [Rotas principais](../../src/app/app.routes.ts) · [Histórico de change detection](../angular22-change-detection-loading.md)

| Área | Responsabilidade |
|---|---|
| [`src/app/v2`](../../src/app/v2) | Shell e páginas lazy, contexto da empresa, modelos de empresas, cliente HTTP e componentes administrativos V2. |
| [`pages`](../../src/app/pages) e [`layouts`](../../src/app/layouts) | Páginas e shells existentes, incluindo Dashboard, autenticação, Minha conta e administração de contas. |
| [`services`](../../src/app/services) e [`interceptors`](../../src/app/interceptors) | Fronteira HTTP, autenticação, loading, mensagens de erro e serviços compartilhados. |
| [`components`](../../src/app/components), [`shared`](../../src/app/shared) e [`ui`](../../src/app/ui) | Componentes e integrações locais antes de considerar nova abstração. |

Dentro do V2, use nomes do domínio em português como `EmpresaContexto` e `DiretorioComponent`, entradas/saídas tipadas, arquivos próximos ao consumidor e testes `*.spec.ts` ao lado da implementação. Preserve os nomes dos DTOs e as convenções das áreas existentes. Mantenha o I/O no cliente ou serviço correspondente. Signals fornecem leitura e projeção síncronas, RxJS compõe consultas e cancela requisições obsoletas. Rotas antigas equivalentes redirecionam para o V2. Capacidades ainda pendentes de equivalência comercial usam o shell V2.

## Navegação híbrida

- `/`, `/dashboard` e `/v2` levam a `/v2/dashboard`. `/v2/empresas/:empresaId` abre `visao-geral`. URLs históricas de chamados levam o identificador em `gestao_chamados_id`. A troca obrigatória preserva o destino interno em `continuar` até o novo login.
- Acima de 900 px o menu global fica em modo lateral. Fora da empresa, usa a preferência de expansão. Na empresa, recolhe em trilho de ícones e mostra o painel contextual ao lado. O acionador mostra ou oculta o painel contextual sem alterar a preferência global.
- Até 900 px a única gaveta em modo overlay apresenta o menu global ou contextual. A barra global usa Deep Teal escuro. No contexto a barra usa o tom contextual, identifica a empresa e oferece troca compacta. O menu da conta inclui Minha conta e Sair.
- A seleção usa `RouterLink`, `RouterLinkActive` e `aria-current`. Preserve foco na abertura e restauração após Escape. Utilize o menu contextual para páginas de empresa e conserve os destinos globais no trilho.
- A troca mantém a rota filha e os parâmetros do diretório. **Todas as empresas** retorna ao diretório com a consulta preservada. Valide também entrada direta, voltar e avançar no navegador. [Rotas V2](../../src/app/v2/v2.routes.ts) · [Shell](../../src/app/v2/v2-shell.component.ts) · [Template](../../src/app/v2/v2-shell.component.html)

## Contexto e mapa de consultas

`V2ShellComponent` fornece uma instância de `EmpresaContexto`. O serviço lê `empresaId` do snapshot após `NavigationEnd`, valida o ID e usa `distinctUntilChanged` e `switchMap`. O helper `carregar` emite `carregando` antes da resposta e encapsula `pronto` ou `erro`. A empresa exposta volta a `null` durante a troca. O layout de contexto aguarda um detalhe confirmado antes de renderizar o conteúdo. [Contexto](../../src/app/v2/empresa-contexto.ts) · [Estados da página](../../src/app/v2/contexto.component.html) · [Cliente HTTP](../../src/app/v2/empresas.api.ts)

| Gatilho | Comportamento |
|---|---|
| Entrada no diretório | `GET /api/admin/empresas` paginado e resumo independente em `GET /api/admin/empresas/resumo?incluirIndicadores=true`. |
| Enviar busca, aplicar filtros ou paginar | Listagem com parâmetros normalizados da URL. O índice começa em zero, e o diretório inicia com 20 itens. O seletor de empresa inicia com 10. |
| Atualizar indicadores | Consulta somente o resumo. |
| Digitar busca, editar filtros, expandir indicadores ou jornadas | Estado local. |
| Entrar ou trocar de empresa | `GET /api/admin/empresas/:id`. Visão geral e Dados reutilizam o detalhe da mesma empresa. |
| Visitar Adoção | `GET /api/admin/empresas/:id/adocao` após confirmar o detalhe. |

O Backend executa filtros, busca e paginação. Use o detalhe confirmado quando suficiente e preserve loading local independente. `LOCAL_HTTP_LOADING` evita o overlay global para a chamada marcada. O timeout de 30 segundos continua vigente e os demais clientes mantêm o indicador global. [Consulta e validação dos parâmetros](../../src/app/v2/empresa.model.ts) · [Interceptor de loading](../../src/app/interceptors/loading.interceptor.ts)

## Dados empresariais e contratos HTTP

Use `ApiService` e um cliente tipado de domínio. Confirme os DTOs e endpoints no Backend antes de adicionar campos, filtros, escritas ou indicadores. Mantenha a compatibilidade dos consumidores existentes. O [dicionário do Recorte 0.5](https://github.com/Code2YouLabs/clickmanager-backend/blob/5c9ff55c35c0dfb582e59b054556fc0f37c30b4c/docs/auditorias/admin-qualidade-informacoes-recorte-0-5.md) explica a origem das dimensões. Em um workspace com os dois repositórios, consulte a versão do arquivo `docs/auditorias/admin-qualidade-informacoes-recorte-0-5.md` correspondente ao contrato adotado. [Serviço de API](../../src/app/services/api.service.ts) · [DTOs V2](../../src/app/v2/empresa.model.ts)

| Dimensão | Interpretação |
|---|---|
| Cadastro e tipo cadastral | Situação do cadastro e classificação persistida, em campos distintos da assinatura e dos módulos. |
| Assinatura | Plano, preço de tabela, moeda, datas e estado gravado. Exiba o estado retornado também quando a data do trial já passou. |
| Financeiro | O diretório atual pode indicar situação não determinada. Receita, inadimplência e acesso exigem informação contratual própria. |
| Configuração efetiva | Critérios aplicáveis e concluídos. Em Adoção, obtenha o percentual pelos critérios retornados. Em Visão geral, use a dimensão do detalhe. |
| Onboarding e ativação | A primeira dimensão expressa jornada e sinais operacionais. A segunda possui critérios e datas específicos. Ignorar onboarding preserva os critérios de configuração. |
| Usuários habilitados | Contagem de contas habilitadas. Usuários ativos no mês exigem outra fonte. |
| Recência de eventos | Faixa e data do último evento conhecido. Engajamento operacional exige evidência própria. |

Para a evolução comercial, consulte o [guia de consumo do Admin](../admin-v2/admin-comercial-recorte-1-2-0-1.md). Ele aponta para as regras e a Definition of Done mantidas no Backend.

Diferencie ausência, estado não determinado, não aplicável e zero. Os totais de dimensões diferentes podem se referir às mesmas empresas. Conserve o valor original recebido e aplique formatação apenas na UI.

## Segurança administrativa

O login tem identidade individual e valida a conta persistida. O `AuthGuard` controla entrada e a troca obrigatória de senha. O `AuthService` trata o estado da sessão e logout. O Backend aplica validade e revogação e determina o acesso. Administradores plenamente autenticados têm acesso administrativo integral conforme a política vigente. [Guard](../../src/app/pages/authentication/guards/auth.guard.ts) · [Sessão](../../src/app/services/auth.service.ts) · [Histórico e procedimento de primeiro acesso](../auditorias/admin-identidade-individual-recorte-0-2.md)

- O interceptor só anexa JWT à origem da API configurada e ao prefixo `/api/admin/`. HTTPS é a regra e HTTP loopback é permitido apenas em desenvolvimento. Requisições com bearer rejeitam redirecionamento. Preserve esses limites também ao introduzir integrações. [Validação da URL](../../src/app/interceptors/admin-api-url.ts) · [Interceptor de autenticação](../../src/app/interceptors/auth.interceptor.ts)
- 401 em uma resposta protegida da sessão atual encerra a sessão local. 403 indica acesso negado e preserva a sessão. 404 indica recurso ausente. Use mensagens apropriadas e ofereça nova tentativa somente quando fizer sentido.
- A empresa na URL delimita a consulta ou mutação pretendida. O Backend precisa conferir autorização, empresa e vínculo da entidade em cada operação contextual. A seleção do Admin não modifica tenant e não implica impersonação.
- Preserve confirmações explícitas, reautenticação e revogação exigidas pelo contrato. Bootstrap cria a primeira conta em uma transição controlada, e fica desabilitado após validar o primeiro acesso pleno.
- Segredos de SMTP e credenciais não retornam para preenchimento de formulários. Ausência de nova senha não significa limpar senha existente. Use o fluxo de confirmação apropriado ao alterar conexão. Revise logs, DTOs e eventos de auditoria para excluir segredos, tokens e payloads sensíveis. [Histórico da proteção SMTP](../auditorias/admin-seguranca-complementar-recorte-0-1-1.md)
- Registre mutações relevantes pela auditoria administrativa do Backend conforme o contrato. Inclua identidade administrativa, ação, alvo e resultado onde o contrato previr. [Recorte de auditoria no Backend](https://github.com/Code2YouLabs/clickmanager-backend/blob/5c9ff55c35c0dfb582e59b054556fc0f37c30b4c/docs/auditorias/admin-auditoria-recorte-0-3.md)

### Gestão administrativa de módulos

O contexto Empresa → Módulos usa um contrato compartilhado para ClickWhatsApp,
ClickTV e ClickLinks (códigos CLICKWHATSAPP, CLICKTV e LINKS). As ações têm
efeitos específicos por produto: ClickTV e ClickLinks preservam dados ao revogar
ou desabilitar; somente ClickWhatsApp possui retenção e drenagem. O diagnóstico
é carregado sob demanda ao abrir o módulo e apresenta os indicadores específicos
retornados pela API. O estado de habilitação é distinto de direito de uso e
acesso à plataforma; a auditoria é registrada por empresa e módulo.
