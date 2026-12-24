# ClickManager Admin V2 · Recorte 1.1.3

O [AGENTS.md](../../AGENTS.md) é a fonte de instruções permanentes. Quatro [guias especializados](../standards) detalham a implementação. Este relatório registra o inventário, a consolidação e os exercícios de planejamento. Relatórios anteriores, evidências e benchmarks continuam disponíveis como histórico.

## Escopo e baseline

| Repositório | Branch e HEAD no início | Working tree |
|---|---|---|
| Admin | `feature/admin-v2-acabamento-1-1-2`, `21c7bd6f64961a6f12089bc35719ca4966b94a1a` | Ajustes locais de foco e senha, registro de ícone, utilitário de senha e auditoria arquitetural ainda sem versionamento. |
| Backend | `feature/admin-qualidade-informacoes-0-5`, `5c9ff55c35c0dfb582e59b054556fc0f37c30b4c` | `docs/README.md` modificado, documentos de auditoria e performance e `scripts/performance/` locais. |
| App | `fix/admin-seguranca-complementar-0-1-1`, `d2a0d277f976502a146268495017292c3d79ec10` | Limpa. |

O trabalho de documentação acontece em `docs/admin-v2-padroes-agents-1-1-3`, somente no Admin. Os relatórios de [segurança 0.1](../auditorias/admin-seguranca-critica-recorte-0-1.md), [proteção complementar 0.1.1](../auditorias/admin-seguranca-complementar-recorte-0-1-1.md), [identidade 0.2](../auditorias/admin-identidade-individual-recorte-0-2.md) e [recortes 1.x](.) foram preservados. No Backend, a trilha inclui auditoria 0.3, [performance 0.4](https://github.com/Code2YouLabs/clickmanager-backend/blob/5c9ff55c35c0dfb582e59b054556fc0f37c30b4c/docs/performance/admin-performance-recorte-0-4.md) e [dicionário 0.5](https://github.com/Code2YouLabs/clickmanager-backend/blob/5c9ff55c35c0dfb582e59b054556fc0f37c30b4c/docs/auditorias/admin-qualidade-informacoes-recorte-0-5.md), com os benchmarks no repositório de origem.

## Inventário e destino das skills

A pasta de trabalho original é `~/dev/ClickManager/`. O Admin tem raiz Git própria em `~/dev/ClickManager/clickmanager-admin/`. A busca pelo Admin incluiu arquivos versionados e locais, subdiretórios, instruções de agentes, configs, templates, scripts e referências. O Admin, o App e o Backend não tinham `SKILL.md` próprio nas árvores examinadas. No Admin também não existiam `AGENTS.md`, `AGENTS.override.md`, `.agents/` ou `.codex/`. O `~/.codex/AGENTS.md` inspecionado estava vazio, sem override encontrado. Não havia marcador de raiz ou nome alternativo de documentação nas chaves verificadas de `config.toml`. O diagnóstico de execução abaixo confirma o comportamento das duas raízes.

| Skill e localização | Gatilho e conteúdo | Recursos e dependências | Sobreposição ou conflito com Admin | Destino |
|---|---|---|---|---|
| `frontend-design`, `~/dev/ClickManager/.agents/skills/frontend-design/SKILL.md` | Nova interface ou reformulação. Brief, hierarquia, escala tipográfica, espaçamento, motion, texto funcional e revisão por captura. | `LICENSE.txt` no mesmo diretório. Fluxo descrito no Markdown. | Repete hierarquia, estados e inspeção de `design-taste-frontend`. Sua proposta de escolher paleta e fonte do zero só cabe em trabalho sem identidade fixada. | Preservada no diretório pai. O Admin incorpora hierarquia, legibilidade, finalidade do texto e revisão visual nos próprios guias. |
| `adapt`, `~/.codex/skills/adapt/SKILL.md` | Adaptação entre tamanhos e modos de entrada. Reflow, largura disponível, toque, teclado, redução progressiva de conteúdo e distinção entre viewport emulado e aparelho. | Markdown com referência a `adapt.native.md` e fluxo `impeccable polish`. A pasta local contém apenas o Markdown. O Admin não usa essas dependências. | Sugestões genéricas de breakpoints, navegação inferior e barra horizontal no tablet divergem da gaveta contextual já aprovada. | Preservada no escopo pessoal. O Admin incorpora testes de densidade, toque, teclado, reflow e natureza da evidência. |
| `design-taste-frontend`, `~/.codex/skills/design-taste-frontend/SKILL.md` | Design, revisão e acabamento de sites e telas de app. Usa fluxo dedicado a telas operacionais, crítica e inspeção em navegador. | `references/`, `library/`, `assets/`, `evals/`, scripts de direção, lint, inspeção, cenas e coleta de imagens. Os scripts principais usam Node 22+ e navegador Chromium para inspeção. A coleta de imagens usa rede. | A inspeção e a crítica reforçam a homologação. Sorteio de direção, estilos obrigatórios e tratamento de página pública não constituem padrão do Admin. Sobrepõe outras skills na revisão, mas fornece ferramentas próprias. | Preservada no escopo pessoal. O Admin incorpora a inspeção responsiva e o uso de conteúdo útil, sem criar dependência do inspetor. |
| `landing-page-design`, `~/.codex/skills/landing-page-design/SKILL.md` | Landing pages e, pelo gatilho amplo, demais interfaces. Proposta, CTA, tipografia, espaçamento, bordas, ícones, motion e estados. | Markdown com referência externa a `redesign-existing-projects`. Sem scripts ou templates locais no diretório. | Hero, prova social, CTA de conversão, fontes restritas, bibliotecas de ícones alternativas, navegação flutuante e scroll reveal conflitam com telas operacionais, Plus Jakarta Sans, Tabler e Deep Teal. Foco, rótulos, feedback e clareza textual são úteis. | Preservada no escopo pessoal. O Admin incorpora somente os pontos aplicáveis em design, componentes e validação. |

As três skills de design pessoais e a skill do diretório pai tiveram seus `SKILL.md` lidos integralmente. As skills do sistema e utilitários de plugins são externas ao Admin. O inventário de origem também identificou bundles de documentos, planilhas, apresentações, PDF, Pages, Canva, Sites, Visualize, templates, gerenciamento de plugins e Work Pets. Eles permanecem nos seus próprios escopos. A skill de documentação oficial foi usada para a checagem do Codex. Nenhuma dessas fontes é uma dependência para ler o padrão do Admin.

**Nenhuma skill removida.** O Git do Admin não contém skill redundante de propriedade exclusiva. Arquivos pessoais e a skill da pasta pai atendem outros escopos. Recursos e licenças externos permaneceram nas suas origens. A busca nos scripts, workflows e documentação versionada não encontrou dependência desses quatro diretórios de skill para operar ou validar o Admin.

## Estrutura final e conflitos resolvidos

- [AGENTS.md completo](../../AGENTS.md), com 106 linhas. O arquivo foi mantido abaixo da faixa sugerida porque o detalhe técnico está nos quatro guias.
- [Arquitetura e contratos](../standards/arquitetura-e-contratos.md) reúne navegação, isolamento, requisições, semântica, performance e segurança.
- [Design System](../standards/design-system.md) e [Catálogo](../standards/componentes.md) registram tokens, composição, APIs reais, formulários, feedback e formatação.
- [Validação](../standards/validacao.md) reúne comandos reais, critérios de evidência e verificações proporcionais.
- [README](../../README.md) indica o ponto de entrada e usa instalação reprodutível. A nota antiga que indicava dependências públicas foi atualizada no [procedimento de pacotes privados](../private-package-consumption.md).
- Os relatórios 1.0, 1.1, 1.1.1 e 1.1.2 receberam uma nota de historicidade. A descrição de navegação do Recorte 1.1 corresponde à entrega original. Para a arquitetura híbrida em vigor, consulte o guia normativo. Evidências e resultados históricos foram preservados.
- Na entrega 1.1.3, a auditoria arquitetural original permaneceu local. A consolidação posterior incorporou o [relatório histórico](../auditorias/admin-v2-auditoria-completa.md). Algumas propostas ali precedem as políticas atuais de identidade, filtros e shell.

## Exercícios de planejamento

### A · Pagamentos de uma empresa

Uma futura rota filha se encaixa no shell existente e usa a empresa confirmada pelo contexto. Começaria pela lista ou por seções com `V2Secao` e `V2Badge`, usando uma faixa de indicadores apenas se houver resumo empresarial real. O controlador global de pagamentos atual expõe busca, status e página em `GET /api/admin/pagamentos`, sem parâmetro de empresa nessa lista. O contrato contextual precisaria de decisão específica antes de implementar. A validação cobriria vínculo do pagamento no Backend, filtros, loading, vazio, erro, exclusão de respostas de outra empresa, navegação direta e grade responsiva.

### B · Listagem de usuários de uma empresa

Confirmaria um contrato administrativo com vínculo empresarial, paginação, filtros permitidos e semântica de usuário habilitado. `/api/admin/usuarios` é de contas administrativas. Adoção oferece jornadas de usuários habilitados e atende outro propósito. A listagem aplicaria `V2Busca`, painel lateral, `V2Estado` e a estrutura de `V2Tabela` após adaptar seus rótulos específicos de empresa. Os testes cobririam busca explícita, página, cancelamento, vazio/erro, link acessível quando disponível e preservação do contexto em desktop e celular.

### C · Formulário administrativo

A referência é o dialog Material de Administradores com formulário reativo tipado, rótulos, validação, bloqueio de envio duplicado e alerta em linha. Reutilizaria feedback de sucesso pelo `ToastrService` e confirmação simples por `ConfirmDialogComponent` quando o contrato permitir. Alterações sensíveis exigiriam os controles específicos de identidade, confirmação e auditoria. Validaria estado pendente, falha do Backend, teclado, restauração de foco e ausência de segredos em estado persistente ou mensagens.

Os três exercícios validam a capacidade de localizar as decisões a partir do AGENTS. Nenhuma rota, contrato ou funcionalidade foi implementada.

## Descoberta e validação

O `codex debug prompt-input` do binário local `0.166.0-alpha.6` mostrou o conteúdo completo do AGENTS após sua criação quando o diretório corrente era a raiz Git do Admin. A mesma execução na pasta pai não carregou o AGENTS do Admin e tornou visível a skill `frontend-design`. As três skills pessoais apareceram nos dois contextos. O teste usou apenas o diagnóstico local do contexto, sem pedir resposta ao modelo. A sessão desktop atual já tinha sido iniciada no workspace pai, portanto a injeção em uma nova sessão gráfica não foi testada. [Descoberta de instruções](https://learn.chatgpt.com/docs/agent-configuration/agents-md) · [Escopos de skills](https://learn.chatgpt.com/docs/build-skills) · [Pasta primária no desktop](https://learn.chatgpt.com/docs/projects?surface=app)

A verificação estática confirmou 106 destinos novos ou alterados, incluindo os caminhos locais e os documentos do Backend no commit de referência. Os valores dos nove tokens Deep Teal e os seletores do catálogo foram comparados ao código. Os exemplos de componentes apontam para consumidores existentes ou usam as entradas e saídas declaradas nas classes. O comando de compilação SCSS documentado gerou CSS e os 5 testes do verificador de ícones passaram. A suíte Angular e a homologação visual do recorte anterior permanecem como evidência histórica. Esta entrega documental foi validada pelo diff de código e pelos diagnósticos listados acima.
