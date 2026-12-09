# Consolidação da skill oficial do Admin

A skill [clickmanager-admin-design](../../.agents/skills/clickmanager-admin-design/SKILL.md) atende tarefas de interface no repositório do Admin. Seu fluxo vai da necessidade operacional à validação e documentação. Empresas é a referência de diretório e a Visão comercial é a referência de leitura analítica. As regras obrigatórias ficam no [AGENTS.md](../../AGENTS.md), e os guias vigentes são [Design System](../standards/design-system.md), [Componentes](../standards/componentes.md), [Arquitetura e contratos](../standards/arquitetura-e-contratos.md) e [Validação](../standards/validacao.md).

A consolidação consultou os relatórios 1.0, 1.1, 1.1.1, 1.1.2, 1.1.3, 1.2.2, 1.2.4, 1.2.4.1 e 1.2.4.2, com conferência no código. O catálogo registra os componentes disponíveis no commit. A implementação comercial em andamento no workspace já usa a composição com a lista e o painel lateral em mais fluxos. As alterações locais desses fluxos foram preservadas.

## Skills analisadas

| Skill e origem | Ativação e materiais | Aproveitado | Descartado |
|---|---|---|---|
| `frontend-design`, workspace pai, `.agents/skills` | Criação de interfaces. Guia Markdown e licença, sem scripts ou runtime próprio. | Intenção clara, acabamento e revisão do conjunto. | Escolher outra paleta, tipografia ou linguagem visual para cada tarefa. |
| `design-taste-frontend`, pessoal, `~/.codex/skills` | Criação e revisão de páginas e aplicações, incluindo painéis. Referências de telas, biblioteca de exemplos, assets e scripts de inspeção, lint, imagens e direção visual. Os scripts usam Node 22+ e, conforme o fluxo, Chromium e rede. | Densidade tabular, estados explícitos e revisão da interface renderizada. | Sorteio de direção visual, restrições externas ao menu Deep Teal e quotas de imagens ou movimento. |
| `landing-page-design`, pessoal, `~/.codex/skills` | Gatilho amplo para UI e componentes. Guia e referências sobre landing pages e redesign, sem scripts próprios no pacote analisado. | Rótulos de ação específicos, foco e feedback de erros. | Estruturas de conversão, hero, storytelling, efeitos de entrada e substituição da tipografia e dos ícones aprovados. |
| `adapt`, pessoal, `~/.codex/skills` | Adaptação entre telas e tipos de entrada. Guia Markdown, com orientação para material nativo e etapa posterior de acabamento. | Largura útil, preservação das ações e verificação de toque e teclado. | Breakpoints, navegação inferior e fluxo de revisão genéricos impostos a todas as telas. |

Hierarquia, foco, legibilidade, responsividade e revisão já estavam nos guias do Admin. A skill reúne esses pontos em um fluxo curto e remete aos documentos em vez de repetir as regras. Os scripts das skills analisadas ficaram fora dos testes.

## Descoberta e uso por diretório

O inventário `skills/list` do App Server, com `forceReload`, e o diagnóstico `codex debug prompt-input` foram executados com Codex CLI `0.166.0-alpha.6`. A busca de instruções parte do diretório de execução. Os dois diretórios avaliados têm catálogos diferentes. [Skills](https://learn.chatgpt.com/docs/build-skills) · [AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) · [App Server](https://learn.chatgpt.com/docs/app-server)

| Diretório inicial | Instruções no contexto inicial | Inventário ativo |
|---|---|---|
| Raiz de `clickmanager-admin` | AGENTS.md do Admin presente. | Skill oficial descoberta e habilitada, sem erro de leitura. As três skills pessoais também estavam habilitadas. `frontend-design` do diretório pai estava ausente. |
| Pasta pai `ClickManager` | AGENTS.md do Admin ausente. | `frontend-design` do workspace e as três pessoais habilitadas. Skill oficial ausente do catálogo inicial. |

Uma skill **descoberta** aparece no inventário. Uma skill **disponível** está habilitada. A skill é **selecionada** pela tarefa ou pelo agente. A **leitura efetiva** foi comprovada pelos comandos de abertura do arquivo e pelas orientações aplicadas no exercício.

As quatro skills genéricas vieram dos caminhos de workspace e de usuário acima. A investigação incluiu as configurações do Codex, os plugins e as instruções ancestrais. As descrições amplas das skills pessoais tornam suas sugestões elegíveis para tarefas de UI. Em um teste temporário, `[[skills.config]]` com `enabled = false` no `.codex/config.toml` do Admin deixou as skills pessoais habilitadas no inventário, inclusive com o App Server iniciado na raiz do Admin. A configuração experimental foi retirada. A estratégia adotada é a regra do AGENTS.md. A partir da pasta pai, leia explicitamente o AGENTS.md do Admin e abra a skill pelo caminho indicado nele. O controle é comportamental. [Configuração do Codex](https://learn.chatgpt.com/docs/config-file/config-reference)

## Exercícios em sessões novas

As duas sessões foram efêmeras, em sandbox somente leitura, com `gpt-6.2-sol`. Os prompts descreveram as tarefas sem nomear a skill oficial. Os registros de execução confirmaram a leitura dos arquivos.

| Cenário | Evidência |
|---|---|
| Admin · planejar diretório responsivo | A sessão leu `.agents/skills/clickmanager-admin-design/SKILL.md` e consultou os guias e o diretório de Empresas. Propôs cabeçalho, busca explícita, filtros laterais, paginação desktop e **Ver mais** no celular. A oficial foi a única skill lida. |
| Pasta pai · indicador publicado pelo Backend | A sessão abriu primeiro `clickmanager-admin/AGENTS.md`, depois leu a skill oficial pelo caminho explícito. Conferiu `GET /api/admin/comercial/indicadores` e o campo `carteira.TRIAL_REGULAR` no código do Backend. Propôs a composição já usada pela Visão comercial. A oficial foi a única skill lida. |

A branch do Admin recebeu a skill, este relatório e os ajustes em AGENTS.md, README.md, catálogo e Design System. O exercício foi uma validação do processo em leitura, sem mudanças funcionais ou chamadas à API.
