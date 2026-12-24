# Recorte 1.7.4.A — Consolidação arquitetural

O ClickManager prepara sua primeira entrada em produção, sem clientes ativos. Essa decisão substitui o plano de transição híbrida como objetivo de lançamento. Bancos de desenvolvimento e dados úteis continuam sujeitos a autorização própria.

## Inventário inicial e decisão

| Área | Implementação anterior e evidência de uso | Destino |
| --- | --- | --- |
| Shell do Admin | `app.routes.ts` montava `FullComponent` e `PagesRoutes`, ao lado do shell de `v2.routes.ts`. | Shell V2, Dashboard e aliases de URLs úteis. Remover o roteamento ERP do Admin. |
| Indicadores descartados | O Dashboard legado consultava `/api/admin/dashboard/resumo`, com receita estimada e pontuação de saúde. O V2 consulta separadamente empresas, leads e suporte. | Indicadores objetivos e os contratos do V2. |
| Analytics | Landing Analytics e Demo SmartCalc compartilham componentes entre as entradas antiga e V2. | Mesmos componentes no V2 e aliases. |
| Catálogo administrativo antigo | O frontend antigo ainda chama `/api/admin/onboarding/catalogo`. O catálogo vigente usa `/api/admin/biblioteca`. | Biblioteca. URLs antigas apontam à lista sem traduzir IDs. |
| Cupons e histórico de pagamentos | Mantêm aplicação e remoção manuais e registros de pagamento antigos no fluxo administrativo. Não existe equivalência comprovada com concessão, checkout ou reversão. | Preservar em rotas dentro do shell V2 até decisão de produto. |
| ERP e consumidores | O App usa modo legado ou núcleo persistido, selecionado pela meta HTML. O Backend ainda oferece JWT legado, e a jornada comercial tem três flags com responsabilidades distintas. | Núcleos oficiais como alvo. Verificar consumidores, instalação e disponibilidade antes de retirar caminhos ainda usados. |
| Banco e dados | O master termina em 174. Migrations antigas podem ser necessárias ao banco limpo ou preservar dados. | Manter checksums. Separar seeds de plataforma, conteúdo útil e dados de testes. |
| Infra e pipelines | Três workflows publicam a mesma tag do ERP. Infra ainda injeta senha administrativa histórica. | CI obrigatório, revisão e digest. Bootstrap individual transitório. |

Referências locais iniciais na branch `feature/admin-v2-consolidado`. Backend `ecfb34c6`, Admin `b68185a`, App `dffa4bc` e Infra `ccc6936`. A ponta do Backend inclui o commit de auditorias publicado depois do 1.7.3. A ponta da Infra mantém o SHA da referência sob o nome de branch unificado.

- [Equivalência e rotas históricas](admin-equivalencia-legado-recorte-1-7-1.md)
- [Biblioteca](admin-biblioteca-recorte-1-7-1-1.md)
- [Baseline e recuperação](admin-qualidade-estabilidade-recorte-1-7-2.md)
- [Homologação e dependências operacionais](admin-homologacao-geral-recorte-1-7-3.md)

## Resultado da consolidação

