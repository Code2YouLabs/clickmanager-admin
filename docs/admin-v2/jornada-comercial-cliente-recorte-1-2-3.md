# Admin V2 · Jornada comercial do cliente

O Recorte 1.2.3 integra a compra pelo App aos dados exibidos no [guia de gestão comercial](admin-comercial-recorte-1-2-2.md). As rotas, os componentes compartilhados e a autorização do Admin V2 continuam os mesmos.

- **Experimentação** edita a política para futuros cadastros. A landing e o App passam a ler a revisão vigente. Uma revisão nova não altera experimentações registradas.
- **Contratações** mostra as condições congeladas no aceite, incluindo valor total, benefício e período adquirido. A confirmação pode preceder a data em que o novo período começa.
- **Pagamentos** distingue emissão, confirmação, vencimento, cancelamento, estorno e disputa. O detalhe exibe evidência disponível. Cobranças em conciliação exigem tratamento antes de nova compra.
- **Acesso e concessões** preserva as origens da cobertura. Compras cujo início passaria a depender de concessão aguardam definição comercial sobre o efeito de uma revogação.
- **Benefícios** continua exibindo as aplicações registradas. O Backend também bloqueia aplicação e revogação pelos endpoints administrativos legados quando a jornada está ativa. Esse fluxo legado podia desativar uma aplicação reservada por compra. Catálogo, consulta, reserva e consumo de aplicações elegíveis continuam disponíveis.

Para validar, use uma instância isolada do Backend com os controles do guia `docs/platform/assinaturas/jornada-comercial-recorte-1-2-3.md`. Confira os registros de uma empresa sintética após cadastro, emissão e confirmação simulada. Use o fluxo regular de primeiro acesso do administrador sintético, incluindo a troca de senha inicial. O financeiro externo e a ativação operacional permanecem com NO-GO.
