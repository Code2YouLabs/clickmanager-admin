# Biblioteca administrativa do ClickManager

Recorte 1.7.1.1, branch `feature/admin-v2-consolidado`. As bases de trabalho foram Backend `e724fd2c`, Admin `320d8b7` e App `a4088d6`.

## Decisões e arquitetura

Biblioteca é a capacidade global de consulta, cadastro e edição de modelos de produto e de serviço da Gráfica. Reutiliza `biblioteca_produto`, `biblioteca_servico`, os dois templates de Gráfica V1 e a categoria hierárquica embutida. Acabamentos são parte do produto. Material, formato, cor, serviços vinculados, parâmetros e dependências usam os códigos naturais do template. Gráfica e Catálogo conservam a materialização, os preços e as configurações locais. A UI de preparação da Gráfica e o SmartCalc seguem seus próprios contratos.

O cadastro válido grava ativo e publicado. O código explícito de novos modelos aceita letras, números, ponto, hífen e sublinhado. O Backend normaliza para maiúsculas. A identidade usa tipo, segmento e código estável. A edição usa o ID do modelo e preserva as flags. As duas flags definem a disponibilidade conjunta. A desativação despublica e a ativação deixa o modelo despublicado. A migration 174 acrescenta revisão com valor inicial zero e a classificação de Biblioteca na auditoria. O campo `versao` continua identificando o formato V1. O controle de conflito usa a revisão do registro e bloqueio da linha durante os comandos.

## Contrato administrativo

| Método | Recurso sob `/api/admin/biblioteca` | Operação |
|---|---|---|
| GET | `/itens` | Consulta produtos e serviços. Aceita `busca` por nome/código, `tipo`, `categoria` pelo nome da categoria direta, `segmento`, `ativo`, `publicado`, `disponivel`, `pagina` iniciando em zero e `tamanho` de 1 a 100. |
| GET | `/{tipo}/{id}` | Cabeçalho, categoria, flags, datas, formato, revisão e configuração tipada quando suportada. |
| POST | `/{tipo}` | Cria e publica. Recebe `codigo`, `nome`, `descricao` opcional e `configuracao` V1. Resposta HTTP 201. |
| PUT | `/{tipo}/{id}` | Edita o conteúdo com `revisao` obrigatória. Preserva o código. |
| PATCH | `/{tipo}/{id}/disponibilidade` | Executa `PUBLICAR`, `DESPUBLICAR`, `ATIVAR` ou `DESATIVAR` com `revisao`. |

Tipos aceitos `PRODUTO` e `SERVICO`. A configuração contém `versao` e `produto` com `grafica`, ou `servico`. Os decimais lidos pelo editor são strings de precisão exata. O proprietário valida os registros tipados. Campos ou formatos desconhecidos em um modelo existente bloqueiam a edição para evitar perda de dados. O detalhe administrativo continua exibindo sua identificação e disponibilidade. Listas vazias necessárias ao ERP são inicializadas ao gravar modelos novos. Um conflito devolve 409 e a edição oferece recarga explícita.

Identidade administrativa plena é exigida pela cadeia central. A auditoria global tem recurso `BIBLIOTECA`, ações específicas por comando, autor, ID, tipo, código, correlação e projeção das flags e revisão anterior/resultante. A gravação do modelo e a auditoria são atômicas. A consulta global permite encontrar o evento pelo código, recurso, ação ou correlação.

## Experiência do Admin e referência no App

O formulário de Gráfica no App e o formulário de serviços orientam a ordem de identificação, configuração, dependências, preços e revisão. O fluxo global adapta os grupos para chaves naturais e listas embutidas. O editor cobre preço fixo, faixas contínuas, lotes e dimensões no contrato V1. O Angular edita valores e oferece ajuda sobre o formato. O Backend decide validade e o ERP calcula o preço local. A navegação usa o shell e o cabeçalho V2. A lista compartilhada traz busca, filtros laterais, paginador desktop e Ver mais no celular. O detalhe e a disponibilidade usam painel lateral. O editor usa uma página com etapas Material para dar espaço à configuração técnica.

## Homologação no PostgreSQL descartável

