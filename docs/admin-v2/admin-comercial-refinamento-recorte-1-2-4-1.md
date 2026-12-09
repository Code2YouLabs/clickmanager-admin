# Admin V2 · Refinamento comercial 1.2.4.1

## Antes e depois

| Área | Antes | Depois |
|---|---|---|
| Carteira | Todos os grupos tinham o mesmo destaque | Quatro indicadores principais no cabeçalho, alertas com quantidade positiva e demais grupos em expansão local |
| Período | Dois campos vazios e fim exclusivo exposto | Sete opções, intervalo aplicado visível e datas inclusivas para seleção personalizada |
| Coortes | Dez colunas com cabeçalhos extensos | Seis colunas. Subtotais, mediana e população madura aparecem junto à medida correspondente |
| Financeiro e ocorrências | Pouco contraste entre evidência, fato e revisão | Valores por moeda, ausência explícita, compra e contratação visíveis e badge reservado à revisão pendente |
| Diretório e contexto | Grupos comerciais no texto da identificação | Coluna Comercial com badges, chip removível do filtro e acesso atual separado da assinatura legada na visão geral |

O cabeçalho e a faixa usam `V2CabecalhoPagina`, `V2AcaoCabecalho` e `V2Indicadores`. As listas usam `V2Lista`, com controles de paginação e estados existentes. O seletor reutilizável `V2Periodo` emite intervalos civis inclusivos. O adaptador comercial converte a última data em `ateExclusivo` e mantém a janela na URL. A inicialização usa os últimos 30 dias em São Paulo, incluindo hoje. Opções predefinidas aplicam a seleção imediatamente. Personalizado depende de envio após validação de até 366 dias, sem datas futuras.

## Métricas e requisições

O destaque de tolerância lê `ACESSO_TOLERADO`. As tolerâncias de trial e de contrato continuam visíveis separadamente. Os quatro destaques e os demais grupos preservam o drill-down original. O painel usa as taxas e os valores publicados pelo Backend, com distinção entre valor zero e informação indisponível. A tabela conserva o horizonte de 30 dias, a população observada, a mediana e a contagem após o fim regular. A tabela permite comparar mês, contagem e denominador na mesma linha.

| Gatilho | Requisição |
|---|---|
| Entrada, mudança efetiva de intervalo ou atualização manual | Um `GET /api/admin/comercial/indicadores` com `desde` e `ateExclusivo`. Uma mudança cancela a consulta anterior. |
| Expandir indicadores, editar datas ou reaplicar os mesmos limites | Nenhuma consulta |
| Abrir ou paginar ocorrências | Consulta paginada existente, com a janela repassada pelo painel |
| Abrir um grupo comercial | Listagem filtrada pelo mesmo `grupoComercial` e resumo independente do diretório |
| Remover o chip comercial | Uma consulta à lista, a partir da página inicial. Mantém busca, tamanho e demais filtros. |
| Abrir ou trocar a empresa | Consultas contextuais existentes, com cancelamento da leitura da empresa anterior |

## Validação

- Baseline do V2 com 28 testes aprovados. Após o refinamento, 38 testes passaram na árvore de trabalho e 30 na cópia isolada do índice. A diferença corresponde às specs locais preexistentes. O build de produção e a checagem de ícones passaram na cópia isolada, com os avisos preexistentes de Angular e Sass.
- Homologação no Chrome com Backend compilado do 1.2.4, PostgreSQL 16 descartável e simulador de pagamentos em loopback. A carteira com alertas, coortes recentes e maduras, ocorrências e o conflito de revogação usaram respostas reais. O caso sem alertas usou interceptação das seis contagens de atenção com zero.
- A matriz usa 1920, 1440, 1280, 1024, 768 e 390 px para painel, diretório, ocorrências e visão geral. A navegação, o clique no filtro e a expansão por teclado foram exercitados. A inspeção das demais telas comerciais usou desktop e celular emulado. A homologação visual inclui o estado local preexistente dos painéis laterais. A cópia isolada do índice usa apenas os arquivos selecionados para o commit.

## Evidências

O antes vem das capturas de referência do Recorte 1.2.4. As capturas posteriores usam uma nova base sintética. Compare composição e hierarquia, pois os valores exibidos variam entre as bases.

- [Painel desktop antes](evidencias/admin-v2-recorte-1-2-4-1/antes-1440.png) e [depois](evidencias/admin-v2-recorte-1-2-4-1/depois-1440.png).
- [Painel celular antes](evidencias/admin-v2-recorte-1-2-4-1/antes-390.png) e [depois](evidencias/admin-v2-recorte-1-2-4-1/depois-390.png).
- [Diretório filtrado](evidencias/admin-v2-recorte-1-2-4-1/diretorio-390.png), [coortes](evidencias/admin-v2-recorte-1-2-4-1/coortes-1440.png) e [revogação conflitante](evidencias/admin-v2-recorte-1-2-4-1/revogacao-390.png).
- [Período personalizado](evidencias/admin-v2-recorte-1-2-4-1/periodo-390.png) e [carteira sem alertas](evidencias/admin-v2-recorte-1-2-4-1/sem-alertas-1440.png).
