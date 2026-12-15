# Equivalência funcional e pendências do legado

Escopo conferido na branch `feature/admin-v2-consolidado`. A análise parte do Backend `ded7e225`, Admin `04a56b5` e App `a4088d6` e complementa a [matriz do Recorte 1.6](admin-migracao-global-recorte-1-6.md). O catálogo de referência tem [diagnóstico próprio no domínio Catálogo](../../../clickmanager-backend/docs/domains/catalogo-referencia-recorte-1-7-1.md). A continuação das seções 22 a 35 fecha os critérios deste relatório.

## Receita estimada

A série `crescimentoClientes[].mrr` de `GET /api/admin/dashboard/resumo` soma valores de tabela em centavos e divide por 100. São seis meses civis incluindo o atual, pela data do servidor. Em cada ponto, a empresa deve existir até o último dia do mês e estar ativa **no momento da consulta**. A assinatura também é escolhida no momento da consulta, uma por empresa, pela maior data entre registros, usando em cada registro a primeira data disponível na ordem fim, fim do trial, próxima cobrança e início. O filtro aceita `ATIVA`, `TRIAL` e `PENDENTE`. Preço ausente contribui zero. Cada ponto usa o valor integral do plano indicado, sem ajustar periodicidade, descontos ou moeda.

Trial entra com preço de tabela. Uma assinatura com situação persistida vencida, cancelada ou inadimplente fica fora da soma. Uma assinatura marcada ativa pode entrar mesmo com data vencida. O bloqueio operacional, as concessões, os pagamentos, as isenções, a conciliação e a tolerância não são consultados pela fórmula. Alterar a situação cadastral, o plano ou a assinatura atual pode alterar meses anteriores. O consumidor definitivo é a apresentação de **Receita estimada** do Dashboard legado, que formata a propriedade `mrr`. Não foi identificado gatilho de cobrança ou autorização baseado na série.

| Informação procurada | Fonte oficial e destino | Diferença |
| --- | --- | --- |
| Empresas com cobertura paga | Visão comercial e filtro do Diretório por grupo comercial | Cobertura regular por período pago vigente. Trial, tolerância e cortesia são discriminados. |
| Valor efetivamente contratado | Visão comercial, valores por moeda, e Contratações | Soma snapshots de contratações confirmadas na janela. Preço de tabela, descontos e isenções têm semânticas próprias. |
| Valor confirmado e recebido | Visão comercial, Pagamentos e Ocorrências | Confirmação preserva o fato do pagamento. Recebido bruto exige evidência vinculada. Liquidação líquida e saldo vencido precisam de fonte adicional. |
| Variação e composição do negócio | Visão comercial, Experimentação, Contratações e Concessões | Indicadores de primeira compra, renovação, retorno, gratuidade, cobertura e coortes. Os movimentos do período estão separados da carteira atual. |
| Preço e periodicidade da oferta | Planos e contratação de cada empresa | O catálogo descreve preço e prazo. O contrato guarda o valor histórico do ato. |
| Série temporal coerente de recorrência | Nenhum equivalente a MRR é publicado | A série antiga não mede recorrência mensal. Se surgir uma necessidade de receita recorrente, definir a origem de compromissos, cronologia, moeda e semântica em decisão separada. |

**Decisão**. Descontinuável. As perguntas comerciais que a métrica tentava atender estão representadas por fontes mais precisas. O código e a rota legados permanecem disponíveis durante a transição.

## Pontuação de saúde

