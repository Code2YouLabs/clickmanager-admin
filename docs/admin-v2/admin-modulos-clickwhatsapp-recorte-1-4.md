# Módulos da empresa no Admin V2

O grupo **Módulos e integrações** inclui a rota `/v2/empresas/:empresaId/modulos`. A lista abre o detalhe em `/v2/empresas/:empresaId/modulos/CLICKWHATSAPP`. O shell mantém a empresa em foco e reaproveita sua navegação contextual e gaveta mobile. O catálogo expõe somente o ClickWhatsApp.

O detalhe mostra direito, origem, habilitação, acesso à plataforma, estado técnico e histórico. Direito, habilitação e capacidade de fazer envios são informações distintas. Os dados técnicos mostram atividade dos últimos sete dias e o estado atual da fila. O histórico usa paginação desktop e carregamento progressivo no celular.

As operações ficam disponíveis conforme o estado do módulo. O painel lateral fixa a empresa selecionada, obriga a escolha do motivo e descreve o efeito antes da confirmação. Após o fechamento, a página atualiza os dados da empresa ainda selecionada. Em conflitos, solicite a atualização do estado antes de confirmar novamente.

A tela compõe `V2Lista`, `V2Secao`, `V2Indicadores`, `V2Estado`, `V2Badge` e `PainelLateral`. O formulário do painel contém apenas os campos da operação de módulos e usa os controles oficiais. Nenhum componente visual compartilhado novo foi necessário.

O cliente usa a API autenticada `/api/admin/empresas/{empresaId}/modulos` para lista, detalhe, diagnóstico, histórico e operações. O diagnóstico não devolve conteúdo de mensagens, telefone vinculado ou segredos técnicos. Os componentes locais usam as respostas tipadas do Backend e preservam as fronteiras de autenticação do Admin.

## Validação e evidências

- Backend: 102 testes direcionados passaram no conteúdo isolado do commit e 103 na árvore local. Cobertura de arquitetura do ClickWhatsApp, Empresa e Assinaturas, migração limpa e em atualização, sessão administrativa revogada, isolamento, operações duplicadas, auditoria e rollback. O pacote Spring Boot foi gerado. A checagem mais ampla de arquitetura de Administração ainda acusa uma dependência anterior do diretório de empresas para SQL interno de Assinaturas.
- Admin: 178 testes no conteúdo isolado do commit e 186 na árvore local, com verificação do registro de ícones e build de produção. A regressão de UI inclui cancelamento de leitura na troca de empresa, motivo obrigatório e atualização depois do painel.
- App: os dois grupos direcionados passaram com 183 e 55 testes. Incluem autorização, atualização na mesma sessão, compartilhamento de Pedido e Orçamento e feedback de copiar. O build de produção passou. A suíte ampla registrou 19 falhas na árvore de trabalho e 21 na referência anterior, com variação em casos de clipboard, onboarding e feedback responsivo. O teste específico de feedback passou no grupo direcionado.
- Integração local: Backend e frontends reais, com PostgreSQL descartável, proxy HTTPS em loopback e Evolution simulada. A sequência cobriu cadastro de teste, listagem, concessão, habilitação, provisionamento, envio com aceitação pelo simulador, desabilitação, cancelamento da pendência sem transmissão, reativação sem reenvio e revogação com acesso ao ERP preservado. O navegador confirmou concessão e habilitação, suspensão e revogação no Admin e a atualização do App sem relogin. Uma empresa com trial vencido manteve acesso bloqueado mesmo com o módulo habilitado. Outra com trial perto do vencimento exibiu o aviso de validade dentro do ClickWhatsApp.
- Validação visual simulada no Chrome 158, com API simulada e viewports 1440×900, 1024×768 e 390×844. Os testes integrados usaram Chrome Headless e dados sintéticos reais no banco descartável. Nenhum envio foi encaminhado a um provedor real.

| Tipo | Capturas |
|---|---|
| Desktop simulado | [Lista](evidencias/admin-v2-recorte-1-4/modulos-desktop.png) · [Confirmação](evidencias/admin-v2-recorte-1-4/confirmacao-desktop.png) · [Ocorrências](evidencias/admin-v2-recorte-1-4/ocorrencias-desktop.png) |
| Tablet simulado | [Desconectado](evidencias/admin-v2-recorte-1-4/desconectado-tablet.png) |
| Mobile simulado | [Acesso bloqueado](evidencias/admin-v2-recorte-1-4/bloqueado-mobile.png) · [Desabilitado](evidencias/admin-v2-recorte-1-4/desabilitado-mobile.png) |
| Desktop integrado | [Auditoria](evidencias/admin-v2-recorte-1-4/admin-integrado-auditoria.png) · [App desabilitado](evidencias/admin-v2-recorte-1-4/app-integrado-desabilitado.png) · [Aviso de validade](evidencias/admin-v2-recorte-1-4/app-integrado-aviso-validade.png) |

A homologação ponta a ponta no navegador usou uma empresa de Gráfica. O recorte preserva o caminho compartilhado de Pedidos e Orçamentos e cobre os consumidores em testes. O fluxo em aparelho físico e a reprodução ponta a ponta em Depósito ficam para a etapa de ativação.
