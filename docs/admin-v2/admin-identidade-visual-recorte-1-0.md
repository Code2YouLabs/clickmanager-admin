# Identidade visual do ClickManager Admin · Recorte 1.0

> Registro histórico do recorte. As instruções permanentes e os guias vigentes partem do [AGENTS.md](../../AGENTS.md).

Deep Teal é a identidade padrão do Admin. O template existente continua responsável pelo layout, pelos componentes e pela navegação. O menu lateral e o cabeçalho adotam a superfície escura e o conteúdo usa superfícies claras.

## Diagnóstico e integração

O template carregava o tema Azure do Angular Material no SCSS global. O layout autenticado selecionava a classe de paleta a partir do `CoreService`. A cor do acesso direto podia divergir da cor após a entrada. O Tailwind v4 entrava por `src/styles.scss` e lia os tokens do Spartan e do design system compartilhado, que traziam uma primária azul. O menu também tinha regras próprias para cores, hover e seleção. Páginas de operação já usavam SCSS local para estados e séries de dados.

O módulo [Deep Teal](../../src/assets/scss/theme-variables/_deep-teal.scss) define os papéis do Admin. A classe `deep_teal_theme` está presente no HTML inicial e nas opções padrão do template. Login, troca obrigatória de senha e layout autenticado usam os mesmos papéis já na abertura direta. O arquivo `src/assets/scss/style.scss` carrega o módulo junto dos temas existentes.

- **Angular Material 22.1.1.** `mat.theme-overrides` alimenta os papéis `--mat-sys-*` de superfícies, texto, contorno, primária e erro. `mat.button-overrides`, `mat.form-field-overrides`, `mat.menu-overrides` e `mat.list-overrides` ajustam os componentes. O tema no elemento raiz alcança o contêiner CDK, mantendo menus, selects e dialogs claros sobre o shell.
- **Tailwind 4.3.3 e Spartan.** Os aliases atuais `--primary`, `--primary-foreground`, `--background`, `--foreground`, `--surface`, `--surface-foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--border`, `--input`, `--ring` e `--destructive` leem os papéis do Admin. A variação tem escopo pela classe administrativa, preservando o pacote compartilhado.
- **SCSS 1.101.0.** O tema reaproveita os módulos de layout, os mixins oficiais e as propriedades CSS. Os ajustes locais tratam superfícies próprias e ações específicas. O indicador global de carregamento e as cores iniciais do navegador e do manifesto seguem o tema.
- **Preferências.** O `CoreService` mantém as opções visuais em memória. A classe opcional `dark-theme` continua disponível na infraestrutura do template, com primária clara para o contraste. O ponto de entrada do personalizador do template estava desativado. O novo padrão usa conteúdo claro e dispensa migração de armazenamento.

## Paleta e papéis

| Papel | Token | Cor |
|---|---|---|
| Fundo do shell | `--admin-shell` | `#102F35` |
| Seleção no shell | `--admin-shell-selected` | `#1C454C` |
| Hover no shell | `--admin-shell-hover` | `#183D43` |
| Divisor do shell | `--admin-shell-border` | `#285158` |
| Texto, legenda e ícone no shell | `--admin-shell-text`, `--admin-shell-secondary`, `--admin-shell-muted` | `#FFFFFF`, `#D1E5E7`, `#99C5C7` |
| Ícone selecionado | `--admin-shell-selected-icon` | `#5EEAD4` |
| Ação principal, hover e texto | `--admin-primary`, `--admin-primary-hover`, `--admin-primary-contrast` | `#0F766E`, `#115E59`, `#FFFFFF` |
| Foco e destaque claro | `--admin-accent`, `--admin-accent-light` | `#2DD4BF`, `#CCFBF1` |
| Fundo, superfície e divisor claro | `--admin-background`, `--admin-surface`, `--admin-border` | `#F5F9FA`, `#FFFFFF`, `#DCE7E9` |
| Texto principal, secundário e discreto | `--admin-text`, `--admin-text-secondary`, `--admin-text-muted` | `#102F35`, `#475569`, `#64748B` |
| Link em superfície clara | `--admin-link` | `#115E59` |
| Contorno de campo | `--admin-input-border` | `#74868A` |
| Erro e ação destrutiva | `--admin-danger`, `--admin-danger-hover`, `--admin-danger-soft`, `--admin-shell-danger` | `#B42318`, `#912018`, `#FEF2F2`, `#FFAC9A` |