- As duas empresas foram cadastradas pelo ERP com usuários sintéticos. A primeira importou produto, serviço e seeds durante o onboarding, concluiu a etapa e preservou os itens em uma repetição. A segunda importou pelo contrato pós-onboarding. O ERP rejeitou acesso cruzado ao job e ao produto.
- Xerox P&B `70E29751` manteve categoria, material, A4 e preços no round-trip. A importação calculou R$ 8,00 para 10 unidades. Impressão P&B A4 `3E36FBD9` manteve 15 faixas e precificou até 9.999 unidades.
- A edição global de um modelo sintético manteve R$ 8,00 para 10 unidades na empresa A e ofereceu R$ 12,50 à empresa B na importação posterior. A despublicação removeu o modelo das novas seleções preservando preço e cópia locais.
- Criação concorrente com código equivalente e edição com a mesma revisão produziram conflito. Troca inicial de senha, ausência de sessão e bearer ERP foram exercitados. A falha de auditoria foi induzida por restrição temporária no banco de homologação e reverteu cadastro e despublicação.
- A lógica do worker continua resolvendo o template publicado na transação do item. A suíte PostgreSQL cobriu a edição, a despublicação e a desativação depois de enfileirar. Também pausou o worker após a leitura, alterou nome e descrição no registro global e confirmou que a cópia usou integralmente os valores já lidos. A unidade do resultado e da cópia permanece coberta pela suíte.

## Medições

PostgreSQL local, busca literal em código, filtro de disponibilidade e 20 linhas por página. SQL medido com `EXPLAIN (ANALYZE, BUFFERS)`. API medida no cliente local, com duas requisições de aquecimento e 20 amostras, incluindo autenticação, rede local, consulta, projeção e serialização. Contagem e página são duas consultas no mesmo snapshot. Detalhes são buscados sob demanda.

| Modelos sintéticos correspondentes | SQL contagem | SQL página | API mediana | API p95 |
|---:|---:|---:|---:|---:|
| 1.000 | 0,66 ms | 7,97 ms | 12,42 ms | 13,69 ms |
| 10.000 | 4,96 ms | 77,36 ms | 81,91 ms | 83,60 ms |

A ordenação usa nome em caixa baixa, código, tipo e ID. Os índices de chave primária, unicidade por segmento/código e segmento/estado já existiam. A extração do nome da categoria usa a projeção JSON no SQL. Os resultados locais não representam capacidade de produção.

## Transição

A capacidade administrativa histórica de `/onboarding/catalogo` tem destino na Biblioteca V2. As URLs de listagem, criação e edição antigas continuam reservadas à fase de retirada. IDs antigos e `tab` exigem um mapeamento comprovado antes de redirecionar. O consumo empresarial de `/page/onboarding/catalogo` e o uso da toolbar do ERP são fluxos distintos. As dependências comerciais e operacionais seguem a [matriz de equivalência](admin-equivalencia-legado-recorte-1-7-1.md).

## Evidências no navegador

Os artefatos foram obtidos no Chrome com os builds de produção servidos em localhost, Backend real e PostgreSQL nativo isolado. Desktop de 1440 px, tablet de 820 px e celular de 390 px emulados. A rede do navegador foi restrita às origens locais durante os testes.

- Biblioteca [desktop](evidencias/recorte-1-7-1-1/biblioteca-desktop.png), [tablet](evidencias/recorte-1-7-1-1/biblioteca-tablet.png), [mobile](evidencias/recorte-1-7-1-1/biblioteca-mobile.png) e [filtros](evidencias/recorte-1-7-1-1/biblioteca-filtros.png).
- [Xerox P&B](evidencias/recorte-1-7-1-1/biblioteca-xerox.png), [edição de publicado](evidencias/recorte-1-7-1-1/biblioteca-edicao-publicado.png), [configuração técnica](evidencias/recorte-1-7-1-1/biblioteca-tecnica.png) e [precificação com 15 faixas](evidencias/recorte-1-7-1-1/biblioteca-precificacao.png).
- Cadastro de [produto](evidencias/recorte-1-7-1-1/biblioteca-cadastro-produto.png), [produto no celular](evidencias/recorte-1-7-1-1/biblioteca-cadastro-mobile.png) e [serviço](evidencias/recorte-1-7-1-1/biblioteca-cadastro-servico.png). [Detalhe do serviço](evidencias/recorte-1-7-1-1/biblioteca-detalhe-servico.png), [publicação automática](evidencias/recorte-1-7-1-1/biblioteca-publicada.png), [despublicação](evidencias/recorte-1-7-1-1/biblioteca-despublicada.png) e [auditoria global](evidencias/recorte-1-7-1-1/biblioteca-auditoria.png).
- ERP com [consulta](evidencias/recorte-1-7-1-1/biblioteca-app-consulta.png), [importação](evidencias/recorte-1-7-1-1/biblioteca-app-importacao.png), [produto resultante](evidencias/recorte-1-7-1-1/biblioteca-app-produto.png) e seleção em [orçamento](evidencias/recorte-1-7-1-1/biblioteca-app-orcamentos.png) e [pedido](evidencias/recorte-1-7-1-1/biblioteca-app-pedidos.png).

