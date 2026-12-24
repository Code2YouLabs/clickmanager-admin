# ClickManager Admin

## Escopo

Este repositório implementa o painel administrativo global do ClickManager.
O ERP dos clientes é o ClickManager App. O ClickManager Backend fornece os contratos administrativos.

- Trabalhe no repositório e no escopo autorizados pela tarefa.
- Consulte o App como referência. Quando houver ganho concreto, adapte localmente código genérico e registre a origem.
- Uma biblioteca compartilhada, monorepo, import entre repositórios ou dependência entre frontends exige autorização específica.
- Confira primeiro se o Admin já tem um componente adequado. Regras empresariais do App exigem avaliação de contrato antes de qualquer adaptação.
- Use o shell V2 para toda navegação administrativa. Preserve deep links autorizados e capacidades comerciais ainda vigentes durante a consolidação.

## Fontes e precedência

Este arquivo reúne as instruções permanentes para o Admin.
Leia somente os padrões relacionados à tarefa e confira o código e os contratos efetivamente utilizados.
Relatórios de recortes, auditorias, benchmarks e capturas registram o estado de cada entrega.

| Assunto | Padrão vigente |
|---|---|
| Arquitetura, navegação, contratos, contexto, segurança e performance | [Arquitetura e contratos](docs/standards/arquitetura-e-contratos.md) |
| Deep Teal, composição, responsividade e acessibilidade | [Design System](docs/standards/design-system.md) |
| Componentes, formulários, dialogs, feedback e formatação | [Catálogo de componentes](docs/standards/componentes.md) |
| Testes, build e homologação | [Validação](docs/standards/validacao.md) |

## Skill oficial de interface

Para projetar, implementar, revisar ou validar interfaces do Admin, use exclusivamente [`$clickmanager-admin-design`](.agents/skills/clickmanager-admin-design/SKILL.md) como orientação de design. O AGENTS.md, a skill oficial e os documentos em `docs/standards/` definem os padrões do Admin. Use a skill para conduzir o processo e os guias para decidir identidade, componentes, arquitetura e validação.

O uso de skills externas de design, incluindo `frontend-design`, `design-taste-frontend`, `landing-page-design` e `adapt`, exige autorização explícita do usuário. Os padrões do Admin continuam sendo a referência nessa exceção.

Quando o trabalho partir do diretório pai, leia este AGENTS.md antes de agir no Admin. Abra o arquivo da skill pelo caminho acima se ela estiver fora do catálogo da sessão.

## Stack e organização

- Angular e Material 22, TypeScript 6, RxJS 7, Tailwind 4 via PostCSS e Sass/SCSS. Consulte `package.json` e o lockfile para versões.
- O bootstrap standalone está em `src/main.ts`. Os providers ficam em `src/app/app.config.ts`.
- `src/app/app.routes.ts` integra o V2 por lazy loading. Rotas, shell, páginas, modelos e cliente de empresas do V2 ficam em `src/app/v2/`.
- `pages/` e `layouts/` mantêm as telas e shells existentes. Consulte `components/`, `shared/`, `ui/` e `services/` antes de criar abstrações.
- Use componentes standalone no V2 e mantenha as convenções das áreas existentes. Preserve os imports exigidos pelos consumidores.
- Derive estado de leitura com signals e `computed`. Use os streams RxJS existentes para HTTP, cancelamento e estado assíncrono.
- Mantenha DTOs tipados junto do domínio. Siga os nomes do contrato e o vocabulário do módulo.
- Use estados locais explícitos de carregamento, sucesso e erro. Trate listas vazias e disponibilidade de nova tentativa.

## Identidade visual e composição

Deep Teal é o tema oficial. Seus papéis estão em [`_deep-teal.scss`](src/assets/scss/theme-variables/_deep-teal.scss).
Use os tokens nas folhas de estilo dos componentes e os overrides públicos do Material ao ajustar variantes.
Preserve a tipografia, a marca e a densidade de páginas administrativas existentes.