Sucesso permanece verde, alertas permanecem âmbar, erros e ações destrutivas permanecem vermelhos, informação permanece azul e estados neutros permanecem cinza. Rótulos e ícones continuam comunicando o significado dos estados. As séries do Dashboard e de Analytics conservam as cores associadas aos dados.

## Matriz de alterações visuais

| Elemento | Tema anterior | Tema Deep Teal | Arquivo ou token | Validado |
|---|---|---|---|---|
| Menu lateral | Superfície clara e estado azul | Fundo escuro, rótulos claros, divisores discretos | `layouts/_sidebar.scss`, `--admin-shell` | Expandido, recolhido, tablet e mobile |
| Cabeçalho | Superfície branca e ícones escuros | Superfície escura e textos e ícones claros | `layouts/_header.scss`, `header.component.scss` | Desktop e mobile |
| Primária | Azure no Material e azul no Tailwind | `#0F766E` nos dois, com hover `#115E59` | `_deep-teal.scss` | Propriedades computadas no Chrome |
| Fundo do conteúdo | Fundo claro do template | `#F5F9FA` | `--admin-background` | Dashboard, diretório e Minha conta |
| Cards | Branco com tons frios do template | Branco, com bordas e texto do tema nas superfícies herdadas | `--admin-surface`, `--admin-border` | Dashboard, Administradores e Minha conta |
| Tabelas e paginação | Superfície clara e controles Azure | Superfície clara, campos e ações do tema | Tokens Material e `administradores.component.scss` | Administradores e Landing Analytics |
| Botões | Ações Material azuis | Primária teal, ação secundária legível em fundo escuro e ação destrutiva vermelha | `mat.button-overrides`, `admin-destructive`, SCSS do Dashboard | Dashboard, login e confirmação |
| Formulários | Contorno e seleção Azure | Contorno legível, foco teal e erros semânticos | `mat.form-field-overrides` | SMTP, Login e Minha conta |
| Dialogs | Overlay branco e ação azul | Overlay branco, texto escuro e ação destrutiva identificável | Tokens Material e `admin-dialog.component.html` | Confirmação de desativação |
| Menus e selects | Sobreposição clara com destaques Azure | Sobreposição clara, realce claro teal e foco primário | `mat.menu-overrides`, tokens CDK/Material | Menu de usuário e select do diretório |
| Login e senha obrigatória | Card claro com primária azul | Card claro, destaque teal e fundo claro no login | `boxed-login.component.scss`, `administradores.component.scss` | Login e sessão com troca obrigatória |
| Logotipo | PNG existente em fundo claro | Mesmo PNG em base branca, com símbolo visível no menu recolhido | `branding.component.ts`, `layouts/_sidebar.scss` | Login, desktop e mobile |
| Estados ativos | Sinalização azul ou por cor local | Seleção com fundo e borda interna teal, foco visível e `aria-current` | `_sidebar.scss` e estilos locais de Empresas, Adoção, Atividades e Suporte | Navegação e seleção do diretório |
| Cores semânticas | Status por domínio e cores de séries | Status por domínio, erro e destruição integrados ao tema | `--admin-danger*`, estilos existentes de status e gráficos | Confirmação, Dashboard e Landing Analytics |

### Arquivos por área

- **Tema e entrada** `src/assets/scss/theme-variables/_deep-teal.scss`, `src/assets/scss/style.scss`, `src/assets/scss/dark/_dark.scss`, `src/styles.scss`, `src/index.html`, `src/manifest.webmanifest` e `src/app/config.ts`.
- **Shell** `src/assets/scss/layouts/{_header,_sidebar}.scss` e `src/app/layouts/full/vertical/`, com os templates e estilos de cabeçalho, branding, menu e item de navegação.
- **Páginas** SCSS do Dashboard, Empresas, Adoção, Atividades, Suporte, Login e Administradores em `src/app/pages/`, além dos templates de confirmação de administrador e de benefícios.

## Acessibilidade

