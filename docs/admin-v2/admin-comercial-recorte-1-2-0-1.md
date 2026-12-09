# Admin V2 · consumo da arquitetura comercial

**Recorte 1.2.0.1 · desenho documental.** O Backend é a fonte oficial de regras, calendários, estados, elegibilidade, preços e métricas. Este guia cobre navegação e leitura do Admin. Os destinos e ações propostos ainda não existem. [Arquitetura comercial do Backend](../../../clickmanager-backend/docs/platform/assinaturas/README.md) · [Auditoria 1.2.0](../auditorias/admin-comercial-recorte-1-2-0.md)

## Comercial global

| Página proposta | Escopo |
|---|---|
| Visão comercial | Indicadores com fonte comprovável, janela e universo. Separar clientes regulares, conversão paga, compras gratuitas, concessões e valores por moeda. |
| Experimentação | Política atual e atualização auditada, indicadores, lista por fase e período, conversões e encerramentos, com link para a empresa. Mostrar a revisão aplicada em cada trial. |
| Planos | Evoluir cadastro existente, separar valor total, duração, tolerância e apresentação. Revisões do preço não reescrevem compras. |
| Contratações | Consulta de compras e cobertura adquirida por período, incluindo ofertas congeladas e origem. |
| Pagamentos | Cobranças e fatos financeiros, com filtros, data e evidência. Cancelamento e estorno só entram após gates e decisões do Backend. |
| Cupons e benefícios | Catálogo, situações, usos e elegibilidade. Os grupos globais e contextuais reutilizam regras do owner. |

## Comercial da empresa

| Página proposta | Escopo |
|---|---|
| Acesso e concessões · `/v2/empresas/:empresaId/acesso` | Direito atual, origem, último dia regular, tolerância e bloqueio, histórico do trial e concessões. Sem página exclusiva de trial por empresa. Confirmar motivo/efeito e origem ao criar ou revogar cortesia quando houver contrato aprovado. |
| Contratações · `/v2/empresas/:empresaId/contratacoes` | Termos aceitos, vigências presentes e futuras, histórico e referência do plano. Preferir **Contratações** para compras independentes; **Assinaturas** segue nome técnico do domínio e pode permanecer onde rotas legadas o exigem. |
| Pagamentos · `/v2/empresas/:empresaId/pagamentos` | Lista e detalhe sanitizado com estados, valores por moeda, datas, recebimento/estorno quando comprovados. Valor zero tem semântica de gratuidade. |
| Benefícios · `/v2/empresas/:empresaId/beneficios` | Catálogo elegível, aplicação, reserva e consumo, com histórico. Efeitos em cobrança e revogação explícitos. |

Manter shell Deep Teal, rotas lazy, troca de empresa e query do diretório, menu híbrido global/contextual, gaveta única em tela estreita e foco restaurado. Mostrar links quando houver rota e contrato. Usar `V2Indicadores`, `V2Secao`, `V2Badge`, `V2Estado`, tabela e painel lateral conforme o [catálogo](../standards/componentes.md). Listas têm pesquisa explícita e paginação no banco, estados próprios de loading, vazio, erro e ausência comprovável. Cancelar consultas ao trocar empresa. Separar estado de cadastro, acesso calculado e estado financeiro. Frontend exibe projeções e não recalcula autorização. O Backend valida empresa e recurso, registra ator e efeitos, e impede que a UI seja o único controle de escrita.

## Consumo, limites e validação

Consultar a [proposta de contratos](../../../clickmanager-backend/docs/platform/assinaturas/integracao-e-contratos.md#contratos-e-compatibilidade) e o [dicionário de métricas](../../../clickmanager-backend/docs/platform/assinaturas/metricas.md) antes de abrir o recorte funcional. O [Definition of Done documental](../../../clickmanager-backend/docs/platform/assinaturas/transicao.md#definition-of-done-documental) é referência para toda entrega comercial. Atualizar aqui o contrato consumido, navegação e testes de apresentação quando entrarem em uso. A jornada começa por diagnóstico e leituras, seguindo o roadmap de destino. Este recorte não mudou telas, APIs, banner do App ou landing.

## Implementação do Recorte 1.2.2

Este documento registra o projeto original. O [relatório de implementação](admin-comercial-recorte-1-2-2.md) é a referência para rotas entregues, operações liberadas, resultados e limites atuais. O [contrato publicado](../../../clickmanager-backend/docs/platform/assinaturas/integracao-e-contratos.md#extensões-administrativas-do-recorte-122) inclui as extensões administrativas que não existiam na proposta inicial.