O Dashboard calcula `clamp(round(100 − 0,7 × riscoClientes% − 0,3 × riscoSuporte%), 0, 100)`. As duas taxas dividem por todos os cadastros existentes, inclusive inativos. O numerador de risco usa a assinatura escolhida hoje com situação `INADIMPLENTE`, `EXPIRADA` ou `CANCELADA`. Suporte usa a contagem atual de chamados urgentes segundo o owner Atendimento. Uma empresa pode ter vários chamados urgentes. A base vazia retorna 100. O card interpreta valores a partir de 85 e a partir de 70 com rótulos e tons distintos. A pontuação não tem janela histórica, nem componente de uso efetivo. A fila **Clientes em observação** é independente da fórmula: seleciona empresas pelas assinaturas em risco, onboarding e chamados urgentes recentes. Nenhum guard, bloqueio, cobrança ou automação foi encontrado como consumidor da pontuação.

| Dimensão objetiva | Destino |
| --- | --- |
| Cadastro | Diretório e dados empresariais. |
| Cobertura, origens, concessões e conciliação | Visão comercial e Acesso e concessões na empresa. |
| Experimentação | Experimentação global e contexto comercial da empresa. |
| Onboarding, configuração, ativação e coorte | Adoção global e contextual. |
| Recência | Diretório e contexto pelos eventos disponíveis. |
| Atendimento e relacionamento | Chamados (prioridade, situação e resposta), Atividades (histórico administrativo) e Dashboard operacional. |
| Direitos e habilitação | Módulos no contexto empresarial. |

**Decisão**. Descontinuável. Indicadores objetivos cobrem o acompanhamento que a pontuação condensava. Os dados de recência continuam descrevendo eventos. Os sinais com maior utilidade operacional permanecem nas rotas de seus owners.

## Matriz complementar de equivalência e rotas

| Legado | Função de destino e situação | Gate para retirada |
| --- | --- | --- |
| `/dashboard` — receita estimada | Visão comercial e Contratações/Pagamentos. Descontinuável conforme matriz acima. | Preservar os fluxos financeiros e sua semântica na homologação geral. Remover série e consumidor apenas no corte aprovado. |
| `/dashboard` — saúde e observação | Dashboard V2, Diretório, contexto, Adoção, Chamados, Atividades e Módulos. Pontuação descontinuável. | Testar navegação do acompanhamento operacional. Não criar um índice composto sucessor. |
| `/configuracoes`, `/page/config/email-servidor` | Fora do escopo administrativo. SMTP empresarial fica no ERP, com `CONFIG_EMAIL` e tenant. | Verificar acesso empresarial no ERP. Canal institucional de segurança continua configurado por ambiente. |
| `/onboarding/catalogo` e seus formulários | A Biblioteca atual atende o consumo empresarial. A administração global de modelos está bloqueada por decisão de contrato e publicação. | Aprovar destino e comandos do owner Biblioteca. Preservar links legados até decidir como explicar ou redirecionar o contrato histórico. |
| `/landing-acessos` | `/v2/landing-acessos`, mesmo componente e agregações. Busca, dispositivo, período, etapa, paginação e grupos preservados. | Redirecionar a rota só após a homologação geral, mantendo o acesso pelo menu de ferramentas. |
| `/demo-smartcalc` | `/v2/demo-smartcalc`, mesmo componente. Funil, séries/comparativos, origens e estados de período preservados. A API não oferece lista paginada de visitantes nem busca por visitante. | Redirecionar após validar o painel e os acessos diretos na homologação geral. |
| Outras rotas | Matriz 1.6 mantém o inventário de Administração, Comercial, contexto empresarial, ERP e páginas históricas. | Usar a classificação por rota como lista de verificação. A substituição é gate posterior. |

## Alterações em Analytics

Landing e SmartCalc continuam compartilhando as mesmas telas entre os shells. A atualização ao finalizar as consultas marca os componentes para detecção de mudanças no shell V2. Novas consultas cancelam as anteriores e a saída da rota encerra a inscrição. Landing diferencia carregamento, falha e ausência de resultados. Uma falha do resumo não mostra zeros iniciais ou números de outra janela. A lista tem recuperação independente. Não há mudança de contrato, método de contagem, período padrão, acesso ou origem dos indicadores.

## Validação

