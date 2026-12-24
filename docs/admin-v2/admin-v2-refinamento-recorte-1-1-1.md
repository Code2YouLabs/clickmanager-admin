# ClickManager Admin V2 · Refinamento 1.1.1

> Registro histórico do recorte. As instruções permanentes e os guias vigentes partem do [AGENTS.md](../../AGENTS.md).

O contexto de empresa usa navegação dupla no desktop e uma única gaveta no tablet e celular. O diretório abre seus filtros em um painel lateral reutilizável. As páginas de empresa conservam os dados, caminhos e contratos do Recorte 1.1.

## Navegação e layout

| Situação | Menu e cabeçalho | Comportamento |
|---|---|---|
| Diretório acima de 900 px | Menu global de 232 px, ou trilho de 62 px. Cabeçalho global Deep Teal. | O botão do cabeçalho altera a preferência de largura. |
| Empresa acima de 900 px | Trilho global de 62 px e menu contextual de 228 px. Cabeçalho global Deep Teal. | Empresas continua destacado. O botão do cabeçalho oculta ou restaura o menu contextual, mantendo a empresa identificada acima do título da página. |
| Diretório até 900 px | Cabeçalho e gaveta globais | O botão abre a única gaveta, com os grupos administrativos existentes. |
| Empresa até 900 px | Cabeçalho Equilibrado, com nome, ID, botão de troca e menu da conta. | A gaveta contém Todas as empresas, identificação, troca e os três destinos contextuais. A navegação fecha a gaveta. |

A gaveta e a área de conteúdo rolam independentemente. No desktop, o menu contextual também possui rolagem própria. A mudança de largura conserva a rota, a consulta do diretório e o detalhe em memória. O breakpoint de 900 px foi reaproveitado do Recorte 1.1. No retorno ao desktop, o shell reabre o menu lateral e aplica a largura da preferência explicitamente, inclusive durante a transição de uma gaveta móvel fechada.

O [shell V2](../../src/app/v2/v2-shell.component.ts) conserva `MatSidenav` e a geometria do menu global. O recolhimento efetivo do desktop combina a presença de empresa na URL com a preferência do usuário. Só o controle global grava a preferência, na chave de sessão `clickmanager-admin-v2-menu-compacto`. Entrar, atualizar ou trocar de empresa força apenas a apresentação compacta. Sair restaura a preferência. A ocultação temporária do menu de empresa é esquecida ao sair do contexto.

Os destinos contextuais são Visão geral, Dados cadastrais e Adoção. A seleção usa a rota ativa e `aria-current="page"`. Os atalhos do trilho global conservam nome acessível e tooltip nativo. Todas as empresas e o ícone global Empresas levam ao diretório preservando seus parâmetros. Os demais atalhos levam às rotas legadas existentes. Minha conta e Sair seguem no menu da conta em ambos os contextos.

## Estado e requisições

O [estado empresarial](../../src/app/v2/empresa-contexto.ts) pertence ao shell V2. A navegação concluída fornece o parâmetro e a página, e `switchMap` coordena a requisição de detalhe pelo ID. Cabeçalho, menu e conteúdo observam o mesmo resultado. Ao mudar o ID ou sair, a requisição anterior é cancelada e os dados compartilhados são limpos. Ao mudar apenas a página, o mesmo detalhe permanece disponível.

O seletor de empresa do Recorte 1.1 é usado pelo menu contextual e pelo cabeçalho móvel. Abrir pelo menu móvel fecha a gaveta e transfere a interação para o seletor. Ao fechar, o foco volta à ação de troca no cabeçalho. O seletor mantém a seção da URL quando a empresa muda entre as três páginas disponíveis. Quando a navegação não corresponde a uma seção reconhecida, o destino padrão é Visão geral.

