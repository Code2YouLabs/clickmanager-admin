---
name: clickmanager-admin-design
description: Skill oficial do ClickManager Admin para projetar, implementar, revisar e validar telas e componentes administrativos, incluindo dashboards, tabelas, formulários, filtros e navegação responsiva. Aplica-se apenas ao repositório clickmanager-admin.
---

# ClickManager Admin Design

Use este fluxo em tarefas de interface no Admin. Quando a tarefa partir da pasta pai ou envolver mais de um repositório, leia o [AGENTS.md](../../../AGENTS.md) do Admin antes de planejar ou editar sua parte. Mantenha o escopo da skill restrito ao Admin.

## 1. Entender a tarefa

Identifique quem vai usar a tela, quais perguntas ela precisa responder e quais ações estão disponíveis. Separe o que a pessoa precisa ver primeiro dos detalhes que pode consultar sob demanda. Confirme os estados que o contrato fornece e as interações que o fluxo precisa preservar.

## 2. Consultar as fontes do Admin

Leia os trechos pertinentes e localize uma página com o mesmo tipo de interação.

- [Design System](../../../docs/standards/design-system.md) para Deep Teal, tipografia, tokens, densidade, controles e reflow.
- [Catálogo de componentes](../../../docs/standards/componentes.md) para implementação, variantes e consumidores reais.
- [Arquitetura e contratos](../../../docs/standards/arquitetura-e-contratos.md) para navegação, URL, dados, autorização e requisições.
- [Validação](../../../docs/standards/validacao.md) para testes, ambiente, tamanhos e evidências.

Use o diretório de Empresas como referência para listas, busca e filtros. Use a Visão comercial para separar carteira atual, resultados de um período e pendências. Consulte os padrões vigentes quando um relatório histórico descrever uma versão anterior.

## 3. Compor com o que já existe

A ordem é reutilizar, compor, evoluir um componente existente e, se ainda houver uma responsabilidade visual sem solução, criar um componente reutilizável. A página organiza dados, contexto, navegação e integração com contratos. Os componentes padronizam a apresentação. Um componente específico do domínio pode compor os controles oficiais.

Use Angular Material, ícones do registro Tabler, tokens Deep Teal e componentes do catálogo. Preserve a tipografia, o shell e as variantes aprovadas. Títulos administrativos identificam a tarefa. Rótulos descrevem a ação real. Use linguagem familiar ao operador e mostre primeiro dados que orientam uma decisão. Reserve agrupamentos e divulgações progressivas para detalhes relevantes. Deixe hero, CTA promocional, narrativa de marketing, gradientes decorativos e efeitos de entrada fora dos fluxos operacionais.

## 4. Implementar e preservar

Mantenha a semântica do contrato, as ações autorizadas, a URL e a seleção de contexto. Preserve a diferença entre zero, dado ausente, estado não determinado e item não aplicável. Faça consultas no lugar previsto pela arquitetura e reutilize os dados carregados em expansões locais. Mantenha estados de carregamento, erro e vazio próximos ao recurso que os gerou.

Para um componente novo, defina responsabilidade, consumidores concretos e entradas e saídas coerentes. Use os controles e tokens oficiais e mantenha a apresentação independente de endpoints. Evite parâmetros arbitrários de aparência e abstrações sem consumidor. Se faltar um padrão compartilhado, defina-o no Design System antes do uso generalizado.

## 5. Validar a experiência

Siga a matriz proporcional de [Validação](../../../docs/standards/validacao.md). Em mudanças visuais, inspecione desktop, tablet e celular com a navegação pertinente aberta. Confira títulos, densidade, contraste, quebra de textos longos, overflow, toque e teclado. Exercite a navegação, o foco visível e a restauração do foco. Verifique vazio, poucos e muitos registros, carregamento e falha. Confira contrato, requisições e respostas obsoletas quando pertinentes.

Identifique e valide os consumidores afetados ao mudar um componente compartilhado. Use a suíte e a checagem de ícones e build conforme o escopo. Em revisão visual, abra as capturas finais, confira os fluxos no navegador e informe se a evidência é simulada, integrada, emulada ou de dispositivo físico.

## 6. Documentar e entregar

Registre componentes reutilizáveis novos e mudanças na sua API no catálogo. Atualize o Design System se uma convenção visual compartilhada mudar. Na entrega, descreva o que foi implementado, o que foi verificado e as limitações observadas.
