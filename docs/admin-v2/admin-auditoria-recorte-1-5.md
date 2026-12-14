# Auditoria administrativa global e contextual

## Rotas e comportamento

- **Administração → Auditoria** abre `/v2/auditoria`. **Empresa → Auditoria** abre `/v2/empresas/:empresaId/auditoria`.
- A lista começa nos últimos 30 dias civis, incluindo hoje, no fuso de São Paulo. O seletor oficial oferece períodos predefinidos e seleção personalizada. O limite de 366 dias se aplica aos novos parâmetros civis e contém o custo das buscas e contagens.
- A busca localiza nome histórico do ator, código da ação, identificadores numéricos e UUID exato de correlação. O painel filtra por administrador, categoria, operação, recurso, identificador do recurso e resultado. A auditoria global também aceita empresa e a opção de exibir somente eventos de plataforma. Os filtros aplicados, a busca, a página, o tamanho e o evento aberto ficam na URL. Fechar o painel sem aplicar descarta a edição. Alterar a consulta reinicia a paginação.
- A lista segue a paginação do Admin em desktop e o carregamento incremental **Ver mais** no mobile. Abrir uma linha mostra o painel lateral. A correlação pode ser copiada. O retorno preserva os filtros da lista.
- O detalhe mostra data, evento, ator na época da ação, empresa, recurso, resultado, código técnico e correlação. Atributos e comparações aparecem conforme a ação e o que foi registrado. A apresentação distingue campos ausentes, nulos capturados e a remoção observável quando um valor anterior foi substituído por nulo. Eventos gerais mostram empresa como não aplicável. Ator de sistema e login anônimo têm descrições próprias.
- O link para o cadastro atual da empresa usa a verificação de existência do Backend. Outros recursos conservam a referência histórica enquanto a consulta não confirmar a disponibilidade do destino. O evento registra o resultado na época da operação.

## Cobertura dos eventos

| Categoria | Eventos presentes na trilha | Limites de apresentação |
| --- | --- | --- |
| Administração | Bootstrap, cadastro e alteração de administrador, e-mail administrativo alterado, ativação e desativação, proteções da própria conta e do último administrador, trocas e redefinições de senha, notificação persistida. | Nome e ID do ator administrativo, ID do alvo e contagens de notificação quando registradas. |
| Segurança | Login administrativo aceito ou rejeitado e encerramento de sessão. | Falhas registradas de forma anônima, segundo a política de amostragem do Backend. |
| Comercial | Publicação da política de experimentação, concessão e revogação, criação e edição de plano e benefício, disponibilidade e tolerância, conciliação administrativa de pagamento e aplicação/remoção de benefício. | Preço, disponibilidade e identificadores quando previstos pelo evento. O histórico de concessões oferece o motivo cadastrado dentro do respectivo recurso. |
| Módulos | Alterações administrativas do ClickWhatsApp. | Motivo codificado, operação e campos conhecidos do estado do módulo antes/depois. |
| Identidade | Operações administrativas de segurança de usuário ERP, registro, aprovação e emissão na regularização assistida. | Motivo codificado, habilitação antes/depois e, para regularização, identificador do caso e estado. |
| Atendimento | Resposta de chamado, mudança de situação e acompanhamento registrado pelo Admin. | Status conhecidos e sinalizador de resposta interna quando registrado. |

| Nível de registro | Exemplos |
| --- | --- |
| Envelope e comparação | Alteração administrativa de módulo, habilitação de usuário e mudança de situação de chamado. |
| Envelope e atributos específicos | Registro de caso de regularização e de conciliação, disponibilidade comercial e contagens de notificação. O evento não contém os dados para reproduzir integralmente o ato. |
| Somente envelope para consulta | Concessão, revogação, acompanhamento, alterações de administrador, política e tolerância sem projeção de estados. O histórico de concessões conserva o motivo cadastrado no próprio recurso. |
| Ausente da trilha administrativa | Edição cadastral empresarial e configurações SMTP são operações do ERP neste código. Empresas e Configurações não recebem categorias próprias enquanto não houver eventos dessas origens. |
| Fora do escopo | Conteúdo de chamados e acompanhamentos, ações automáticas da retenção, compras e pagamentos automáticos, conclusão da regularização pelo titular, eventos técnicos, logs e métricas. |

Ação legada desconhecida aparece sem classificação e sem metadados projetados.

## Contratos e garantias

A gravação permanece em `admin_auditoria`, com a transação do respectivo ato quando o owner já oferece essa garantia. O Recorte 1.5 adiciona o caminho de leitura e o índice da migration 172 sobre `correlacao_id`. A migration pode remover o próprio índice no rollback. A pendência das inversas antigas do master continua no inventário do Recorte 1.7.

| Método | Rota | Escopo |
| --- | --- | --- |
| GET | `/api/admin/auditoria` e `/api/admin/auditoria/{id}` | Plataforma, com filtro opcional de empresa. |
| GET | `/api/admin/empresas/{empresa}/auditoria` e `/api/admin/empresas/{empresa}/auditoria/{id}` | Empresa do caminho aplicada no SQL. Detalhe global ou de outra empresa retorna 404 neste contexto. |

Ambas as famílias exigem sessão administrativa individual plena. A lista mantém `itens`, `total`, `pagina` e `tamanho`. O detalhe mantém `evento` e `metadados` e adiciona `empresaDisponivel`. O envelope de evento acrescenta a categoria quando conhecida. Os filtros originais `administradorId`, `empresaId`, `global`, `acao`, `recurso`, `resultado`, `inicio`, `fim`, `pagina` e `tamanho` permanecem. A consulta aceita ainda `categoria`, `recursoId`, `correlacaoId`, `busca` e o par `de`/`ate` em ISO civil. Os instantes legados permanecem inclusivos. As datas civis inclusivas usam internamente início do primeiro dia até o início exclusivo do dia seguinte a `ate`. A página é de base zero e tem no máximo 100 itens.