A seleção no menu combina barra interna, mudança de superfície e `aria-current="page"`. Os itens de rota têm nome acessível mesmo com o menu recolhido e aceitam Enter. Os controles de abertura e fechamento do menu têm rótulos. O indicador de submenu mantém a rotação do template e usa um chevron em CSS, dispensando a fonte externa que renderizava a ligatura original. O foco visível usa teal sobre superfícies claras. Sobre fundos escuros, o indicador usa o destaque teal ou o contorno branco de alto contraste do template, observado no teste de teclado do menu. Os campos usam um contorno dedicado, com `3,80:1` contra branco. Sobreposições e controles desabilitados seguem os papéis do Material.

| Combinação testada | Contraste |
|---|---:|
| Branco, texto secundário e ícone sobre o shell | 14,19:1 · 10,86:1 · 7,54:1 |
| Branco e ícone ativo sobre seleção do shell | 10,47:1 · 7,08:1 |
| Branco sobre hover do shell | 11,75:1 |
| Foco teal sobre a seleção e sobre o divisor do shell | 5,63:1 · 4,68:1 |
| Branco sobre primária e sobre hover da primária | 5,47:1 · 7,58:1 |
| Foco primário contra o fundo claro | 5,16:1 |
| Texto principal e secundário sobre o fundo claro | 13,39:1 · 7,15:1 |
| Link sobre destaque claro | 6,73:1 |
| Erro sobre fundo de erro e branco sobre botão destrutivo | 6,01:1 · 6,57:1 |

Para texto normal em `#F5F9FA`, use `--admin-text-secondary`. Reserve `--admin-text-muted` (`#64748B`) para superfícies brancas, onde tem 4,76:1. Sobre o fundo geral ele fica em 4,49:1. `--admin-border` e `--admin-shell-border` são divisores decorativos. Para delimitar controles interativos, use `--admin-input-border` ou o indicador de foco. Os cálculos seguem as orientações de [contraste de texto](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) e [contraste de componentes](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) da WCAG 2.2.

## Guia para novos componentes

1. Use a ação Material padrão do componente ou os utilitários `bg-primary` e `text-primary-foreground` para a ação principal. Use `--admin-link` para links de conteúdo.
2. Use `bg-background` na área de página e `bg-surface` em cards, formulários e sobreposições. Reaproveite os papéis de texto, foco e borda do tema.
3. Use os tokens de shell em itens de navegação, controles de cabeçalho e superfícies escuras equivalentes. Verifique texto, foco, hover e seleção no fundo efetivo.
4. Componha estados com texto, ícone e as cores semânticas do domínio. Reserve a primária para ações e indicação de foco ou seleção. Use `admin-destructive` em confirmações destrutivas que precisem dessa ênfase.
5. Ao adaptar componentes do App, reutilize estrutura e contratos e ligue cores ao papel equivalente do Admin. Use os mixins públicos do Material para variantes e prefira tokens CSS a hexadecimais locais.

Para o Recorte 1.1, use este documento como referência visual. Adote os mesmos papéis nas novas superfícies e valide os estados com teclado junto das cinco larguras usadas neste recorte.

## Evidências e validação

As imagens comparam o build do SHA inicial e o build Deep Teal nas mesmas rotas, resoluções e estados, com um servidor HTTPS em loopback e registros sintéticos nos formatos esperados pelo frontend. Ambos os perfis do Chrome bloquearam recursos externos. A inspeção cobriu as cinco resoluções, os contrastes do shell, as sobreposições e as interações descritas abaixo. Cada par tem o viewport completo.

