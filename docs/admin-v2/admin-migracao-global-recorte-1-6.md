# Migração das funcionalidades globais do Admin

A [matriz definitiva de equivalência e transição do Recorte 1.7.1](admin-equivalencia-legado-recorte-1-7-1.md) registra as decisões e dependências posteriores. Este relatório preserva os resultados do 1.6.

## Rotas, owners e equivalência

Inventário baseado nas rotas montadas de `app.routes.ts`, `pages.routes.ts` e `authentication.routes.ts`, no menu V2 e no inventário do Recorte 1.1. Os caminhos originais continuam montados. O Dashboard inicial do login e o redirecionamento inicial de `/v2` foram preservados.

| Legado | Owner e contrato | Destino e operações | Equivalência, evidência e retirada |
| --- | --- | --- | --- |
| `/`, `/dashboard` | Administração, diretório, Atendimento, Leads, Assinaturas. `GET /api/admin/dashboard/resumo` no legado | `/v2/dashboard`. Diretório, leads, suporte e acesso aos destinos especializados | Parcial intencional. A posição atual foi composta por fontes agregadas. Série legada de receita estimada e pontuação de saúde ficam no legado até decisão do 1.7. |
| `/leads` | Landing captando contatos públicos. Administração com `/api/admin/leads` | `/v2/leads`. Busca, origem, estado, paginação, detalhe, observações e mudança de situação | Equivalência de operações. `CONVERTIDO` é estado manual. O contrato não cadastra leads no Admin, não cria empresas e guarda o nome empresarial como texto. |
| `/adocao` | Adoção, `/api/admin/adocao/funil`. Administração, `/api/admin/empresas` | `/v2/adocao`. Coorte e tempo até ativação de gráficas. Situação atual com filtros e abertura no contexto de Adoção | Capacidades preservadas pela fonte original. O owner publica política de coorte para gráficas. O filtro de segmento da situação atual também aceita depósitos. |
| `/empresas` | Administração, Empresa, Identidade, Adoção e Assinaturas. `/api/admin/empresas` | `/v2/empresas` e `/v2/empresas/:empresaId/*` | Diretório, detalhe e Adoção substituídos nos recortes anteriores. Operações de cadastro do ERP exigem owner e autorização próprios. |
| `/chamados`, `/chamados/:id` | Atendimento e Administração. `/api/admin/suporte/chamados` | `/v2/chamados` e contexto empresarial | Resposta, histórico e alteração de situação migrados no 1.3. Manter mapeamento futuro dos links legados com ID. |
| `/atividades` | Administração, `/api/admin/atividades` e `/api/admin/empresas/{id}/atividades` | `/v2/atividades` e atividades da empresa | Migração anterior. Acompanhamento continua separado da auditoria. |
| `/administradores` | Administração, `/api/admin/usuarios` e `/api/admin/auth` | `/v2/administradores`. Busca, estado, cadastro, edição, habilitação, desabilitação e redefinição autenticada | Mantém o formulário e comandos existentes. O Backend controla proteções, troca obrigatória e revogação por operação. |
| `/minha-conta`, `/alterar-senha` | Auth administrativo individual | `/v2/minha-conta`. Conta, senha e encerramento de sessões. `/alterar-senha` continua entrada de troca obrigatória | Formulário compartilhado. A rota obrigatória continua fora do shell autenticado. |
| `/notificacoes` | Notificações e Administração, `/api/admin/notificacoes` | `/v2/notificacoes`. Histórico paginado, busca por título, empresa, detalhe, escopo, confirmação e resultado | Mantém os campos e escopos. O filtro do histórico usa o ID da empresa. A criação permite buscar por nome ou CNPJ. |
| `/configuracoes`, `/page/config/email-servidor` | Empresa/ERP, `/api/config/email-servidor`, role `CONFIG_EMAIL`, `TenantContext` | `/v2/configuracoes` para funções administrativas reais. O SMTP por empresa permanece no ERP | Fora do escopo administrativo global. O interceptor omite o bearer do Admin da API ERP. O canal institucional de Identidade usa ambiente e carece de contrato administrativo de leitura ou escrita. |
| `/planos`, `/cupons`, `/pagamentos` | Assinaturas, contratos legados e `/api/admin/comercial/*` | `/v2/planos`, `/v2/beneficios`, `/v2/pagamentos` e contexto | Paridade depende da jornada comercial nova e de conciliação das origens. Conservar legado e flags. |
| `/landing-acessos` | Analytics Landing, `/api/admin/landing-acessos` e `/resumo` | `/v2/landing-acessos`. Mantém filtros, leitura agregada e lista existentes | Migração de navegação e cabeçalho. O conteúdo analítico conserva seus componentes atuais. |
| `/demo-smartcalc` | Analytics SmartCalc, `/api/admin/demo/analytics/funnel-summary` | `/v2/demo-smartcalc`. Mantém séries, comparações e filtros existentes | Migração de navegação e cabeçalho. O corpo analítico permanece compartilhado. |
| `/onboarding/catalogo` e `/onboarding/catalogo/{servicos,acabamentos,produtos}/{novo,:id/editar}` | Cliente legado aponta para `/api/admin/onboarding/catalogo` sem controller correspondente no Backend desta branch | Sem destino no menu V2. Todas as URLs originais permanecem | Bloqueado. O contrato de administração de catálogo precisa ser definido e confirmado antes de reproduzir os comandos. |
| `/page/onboarding/catalogo` | Catálogo empresarial com `permissionGuard` | ERP | Fora do escopo global. Acesso e escrita pertencem à empresa autenticada. |
| `/page/site/home-sections` e `{novo,editar/:id}` | Sites empresariais com `permissionGuard`. Banners sem rota montada no inventário | ERP | Fora do escopo global. O tenant não pode ser inferido pela empresa selecionada no Admin. |
| `/page/empresa`, `/page/perfil`, `/page/usuarios/{novo,editar/:id,listar}` | Empresa e Identidade ERP | ERP. O Admin V2 já tem consulta e operações explícitas na empresa | Manter fronteiras. Cadastro, perfil e contexto do ERP não são substituídos pela administração. |
| `/page/funcionarios` e subrotas, `/page/folha-pagamento` e detalhe, `/page/config/folha-pagamento` | Funcionários e Folha, com guards empresariais | ERP | Fora do escopo global. |
| `/page/cadastro-tecnico/{cores,materiais,acabamentos,formatos,produtos,servico}` e subrotas, `/page/calculadora{-materiais,/config/*}` | Catálogos técnicos do ERP | ERP | Fora do escopo global. |
| `/page/pedido`, `/page/cliente` e subrotas | Pedidos e Clientes empresariais | ERP | Fora do escopo global. |
| `/page/ajuda`, `/page/suporte` e `/page/suporte/:id` | Interface de ajuda e atendimento do cliente | ERP. O backoffice recebe os chamados na rota V2 | Preservar a distinção entre solicitante e administrador. |
| `/login`, `/authentication/login`, `/authentication/error` e fallback | Autenticação e tratamento de rota | Entradas existentes | Sem migração de autenticação neste recorte. |

