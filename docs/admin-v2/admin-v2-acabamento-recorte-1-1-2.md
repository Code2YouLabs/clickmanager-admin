# ClickManager Admin V2 · Recorte 1.1.2

> Registro histórico do recorte. As instruções permanentes e os guias vigentes partem do [AGENTS.md](../../AGENTS.md).

O diretório abre a empresa pela linha, oferece mais espaço para pesquisa no celular e recolhe os indicadores secundários. A Visão geral prioriza quatro indicadores, Dados cadastrais agrupa os campos de leitura e Adoção destaca os critérios efetivos de configuração. As telas usam a navegação híbrida do Recorte 1.1.1 e os tokens Deep Teal do Recorte 1.0. [Identidade visual](admin-identidade-visual-recorte-1-0.md) · [Rotas e contratos](admin-v2-recorte-1-1.md) · [Navegação híbrida](admin-v2-refinamento-recorte-1-1-1.md)

A branch `feature/admin-v2-acabamento-1-1-2` parte de `15652968a11855fb7e6f4be7dfa4db46fd10398f`. O Backend estava em `5c9ff55c35c0dfb582e59b054556fc0f37c30b4c`, em `feature/admin-qualidade-informacoes-0-5`, com alterações locais de documentação e scripts. O App estava limpo em `d2a0d277f976502a146268495017292c3d79ec10`, em `fix/admin-seguranca-complementar-0-1-1`. Os dois ficaram nesses estados. No Admin, as alterações locais de foco, visibilidade de senha e o relatório de auditoria foram preservados fora do commit. A definição das dimensões segue o dicionário do Recorte 0.5 no Backend, em `docs/auditorias/admin-qualidade-informacoes-recorte-0-5.md`.

## Diretório e contexto

| Antes | Decisão |
|---|---|
| Link no nome e botão Abrir repetiam a mesma ação. | O nome é o único link da linha. Enter e abertura nativa em nova aba seguem disponíveis no link. Um clique primário no restante da linha encaminha para ele, preservando seleção de texto, cliques modificados e controles internos. O chevron é decorativo. |
| A ação ocupava uma coluna desktop e um bloco em cada registro mobile. | Registro em duas colunas no celular, com o nome em largura integral e posição fixa do chevron. Tipo, cidade, responsável, plano, assinatura, cadastro, onboarding e último evento continuam disponíveis conforme os dados. |
| Indicadores e ferramentas ocupavam grande parte da primeira tela mobile. | Seis números no desktop. No celular, Empresas e Assinatura ativa aparecem primeiro, com expansão local pelos controles **Ver todos os indicadores** e **Mostrar menos indicadores**. Busca explícita e filtros ficam na mesma linha. |
| A Visão geral apresentava três seções com a mesma prioridade. | Plano e estado, usuários habilitados, configuração efetiva e recência formam uma faixa. Assinatura e Adoção ficam em seções próximas e Contato aparece ao final, com links para Adoção e Dados cadastrais. |
| Campos longos e seções de alturas diferentes disputavam a mesma área. | Dados cadastrais divide identificação, contato e endereço. E-mails recebem mais largura, quebram quando necessário e ficam disponíveis para seleção. Endereço ausente ocupa uma mensagem curta. Contato da empresa e do responsável mantêm rótulos próprios mesmo com valores iguais. |
| Adoção distribuía blocos de alturas muito diferentes em um único grid. | Configuração ganha uma seção própria. Ativação fica junto dos Marcos e do Tempo para geração de valor na outra coluna. Jornadas mantêm expansão nativa, com chevron, foco visível, versão, estado e datas retornadas. |

Os indicadores do diretório mantêm a semântica do resumo. **Sem evento recente** soma `SEM_ATIVIDADE_RECENTE` e `SEM_ATIVIDADE_REGISTRADA`. Cadastro, assinatura, onboarding e recência descrevem dimensões independentes. Na Visão geral, usuários habilitados e recência são os campos do detalhe da empresa. Em Adoção, a porcentagem usa os critérios retornados, inclusive quando o onboarding foi ignorado. Para Depósito, a configuração não aplicável aparece em texto. Sem critérios, a tela omite a barra. O tempo para geração de valor vem do contrato e mostra **Não disponível** quando ausente.