- Admin. Build de produção concluído com avisos existentes do tema. Passaram 187 testes Angular e 5 testes de ícones.
- Backend. Passaram 22 testes focados, incluindo 13 casos PostgreSQL de Biblioteca, sem alteração de código produtivo. O teste de migração de Impressão P&B A4 verifica os limites de cada faixa e o rollback. O roteiro local separado importou o Xerox P&B literal do seed e comprovou isolamento entre empresas, duplicidade, precificação e independência após despublicação temporária.
- Landing. Comparação no Chrome com eventos sintéticos enviados ao Backend local e uma única base PostgreSQL para os dois shells. Cards, taxas, funil, rankings e as duas páginas da lista foram iguais por conteúdo. Foram exercitados busca, etapa, dispositivo, período personalizado, vazio e recuperação separada do resumo e da lista após HTTP 503 simulado.
- Demo. Eventos sintéticos registrados pela API local. As duas rotas renderizaram as mesmas métricas, etapas, comparativos e agrupamentos, com períodos padrão e personalizado. Testes de vazio e de recuperação após HTTP 503 passaram. No mobile, o ajuste mantém controles e seções dentro da largura útil e deixa a tabela rolar em seu próprio contêiner.
- Navegação. Acesso direto pelas duas URLs de cada Analytics e menu global V2 preservados. Comparação nas larguras 1440, 820 e 390 px. A validação visual usa Chrome com viewport emulada.

| Evidência | Capturas |
| --- | --- |
| Landing V2 | [Desktop](evidencias/equivalencia-1-7-1/landing-acessos-desktop.png) · [Tablet](evidencias/equivalencia-1-7-1/landing-acessos-tablet.png) · [Mobile](evidencias/equivalencia-1-7-1/landing-acessos-mobile.png) · [Erro local](evidencias/equivalencia-1-7-1/landing-v2-erro.png) |
| Demo SmartCalc V2 | [Desktop](evidencias/equivalencia-1-7-1/demo-smartcalc-desktop.png) · [Tablet](evidencias/equivalencia-1-7-1/demo-smartcalc-tablet.png) · [Mobile](evidencias/equivalencia-1-7-1/demo-smartcalc-mobile.png) · [Erro local](evidencias/equivalencia-1-7-1/demo-v2-erro.png) |

## Situação dos gates avaliados

- Receita estimada e pontuação de saúde descontinuáveis no corte autorizado. A decisão de manter SMTP empresarial no ERP está refletida na matriz.
- Equivalência dos Analytics homologada nos cenários sintéticos descritos.
- Equivalência global do legado segue pendente de administração do Catálogo de referência. A leitura empresarial e a importação permanecem operacionais no fluxo existente.
- As rotas legadas continuam montadas. A substituição e a ativação operacional não fazem parte desta validação.

## Equivalência comercial

A flag `billing.nucleo.contratos-habilitados` monta as leituras do núcleo, incluindo indicadores, experimentações, ofertas, contratos e acesso. A flag `billing.nucleo.jornada-habilitada` seleciona a jornada para novos fatos de cobertura. `billing.nucleo.financeiro-habilitado` habilita as operações financeiras novas em conjunto com as demais quando o endpoint assim exige. Habilitar uma leitura não comprova troca do decisor operacional. As três continuaram desligadas nesta rodada. O histórico da homologação sintética do 1.2.4 e o runbook fundamentam as decisões abaixo.