| Componente | Ação e evidência | Estado |
| --- | --- | --- |
| Roteamento, menu e shell do Admin | Shell antigo, registro de rotas ERP e menu antigo removidos. Login comum abre `/v2/dashboard`. URLs históricas de Empresas, Leads, Adoção, Chamados, Atividades, Administradores, Minha conta, Notificações, Configurações, Planos e Analytics entram no V2. Chamados preservam ID, filtros e fragmento. Roteamento e navegador validados. | Consolidado |
| Troca de senha administrativa | Destino `continuar` validado, preservado durante a troca e reenviado ao novo login. O Backend continua revogando a sessão temporária. | Consolidado |
| Receita estimada e pontuação de saúde | Dashboard antigo, endpoint `/api/admin/dashboard/resumo`, agregados exclusivos e campo `mrr` dos DTOs administrativos removidos. Teste de suporte preserva os quatro indicadores objetivos. O benchmark continua comparando os snapshots históricos com exceção do campo descontinuado. | Removido |
| Analytics | Os aliases montam os componentes existentes de Landing Analytics e Demo SmartCalc no V2. | Preservado |
| ERP copiado no Admin | As rotas e o shell que expunham páginas empresariais foram desativados. Ainda existem componentes e serviços de origem histórica no código-fonte, alguns compartilhados. O escopo removido foi comprovado por referência e build. | Rotas removidas. Limpeza de fonte residual parcial. |
| Biblioteca | Formulários obsoletos e cliente de `/api/admin/onboarding/catalogo` removidos do Admin. O Backend atual já não monta esse endpoint. Deep links antigos levam à Biblioteca sem converter IDs. | Consolidado |
| Benefícios manuais e histórico financeiro | Consultas legadas de pagamentos e tela de aplicações manuais continuam acessíveis dentro do shell V2. No núcleo vigente, mutações legadas continuam sujeitas às restrições do owner. Mantive a interface porque ela oferece operações distintas do checkout. | Dependente de política de reversões e aplicações manuais |
| Identidade ERP | Candidato de produção do App usa sessão persistida e mesma origem. Perfil de instalação seleciona o núcleo. Em banco novo, cadastro, cookie Secure/HttpOnly, desligamento do bootstrap Admin e revogação aprovados. Ainda existem emissores, filtros e opções de compatibilidade no monólito para outros perfis. | Núcleo oficial no candidato. Remoção física incompleta. |
| Assinaturas | Perfil de instalação efetiva contratos e jornada. Gráfica e Depósito já começam com trial e cobertura do novo decisor. A emissão permaneceu inicialmente desligada e depois foi homologada em simulador. O código antigo de decisão, leitura e regularização de dados ainda existe nos perfis anteriores. | Núcleo oficial no candidato. Remoção física incompleta. |
| Efeitos externos e ClickWhatsApp | Mantidas autorizações independentes de financeiro, SMTP, Evolution, inbox, despacho, workers e limpeza. O aviso global de validade do App não foi editado. | Preservado |
| Migrations | Master 174 mantido. Nenhum changeset renumerado, reescrito ou removido. | Preservado por necessidade histórica |
| CI e Infra | CI requer testes, gera artefato por SHA, metadados OCI e digest. Proposta local separa imagens históricas, retira deploy automático ligado ao workflow antigo e usa promoção manual por digest. Compose candidato substitui o segredo administrativo obsoleto pelo bootstrap opt-in. | Preparado localmente. Publicação e permissões ficam para 1.7.4.B. |

### Evidência e risco de remoção por repositório

| Repositório e componente | Consumidores verificados ou dependência | Evidência | Risco remanescente |
| --- | --- | --- | --- |
| Admin, shell e rotas duplicadas | Menu administrativo, URLs antigas, tickets e Analytics | Resolução de rotas, testes de navegação, Chrome e bundle de produção | Links publicados fora dos repositórios têm alcance desconhecido. Os aliases preservam os destinos identificados. |
| Backend, resumo antigo e `mrr` | Dashboard legado e snapshots usados pelo benchmark. O V2 consome endpoints independentes. | O contrato objetivo de suporte passou nos testes. O benchmark mantém o restante da comparação. | Integrações externas com DTOs descontinuados ainda precisam de inventário. |
| Admin e Backend, operações financeiras | Operadores que consultam pagamentos e aplicam ou removem benefícios manualmente | Contratos e interfaces preservados sob V2. A homologação local confirma checkout, confirmação e renovação, com responsabilidades distintas. | Reversões e aplicações manuais exigem decisão de produto antes da remoção. |
| Backend e App, Identidade ERP | Candidato oficial, desenvolvimento e branches históricas | Chrome, instalação limpa, cookies, revogação e testes de segurança. O candidato recusa emissão antiga. | A compatibilidade dos consumidores históricos ainda não autoriza retirar os emissores e filtros de todos os perfis. |
| Backend, leitura e decisão comercial | Cadastro, checkout, limites de acesso, consultas e regularização | Dois segmentos, checkout simulado e testes canônicos de cobertura. | Perfis anteriores e capacidades financeiras preservadas ainda possuem dependências do código histórico. |
| Backend, migrations | Instalação vazia e histórico do schema | Migrations e reinício em PostgreSQL 14.17 e 16.6 | Remover ou modificar changesets pode comprometer os checksums e a instalação. |
| App, Infra e branches históricas, imagens e publicação | Build do App, seleção de imagem na Infra e referências históricas de Banners e Perfis | YAML, suítes e Compose validados localmente | Confirmar consumidores históricos, proveniência e permissões do registry antes de qualquer mudança remota. |

## Consumidores e configuração