O preço usa centavos e moeda do contrato, com `Intl.NumberFormat('pt-BR')`. Um código desconhecido aparece junto do valor formatado. Telefones brasileiros reconhecidos recebem DDD e hífen, com `+55` quando informado. Telefones internacionais e formatos não reconhecidos conservam o texto recebido. CNPJ de 14 dígitos recebe máscara quando passa pelo validador numérico do Admin. As telas seguem `dd/MM/yyyy` e `dd/MM/yyyy HH:mm`, preservando a distinção entre datas contratuais e instantes. Quando fim do contrato e fim do trial são iguais, um único campo identifica os dois significados.

As capturas apresentadas pelo usuário mostravam empresas com estado gravado **Trial** e fim do teste no passado. O frontend exibe os dois campos conforme o contrato. Investigar a transição de estado comercial no Recorte 1.2. A situação financeira do contrato atual aparece discretamente como **não determinada**.

O logotipo ClickManager com base clara permanece no menu global, inclusive na versão compacta do trilho. Os SVGs claro e escuro encontrados no Admin e no App pertencem ao template e têm outro desenho. Os contatos ficam selecionáveis, e a tela mantém o padrão atual de leitura do Admin.

## Guia de composição para os próximos recortes

1. Use o cabeçalho contextual existente, seguido de uma faixa com as métricas mais relevantes já disponíveis no contrato. `V2Indicadores` aceita rótulo, valor e detalhe opcional. Uma faixa vai a quatro ou seis colunas quando há espaço. O diretório passa a três colunas em contêineres intermediários e aos dois itens essenciais no celular.
2. Use `V2Secao` para agrupar assuntos relacionados. Campos de leitura ficam em `dl` com `dt` e `dd`. Alinhe as seções pelo topo e deixe a altura seguir o conteúdo. A partir de 690 px de espaço disponível na área contextual, organize duas colunas quando houver conteúdo suficiente. Use largura integral para conjuntos extensos.
3. Use `V2Badge` para estados comerciais e operacionais com texto explícito e tom semântico. Use `V2Progresso` quando houver numerador e total aplicável, com porcentagem, contagem e elemento nativo `progress`.
4. Use `V2Busca`, o painel lateral aprovado, `V2Tabela` e `V2Estado` nos diretórios. Preserve a busca explícita, filtros temporários, paginação no servidor e um link nativo por registro. Garanta foco visível, áreas de toque e rótulos acessíveis.
5. Reaproveite os formatadores de `formato-empresa.ts` para preço de tabela, telefone e CNPJ quando a semântica coincidir. Dê espaço para e-mails, nomes, planos e identificadores longos. Diferencie falta de informação, não aplicável e zero.
6. Use esse padrão nas futuras páginas de Assinaturas, Pagamentos, Benefícios, Usuários, Módulos, Chamados e Auditoria. Mantenha o conteúdo dos recursos vinculado à URL do contexto e as consultas vinculadas a necessidades reais da tela.

`V2Indicadores` e `V2Progresso` são os componentes novos, cada um utilizado em duas telas. `V2Tabela`, `V2Busca`, `V2Secao`, `V2Badge`, `V2Estado`, o painel lateral e os controles de navegação são reutilizados. Os arquivos de implementação e testes ficam em [src/app/v2](../../src/app/v2/).

## Requisições

| Ação | Requisições empresariais existentes |
|---|---|
| Entrar ou voltar ao diretório | Listagem paginada e `GET /api/admin/empresas/resumo?incluirIndicadores=true` em paralelo. |
| Enviar busca, aplicar filtros, limpar, paginar | `GET /api/admin/empresas` com os parâmetros da URL. |
| Atualizar indicadores | Somente o resumo. |
| Digitar pesquisa, editar filtros, expandir indicadores ou jornadas, redimensionar | Nenhuma. |
| Abrir empresa por registro, link direto ou alternador | `GET /api/admin/empresas/:id`. |
| Navegar entre Visão geral e Dados cadastrais da mesma empresa | Reutiliza o detalhe confirmado. |
| Entrar em Adoção | `GET /api/admin/empresas/:id/adocao` após confirmar a empresa. |

## Validação e evidências

A baseline passou nos 155 testes Angular e nos 5 testes de ícones. A versão do recorte passou em 161 testes Angular, incluindo 6 testes de apresentação, e nos 5 testes de ícones. A compilação Sass e o build de produção passaram. O build manteve os 96 avisos preexistentes.

As capturas usam os mesmos cenários sintéticos em Chrome, com API simulada em loopback. Os quadros iniciais e expandidos do mobile eram iguais na baseline, pois os seis indicadores estavam sempre visíveis. O ambiente visual não incluiu produção ou dados pessoais reais.

