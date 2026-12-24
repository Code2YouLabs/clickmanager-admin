# Gestão e suporte no Admin V2 · Recorte 1.3

## Rotas e operações

| Área | Rota | Operações disponíveis |
|---|---|---|
| Usuários | `/v2/empresas/:empresaId/usuarios` | Busca paginada por identificador, nome, e-mail e perfil. Filtros de habilitação e de propriedade. Diagnóstico individual em painel lateral. |
| Chamados globais | `/v2/chamados` | Busca por assunto ou identificador, filtros, ordenação, vínculo com a empresa e painel de atendimento. |
| Chamados da empresa | `/v2/empresas/:empresaId/chamados` | A mesma lista e o mesmo painel com escopo obrigatório. Resposta pública, nota interna, mudança de situação, encerramento e reabertura. |
| Atividades globais | `/v2/atividades` | Busca por título, empresa ou autor. Filtros de tipo, responsável administrativo e período. |
| Atividades da empresa | `/v2/empresas/:empresaId/atividades` | O mesmo histórico e filtros com escopo obrigatório. Registro de acompanhamento realizado em painel lateral. |
| Visão geral | `/v2/empresas/:empresaId/visao-geral` | Chamados em aberto, último acompanhamento e atalhos. O indicador de usuários habilitados permanece no resumo já existente. |

As rotas legadas de Chamados e Atividades continuam acessíveis. O menu contextual agrupa Usuários, Chamados e Atividades em **Gestão e suporte**. Na troca de empresa, filtros de pesquisa permanecem e seleção e índice de página são limpos. A lista cancela requisições antigas e a Visão geral carrega o resumo de gestão de forma independente.

## Owners e contratos

- **Identidade** publica a consulta paginada do vínculo empresarial e o diagnóstico do perfil. **Empresa** publica situação cadastral e nomes em lote. **Assinaturas** responde pelo acesso comercial conforme a política operacional existente.
- **Atendimento** segue responsável por transições, conversa e separação público/interno. Usa `GET /api/admin/suporte/chamados` e `GET /api/admin/empresas/{empresa}/chamados`. Em ambos, `/{id}`, `/{id}/historico`, `/{id}/mensagens` e `/{id}/status` seguem o mesmo contrato. O filtro contextual prevalece sobre parâmetros de consulta. Em mudanças de situação iniciadas no V2, a situação anterior protege contra operações concorrentes.
- **Administração** já mantém o feed de eventos operacionais. O acompanhamento manual usa esse mesmo recurso com tipo próprio, categoria, data realizada e autoria administrativa. O endpoint legado `GET /api/admin/atividades?limite=` preserva o formato. Os endpoints paginados são `GET /api/admin/atividades/pagina` e `GET /api/admin/empresas/{empresa}/atividades`. O segundo também aceita `POST` para registro contextual.
- `GET /api/admin/empresas/{empresa}/usuarios/{id}` exige o vínculo entre os dois identificadores. `GET /api/admin/empresas/{empresa}/gestao/resumo` entrega a contagem de chamados em aberto e o último acompanhamento manual.
- A auditoria individual existente registra resposta, situação e atividade, com empresa, recurso, ator e correlação. Registra o resultado e o estado anterior quando fornecido pelo V2. A transação de escrita abrange a auditoria. O texto das conversas e dos acompanhamentos fica fora dos metadados de auditoria.

A migration 169 acrescenta autoria administrativa ao atendimento, autoria e categoria ao acompanhamento e índices para consulta empresarial e histórico de chamados. Ela preserva eventos e mensagens legados.

## Decisões de segurança e limites

- **Usuários**. O modelo tem um único `empresa_id` por registro de usuário. Ele não oferece o modelo de múltiplos vínculos. O JWT de cliente é stateless e não tem revogação individual durável. A reativação poderia devolver validade a um token antigo ainda vigente. Por isso a gestão do V2 permanece em consulta. O proprietário e os demais usuários ficam protegidos de alterações administrativas por essas rotas. Administradores da plataforma usam outro domínio.
- **Recuperação**. O fluxo oficial envia a recuperação ao e-mail da conta. O login Google consulta identidade por e-mail e não grava um método por conta que permita ao Admin determinar aplicabilidade da recuperação. O V2 não aciona recuperação e não publica tokens. Data de criação do usuário, último acesso comprovado, método por conta e sessões são indisponíveis nas fontes atuais.
- **Atendimento**. O domínio atual oferece situação, categoria, prioridade e conversa. Anexos, atribuição a agente e notificações externas de resposta não têm contrato neste fluxo. O histórico do painel apresenta as transições administrativas registradas, com até 100 operações. Notas internas continuam invisíveis ao cliente. Respostas públicas preservam no App o rótulo institucional.
- **Atividades**. Acompanhamento manual pode descrever contato, demonstração, acompanhamento ou observação. A associação de Leads continua no fluxo existente e pode ser consultada onde o vínculo já existe. Agenda futura, cancelamento e edição exigiriam um lifecycle próprio e ficaram fora do recorte. O feed distingue acompanhamento, suporte, comercial, onboarding, acesso e deploy.