- Use [`V2CabecalhoPagina`](src/app/v2/v2-cabecalho-pagina.ts) como cabeçalho único das páginas do Admin V2. O diretório de Empresas é a referência. Informe o título, adicione contexto e ações quando úteis e projete indicadores quando houver dados identificáveis no contrato. Nas rotas de empresa, o componente contextual fornece o cabeçalho das páginas filhas.
- Use [`V2Lista`](src/app/v2/v2-lista.ts) nas listagens do Admin V2. Projete células, ferramentas e mensagens do domínio, use `V2Busca` para busca explícita e painel lateral para filtros. Preserve um link nativo por registro navegável. Use o paginador no desktop e o modo **Ver mais** no celular quando a fonte oferecer carregamento em lotes.
- Evolua cabeçalhos e listagens nos componentes compartilhados. Defina opções reutilizáveis para demandas recorrentes e reserve às páginas as ações, os dados e a lógica do domínio.
- Nas páginas comerciais do V2, use o paginador e o seletor de itens por página da `V2Lista` no desktop e **Ver mais** no celular. Use `V2FerramentasFiltro` e `V2Busca` para as operações que o contrato oferece. Abra detalhes de registros em painel lateral. Confira as nove rotas no [padrão vigente do núcleo comercial](docs/standards/design-system.md#núcleo-comercial).
- Use `V2Secao`, `V2Badge`, `V2Estado`, `V2Indicadores` e `V2Progresso` conforme o catálogo.
- Agrupe dados de leitura em seções com altura natural. Use `dl`, `dt` e `dd` quando os campos descrevem um objeto.
- Reutilize os ícones do registro Tabler. Verifique usos estáticos e dinâmicos com `npm run check:icons`.
- No Admin V2, use `PainelLateral` e `app-v2-painel-lateral` para fluxos sobre a página, incluindo formulários, filtros e confirmações. Mantenha a revisão e a confirmação no mesmo painel. Use cabeçalho Deep Teal com título, contexto quando necessário e botão de fechar. Reserve o corpo rolável para conteúdo e campos. Mantenha o rodapé fixo com ações secundárias antes de uma única ação principal. Preserve o retorno do foco ao fechar e evite modais centralizados nas telas novas ou revisadas.
- Em formulários, preserve rótulos, validação, indicação de envio, feedback e confirmação de operações sensíveis conforme o contrato.
- Mantenha informações essenciais e ações no celular. Decida o número de colunas pela largura útil com os menus abertos.
- Verifique foco visível, contraste, teclado, rótulos acessíveis, alvos de toque e movimento reduzido quando aplicável.
- Evite depender de hover ou cor para comunicar ação e estado. Em elementos expansíveis, exponha o estado ao leitor de tela.
- Permita a leitura de nomes, endereços, e-mails e valores longos. Confira quebra e largura mínima dos filhos de grid e flex.

### Reutilização de componentes visuais

- Consulte o [catálogo oficial](docs/standards/componentes.md) antes de implementar uma interação visual. Priorize o componente existente e evolua sua API de forma compatível quando houver necessidade recorrente.
- As páginas compõem os componentes e definem dados e navegação. Use tokens Deep Teal, controles Angular Material e estados oficiais. Evite padrões de apresentação isolados e variantes de cor ou estilo arbitrárias.
- Um novo componente reutilizável precisa de responsabilidade visual não atendida e uso concreto além da tela que o motivou. Registre o componente no catálogo e valide os consumidores existentes ao criar ou alterar um componente compartilhado.

## Navegação e contexto empresarial

- Fora da empresa, o menu global desktop respeita a preferência do usuário.
- Dentro da empresa, conserve o trilho global de ícones, o painel contextual mais claro e o acesso às rotas globais.
- Em telas de até 900 px, uma gaveta apresenta a navegação do contexto atual. Preserve a ação de troca, a identificação, Minha conta e Sair.
- Mantenha rotas contextuais como links. Acrescente apenas destinos existentes e autorizados.
- Preserve busca, filtros e paginação na URL ao entrar, trocar empresa e voltar ao diretório. A troca mantém a página contextual quando disponível.
- A URL determina a empresa selecionada. A seleção administrativa não concede acesso nem muda o tenant do ERP.
- Ao mudar o ID, descarte o dado anterior imediatamente e cancele a consulta antiga. Uma resposta de A jamais preenche B.
- Reutilize o detalhe confirmado entre páginas da mesma empresa. Carregue recursos especializados somente quando acessados.
- Valide entrada direta, histórico, A → B → A e respostas atrasadas quando mexer no contexto.

## Contratos e performance

- Confirme rota, DTO, filtros e semântica no contrato real do Backend. Use `ApiService` e o cliente tipado da área.
- Cadastro, assinatura, financeiro, configuração, onboarding, ativação, tipo, usuários e recência são dimensões independentes.
- Preserve estados gravados, zero válido, informação ausente, não aplicável e não determinada.
- Exiba preço de tabela como preço de tabela. Recência descreve eventos registrados e usuários habilitados descrevem habilitação.
- Onboarding ignorado não conclui configuração. Uma data de trial passada não muda o estado retornado de assinatura.
- Formate moeda, datas, telefone, CNPJ e rótulos somente na apresentação.
- Use pesquisa explícita, filtros e paginação no servidor. A edição temporária de filtros fica local até aplicar.
- Reaproveite os dados já carregados para indicadores locais, expansões e formatação. Carregue resumo global independentemente da página.
- Preserve o carregamento sob demanda. Evite consulta de detalhes para cada linha, carga da base inteira, polling e caches sem necessidade demonstrada.
- Preserve o opt-in `LOCAL_HTTP_LOADING` onde há indicador local e o comportamento global dos demais consumidores.

## Segurança

- Preserve identidade administrativa individual, autenticação, revogação, troca obrigatória de senha e auditoria administrativa.
- Preserve o acesso integral dos administradores plenamente autenticados conforme a política atual.
- Granularidade de permissões e impersonação exigem uma decisão específica e ficam fora do fluxo atual.
- Preserve as fronteiras do bearer administrativo. Use o fluxo central de autenticação e os endpoints protegidos validados pelo interceptor.
- Para uma operação contextual, exija autorização e vínculo da entidade com a empresa no Backend. A validação visual e a URL são insuficientes.
- Trate 401 como sessão inválida quando aplicável, 403 como acesso negado e 404 como recurso ausente.
- Preserve a confirmação, reautenticação e auditoria que cada contrato exige. Evite segredos em respostas, logs, exemplos, testes e evidências.
- Bootstrap é uma operação transitória do Backend. O login normal usa contas persistidas.

## Trabalho e entrega

1. Leia as instruções aplicáveis e as referências relacionadas à tarefa.
2. Registre a branch e o estado local. Preserve alterações preexistentes e revise o índice antes do commit.
3. Inspecione o código, os componentes reutilizáveis e os contratos. Limite a implementação ao objetivo autorizado.
4. Execute verificações proporcionais ao risco e documente os comandos e resultados observados.
5. Ao alterar UI, revise em desktop e celular, teste teclado e estados e identifique se a evidência é simulada ou integrada.
6. Ao alterar funcionalidade, rode regressões relevantes e o build conforme o [guia de validação](docs/standards/validacao.md).
7. Atualize o padrão correspondente quando uma decisão permanente mudar. Preserve os resultados históricos como registrados.
8. Na entrega, indique arquivos, decisões, testes efetivamente executados, limitações e validações pendentes.
9. Commit, push, merge e deploy dependem da autorização para cada ação. Encerre ao concluir o escopo solicitado.

A profundidade da investigação deve acompanhar o risco. Uma alteração localizada pode usar diretamente o padrão e os testes da área.