| Capacidade / rota anterior | Owner e contrato atual do legado | Destino e decisão | Equivalência e condição de retirada |
| --- | --- | --- | --- |
| Planos em `/planos` | Assinaturas, `/api/admin/planos` com lista, detalhe, cadastro, edição e situação | `/v2/planos`, `/api/admin/comercial/planos` e tolerância por plano | **Dependente de ativação.** O núcleo reutiliza operações do catálogo e mantém snapshots nas compras. A sequência proposta é validar oferta e tolerância com amostra, mudar consumidores e confirmar que o contrato novo está disponível antes de retirar a tela. |
| Cupons em `/cupons` | Assinaturas, `/api/admin/cobranca-beneficios` com cadastro e estado | `/v2/beneficios`, catálogo comercial e API administrativa de benefícios existente | **Dependente de ativação.** O cadastro reutiliza primitivas. O consumo do cupom na jornada usa o checkout, o snapshot e as regras de reserva do núcleo. Validar elegibilidade, limite, desconto e isenção no simulador antes de substituir. |
| Aplicação e remoção manual de benefício em `/cupons` | Assinaturas, `GET/POST/DELETE` de aplicações em `/api/admin/cobranca-beneficios` | Consulta em `/v2/empresas/:empresaId/beneficios`. Compra com benefício ou concessão motivada são fluxos novos com efeitos distintos | **Parcial.** A mutação legada é barrada quando a jornada está habilitada. Homologar consumo/extinção de benefícios existentes, conciliar históricos e decidir o procedimento para pedidos ainda abertos de aplicação ou remoção manual. Não tratar concessão como edição de benefício. |
| Pagamentos em `/pagamentos` e atalhos do Dashboard | Assinaturas, `/api/admin/pagamentos`, resumo e detalhe por ID | `/v2/pagamentos`, contexto da empresa e ocorrências | **Dependente de ativação.** O núcleo distingue registros de cobrança, confirmação, recebimento comprovado, disputas e ajustes. IDs de compras/pagamento novo e legado exigem correspondência comprovada. Manter o atalho “Pagamentos legados” até conciliação, política de reversões e homologação externa. |
| Contratações e assinaturas ligadas ao detalhe de empresa | Assinaturas, resumo legado de empresa, origem e datas persistidas | `/v2/contratacoes`, `/v2/empresas/:empresaId/contratacoes`, experimentação separada | **Substituição dependente de ativação.** A compra confirmada tem termos e valores congelados, e identifica compra inicial, renovação, retorno, gratuidade. Uma assinatura histórica sem prova fica com proveniência/lacuna, sem fabricar pagamento. Retirada depende de conciliar períodos e vínculos. |
| Acesso derivado da assinatura anterior e diagnósticos de empresa | Assinaturas e Empresa, decisão comercial legada no ERP | `/v2/empresas/:empresaId/acesso` e `/v2/experimentacao` | **Substituição dependente de ativação.** Acesso do núcleo considera cobertura regular, tolerância, cortesia, concessões e ausência de cobertura. Concluir conciliação das origens ambíguas e comparar a decisão operacional em execução paralela antes do corte. |

A descontinuação aprovada de receita estimada e pontuação de saúde é independente da ativação comercial. Retirar os caminhos operacionais legados requer a sequência de [ativação e rollback do owner](../../../clickmanager-backend/docs/platform/assinaturas/ativacao-e-rollback.md). Esta análise não executa conciliação real nem substitui a homologação externa.

## Equivalência administrativa e evidência de referência

Cada classificação abaixo é limitada às operações indicadas. As decisões de redirecionamento por rota vêm na seção seguinte. Rotas do ERP mantêm seus contratos e sua autenticação.