| Captura | Viewport | Antes | Depois |
|---|---|---|---|
| Login | 1440 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/01-login-1440.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/01-login-1440.png) |
| Dashboard | 1920 × 1080 | [Antes](evidencias/admin-identidade-visual-1-0/antes/02-dashboard-1920.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/02-dashboard-1920.png) |
| Diretório de empresas | 1440 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/03-diretorio-1440.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/03-diretorio-1440.png) |
| Detalhe da empresa | 1280 × 800 | [Antes](evidencias/admin-identidade-visual-1-0/antes/04-detalhe-1280.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/04-detalhe-1280.png) |
| Administradores | 1440 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/05-administradores-1440.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/05-administradores-1440.png) |
| Minha conta | 1440 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/06-minha-conta-1440.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/06-minha-conta-1440.png) |
| Formulário SMTP | 1440 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/07-formulario-1440.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/07-formulario-1440.png) |
| Tabela de Landing Analytics | 1440 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/08-tabela-1440.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/08-tabela-1440.png) |
| Confirmação de desativação | 1440 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/09-dialog-1440.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/09-dialog-1440.png) |
| Select do diretório | 1280 × 800 | [Antes](evidencias/admin-identidade-visual-1-0/antes/10-select-1280.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/10-select-1280.png) |
| Menu recolhido | 1440 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/11-menu-recolhido-1440.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/11-menu-recolhido-1440.png) |
| Menu expandido | 1440 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/12-menu-expandido-1440.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/12-menu-expandido-1440.png) |
| Administradores no celular | 390 × 844 | [Antes](evidencias/admin-identidade-visual-1-0/antes/13-mobile-390.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/13-mobile-390.png) |
| Troca obrigatória de senha | 1440 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/14-troca-obrigatoria-1440.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/14-troca-obrigatoria-1440.png) |
| Menu de usuário desktop | 1440 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/15-menu-usuario-1440.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/15-menu-usuario-1440.png) |
| Dashboard no tablet | 768 × 900 | [Antes](evidencias/admin-identidade-visual-1-0/antes/16-tablet-768.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/16-tablet-768.png) |
| Menu lateral no celular | 390 × 844 | [Antes](evidencias/admin-identidade-visual-1-0/antes/17-menu-mobile-390.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/17-menu-mobile-390.png) |
| Estado vazio de Leads | 390 × 844 | [Antes](evidencias/admin-identidade-visual-1-0/antes/18-vazio-390.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/18-vazio-390.png) |
| Menu de usuário no celular | 390 × 844 | [Antes](evidencias/admin-identidade-visual-1-0/antes/19-menu-usuario-390.png) | [Depois](evidencias/admin-identidade-visual-1-0/depois/19-menu-usuario-390.png) |

| Verificação | Baseline | Deep Teal |
|---|---|---|
| Ícones | 5 testes passaram | 5 testes passaram |
| Testes Angular em Chrome Headless | 145 passaram | 145 passaram |
| Build de produção | Aprovado, 96 avisos | Aprovado, 96 avisos |
| Compilação SCSS independente | Coberta pelo build | Aprovada pelo Sass, com avisos de depreciação existentes |
| Inspeção no Chrome com dados sintéticos | 19 capturas de referência | 19 capturas inspecionadas e comparação direta |

O roteiro no Chrome também confirmou o foco no menu com Tab, a abertura de Chamados com Enter, o recolhimento e a expansão do menu, o limite do menu de usuário no viewport móvel, o cancelamento do dialog, a seleção de 10 itens por página, o carregamento do Dashboard, a saída e a mensagem de credenciais inválidas com HTTP 401 simulado. Foram abertas ainda as páginas de Adoção, Atividades, Planos, Cupons, Pagamentos, Notificações, catálogo de Onboarding e Demo SmartCalc. A entrada válida abriu o Dashboard e uma sessão restrita abriu a tela de troca obrigatória. Os roteiros concluídos não registraram exceções JavaScript.

Os avisos do build são os mesmos do baseline, incluindo diagnósticos de importações não usadas do Angular e avisos de depreciação do Sass. A alteração de código ficou nos arquivos de tema, estilos e templates citados. Rotas, serviços HTTP, guards, opções de sessão e contratos continuam sob as implementações dos recortes anteriores.

### Limitações e decisão

- A homologação local usa Chrome e uma API simulada. A cobertura de contraste é dirigida aos papéis e fluxos descritos, sem uma auditoria integral de WCAG nem validação em produção.
- Cores fixas semânticas e séries de gráficos em SCSS local continuam sob responsabilidade dos componentes. As cores de conteúdo de terceiros, por exemplo mídia e SVGs com preenchimentos próprios, dependem do conteúdo e seus recursos. O PNG da marca recebeu uma base clara.
- Em 1280 × 800, rótulos longos das métricas do detalhe da empresa podem ultrapassar seus cards. A comparação mostra o mesmo comportamento no baseline. O ícone legado de Voltar no formulário SMTP depende da fonte externa de ícones Material, bloqueada nos dois perfis de captura.
- A preferência escura opcional do template foi preservada no código. A matriz visual corresponde ao modo padrão Deep Teal de conteúdo claro.

**GO para avaliação visual e homologação controlada.** A aprovação visual pelo usuário é a condição para iniciar o Recorte 1.1.
