# Admin V2 · Simplificação da Visão comercial 1.2.4.2

Abra **Comercial → Visão comercial** para consultar clientes, desempenho e pendências. O cabeçalho reúne período, intervalo aplicado e atualização.

| Área | Antes | Depois |
|---|---|---|
| Clientes | Carteira, alertas e indicadores complementares em blocos separados | Quatro respostas imediatas sobre experimentação, pagantes vigentes, não convertidos e cortesias. O detalhamento mantém os demais filtros de carteira. |
| Desempenho comercial | Movimentações, coortes, financeiro e ocorrências tinham peso parecido | Novos trials, primeiras compras, renovações e recuperações primeiro. A conversão resume o mês mais recente com taxa publicada, e a tabela completa abre sob demanda. O financeiro destaca compras confirmadas e recebimento bruto comprovado por moeda. |
| Pendências comerciais | Alertas por grupos de origem e acesso | Uma lista com situações positivas. A linha de tolerância usa o acesso efetivo. Subgrupos de tolerância, legado e diagnóstico do núcleo ficam no detalhe. |

## Período e semântica

O período seleciona as movimentações, os valores financeiros, as ocorrências e os meses de início dos trials. Na interface, a última data é inclusiva. O cliente continua enviando `desde` e `ateExclusivo` com base nos dias civis de São Paulo. A URL conserva o período. A troca de datas cancela a consulta obsoleta. Atualizar e aplicar limites diferentes consultam o painel uma vez. Abrir os detalhes usa os dados já carregados.

A carteira é explicitamente a **posição atual**, mesmo com um período histórico. O Backend publica a referência de hoje e calcula os grupos usando o estado cadastral, pendências e revisões atuais. Datas de contratos, trials, concessões e eventos oferecem evidência parcial para reconstrução. Uma futura carteira histórica requer um corte no contrato, fontes temporais ou snapshots para os estados mutáveis e compartilhamento desse corte entre indicadores e filtros do diretório.

As métricas e os filtros existentes foram preservados. **Não convertidos** são empresas com trial encerrado após a tolerância e sem primeira compra paga. **Clientes recuperados** são retornos à cobertura paga após uma lacuna. **Sem renovação** identifica ausência de nova compra paga dentro da janela de 30 dias após o fim da vigência. O diagnóstico **Sem cobertura no núcleo comercial** fica em detalhes e tem escopo distinto do acesso operacional.

A conversão mostra a taxa publicada para populações com observação completa. A mediana e os volumes exibidos pertencem ao mesmo mês de início. O gráfico aparece com duas ou mais taxas disponíveis e conserva as lacunas de meses ainda sem taxa. A tabela acessível por teclado preserva quantidades, maturidade e horizonte de 30 dias. O gráfico fica fora da ordem de foco. No financeiro, os montantes continuam separados por moeda. O valor indisponível tem rótulo próprio e zero permanece visível. A tela de ocorrências indica a revisão de cada registro.

## Componentes e padrão

A página usa `V2Periodo`, `V2AcaoCabecalho`, `V2Indicadores`, `V2Secao`, `V2Lista`, `V2Badge`, `V2Estado`, expansão e lista de navegação do Material, além do `ChartComponent` já instalado. O `V2CabecalhoPagina` ganhou a projeção opcional `[cabecalho-ferramenta]` para qualquer filtro de página. No espaço compacto, a ferramenta ocupa a linha abaixo do título e a ação fica ao lado dele. Os demais consumidores usam a projeção original. A composição mantém os tokens do Admin.

## Validação visual e funcional

A base pequena usou o Backend compilado do recorte 1.2.4 com PostgreSQL descartável e simulador local. A amostra com volume e dois códigos de moeda foi montada por interceptação da resposta de indicadores no Chrome. A amostra vazia zerou os indicadores e retirou as coortes e os valores. A validação usou desktop, tablet e celular emulado, com conferência da largura útil, do fluxo de período, dos filtros do diretório, da navegação para ocorrências e da expansão sem novas consultas. O uso do cabeçalho foi conferido também em Empresas, Planos, Experimentação e na visão geral da empresa.

A suíte V2 passou com 39 testes na árvore de trabalho. A cópia isolada do índice passou com 31 testes V2 e no build de produção, que inclui SCSS e checagem de ícones. As oito specs a mais da árvore de trabalho pertencem às alterações locais preexistentes. Os avisos de Angular e Sass permanecem registrados no build.

## Capturas

| Cenário | Desktop | Tablet | Celular |
|---|---|---|---|
| Antes | [1440 px](evidencias/admin-v2-recorte-1-2-4-1/depois-1440.png) | [768 px](evidencias/admin-v2-recorte-1-2-4-2/antes-768.png) | [390 px](evidencias/admin-v2-recorte-1-2-4-1/depois-390.png) |
| Base pequena | [1440 px](evidencias/admin-v2-recorte-1-2-4-2/base-pequena-1440.png) | [768 px](evidencias/admin-v2-recorte-1-2-4-2/base-pequena-768.png) | [390 px](evidencias/admin-v2-recorte-1-2-4-2/base-pequena-390.png) |
| Base sintética | [1440 px](evidencias/admin-v2-recorte-1-2-4-2/base-sintetica-1440.png) | [768 px](evidencias/admin-v2-recorte-1-2-4-2/base-sintetica-768.png) | [390 px](evidencias/admin-v2-recorte-1-2-4-2/base-sintetica-390.png) |

Veja também [gráfico de conversão](evidencias/admin-v2-recorte-1-2-4-2/grafico-1440.png), [tabela por coorte](evidencias/admin-v2-recorte-1-2-4-2/coortes-1440.png), [período personalizado](evidencias/admin-v2-recorte-1-2-4-2/periodo-personalizado-390.png), [pendências e financeiro](evidencias/admin-v2-recorte-1-2-4-2/pendencias-390.png) e [estado vazio](evidencias/admin-v2-recorte-1-2-4-2/vazio-390.png).