| Capacidade | Owner e contrato | Rota V2 | Decisão, classificação e evidência |
| --- | --- | --- | --- |
| Dashboard operacional | Administração compõe `/api/admin/empresas/resumo`, `/api/admin/leads/resumo` e `/api/admin/dashboard/suporte` | `/v2/dashboard` | **Substituída por capacidade superior comprovada** para cadastros, aquisição e suporte. Os valores foram conferidos com os três contratos reais. Receita e pontuação antigas ficam **descontinuadas por decisão aprovada**, com remoção reservada ao corte. |
| Diretório e contexto de empresa | Administração e Empresa, `/api/admin/empresas` | `/v2/empresas`, `/v2/empresas/:empresaId/*` | **Equivalente e homologada** para leitura e navegação, pela matriz 1.6. A edição cadastral do ERP fica fora da administração global. |
| Leads | Landing e Administração, `/api/admin/leads` | `/v2/leads` | **Equivalente e homologada** no 1.6 para pesquisa, paginação, situação e acompanhamento. A mudança apenas de situação permanece auditada. |
| Adoção | Adoção e Administração, `/api/admin/adocao/funil` e `/api/admin/empresas` | `/v2/adocao` e adoção contextual | **Equivalente e homologada** no 1.6 para coorte de gráficas e consulta contextual. Preserva a distinção entre coorte e situação atual. |
| Chamados | Atendimento e Administração, `/api/admin/suporte/chamados` | `/v2/chamados` e chamados da empresa | **Equivalente e homologada** para fila, detalhe e operações do Recorte 1.3. Abertura do mesmo chamado e retorno autorizado com ID foram verificados neste recorte. |
| Atividades | Administração, `/api/admin/atividades` e `/api/admin/empresas/{id}/atividades` | `/v2/atividades` e atividades da empresa | **Equivalente e homologada** no 1.3 para listagem e registro administrativo conforme o escopo. O histórico de auditoria permanece em destino próprio. |
| Administradores e Minha conta | Identidade administrativa, `/api/admin/usuarios`, `/api/admin/auth` e `/admin/auth/login` | `/v2/administradores`, `/v2/minha-conta` | **Equivalente e homologada** para os fluxos exercitados no 1.6, usuários individuais e estado da conta. A troca obrigatória continua com entrada própria e os gates de autenticação permanecem na API. |
| Notificações | Notificações e Administração, `/api/admin/notificacoes` | `/v2/notificacoes` | **Equivalente e homologada** no 1.6 para escopo, criação, confirmação e histórico. A pesquisa de histórico por empresa usa ID. O inventário de links publicados é dependência futura da retirada. |
| Configuração SMTP e ferramentas ERP | Empresa, Identidade ERP, Atendimentos, Catálogo empresarial, Pedidos, Clientes, Folha e Sites nos contratos de seus owners | ERP, com orientações específicas onde necessárias | **Fora do escopo administrativo**. Preservar fronteiras e autenticação do ERP nas rotas listadas abaixo. |
| Analytics | Landing Analytics e Sandbox SmartCalc, `/api/admin/landing-acessos` e `/api/admin/demo/analytics/funnel-summary` | `/v2/landing-acessos`, `/v2/demo-smartcalc` | **Equivalente e homologada** neste recorte com bases sintéticas e entradas antiga e nova. |
| Catálogo de referência | Plataforma/Biblioteca e Gráfica. `/api/biblioteca/produtos` e `/api/grafica/biblioteca` | Proposta de leitura administrativa documentada | **Bloqueada** na administração. O consumo e a cópia empresarial foram confirmados. A decisão sobre criação, edição e publicação permanece pendente. |

## Inventário de rotas para o corte futuro

A tabela complementa a matriz inicial e classifica os caminhos montados. “Preservar filtro” significa traduzir parâmetros com significado e contrato correspondentes, mantendo os parâmetros V2 conhecidos. Significa também conferir que o consumidor lê o parâmetro. Landing e Demo mantêm filtros na própria tela, sem restauração automática de URL para o estado que nunca foi serializado.