A empresa B personalizou a política de preço e o ERP preservou o preço da empresa A e os itens de orçamento e pedido já criados. As duas empresas conservaram suas cópias do serviço após edição e republicação global. A API do SmartCalc foi exercitada com o modelo elegível `779B725A`, editado pelo Admin. O SmartCalc estava inativo antes da preparação e passou a incluir o modelo apenas após a importação elegível no onboarding. A suíte do worker também cobre modelos fora da seleção de preparação e importação apenas de serviço.

## Verificações e limites

- Backend. Build Maven aprovado. Os testes focados de Biblioteca, materialização, migrações, arquitetura, worker e auditoria foram executados. A primeira execução da auditoria falhou na criação de contexto por falta do papel PostgreSQL esperado pela fixture. A repetição com o papel sintético da suíte aprovou os sete casos. A homologação também aplicou o changelog real em banco vazio. A suíte final do worker aprovou 15 casos PostgreSQL.
- Admin. 189 testes em Chrome Headless, incluindo os testes do cliente HTTP novo. Build de produção com checagem de ícones e compilação SCSS aprovado. A primeira versão da folha compartilhada carregava os campos apenas pelo bundle de produção. A correção colocou a folha no ponto global comum ao build e à suíte e o teste de concessões passou na repetição.
- App. 64 testes existentes de Biblioteca e onboarding aprovados e build de produção aprovado. O repositório permaneceu no SHA `a4088d6`. O teste visual da interface cobriu o configurador de orçamento e pedido. A preservação de documentos e a elegibilidade do SmartCalc foram validadas pelo Backend real. Os avisos de Sass, dependências CommonJS e árvore do App foram observados nos comandos aplicáveis.
- A evidência é de homologação local. A edição segura é limitada ao template V1 vigente. O relatório não estende essa validação a dispositivos físicos, produção, contratos históricos por ID ou ativação do núcleo comercial.

## Gates

| Gate | Resultado |
|---|---|
| 1. Leitura administrativa | GO. Busca, filtros, paginação, estados inativos e detalhe. |
| 2. Cadastro e edição de produtos | GO para o V1 vigente. Cadastro pelo Admin, round-trip dos seeds, rejeição de campos desconhecidos. |
| 3. Cadastro e edição de serviços | GO para o V1 vigente. Cadastro pelo Admin, edição, preço e independência das duas cópias. |
| 4. Publicação automática | GO. Cadastro de produto e serviço publicado no mesmo commit. |
| 5. Edição de publicados | GO. Preservação de flags, 409 em conflito e garantia transacional. |
| 6. Precificação | GO no contrato V1. Quatro políticas, 15 faixas, decimais, cálculo e personalização no ERP. |
| 7. Auditoria | GO em homologação. Rastreio por código, ator, correlação e rollback. |
| 8. Integração com App | GO em homologação. Onboarding, toolbar e consumo dos catálogos. |
| 9. Importação e independência | GO em homologação. Duas empresas, produtos e serviços, deduplicação e documentos preservados. |
| 10. Biblioteca técnica | GO para Gráfica V1 no escopo homologado. |
| 11. Equivalência da antiga gestão de referência | Destino V2 definido e homologado para o catálogo vigente. A equivalência histórica por ID e a retirada das entradas antigas seguem em aberto. |
| 12. Preparação do Recorte 1.7.2 | Inventário anterior preservado. |
| 13. Ativação operacional | **NO-GO**. |