## Componentes

As telas compõem `V2CabecalhoPagina`, `V2AcaoCabecalho`, `V2Lista`, `V2Busca`, `V2FerramentasFiltro`, o painel de filtros existente, `V2Badge`, `V2Estado`, `V2Secao`, `PainelLateral` e o painel de detalhe reutilizável. O desktop usa o paginador oficial e o mobile usa **Ver mais**. Os formulários de atendimento e acompanhamento são conteúdo de domínio dentro do painel oficial.

## Validação

A execução partiu de `feature/admin-v2-consolidado` em Backend `dac5f125`, Admin `854bc9c` e App `580c2d9`. O App mantém o mesmo código. A suíte ampla anterior registrou 22 falhas idênticas antes e depois do Recorte 1.4.1. Neste recorte, os testes focados de suporte e aviso de validade passaram. Na suíte ampliada do Backend, a dependência histórica do diretório em `IndicadoresComerciaisSql` e os dois testes de webhook sem o bean `NucleoComercialApi` voltaram a aparecer.

A homologação usa exclusivamente localhost, PostgreSQL descartável e dados sintéticos. O roteiro cobre login individual, isolamento de empresas, paginação, consulta fora do escopo, histórico, autoria, mudança de situação, privacidade da nota, registro de acompanhamento, resumo e App.

### Resultados observados

- Backend compilado e 20 testes focados de Atendimento, Identidade e arquitetura aprovados. A migration 169 rodou em PostgreSQL 16 e o Backend serviu as rotas de produção no ambiente isolado.
- Admin com 187 testes aprovados, ícones verificados e build de produção concluído com compilação dos estilos. O teste do recorte confirmou o cancelamento da consulta anterior após trocar de empresa, além da pesquisa e paginação na URL.
- App com 31 testes focados aprovados e build de produção concluído. No navegador, o App real mostrou a resposta pública e ocultou a nota interna.
- A API confirmou que requisições com usuário ou chamado de outra empresa retornam 404 e que o bearer do cliente não acessa a rota administrativa. A empresa contextual prevaleceu sobre o parâmetro adulterado. A chamada obsoleta de mudança de situação retornou 409. As rotas legadas de listagem preservaram seus contratos.
- Duas operações foram exercitadas com a auditoria forçando erro em PostgreSQL descartável. O Backend reverteu a alteração de situação do chamado e a inclusão do acompanhamento.
- Em Chrome, foram inspecionados 1440 × 900, 1024 × 768 e 390 × 844. A base tinha 23 chamados em uma empresa e nenhum na outra. Foram exercitados lista, **Ver mais**, filtro lateral, registro de acompanhamento e mudança da lista global para o contexto da empresa.

### Evidências integradas

| Cenário | Captura |
|---|---|
| Usuários e diagnóstico | [Lista desktop](evidencias/admin-v2-recorte-1-3/usuarios-desktop.png) · [Detalhe](evidencias/admin-v2-recorte-1-3/usuario-diagnostico-desktop.png) |
| Atendimento | [Chamado global](evidencias/admin-v2-recorte-1-3/chamado-global-desktop.png) · [Tablet](evidencias/admin-v2-recorte-1-3/chamados-1024.png) · [Mobile](evidencias/admin-v2-recorte-1-3/chamados-390.png) · [Filtros mobile](evidencias/admin-v2-recorte-1-3/chamados-filtros-390.png) · [Estado vazio](evidencias/admin-v2-recorte-1-3/chamados-vazio-390.png) |
| Acompanhamento | [Formulário](evidencias/admin-v2-recorte-1-3/atividade-registro-desktop.png) · [Atividades mobile](evidencias/admin-v2-recorte-1-3/atividades-390.png) · [Resumo da empresa](evidencias/admin-v2-recorte-1-3/empresa-resumo-desktop.png) |
| App | [Resposta pública no chamado](evidencias/admin-v2-recorte-1-3/app-resposta-publica.png) |

## Decisão

| Etapa | Resultado |
|---|---|
| Conclusão técnica | **GO** para os contratos descritos |
| Homologação controlada | **GO** no ambiente isolado |
| Ativação operacional | **NO-GO** nesta entrega |

O trabalho tem commits locais separados no Backend e no Admin. A homologação do App usa a árvore preexistente.

A evolução proposta da segurança de usuários é apresentada no [guia de integração do Admin V2](admin-identidade-sessoes-guia-recorte-1-3-1-0.md).