| Rota antiga e capacidade | Destino, classe e condições |
| --- | --- |
| `/`, `/dashboard` | **Redirecionar para equivalente V2** em `/v2/dashboard` após homologação do corte. O Dashboard legado continua como pouso atual sem destino explícito. Os indicadores descartados não entram no sucessor por decisão aprovada. Links internos de marca, breadcrumbs e atalhos ainda usam `/dashboard`. |
| `/empresas` | **Redirecionar preservando filtros** aceitos por `/v2/empresas`, como `busca`, `pagina`, `tamanho` e dimensões explicitamente reconhecidas. Reabertura do contexto usa ID validado e a consulta existente de empresa. Referências do 1.1 e 1.6 são a base de homologação. |
| `/chamados`, `/chamados/:id` | **Redirecionar preservando ID e filtros** para `/v2/chamados?gestao_chamados_id=:id`. A fila sem ID leva a `/v2/chamados`. Traduzir filtros compatíveis como `gestao_chamados_status` e `gestao_chamados_busca`. O Dashboard antigo gera links com ID, e o suporte legado lê `paramMap`. Deixar a API validar o chamado e, em contexto empresarial, o vínculo. |
| `/atividades`, `/leads`, `/adocao` | **Redirecionar para equivalentes V2**. Atividades usa namespace `gestao_atividades_*`; Leads lê `busca`, `status`, `origem`, `pagina` e `tamanho`; Adoção distingue a janela `periodo/inicio/fim` dos filtros de situação atual. Preservar só filtros semanticamente compatíveis. |
| `/administradores`, `/minha-conta`, `/notificacoes` | **Redirecionar para equivalentes V2**. Preservar os filtros aprovados que a nova URL consome. A criação de notificação aceita link armazenado e usa identidade do destinatário na abertura. Auditar links gravados em cópia autorizada no recorte de homologação e preservar URLs históricas válidas. |
| `/landing-acessos`, `/demo-smartcalc` | **Redirecionar para equivalentes V2**. Comparados com eventos reais do ambiente sintético. Os formulários compartilham as combinações de período, filtros e estados entre as duas entradas. Fragmentos antigos, se identificados, precisam de teste de navegação próprio. |
| `/planos`, `/cupons`, `/pagamentos` | **Bloquear até resolução das dependências** da matriz comercial. Traduzir filtros ou vínculos por empresa e por provedor somente após confirmar correspondências. `com_registro` é usado em detalhes novos no contexto empresarial e não equivale automaticamente a ID legado. |
| `/configuracoes`, `/page/config/email-servidor` | **Encaminhar ao ERP quando apropriado** para a função SMTP empresarial com identidade ERP. O hub `/v2/configuracoes` reúne apenas configurações administrativas. Para um favorito antigo de SMTP, usar orientação explícita, sem redirecionamento autenticado a partir do Admin. |
| `/onboarding/catalogo` e `/{produtos,servicos,acabamentos}/{novo,:id/editar}` | **Bloquear até resolução da dependência** de contrato e decisão de publicação. Preservar referência ao item e `tab` nos futuros links de ajuda, sem traduzir ID antigo em ID da Biblioteca. `/page/onboarding/catalogo` é uma capacidade empresarial distinta. |
| `/login`, `/authentication/login`, `/authentication/error`, fallback `**` | **Manter como entradas especiais**. Conservar a query `continuar` percorrendo o guard e o formulário. Aplicar transformação futura apenas a destinos internos reconhecidos. O login atual rejeita destinos externos, URLs com barra invertida e ciclos de autenticação. |
| `/alterar-senha` | **Manter como entrada especial**. Conta com troca obrigatória passa pela rota restrita, revoga as sessões após a troca e volta ao login. Só considerar retomada automática de destino após decisão e validação separadas. |
| ERP em `/page/{empresa,perfil,usuarios,ajuda,suporte,funcionarios,folha-pagamento,config/folha-pagamento,cadastro-tecnico,calculadora,calculadora-materiais,pedido,cliente,site/home-sections,onboarding/catalogo}` e todas as subrotas montadas | **Encaminhar ao ERP quando apropriado**. As rotas e subrotas listadas em `pages.routes.ts` mantêm seus guards, IDs e pré-requisitos. Chamados do cliente e operação administrativa não compartilham identidade. Não existe redirecionamento global autenticado de Admin para uma tela ERP. |
| `/dashboards/dashboard1` | **Descontinuar referência interna após verificação**. O arquivo aparece no formulário legado de SMTP e como URL de retorno padrão em Asaas no host do App. A rota não está montada no roteador raiz do Admin. Tratar o callback pelo owner do App/Assinaturas, sem reaproveitar o redirecionamento do Admin. |