O detalhe entrega somente atributos tipados e autorizados por ação e versão. A busca não percorre metadados. Senhas e hashes, chaves e tokens, conteúdo de mensagens e evidências de titularidade ficam fora da projeção. Os históricos específicos de módulo e chamado reutilizam a projeção. O operador usa nome e ID persistidos na ocorrência. Não há operações para editar ou excluir eventos pela API, nem alteração da política de retenção. A garantia cobre a aplicação e as transações existentes, sem selo criptográfico ou proteção contra alterações diretas por acesso privilegiado ao banco.

## Componentes

A consulta usa cabeçalho, lista/tabela, busca, paginação, seletor de período, painel de filtros, estados, badges, seções e painel lateral oficiais do Admin V2. A comparação é uma composição semântica local com os campos conhecidos do domínio. Os componentes compartilhados e o catálogo permanecem com as mesmas APIs.

## Desempenho no PostgreSQL descartável

Medição de execução SQL via `EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)` com 400 identificadores de empresa, 30 nomes sintéticos e distribuição ao longo do tempo. Foram executados a contagem, a página de 20 eventos, a segunda página no contexto, o UUID seletivo, a busca textual e o detalhe. A tabela temporária usou os mesmos índices e foi analisada antes de cada série.

A consulta executa um COUNT e, se houver resultados para a página, um SELECT de projeção no mesmo snapshot. O detalhe usa um SELECT independente pela chave primária. A ordenação usa `ocorrido_em DESC, id DESC`. O índice temporal serve à paginação global, o índice de empresa à paginação contextual e o novo índice à correlação. O planejador pode preferir varredura sequencial para contagens amplas. O filtro textual aplica a janela temporal antes de examinar nomes e ações. A troca de consulta cancela a requisição anterior no Admin. Os timings descrevem uma amostra local e não expressam capacidade de produção.

| Execução SQL (ms) | 10 mil | 100 mil |
| --- | ---: | ---: |
| Contagem global na janela | 0,970 | 3,741 |
| Primeira página global | 0,017 | 0,014 |
| Contagem contextual | 0,024 | 0,058 |
| Segunda página contextual | 0,025 | 0,015 |
| Correlação exata | 0,009 | 0,029 |
| Contagem com texto | 3,472 | 8,114 |
| Detalhe pela chave primária | 0,022 | 0,034 |

## Testes e dívidas

- Admin com 187 testes Angular e 5 testes do verificador de ícones aprovados. Build de produção incluindo SCSS gerado, com avisos de Sass do tema existente.
- Backend com 7 testes de auditoria executados no PostgreSQL descartável e 15 de arquitetura focada. Cobertura de autorização, período civil, paginação, categoria, busca exata, operação legada, projeção e rollback. Empacotamento Maven concluído.
- A suíte de arquitetura ampliada ainda aponta a dependência de `AdminEmpresaLeitura` em `IndicadoresComerciaisSql`. A mesma referência está no SHA inicial do Backend. O teste modular excedeu o heap na execução ampliada e aprovou os 38 testes na reexecução isolada. Os fixtures de webhook sem `NucleoComercialApi`, os rollbacks antigos, o estado das suítes ampliadas do App, a homologação dos mecanismos ativáveis, a publicação de `clickmanager-app:latest` por pipelines antigos e o dimensionamento de infraestrutura permanecem no inventário do Recorte 1.7.

## Homologação integrada

O Admin de produção e o Backend real foram executados em loopback com PostgreSQL 16.6 descartável. Login administrativo, política de experimentação, concessão e revogação, concessão de direito ao módulo, revogação de sessões ERP, registro de regularização assistida, resposta de chamado e acompanhamento geraram eventos pelo fluxo real. Foram validadas a consulta sem sessão, a sessão de troca obrigatória, a rejeição de token ERP, o acesso contextual cruzado, o filtro empresarial conflitante, a busca por UUID e a omissão dos marcadores privados. O teste PostgreSQL complementa essa evidência com registros legados, limites civis, filtros combinados e rollback.

A homologação cobre as operações administrativas registradas nesta versão. A edição cadastral empresarial pelo Admin não tem endpoint de escrita neste recorte, portanto não gerou evento no roteiro. A regularização foi exercitada até o registro do caso. O ambiente local usou o canal de teste, sem cobrança, envio de mensagem real ou exclusão externa.

- **Conclusão técnica — GO** para a leitura de auditoria.
- **Homologação controlada — GO** para a consulta e operações auditadas exercitadas.
- **Ativação operacional — NO-GO** conforme a restrição deste recorte.

### Capturas

- Desktop — [lista global](evidencias/admin-auditoria-1-5/global-desktop.png), [contexto vazio](evidencias/admin-auditoria-1-5/contexto-vazio.png), [contexto com poucos registros](evidencias/admin-auditoria-1-5/contexto-poucos.png) e [comparação do módulo](evidencias/admin-auditoria-1-5/detalhe-desktop.png).
- Tablet — [painel de filtros contextuais](evidencias/admin-auditoria-1-5/filtros-tablet.png).
- Mobile — [lista contextual](evidencias/admin-auditoria-1-5/contexto-mobile.png), [carregar mais](evidencias/admin-auditoria-1-5/ver-mais-mobile.png) e [detalhe sem comparação](evidencias/admin-auditoria-1-5/detalhe-mobile.png).