- **App oficial.** Cadastros e login pela API de Identidade persistida. O candidato de produção seleciona esse modo sem meta HTML. O desenvolvimento conserva a seleção usada por fixtures e referências anteriores.
- **Landing da Gráfica.** Ofertas e planos públicos preservados. O link de aquisição usa `/authentication/registro-gestor`. A rota do App segue disponível. O banco novo apresentou oferta com cadastro integrado, revisão 1 e trial de 20 dias.
- **Site público e ClickTV.** Resolução de site e sessão do dispositivo têm contratos próprios. As suítes locais passaram. A homologação de dispositivo físico e serviços externos não foi repetida.
- **Históricos.** Perfis e permissões do App principal incluem o commit histórico de perfis. Banners tem rota e componentes vigentes no App principal e difere da ramificação histórica em implementação e cobertura. As suítes locais passaram com 464 testes em Perfis e 486 em Banners. A incorporação de todas as diferenças de Banners e a existência de consumidores externos continuam pendentes de prova. A decisão de arquivar depende também de confirmar a proveniência da imagem vigente.
- **Configuração.** `CLICKMANAGER_IDENTIDADE_ERP_ISOLADA`, `BILLING_NUCLEO_CONTRATOS_HABILITADOS` e `BILLING_NUCLEO_JORNADA_HABILITADA` continuam disponíveis fora do perfil de instalação. Selecionam arquitetura nos ambientes anteriores. `BILLING_NUCLEO_FINANCEIRO_HABILITADO` e `CLICKMANAGER_IDENTIDADE_ERP_EMAIL_HABILITADO` continuam sendo controles independentes de efeitos externos, desligados por padrão. O Compose candidato mantém bootstrap desligado por padrão. [Configuração e dados úteis](../../../clickmanager-backend/docs/platform/instalacao-recorte-1-7-4-a.md)

## Validação da instalação

Em PostgreSQL 16.6 vazio, o Backend aplicou o master e iniciou com o perfil oficial. O histórico ficou com 328 entradas em 329 definições, com uma pré-condição histórica `CONTINUE`. O Admin passou por criação inicial, troca obrigatória, revogação e novo login com bootstrap desligado. Na fixture foram observados 177 produtos e 40 serviços da Biblioteca, três planos ativos e uma política vigente.

A instalação foi repetida em PostgreSQL 14.17 aarch64, em contêiner descartável, com `C.utf8`. O Liquibase avaliou as 329 definições, com 328 registros no histórico. A aplicação reiniciou com bootstrap desabilitado e aceitou a senha alterada. Biblioteca, planos, política de 20 dias e cadastro nos dois segmentos foram confirmados nesse mesmo banco.

Gráfica e Depósito cadastrados na jornada oficial tiveram experimentação regular, sem conciliação legada pendente. Foram exercitados cliente, catálogo, orçamento, pedido, recebimento para Gráfica, estoque para Depósito, Minha conta, suporte, auditoria e revogação. A Biblioteca foi importada por Gráfica e recusada para Depósito. A jornada comprovou a oferta com emissão desligada e, em ensaios de loopback nos dois majors, compra inicial, replay idempotente e renovação. A cobertura das fronteiras de tolerância e bloqueio vem dos testes de Assinaturas em PostgreSQL. O SMTP e o Google externos permanecem pendentes.

Os seeds acima são referência do schema. A aprovação de quais planos e conteúdo de Biblioteca vão para a primeira base oficial é atividade própria. Para preservar conteúdo posterior de desenvolvimento, inventarie e exporte somente o que tiver autorização e prove compatibilidade em cópia. Nenhum dado de desenvolvimento entrou no ensaio de banco limpo.

### Evidências

- [Dashboard V2 em desktop](evidencias/recorte-1-7-4-a/dashboard-1440.png) e [em celular](evidencias/recorte-1-7-4-a/dashboard-390.png).
- [Biblioteca em tablet](evidencias/recorte-1-7-4-a/biblioteca-820.png) e [onboarding do ERP em celular após login persistido](evidencias/recorte-1-7-4-a/erp-390.png).
- [Resultados verificados por cenário](evidencias/recorte-1-7-4-a/validacao.md).

## Regressão e redução

| Projeto | Antes → depois | Build |
| --- | --- | --- |
| Backend | 1.866 → 1.866, incluindo 159 de arquitetura e fixtures PostgreSQL. Sem falhas ou ignorados na rodada final. | JAR de produção aprovado. |
| Admin | 189 → 191, mais a checagem de ícones. Quatro testes cobrem aliases e destino seguro. Dois casos exclusivos do menu/rota removidos saíram. | Bundle inicial passou de 869,90 para 566,56 kB, redução de cerca de 35%. |
| App | 2.177 → 2.177. O código do aviso de validade permaneceu íntegro. | Bundle oficial criado com Identidade persistida. |
| Infra | 52 → 54. Inclui default do bootstrap, seleção por digest e recusa de alteração combinada na promoção seletiva. | Compose estrutural aprovado. |
| Landing, Site público e ClickTV | 33, 78 e 39 testes aprovados, respectivamente. Player legado também verificado. | Código desses componentes preservado. |

Os 1.707 testes padrão e PostgreSQL do Backend e os 159 de arquitetura passaram com `./mvnw -o test`, seguidos de `./mvnw -o -DskipTests package`. Angular usou `npm test -- --watch=false --browsers=ChromeHeadless` e build de produção. A Infra usou `bash scripts/validate.sh local` e `python3 -m unittest discover -s tests -v`. Os workflows candidatos foram inspecionados localmente, sem execução em CI remoto. A baseline tem um novo destino inicial, um shell administrativo ativo e um contrato legado de resumo a menos. Os controles comerciais, de identidade e as flags de transição que ainda servem outros perfis seguem no código.