**Destino inicial recomendado para o 1.7.4.** Primeiro, preservar `continuar` com query e fragmento para uma rota interna validada e autorizada. Sem destino explícito, usar `/v2/dashboard` para visão operacional e manter `/v2/empresas` como entrada direta de trabalho. Se houver demanda comprovada por restauração da última rota, validar a autorização novamente, limitar ao mesmo Admin e dar precedência ao destino explícito. Neste recorte `/v2` continua indo para Empresas, e login sem destino para o Dashboard antigo. A validação de favoritos foi feita com URLs diretas. A configuração de links externos e os valores reais do campo de notificações não foram acessados, devendo ser inventariados em cópia autorizada.

## Validação complementar de migração

Admin e Backend reais com PostgreSQL isolado. Comparei os indicadores de cadastro, onboarding, aquisição e suporte do Dashboard com as respostas dos três endpoints agregados. A sessão anônima e o token ERP foram rejeitados na API do Admin. Um chamado sintético foi aberto pelo caminho antigo com ID e pela rota V2. O guard e o login preservaram ID, filtro e fragmento, e `/v2` continuou abrindo Empresas. Com as flags comerciais desligadas, Planos, Benefícios e Pagamentos legados responderam com sucesso. Planos, Pagamentos, Contratações, acesso e indicadores do núcleo devolveram 404, assim como o endpoint administrativo de onboarding ausente. Nenhum mecanismo novo foi ativado para essa verificação. [Dashboard verificado](evidencias/equivalencia-1-7-1/dashboard-indicadores.png)

## Preparação para qualidade e estabilidade

| Pendência para o 1.7.2 | Próxima verificação e aceite proposto |
| --- | --- |
| Administração depende de internals de Assinaturas | Reproduzir a violação arquivada em 1.6 em ambiente local. Substituir dependência por contrato publicado e rerodar o teste arquitetural. |
| Fixtures de webhook | Ajustar os dois fixtures conhecidos aos contratos vigentes e executar suíte com simulador, verificando replay e isolamento. |
| Inversa Liquibase | Catalogar change sets antigos sem rollback no master e testar aplicação e recuperação em bancos descartáveis. |
| Heap e intermitência | Medir janelas de GC e uso de heap em execuções isoladas e ampliadas. Investigar concorrência e ordem dos testes, mantendo as regras habilitadas. |
| Falhas históricas do App | Reproduzir no SHA de referência, distinguir falha intermitente de regressão e registrar o menor cenário pela suíte do owner. |
| Sass e outros avisos | Comparar com a baseline dos builds. Tratar os avisos do tema e dependências em mudanças isoladas. |
| Demais regressões e homologação externa | Manter no inventário de 1.6, com os owners e verificações pendentes de SMTP, Identidade, Evolution, Asaas, reversões, pipelines e infraestrutura. |

## Gates finais

| Gate | Resultado |
| --- | --- |
| Descontinuação da receita estimada | **GO** para retirada no corte autorizado. |
| Descontinuação da pontuação de saúde | **GO** para retirada no corte autorizado. |
| Equivalência de Landing Analytics | **GO**, com comparação em ambiente sintético integrado. |
| Equivalência de Demo SmartCalc | **GO**, com comparação em ambiente sintético integrado. |
| Diagnóstico do catálogo administrativo | **GO**, com modelo vigente e materialização verificados. |
| Implementação administrativa do catálogo | **NO-GO**, pendente aprovação de contrato, escopo de edição e política de publicação. |
| Equivalência funcional global | **NO-GO**, pela administração de referência ausente e pelas dependências comerciais e operacionais registradas. |
| Preparação para o 1.7.2 | **GO**, com matriz de trabalho pronta. |
| Ativação operacional | **NO-GO**. |