A V2 mantém as rotas já implementadas de Auditoria, Visão comercial, Experimentação, Contratações, Benefícios, Módulos e regularização. As integrações Asaas e Evolution mantêm seus owners e parâmetros operacionais. Não há controle global seguro publicado para credenciais dessas integrações.

## Implementação

- Dashboard usa três leituras agregadas independentes. O endpoint estreito de Atendimento `GET /api/admin/dashboard/suporte` reaproveita `AtendimentoQuery` e preserva o resumo antigo. O Dashboard identifica cadastros e chamados pelo que seus owners medem. Receita, recebimento, saúde calculada no legado e utilização são conceitos diferentes e permanecem nas suas fontes.
- Leads preserva o envelope, o contrato histórico de busca e o fluxo de conversão manual. Paginação e filtros executam no PostgreSQL, com projeção sem mensagem e sem observações. A contagem e a página compartilham o snapshot. A busca usa ILIKE com escape de curingas. O detalhe carrega a mensagem e o histórico sob demanda.
- A migration 173 adiciona o índice da ordenação e o recurso de auditoria `LEAD`. A situação atualiza a linha com lock, preserva os estados anterior e resultante e grava `LEAD_STATUS_ALTERADO` no mesmo commit. A mesma situação resulta em nenhuma nova gravação. Observações permanecem no histórico comercial, com texto omitido da auditoria.
- Adoção separa o funil por coorte e a posição atual do diretório. Critérios, ativação, recência e situação cadastral mantêm os contratos existentes.
- Notificações preserva o histórico e o evento transacional existente. Nomes empresariais são obtidos pelo owner em um lote. Criação no painel exige escopo explícito e confirmação. O Admin não segue links informados no conteúdo do histórico.
- Os novos fluxos compõem cabeçalhos, indicadores, seções, filtros, busca, listas, badges, estados e painéis oficiais. O formulário de administradores foi compartilhado entre o dialog legado e o painel V2. Não surgiram novas variantes visuais.

## Desempenho