| Evento | Requisições |
|---|---|
| Entrada no diretório | Listagem paginada e resumo ampliado em paralelo |
| Pesquisa, filtros confirmados ou página | Somente listagem com os parâmetros da URL |
| Edição, limpeza temporária, cancelamento ou confirmação sem mudança | Nenhuma |
| Atualização explícita dos indicadores | Somente resumo ampliado |
| Entrada ou troca de empresa | Um detalhe por ID |
| Alternância de seção na mesma empresa | Reutiliza o detalhe. Adoção consulta seu endpoint ao abrir. |
| Abrir, pesquisar ou paginar no seletor | Listagem paginada de empresas |
| Recolher menus ou redimensionar | Nenhuma |

A camada de sessão e a política HTTP continuam as do Recorte 1.1. Contexto empresarial representa uma leitura administrativa.

## Painel lateral

O [painel lateral genérico](../../src/app/v2/painel-lateral.ts) adapta a função `openMobileSidePanel` de `clickmanager-app/src/app/components/mobile-side-panel/mobile-side-panel.ts` e sua folha `_mobile-side-panel.scss`. `ListFilterBar` serviu de referência para corpo rolável e ações separadas no rodapé. O Admin usa projeção de conteúdo e de rodapé, título acessível, botão Fechar e o foco, backdrop e Escape do Angular Material. O componente não depende do diretório nem do código do App.

A largura é limitada a 400 px, alinhada à borda direita e preenchendo a largura disponível no celular. Cabeçalho e rodapé ficam fixos dentro do painel. Apenas o corpo rola. A altura acompanha `100dvh` e `visualViewport`, incluindo reduções de altura. As transições de entrada e saída respeitam `prefers-reduced-motion`.

O [formulário de filtros](../../src/app/v2/filtros-dialog.component.ts) mantém uma cópia temporária dos sete parâmetros. Limpar altera essa cópia. Aplicar grava os valores na URL e volta à primeira página quando os filtros mudam. Fechar pelo X, Escape ou overlay descarta a edição. O contador deriva de parâmetros válidos da URL, exclui a busca textual e desconsidera o estado de assinatura incompatível com “Sem assinatura”. Os indicadores não são recalculados com mudanças de filtro.

## Identidade e contraste

Os papéis contextuais estão no [tema Deep Teal](../../src/assets/scss/theme-variables/_deep-teal.scss). Os tokens globais de destaque, texto e superfície são reutilizados.

| Papel | Token | Valor |
|---|---|---|
| Fundo contextual | `--admin-company-shell` | `#24545B` |
| Seleção e hover contextuais | `--admin-company-selected` | `#326970` |
| Texto auxiliar contextual | `--admin-company-muted` | `#B8DFE0` |
| Divisor contextual decorativo | `--admin-company-divider` | Texto auxiliar a 35% |
| Barra ativa e foco | `--admin-accent` | `#2DD4BF` |
| Ícone selecionado | `--admin-accent-light` | `#CCFBF1` |
| Texto principal | `--admin-shell-text` | `#FFFFFF` |

Branco sobre os fundos contextual e selecionado tem contraste de 8,42:1 e 6,19:1, respectivamente. O texto auxiliar sobre o fundo contextual tem 5,88:1. Controles passam para branco em hover, pois o texto auxiliar teria 4,33:1 sobre a seleção. O destaque de foco tem 4,52:1 sobre o fundo contextual e 3,33:1 sobre a seleção. O ícone selecionado tem 5,50:1. Os rótulos de navegação, estados e escopo identificam os menus também por texto.

## Validação e evidências

A baseline do Admin totalizou 153 testes Angular. O candidato passou os 155 testes Angular, os 5 testes de ícones, a compilação Sass e o build de produção. Os dois novos testes verificam reaproveitamento de detalhe entre páginas e cancelamento ao sair do contexto. O teste anterior mantém a cobertura A → B → A. O build conserva os 96 avisos antigos.

