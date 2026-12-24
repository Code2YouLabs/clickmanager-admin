# Design System do Admin

## Deep Teal

A classe `html.deep_teal_theme` define os papéis administrativos. Use variáveis CSS na interface, overrides públicos do Material para seus componentes e as utilidades conectadas aos tokens já existentes. O modo escuro opcional do template mantém seus overrides. Preserve a tipografia oficial Plus Jakarta Sans do tema e a marca atual. A folha base também tem fallback Roboto, Helvetica Neue e sans-serif. [Deep Teal](../../src/assets/scss/theme-variables/_deep-teal.scss) · [Tipografia SCSS](../../src/assets/scss/_variables.scss) · [CSS base](../../src/styles.scss) · [Tailwind e Spartan](../../src/styles/company.css)

| Papel | Token | Referência no tema claro |
|---|---|---|
| Menu global | `--admin-shell` | `#102F35` |
| Seleção global | `--admin-shell-selected` | `#1C454C` |
| Menu contextual | `--admin-company-shell` | `#24545B` |
| Seleção contextual | `--admin-company-selected` | `#326970` |
| Destaque ativo | `--admin-accent` | `#2DD4BF` |
| Primária | `--admin-primary` | `#0F766E` |
| Fundo | `--admin-background` | `#F5F9FA` |
| Superfície | `--admin-surface` | `#FFFFFF` |
| Borda | `--admin-border` | `#DCE7E9` |

`--admin-text-secondary` serve para informação secundária, `--admin-input-border` para borda de controles, `--admin-link` para links e `--admin-danger` para erro. Nos controles Material, use os papéis da variante existente e `.admin-destructive` onde o componente já adota essa variante. O tema mapeia Material M3 por `mat.theme-overrides` e overrides por componente. Tailwind/Spartan recebem papéis como `--primary`, `--surface`, `--border`, `--ring` e `--destructive`. Use `V2Badge` para tons neutro, positivo e atenção, sempre com texto explícito. [Tema e integrações](../../src/assets/scss/theme-variables/_deep-teal.scss) · [Badges](../../src/app/v2/v2-ui.ts)

Use a escala e densidade da tela vizinha. As seções V2 usam borda de 1 px, raio de 9 px, cabeçalhos compactos e 14 px entre seções contextuais. Controles e badges usam raios menores conforme o componente. A faixa de indicadores reúne os valores em uma superfície. Preserve alinhamento e altura natural. Use ícones Tabler registrados pelo Admin e deixe os decorativos fora da árvore acessível. [Seções](../../src/app/v2/empresa-secoes.scss) · [Registro e validação Tabler](../admin-tabler-icons.md)

## Composição

- Página. O cabeçalho compartilhado apresenta título, contexto e ações, com indicadores abaixo quando previstos. O diretório de Empresas é a referência de composição.
- Diretório. Use a lista compartilhada com pesquisa explícita e painel lateral para filtros. Empresas usa o paginador no desktop e **Ver mais** no celular, conforme o carregamento progressivo do ClickManager App. Carregamento, vazio e erro têm texto próprio. O link do nome mantém Enter, nova aba e foco visível. Cliques em controles e seleção de texto não abrem a linha.
- Contexto. Identificação no shell, título da página, indicadores quando úteis e blocos por assunto. Use `dl` para campos informativos e largura maior para texto longo. Em leitura, mantenha o valor disponível para seleção.
- Formulário. Use o padrão Material já aplicado pela área. Associe rótulos e erros, diferencie envio de erro e mantenha ação sensível identificada. Reutilize os componentes e fluxos do [catálogo](componentes.md).
- Feedback. Mostre progresso de configuração com percentual, contagem e `progress` nativo. Mostre erro local com nova tentativa quando aplicável e preserve feedback após ação. Toda métrica, estado, ação e rótulo precisa de finalidade na operação.
- A [skill oficial](../../.agents/skills/clickmanager-admin-design/SKILL.md) orienta o processo de interface. Consulte o [AGENTS.md](../../AGENTS.md) para a regra de uso de referências externas.

## Responsividade e acessibilidade

O shell muda para gaveta até 900 px. Diretório e lista compactam a partir de 760 px para baixo. A faixa de indicadores usa largura disponível para mudar de seis para três colunas no diretório a até 900 px de contêiner e de quatro para duas na visão contextual a até 650 px. A lista compacta usa duas colunas. As seções contextuais passam para uma coluna a até 690 px de contêiner e os campos usam duas colunas a até 440 px. O shell ainda compacta elementos da conta a até 480 px. [Shell](../../src/app/v2/v2-shell.component.scss) · [Cabeçalho](../../src/app/v2/v2-cabecalho-pagina.ts) · [Lista](../../src/app/v2/v2-lista.ts) · [Indicadores](../../src/app/v2/v2-indicadores.ts) · [Seções](../../src/app/v2/empresa-secoes.scss)

Confira a largura útil com menu expandido e recolhido, zoom, teclado, toque, foco restaurado, Escape, barras de rolagem e textos longos. Mantenha ativos os controles essenciais em todos os tamanhos e deixe áreas de toque proporcionais. A abertura deve funcionar por controles acessíveis sem depender de hover, gesto exclusivo ou cor. Use o foco visível das superfícies claras, os estilos do shell escuro e `prefers-reduced-motion` onde há movimento. A validação visual guiada fica em [Validação](validacao.md).

## Núcleo comercial

As nove rotas de [gestão comercial](../../src/app/v2/v2.routes.ts) seguem a composição de Empresas. Nas rotas de uma empresa, o [contexto](../../src/app/v2/contexto.component.html) fornece o cabeçalho único. Todas as listagens usam `V2Lista`, com as mesmas regras de tipografia, células, badges e interação de linha.

| Páginas | Ferramentas e detalhes |
|---|---|
| Experimentação | Política vigente no resumo do cabeçalho, com ação compacta de edição. Busca por nome ou número da empresa e filtros em painel lateral. Revisão e publicação da política no painel de edição. A linha leva ao acesso da empresa. |
| Planos e Cupons e benefícios | Ação compacta de cadastro no cabeçalho, busca por nome ou código e filtros em painel lateral. Cadastro, edição e alteração de disponibilidade em painel lateral. Planos disponíveis aparecem primeiro. |
| Contratações e Pagamentos, globais e por empresa | Filtros compartilhados no painel lateral. Os links abrem o detalhe em painel no contexto da empresa e continuam aceitando Enter, nova aba e URL direta. |
| Acesso e concessões | Busca e filtros no histórico. Cadastro, detalhe e revisão de revogação em painel lateral. |
| Benefícios por empresa | A linha abre o detalhe em painel lateral com os dados já presentes na listagem. |

No desktop, informe à lista o tamanho de página e as opções 10, 20, 50 e 100. Exiba o total apenas quando o contrato o fornecer ou a última página permitir calculá-lo. No celular, **Ver mais** acumula lotes sob demanda. Use `V2Busca` quando existir pesquisa no servidor e `V2FerramentasFiltro` quando o contrato aceitar filtros. Os painéis mantêm título, corpo rolável, rodapé com ações e retorno de foco.

[Evolução da identidade](../admin-v2/admin-identidade-visual-recorte-1-0.md) · [Composição e evidências 1.1.2](../admin-v2/admin-v2-acabamento-recorte-1-1-2.md)
