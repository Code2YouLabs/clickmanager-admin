# Admin V2 · Gestão comercial · Recorte 1.2.2

Este relatório registra a entrega original. Para novas alterações, use o [padrão visual vigente do núcleo comercial](../standards/design-system.md#núcleo-comercial) e o [catálogo de componentes](../standards/componentes.md).

O Admin ganhou cinco destinos comerciais globais e quatro páginas contextuais. O shell Deep Teal continua com navegação dupla no desktop e gaveta única no mobile. O diagnóstico identifica o núcleo comercial durante a transição. Diretório e visão geral identificam a assinatura legada e conservam a semântica dos indicadores existentes.

## Rotas e requisições

As rotas abaixo usam a autenticação individual do Admin. A API comercial tem base `/api/admin/comercial`.

| Rota | Requisições e comportamento |
|---|---|
| `/v2/experimentacao` | GET política e experimentações. PUT política mediante confirmação. Filtros por empresa, fase, conversão paga e datas de início. |
| `/v2/planos` | GET paginado de ofertas com tolerância. POST ou PUT de catálogo e tolerância em uma transação. PATCH de disponibilidade usa o CRUD legado. Exibe preço total e equivalente mensal. |
| `/v2/contratacoes` e `/v2/empresas/:empresaId/contratacoes` | GET paginado com fase, origem e titular. O detalhe consulta o recurso pelo par empresa e ID e mostra o snapshot. |
| `/v2/pagamentos` e `/v2/empresas/:empresaId/pagamentos` | GET paginado por titular e estado. Abrir um item consulta o detalhe e a evidência financeira contextual. O estado financeiro mantém a semântica retornada. |
| `/v2/beneficios` | GET do catálogo paginado. Cadastro, edição e disponibilidade reaproveitam as rotas auditadas de `/api/admin/cobranca-beneficios`. O formulário consulta o catálogo legado de planos somente ao abrir. |
| `/v2/empresas/:empresaId/beneficios` | GET paginado de aplicações. Exibe reserva, consumo, vigência, condição, plano e observação quando identificados. |
| `/v2/empresas/:empresaId/acesso` | GET resumo e histórico de concessões. Consulta individual sob demanda. POST de concessão usa chave estável no retry da mesma intenção. POST de revogação exige confirmação e motivo. |
| `/v2/empresas/:empresaId/visao-geral` | GET resumo comercial contextual. Cadastro, usuários, configuração, adoção, contato e recência reaproveitam o detalhe empresarial existente. |

Cada lista nova usa `pagina`, `tamanho`, `itens` e `temProxima`. O paginador simples exibe a página e a disponibilidade de anterior e próxima. Os filtros comerciais e a seleção de detalhes ficam na URL. O cliente cancela leituras anteriores, e a troca de empresa limpa seleção e página mantendo a seção. Consultas especializadas são feitas sob demanda. A identificação das empresas nas listas globais utiliza o ID publicado nos contratos.

A interface reaproveita **V2Tabela**, **V2Badge**, **V2Secao**, **V2Estado**, o painel lateral, os dialogs e o feedback Material, os formatadores oficiais e o contexto da empresa. Os indicadores, busca e painel do diretório continuam usando seus componentes compartilhados. As rotas antigas `/planos`, `/pagamentos` e `/cupons` continuam acessíveis a partir das páginas V2. A projeção legada de pagamento foi ajustada para excluir a leitura e a renderização de payload bruto.

## Operação e limites

Use PostgreSQL descartável, dados e credenciais sintéticos e um Backend na origem local esperada pelo Admin. Configure `BILLING_NUCLEO_CONTRATOS_HABILITADOS=true` nesse ambiente e mantenha `BILLING_NUCLEO_FINANCEIRO_HABILITADO=false`. O ambiente de homologação teve a base Asaas apontada para loopback sem serviço. O login do primeiro operador usou o bootstrap individual, seguido de troca obrigatória da senha e nova sessão. [Configuração e contratos Backend](../../../clickmanager-backend/docs/platform/assinaturas/integracao-e-contratos.md#extensões-administrativas-do-recorte-122)

- Aplicar ou revogar benefício no contexto V2 fica condicionado à compatibilidade das reservas com o fluxo legado. O histórico apresenta estados comprováveis e ausência de informação quando falta registro.
- Recebimento só aparece com evento válido da compra. Dados de parcelas, forma e vencimento seguem indisponíveis no detalhe. Isenção é contratação gratuita. O preço atual do catálogo permanece independente dos snapshots.
- O diagnóstico do núcleo e a assinatura legada são exibidos separadamente. O novo Admin não ativa acesso operacional, emissão, estorno ou cancelamento financeiro. A troca de indicadores globais e o dashboard ficam no plano já aprovado.
- O histórico de legado sem prova permanece identificado para conciliação. A migration 162 da etapa anterior é suficiente. Este recorte não inclui changeset adicional.

## Validação

A baseline `6874f55` passou com 161 testes Angular. A suíte do recorte passou com 165 testes no Chrome Headless, incluindo o cliente comercial. A checagem de ícones passou com cinco testes. A compilação SCSS isolada e o build de produção Angular foram concluídos. O build Java e a regressão selecionada do Backend foram aprovados. A suíte PostgreSQL passou com sete testes, incluindo paginação, filtros, vínculo de evidência, reservas, concorrência, snapshots e rollback de auditoria.

A validação HTTP usou o Backend real com PostgreSQL 16 descartável. Exercitou login, troca obrigatória, sessão revogada, diretório, política, edição atômica de plano, proteção de snapshots, trial regular e encerrado, tolerância, compra confirmada, pendente, gratuita e futura, cortesia, ausência de registro, ambiguidade legada, conciliação e vínculo. A repetição de uma concessão produziu uma única auditoria. A tentativa com os mesmos dados de identificação e dias diferentes foi rejeitada, e uma empresa diferente não obteve o detalhe.

Com os contratos novos desabilitados, o catálogo V2 respondeu 404 e o catálogo legado respondeu 200 com sessão válida. O Chrome Headless confirmou a navegação autenticada entre diretório, rotas globais e contexto, inclusive A → B → A. O painel lateral fechou por Escape e devolveu o foco ao botão. A publicação de política, a concessão e a revogação foram exercitadas na interface contra a API local. A edição de plano, a rejeição de tolerância inválida e a preservação de snapshots também foram verificadas pelo teste HTTP. As capturas usam dados sintéticos, sem overflow horizontal nas larguras examinadas.

| Largura | Evidência |
|---|---|
| 1920 | [Experimentação](evidencias/admin-v2-recorte-1-2-2/01-experimentacao-1920.png) · [Filtros laterais](evidencias/admin-v2-recorte-1-2-2/02-filtros-1920.png) |
| 1440 | [Planos](evidencias/admin-v2-recorte-1-2-2/03-planos-1440.png) · [Edição](evidencias/admin-v2-recorte-1-2-2/04-edicao-plano-1440.png) |
| 1280 | [Contratações](evidencias/admin-v2-recorte-1-2-2/05-contratacoes-1280.png) |
| 1024 | [Pagamento contextual](evidencias/admin-v2-recorte-1-2-2/06-pagamentos-contexto-1024.png) · [Benefícios](evidencias/admin-v2-recorte-1-2-2/07-beneficios-1024.png) |
| 768 | [Concessões](evidencias/admin-v2-recorte-1-2-2/08-concessoes-768.png) · [Confirmação](evidencias/admin-v2-recorte-1-2-2/11-confirmacao-concessao-768.png) |
| 390 | [Acesso](evidencias/admin-v2-recorte-1-2-2/09-acesso-390.png) · [Gaveta contextual](evidencias/admin-v2-recorte-1-2-2/10-gaveta-390.png) |

## Entrega e gates

Branch local comum `feature/admin-v2-comercial-1-2-2`. Baseline Admin `6874f55`, Backend `0bcb35ca` e App `d2a0d277`. Backend inclui o commit `0ec69aac`. App e landings foram preservados. As alterações locais preexistentes no Backend ficaram fora dos commits.

**GO para implementar e homologar a jornada de cliente do Recorte 1.2.3 em ambiente isolado.** A gestão contextual de benefícios permanece em consulta enquanto a escrita não tiver garantias de compatibilidade com o legado.

**NO-GO para ativação operacional.** Os gates do Recorte 1.2.1 sobre conciliação legada, Asaas e reversões continuam aplicáveis. O Recorte 1.2.3 permanece fora desta entrega.