No commit de código do Admin, 51 arquivos afetados resultaram em 155 adições e 7.482 remoções. No Backend, 13 arquivos tiveram 73 adições e 638 remoções. O maior volume vem das rotas do shell e telas removidas, além dos cálculos usados pelo resumo antigo. A transferência das operações financeiras para o shell V2 preserva sua responsabilidade e não conta como remoção de domínio.

## Gates

| Gate | Decisão |
| --- | --- |
| 1. Inventário do legado | **GO para as frentes verificadas.** Consumidores externos e código residual continuam no inventário. |
| 2. Admin V2 definitivo | **GO local.** Dashboard, deep links, autenticação e rotas em navegador. |
| 3. Retirada do shell legado | **GO local.** Shell e rotas ERP antigas retirados da composição. |
| 4. Identidade ERP definitiva | **GO no candidato de primeira instalação.** Sessão persistida, CSRF e revogação confirmados. |
| 5. Retirada da autenticação antiga | **NO-GO integral.** Implementações antigas continuam no código para perfis anteriores. |
| 6. Núcleo comercial definitivo | **GO no candidato local.** Trials, cobertura, checkout e renovação confirmados. |
| 7. Retirada do decisor comercial antigo | **NO-GO integral.** O modo de instalação seleciona o núcleo. A retirada de código e a política definitiva ainda estão pendentes. |
| 8. Biblioteca definitiva | **GO local.** Único catálogo administrativo e importação de Gráfica validada. |
| 9. Consumidores | **GO para regressões executadas.** Contratos públicos e suítes locais. Consumidores históricos não comprovados continuam em aberto. |
| 10. Flags e configurações | **GO para o candidato.** Controles de efeitos externos conservados. Flags de outros perfis continuam presentes. |
| 11. Segurança | **GO local.** Bootstrap individual, revogação, isolamento, CSRF e contratos com segurança executados. |
| 12. Pipelines | **GO para revisão local.** Tags por SHA, gate, digest e produtores separados. |
| 13. Instalação limpa | **GO local em dois bancos vazios**, PostgreSQL 14.17 e 16.6. |
| 14. PostgreSQL 14 | **GO local.** Master, collation, readiness, bootstrap, reinício e cadastro nos dois segmentos. |
| 15. Dados iniciais | **GO técnico.** Seeds identificados e exercitados em banco vazio. A seleção comercial oficial depende de aprovação. |
| 16. Preservação de dados úteis | **GO para o procedimento.** Exportação e transferência reais fora do ensaio. |
| 17. Regressão integral | **GO local.** Suítes e fixtures listadas passaram. |
| 18. Builds | **GO local.** Backend, Admin e App. |
| 19. Conclusão técnica do 1.7.4.A | **NO-GO integral.** Admin consolidado e instalação limpa comprovada. Restam a retirada física da autenticação e do decisor antigos e a decisão sobre operações financeiras. |
| 20. Preparação para 1.7.4.B | **GO para planejamento.** Nenhuma ação externa iniciada. |
| 21. Ativação operacional | **NO-GO.** |

O 1.7.4.B conserva PostgreSQL 14, backup, infraestrutura privada, proveniência e permissões de imagens, Google OIDC, SMTP, Asaas, Evolution, carga representativa, monitoramento, dispositivos físicos, política de reversões e confirmação de consumidores. Nenhum push, merge, deploy ou descarte de dados foi executado.

O ambiente descartável foi encerrado. A instância PostgreSQL 14 do ensaio foi retirada automaticamente. As duas instâncias nativas, o Backend, os proxies e o simulador de pagamentos foram parados. Os artefatos de teste permanecem em `/tmp/cm174a`.

## Commits locais

| Repositório | Branch | Início | Commits do recorte |
| --- | --- | --- | --- |
| Backend | `feature/admin-v2-consolidado` | `ecfb34c6` | `e4631349`, `4074f201`, `de0f47d8` |
| Admin | `feature/admin-v2-consolidado` | `b68185a` | `1ad2157` e o commit deste relatório |
| App | `feature/admin-v2-consolidado` | `dffa4bc` | `bc9cf7f`, `b78fde1` |
| Infra | `feature/admin-v2-consolidado` | `ccc6936` | `5750909` |
| App Banners | `feature/padronizar-site-banners` | `0b984e9` | `9b49708` |
| App Perfis e Permissões | `feature/padronizar-perfis-permissoes` | `6b7d78f` | `37fd641` |