| Cenário | Viewport | Antes | Depois |
|---|---|---|---|
| Diretório desktop | 1920 × 1080 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/01-diretorio-desktop.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/01-diretorio-desktop.png) |
| Indicadores mobile iniciais | 390 × 844 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/02-indicadores-mobile-iniciais.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/02-indicadores-mobile-iniciais.png) |
| Indicadores mobile expandidos | 390 × 844 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/03-indicadores-mobile-expandidos.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/03-indicadores-mobile-expandidos.png) |
| Pesquisa e filtros mobile | 390 × 844 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/04-pesquisa-filtros-mobile.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/04-pesquisa-filtros-mobile.png) |
| Painel de filtros mobile | 390 × 844 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/05-painel-mobile.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/05-painel-mobile.png) |
| Visão geral desktop | 1440 × 900 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/06-visao-geral-desktop.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/06-visao-geral-desktop.png) |
| Visão geral mobile | 390 × 844 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/07-visao-geral-mobile.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/07-visao-geral-mobile.png) |
| Dados cadastrais desktop | 1280 × 800 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/08-dados-desktop.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/08-dados-desktop.png) |
| Dados cadastrais mobile | 390 × 844 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/09-dados-mobile.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/09-dados-mobile.png) |
| Adoção desktop com jornada expandida | 1280 × 800 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/10-adocao-desktop.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/10-adocao-desktop.png) |
| Adoção mobile | 390 × 844 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/11-adocao-mobile.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/11-adocao-mobile.png) |
| Nome empresarial longo no cabeçalho | 390 × 844 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/12-nome-longo.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/12-nome-longo.png) |
| E-mail longo no cadastro | 390 × 844 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/13-email-longo.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/13-email-longo.png) |
| Empresa sem assinatura | 1024 × 800 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/14-sem-assinatura.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/14-sem-assinatura.png) |
| Empresa sem endereço estruturado | 1024 × 800 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/15-sem-endereco.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/15-sem-endereco.png) |
| Depósito com configuração não aplicável | 768 × 900 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/16-deposito-configuracao-na.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/16-deposito-configuracao-na.png) |
| Configuração completa | 1440 × 900 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/17-configuracao-completa.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/17-configuracao-completa.png) |
| Listagem vazia | 1440 × 900 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/18-vazio.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/18-vazio.png) |
| Erro na listagem | 1440 × 900 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/19-erro.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/19-erro.png) |
| Foco por teclado | 1440 × 900 | [Antes](evidencias/admin-v2-recorte-1-1-2/antes/20-teclado.png) | [Depois](evidencias/admin-v2-recorte-1-1-2/depois/20-teclado.png) |

A regressão local confirmou ativação por clique e Enter, seleção de texto e controles internos, busca explícita, edição temporária e aplicação dos filtros, paginação, retorno com filtros e expansão sem consulta adicional. Foram verificados o acesso direto, a troca de empresa, o histórico, a restauração do menu global, a gaveta contextual, o painel de filtros e o redimensionamento com uma empresa aberta. Os testes existentes cobrem o cancelamento de respostas antigas e A → B → A. Os cenários de autenticação cobriram redirecionamento de acesso sem sessão, sessão expirada ou revogada, troca obrigatória de senha e respostas 401, 403 e 404. Dashboard, Minha conta, Administradores e diretório legado passaram pelo teste de navegação.

### Arquivos do recorte

- Diretório e controles em `diretorio.component.ts`, `diretorio.component.html`, `diretorio.component.scss` e `v2-ui.ts`.
- Visão geral, Dados cadastrais e Adoção em `empresa-perfil.component.ts`, `empresa-perfil.component.html`, `empresa-adocao.component.ts`, `empresa-adocao.component.html` e `empresa-secoes.scss`.
- Indicadores, progresso e formatação em `v2-indicadores.ts`, `formato-empresa.ts` e `formato-empresa.spec.ts`.
- Documentação, índice do Recorte 1.1 e os 20 pares de imagens vinculados acima.

### Decisão

**GO para avaliação visual e homologação controlada.** Compilação, testes e inspeção das seis larguras em Chrome passaram com os contratos e a navegação existentes. A validação visual foi simulada. A homologação integrada com o Backend e a avaliação do usuário ficam pendentes. O Recorte 1.2 fica reservado para uma nova autorização.