No PostgreSQL 16.6 descartável, `EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)` em tabela temporária com 10 mil leads e os índices da migration apontou 0,021 ms para primeira página de 20 linhas, usando índice de atualização/criação/ID. A contagem com origem, estado e busca textual levou 0,567 ms, usando os índices de origem e estado. O resumo em uma agregação global levou 1,136 ms. Os tempos são do executor SQL local. A tabela temporária e os dados sintéticos não compõem a aplicação.

## Dívidas e gates para 1.7

1. Resolver a dependência de Administração em internals de Assinaturas, atualizar fixtures de webhook sem `NucleoComercialApi` e validar rollback das migrations do master. O teste modular passou isoladamente no 1.5 após consumo excessivo de heap na suíte ampliada.
2. Confirmar equivalência das funções marcadas como parciais, inclusive métricas específicas do Dashboard legado e Analytics. Decidir o destino do catálogo global de onboarding e conferir o tratamento de links históricos antes da retirada.
3. Validar os mecanismos operacionais de Identidade, SMTP institucional real, regularização de contas reais, Asaas externo e Evolution externo. Validar conciliação, reversões financeiras e flags sem mudar a operação neste recorte.
4. Tratar avisos existentes de Sass, falhas históricas do App e pipelines antigos que publicam `clickmanager-app:latest`. Planejar carga mista e prolongada, dispositivos físicos, backup, recuperação e migrations.
5. Só retirar o legado após a homologação por capacidade e aprovação dos acessos, redirecionamentos e rollback. Operação permanece NO-GO.

## Validação e evidências

- Backend e PostgreSQL 16.6 descartáveis em loopback. A migration 173 foi aplicada em banco inicialmente vazio. Os 28 testes focados passaram, incluindo a leitura paginada de Leads, autorização administrativa, auditoria PostgreSQL, Landing, Notificações e arquitetura de Segurança e Identidade. O pacote Maven foi gerado.
- A regra ampliada de Administração repetiu a falha preexistente de acesso de `AdminEmpresaLeitura` a `IndicadoresComerciaisSql`. A regra continua habilitada. O App não foi alterado por este recorte.
- Admin com 187 testes Angular e 5 do verificador de ícones aprovados. SCSS e build de produção concluídos com avisos existentes do tema.
- Em Chrome, com Admin e Backend reais, foram exercitados cadastro público de contato, pesquisa e filtros, paginação, observação, alteração de situação, auditoria, navegação contextual de Adoção e troca de empresa no mobile por teclado, cadastro e edição de administrador, inativação e reativação, configuração, notificação interna e entrada nos dois Analytics. A API rejeitou sessão anônima, sessão com troca obrigatória e token ERP. Uma falha induzida na gravação da auditoria reverteu a alteração do lead. A API de catálogo de onboarding retornou 404 no ambiente.
- A notificação ficou restrita a empresas e usuários sintéticos do banco descartável. A evidência de erro de Leads é uma resposta 503 interceptada no navegador, seguida de nova tentativa contra a API real.

### Capturas

- Dashboard com [base vazia](evidencias/migracao-global-1-6/dashboard-vazio.png) e [base com registros](evidencias/migracao-global-1-6/dashboard-desktop.png).
- Leads com [lista vazia](evidencias/migracao-global-1-6/leads-vazio.png), [detalhe](evidencias/migracao-global-1-6/leads-detalhe-desktop.png), [filtros](evidencias/migracao-global-1-6/leads-filtros-desktop.png) e [erro recuperável](evidencias/migracao-global-1-6/leads-erro-desktop.png).
- Mobile com [Leads](evidencias/migracao-global-1-6/leads-mobile.png), [Ver mais](evidencias/migracao-global-1-6/leads-ver-mais.png) e [Adoção](evidencias/migracao-global-1-6/adocao-mobile.png) e [troca de empresa](evidencias/migracao-global-1-6/adocao-troca-mobile.png).
- [Configurações](evidencias/migracao-global-1-6/configuracoes-tablet.png), [cadastro de administrador](evidencias/migracao-global-1-6/administradores-tablet.png) e [criação de notificação](evidencias/migracao-global-1-6/notificacao-desktop.png).

| Gate | Resultado |
| --- | --- |
| Conclusão técnica | GO para as funcionalidades migradas e seus contratos. |
| Homologação controlada | GO para os fluxos exercitados com dados sintéticos. |
| Equivalência global | NO-GO para substituir o legado. Dashboard e Analytics têm itens parciais, e o catálogo administrativo de onboarding segue bloqueado. |
| Preparação do 1.7 | GO para planejar a revisão e a retirada com a matriz e as pendências registradas. |
| Ativação operacional | NO-GO. |