O roteiro no Chrome verificou preferência expandida e recolhida, tooltip nativo, retorno pelos dois controles, atalho ao Dashboard legado, navegação direta e histórico, troca durante erro, saída durante leitura pendente, 401, 403, 404, expiração e troca obrigatória. Também verificou que editar ou cancelar filtros não consulta o servidor, confirmar filtros a partir da segunda página consulta somente a primeira página da lista e o contador volta com a URL. O roteiro de foco confirmou Escape, clique no fundo, foco retido e devolvido, animação de saída e movimento reduzido. Login, Dashboard, Minha conta, gestão de administradores e diretório legado passaram pela regressão no navegador.

As capturas usam Chrome em loopback HTTPS, com API simulada e dados sintéticos. Foram avaliadas nas seis larguras solicitadas. A verificação de rolagem interna redimensionou o viewport para 390 × 470. Esse cenário simula a perda de altura, sem substituir uma passagem com teclado virtual em dispositivo físico.

| Captura | Viewport |
|---|---|
| [Diretório com menu global expandido](evidencias/admin-v2-recorte-1-1-1/01-diretorio-expandido.png) | 1920 × 1080 |
| [Diretório com menu global recolhido](evidencias/admin-v2-recorte-1-1-1/02-diretorio-recolhido.png) | 1920 × 1080 |
| [Empresa com navegação dupla](evidencias/admin-v2-recorte-1-1-1/03-navegacao-dupla.png) | 1440 × 900 |
| [Visão geral com cabeçalho compacto](evidencias/admin-v2-recorte-1-1-1/04-visao-geral-compacta.png) | 1440 × 900 |
| [Dados cadastrais](evidencias/admin-v2-recorte-1-1-1/05-dados-cadastrais.png) | 1280 × 800 |
| [Adoção](evidencias/admin-v2-recorte-1-1-1/06-adocao.png) | 1280 × 800 |
| [Troca de empresa](evidencias/admin-v2-recorte-1-1-1/07-troca-empresa.png) | 1280 × 800 |
| [Retorno ao diretório](evidencias/admin-v2-recorte-1-1-1/08-retorno-diretorio.png) | 1280 × 800 |
| [Painel lateral de filtros no desktop](evidencias/admin-v2-recorte-1-1-1/09-filtros-desktop.png) | 1440 × 900 |
| [Painel de filtros no celular](evidencias/admin-v2-recorte-1-1-1/10-filtros-mobile.png) | 390 × 844 |
| [Contador de filtros aplicados](evidencias/admin-v2-recorte-1-1-1/11-contador-filtros.png) | 1440 × 900 |
| [Menu global no celular](evidencias/admin-v2-recorte-1-1-1/12-menu-global-mobile.png) | 390 × 844 |
| [Cabeçalho contextual no celular](evidencias/admin-v2-recorte-1-1-1/13-cabecalho-contextual-mobile.png) | 390 × 844 |
| [Menu contextual no celular](evidencias/admin-v2-recorte-1-1-1/14-menu-contextual-mobile.png) | 390 × 844 |
| [Empresa com nome longo](evidencias/admin-v2-recorte-1-1-1/15-nome-longo.png) | 390 × 844 |
| [Carregamento contextual](evidencias/admin-v2-recorte-1-1-1/16-carregamento-contextual.png) | 1440 × 900 |
| [Erro contextual](evidencias/admin-v2-recorte-1-1-1/17-erro-contextual.png) | 1440 × 900 |
| [Navegação dupla em largura intermediária](evidencias/admin-v2-recorte-1-1-1/18-intermediaria.png) | 1024 × 800 |
| [Contexto no tablet](evidencias/admin-v2-recorte-1-1-1/19-contexto-tablet.png) | 768 × 900 |

## Limites e decisão

A avaliação visual foi realizada em Chrome local. A homologação com o Backend do ambiente e a aprovação visual do usuário seguem como próximas etapas. O armazenamento da preferência vale para a sessão da aba. A identidade contextual também permanece no menu durante erro ou carregamento, usando o ID da URL quando válido e um rótulo de estado em vez de dados do cliente anterior.

**GO para avaliação visual e homologação controlada.** A validação inclui navegação, filtros e segurança de sessão sobre as rotas atuais. O Recorte 1.2 depende da avaliação visual.
