# Recorte 1.7.3 — Homologação geral e preparação operacional

A homologação reproduziu e corrigiu um erro que impedia a listagem de pedidos do Depósito quando chamada sem datas. O PostgreSQL recebia parâmetros nulos sem tipo no teste `IS NULL`. A consulta usa parâmetros `timestamp` explícitos e mantém o filtro por empresa, o início inclusivo e o fim exclusivo. O limite de fim enviado pela API continua incluindo o último dia solicitado. A correção dispensa migration.

A ativação operacional permanece **NO-GO**. Esta entrega prepara versões, controles, critérios de interrupção e evidências para uma janela que ainda depende dos responsáveis.

## Referências e mudanças

| Repositório | Branch | SHA inicial | Mudança |
| --- | --- | --- | --- |
| Backend | `feature/admin-v2-consolidado` | `4923748b` | Tipagem do filtro de pedidos, teste PostgreSQL, gerador de carga local e runbook. |
| Admin | `feature/admin-v2-consolidado` | `035e2a3` | Relatório e evidências. Bundle de produção da baseline validado por navegação local. |
| App | `feature/admin-v2-consolidado` | `dffa4bc` | Bundle da baseline exercitado localmente. |
| Infra | `feature/clickwhatsapp-evolution-infra` | `47bb430` | Inventário e estratégia de promoção por digest. |

- [Inventário operacional, arquitetura e pipelines](../../../clickmanager-infra/docs/homologacao-operacional-1-7-3.md)
- [Runbook, configurações, flags, backup, recuperação e integrações](../../../clickmanager-backend/docs/platform/homologacao-operacional-1-7-3.md)
- [Baseline 1.7.2 e inventário de 329 changesets](admin-qualidade-estabilidade-recorte-1-7-2.md)
- [Matriz de rotas e equivalência 1.7.1](admin-equivalencia-legado-recorte-1-7-1.md) e [Biblioteca 1.7.1.1](admin-biblioteca-recorte-1-7-1-1.md)

## Rastreabilidade operacional

A Infra passou em `bash scripts/validate.sh local` e nos 52 testes de `python3 -m unittest discover -s tests -v`. Três pipelines versionados escrevem `ghcr.io/code2youlabs/clickmanager-app:latest`, com risco de sobrescrita condicionado às permissões efetivas do registro. O workflow do App também permite continuar após falha dos testes. O inventário registra a verificação do digest implantado, separação das publicações históricas, gate de testes e eventual retirada dos workflows após confirmar consumidores. Os digests e permissões reais, firewall, origem Cloudflare, recursos da Lightsail, processos ativos e janela de mudança permanecem pendentes de acesso autorizado.

## Matriz de riscos

| Risco e causa | Probabilidade e impacto | Evidência | Mitigação e responsável proposto | Gate e encerramento |
| --- | --- | --- | --- | --- |
| Sobrescrita de imagem por três produtores | Possível, alto | Mesmo namespace/tag, disparo na main e manual | Infra e release, produtores separados e promoção por digest com proveniência | 7 aberto até provar digest ativo e permissões |
| Fluxo administrativo inacessível na transição | Possível, alto | Compose injeta variável antiga e identidade é persistida | Administração provisiona acesso em banco vazio, troca senha, confirma segundo login e encerra bootstrap | 1 e 9, validar conta individual antes da promoção |
| Exposição de tooling privilegiado | Possível, alto | Dozzle publica porta 9999 e usa socket Docker | Infra confirma acesso privado, firewall e ACL de Portainer/Dozzle | 5 e 6, validar exposição efetiva e política autorizada |
| Revogação desfeita por restauração antiga | Possível, crítico | Versão de sessão e provas dependem do checkpoint do banco | Segurança reaplica eventos ou invalida emissores, exige novo login e verifica duas fronteiras | 8 e 9, provar rejeição de token anterior em cópia isolada |
| Perda ou bloqueio no upgrade de banco | Possível, crítico | 167 changesets sem inversa, DDL e locks | DBA valida restauração, checksums, volume, corte de escrita e tempo na amostra autorizada | 8, fechar com recuperação verificada e RPO/RTO aceitos |
| Perda de cobertura ou duplicidade de cobrança | Possível, crítico | Vínculos ambíguos, timeout, eventos tardios e policy de reversão pendente | Assinaturas e Financeiro comparam decisores, preservam referências, bloqueiam mudança enquanto houver divergência indevida | 11–13, conciliação e prova em sandbox autorizada |
| Retirada indevida de benefício histórico | Possível, alto | Aplicação e remoção manual legadas não equivalem a checkout ou concessão | Comercial inventaria reservas, consumo e aplicações abertas e aprova destino por caso | 12 e 20, decisão formal antes de retirar capacidade |
| Exclusão indevida de instância | Baixa com worker off, crítico | Limpeza opt-in e janela de retenção de sete dias | ClickWhatsApp comprova posse, permissões, elegibilidade, backup e reativação | 14 e 18, ensaio externo descartável e aceito |
| Pressão de memória com coexistência de serviços | Alta no dimensionamento histórico, alto | Registro anterior de Lightsail com 1,9 GiB e Evolution com limite candidato de 2,5 GiB | Infra mede coexistência, heap, memória nativa, disco, reservas, carga e backup | 6 e 15, capacidade representativa confirmada |
| Canal de SMTP sem entrega ou destino inadequado | Possível, alto | Aceite SMTP e entrega representam evidências diferentes. Remetente e DNS dependem do ambiente. | Identidade e Infra aprovam remetente, TLS e SPF/DKIM/DMARC e destinatários autorizados | 10, prova operacional de entrega e revogação |
| Diretório e pedidos degradados na ativação | Possível, alto | Carga sintética local mede leituras e refresh com amostra reduzida | Owners monitoram percentis, erros, pool e filas por mecanismo e param quando houver saturação sustentada | 15 e 17, volume real aprovado e roteiro de monitoramento ativo |

## Corte futuro e compatibilidade de rotas

A ordem proposta inicia com inventário, digests, compatibilidade e backup. A aplicação de migrations e disponibilidade do Admin vêm em checkpoints separados. Identidade e canal institucional exigem consentimento e evidência próprios. Contratos vêm antes da jornada, e o financeiro depende de jornada, conciliação e Asaas. Gestão de módulos pode ser ensaiada com worker de limpeza desligado. A ativação de limpeza exige evidência separada de Evolution e retenção.

No 1.7.4, a matriz do 1.7.1 dá destino a favoritos, busca, query parameters, fragmentos, retorno após login, troca de senha, links de chamados e notificações. Preserve o destino inicial atual até decisão. Quando não houver correspondência documental entre ID de modelo legado e item da Biblioteca, o destino candidato é a listagem atual com orientação. Links comerciais continuam no caminho híbrido enquanto o núcleo depender de flags, conciliação ou homologação. Uma URL do ERP conserva seu fluxo próprio de autenticação.

## Decisões e dependências

| Tipo | Decisão ou pendência | Evidência de aceite |
| --- | --- | --- |
| Negócio | Reversões financeiras e destino de aplicações manuais de benefícios | Política aprovada para evento financeiro, contrato, acesso e reserva |
| Operação | Regularização de identidades reais e canal institucional | Cópia autorizada, papéis distintos, roteiro de exceções, remetente e destinatários aprovados |
| Infraestrutura | Procedência da imagem vigente, estado dos pipelines e consumidores ativos | Digest, SHA, origem, permissões e vínculo com usuários ou integrações |
| Sandbox externo | Asaas e Evolution | Credenciais dedicadas, escopo de egress e callback, prova real controlada |
| Recuperação e corte | RPO, RTO, janela, congelamento de escritas e ordem de ativação | Ensaio medido e aprovação dos responsáveis |
| Equipamento | Aparelhos físicos e player | Segurança e jornadas em aparelhos reais autorizados |

## Homologação funcional integrada

| Área | Observação no ambiente sintético |
| --- | --- |
| Administração | Login individual, primeira troca obrigatória, revogação do bearer, rejeição da identidade ERP e acesso a Minha conta. Em Chrome, 22 destinos V2 renderizaram e consumiram API. Inclui navegação global, analytics e contexto de usuários e módulos. Auditoria de mutações vem também da regressão Backend. A regularização ponta a ponta reaproveita a evidência do 1.3.1.4. |
| Gráfica | Cadastro, onboarding, trial, perfil e importação de produto da Biblioteca. Cliente, catálogo, orçamento, conversão idempotente em pedido e recebimento pelo Backend real. App navegou para pedidos e copiou a mensagem completa em viewport de 390 px. Sem envio de WhatsApp. |
| Depósito | Cadastro, onboarding, trial, perfil, catálogo compartilhado e Biblioteca gráfica recusada. Cliente, orçamento, pedido idempotente, entrada e reserva de estoque pela API. O App exibe Orçamentos pelo caminho compartilhado. No SHA inspecionado, a criação de pedido do Depósito está exposta no Backend, enquanto a UI de Orçamentos apresenta a conversão como funcionalidade futura. A homologação do pedido foi pela API. |
| Consumidores | A Landing registrou evento local e carregou oferta pública. O site publicado de fixture resolveu seu host, carregou o catálogo e recusou host sem site. O Player web obteve ativação pendente do Backend. Vinculação a TV e reprodução em equipamento físico ainda não foram exercitadas. |
| Segurança local | Bearers Admin e ERP rejeitados na fronteira oposta. Leitura administrativa anônima recusada. Troca obrigatória, logout e revogação comprovados. Pedido de outro tenant recusado. Nenhum bearer administrativo observado nas requisições externas que o navegador bloqueou. Segredos sintéticos selecionados ausentes dos bundles. |
| Comercial em modo híbrido | Nos dois cadastros sintéticos criados com a jornada desligada, o decisor legado permitiu o acesso pelo trial. A leitura do núcleo marcou ambos como bloqueados e com legado não conciliado. O teste conservou a decisão operacional legada. A divergência exige inventário e reconciliação antes de trocar o decisor. |

As capturas são de Chrome emulado. O navegador bloqueou fontes e serviços de fora do ambiente de homologação. Alguns ícones do App aparecem como texto. A evidência pública usa hosts mapeados para loopback dentro do navegador. Firefox, WebKit e aparelhos físicos permanecem fora desta rodada. [Jornadas](evidencias/recorte-1-7-3/jornadas.jsonl) · [Consumidores](evidencias/recorte-1-7-3/consumidores.jsonl)

## Banco e recuperação observada

O PostgreSQL 16.6 nativo restaurou um checkpoint sintético pré-162 e iniciou o Backend. O Liquibase reportou 16 definições executadas, considerando uma pré-condição histórica com CONTINUE. Após a atualização, a tabela de controle tinha 328 entradas. No upgrade local, a 162 executou em 62 ms e a 174 em 3 ms. O major de PostgreSQL 14 do Compose operacional exige seu próprio ensaio com volume autorizado.

Os inventários de Identidade e Assinaturas executaram como leitura sobre a fixture. Os registros de controle confirmaram uma empresa de recuperação, um pagamento de R$ 199,00, um contrato migrado, 177 modelos da Biblioteca e versão 3 da sessão administrativa no checkpoint. Um segundo backup a frio teve checksum verificado. O Backend retomou o acesso depois do reinício de PostgreSQL. Uma sessão administrativa foi revogada depois do checkpoint. Uma cópia isolada com emissores Admin e ERP rotacionados recusou ambos os tokens anteriores e aceitou novos logins. O ensaio físico foi sintético e local. [Inventários](evidencias/recorte-1-7-3/inventarios.txt)

## Carga e dimensionamento

As referências anteriores incluem p95 de 17,382 ms no Diretório com 10 mil empresas e duas consultas, Biblioteca com p95 de 83,60 ms em 10 mil modelos e [ondas de Identidade em duas réplicas](../../../clickmanager-backend/docs/platform/identidade-integracao-recorte-1-3-1-2.md). Os percentis desta rodada usam um conjunto pequeno e variam por operação HTTP.

| Fase | Segundos | Sucessos | Falhas de transporte | Descartadas |
| --- | ---: | ---: | ---: | ---: |
| Aquecimento | 29,52 | 60 | 0 | 0 |
| Baixa | 44,85 | 270 | 0 | 0 |
| Intermediária | 59,93 | 720 | 0 | 0 |
| Sustentada nominal de 20/s | 1.820,27 | 30.049 | 11 | 5.940 |
| Recuperação | 29,52 | 60 | 0 | 0 |

A fase sustentada obteve 16,51 respostas bem-sucedidas/s no intervalo inteiro. Entre respostas bem-sucedidas, o p95 por rota variou de 8,75 a 28,35 ms e o p99 de 11,28 a 31,57 ms. As amostras de CPU incluem uma interrupção de 376 segundos. O gerador então tentou recuperar o atraso, atingiu seu limite de simultaneidade e descartou solicitações. As 11 falhas foram classificadas pelo cliente como falhas de transporte. O ensaio ficou **inconclusivo para 20/s contínuos**. O gerador final descarta horários perdidos sem disparar rajada de compensação e separa o atraso local do limite de concorrência. A repetição curta aprovou 2.400 requisições em 120 segundos a 20/s e 3.510 requisições nas cinco fases, sem erros ou descartes. Essa repetição confirma o controle de ritmo no intervalo ensaiado. [Carga de controle](evidencias/recorte-1-7-3/carga-controle.jsonl)

Nas amostras, o PostgreSQL apresentou dez conexões, até uma ativa, zero espera de lock, zero locks pendentes e zero deadlocks. O RSS do Backend chegou a aproximadamente 732 MiB nas amostras. A JVM usou heap limitado a 512 MiB. Os logs G1 registraram pausa máxima de 13,71 ms e zero Full GC. A carga sustentada cobre oito leituras HTTP e refresh ERP periódico, com workers destrutivos, integrações externas e emissão de cobrança desligados. Saturação de pool JDBC, crescimento de filas de produção e carga mista de escritas com Evolution precisam de um ensaio de capacidade separado. [Carga](evidencias/recorte-1-7-3/carga-sustentada.jsonl) · [PostgreSQL](evidencias/recorte-1-7-3/postgres-amostragem.csv) · [Processos](evidencias/recorte-1-7-3/processos-amostragem.csv)

A estação local tinha 16 GiB e oito CPUs lógicas. A única referência disponível da Lightsail é histórica, com 1,9 GiB e sem swap. Antes de definir um tamanho mínimo, some o consumo de Backend e PostgreSQL, a reserva de 2,5 GiB do candidato Evolution, Redis, frontends, SO e disco para backup e restauração. A reserva de Evolution sozinha excede a memória histórica da Lightsail. Para a configuração com margem de crescimento, use o pico simultâneo medido de cada serviço, separe capacidade de recuperação e valide a contenção sob tráfego e fila representativos. Sem medição autorizada da coexistência, nenhuma capacidade operacional foi aprovada.

## Integrações e resiliência

Duas réplicas do Backend com a mesma configuração isolada comprovaram cadastro local, cookie `Secure` e `HttpOnly`, recusa sem CSRF, refresh na segunda réplica e rejeição do bearer na primeira após logout. O startup rejeitou jornada comercial habilitada com contratos desabilitados. A configuração permitida de contratos, jornada e financeiro foi testada exclusivamente com provedor Asaas simulado em loopback.

A caixa SMTP STARTTLS da fixture aceitou verificação e recuperação, conferiu o remetente e o destinatário sintéticos e simulou recusa. O retorno público permaneceu neutro, e a sessão vigente continuou válida. A caixa local não prova entrega institucional. O simulador Asaas confirmou emissão pendente, recusa do webhook sem segredo, replay autenticado idempotente e uma única contratação confirmada. O App real apresentou a oferta. A configuração atual do financeiro exige origens de loopback e autenticação do callback. Uma sandbox externa exige autorização e solução de configuração aprovada pelo owner.

A suíte PostgreSQL do ClickWhatsApp cobriu conexão, inbox, despacho, propriedade e retenção com fixtures. A evidência histórica do owner Infra cobre dependências PostgreSQL e Redis da Evolution em Docker descartável. Este recorte não habilitou limpeza destrutiva, não enviou WhatsApp e não verificou pareamento e entrega externos. A resiliência real ensaiada foi reinício do PostgreSQL, inicialização do Backend no backup restaurado e revogação cruzada. Respostas perdidas e retomada de fila foram cobertas pelas regressões e evidências anteriores. [Recuperação e integrações](evidencias/recorte-1-7-3/recuperacao-e-integracoes.txt)

## Capturas

| Jornada | Evidência |
| --- | --- |
| Diretório e indicadores em desktop | [Empresas](evidencias/recorte-1-7-3/admin-empresas-1440.png), [Visão comercial](evidencias/recorte-1-7-3/admin-comercial-1440.png) |
| Biblioteca em tablet | [Admin 820 px](evidencias/recorte-1-7-3/admin-biblioteca-820.png) |
| Gráfica e compartilhamento | [Pedidos](evidencias/recorte-1-7-3/app-grafica-390.png), [Clipboard](evidencias/recorte-1-7-3/app-grafica-compartilhamento-390.png) |
| Depósito | [Orçamentos](evidencias/recorte-1-7-3/app-deposito-390.png) |
| Jornada comercial isolada | [Checkout](evidencias/recorte-1-7-3/checkout-isolado-390.png) |
| Consumidores públicos | [Landing](evidencias/recorte-1-7-3/landing-1280.png), [Site público sintético](evidencias/recorte-1-7-3/site-publico-1280.png) |

## Gates

| Gate | Decisão e condição |
| --- | --- |
| 1. Administração | **GO local.** Login, primeira troca, revogação, navegação e contexto empresarial em Chrome e regressão. |
| 2. Gráfica | **GO local.** Jornada de onboarding, Biblioteca, catálogo, orçamento, pedido, recebimento e Clipboard dentro do ambiente ensaiado. |
| 3. Depósito | **GO local para os contratos e as telas disponíveis.** Aplicabilidade do catálogo, orçamento, pedido e reserva. Pedido e estoque exercitados pelo Backend. |
| 4. Demais consumidores | **NO-GO para compatibilidade integral.** Landing, site público e ativação inicial do Player validados. Confirmar dispositivos, consumidores históricos e fluxos externos. |
| 5. Segurança local | **GO local.** Fronteiras de identidade e tenant, CSRF, revogação, webhook autenticado e recuperação com chaves novas. |
| 6. Infraestrutura versionada | **GO para revisão local.** Testes de configuração e deploy seletivo passaram. Capacidade, rede e configuração realmente implantadas dependem de inspeção autorizada. |
| 7. Pipelines e rastreabilidade | **NO-GO operacional.** Colisão de três produtores documentada. Confirmar digest vigente e aprovar isolamento dos produtores. |
| 8. Banco e recuperação | **GO local.** Upgrade representativo, backup com checksum, restauração e recusa de credenciais antigas. Ensaio PostgreSQL 14 e RPO/RTO operacionais permanecem pendentes. |
| 9. Identidade | **GO local.** Sessão isolada entre réplicas, refresh e logout. Regularização de contas reais exige cópia, decisão, papéis e autorização. |
| 10. SMTP institucional | **NO-GO externo.** Transporte local com STARTTLS e recusa simulada passou. Remetente, DNS e prova real de entrega pendentes. |
| 11. Assinaturas | **GO local.** Configuração permitida, oferta, emissão local, replay, confirmação única e leitura híbrida. |
| 12. Conciliação comercial | **NO-GO operacional.** Divergência de cobertura confirmada em dados sintéticos. Falta inventário em cópia autorizada e decisão financeira. |
| 13. Asaas externo | **NO-GO externo.** Homologação externa não executada. Simulador local aprovado. Confirmar sandbox, callback e aprovação da configuração externa. |
| 14. Evolution externa | **NO-GO externo.** Homologação externa não executada. Suites locais e roteiro disponíveis. Falta ambiente descartável externo autorizado para pareamento, entrega e retenção. |
| 15. Performance sustentada | **NO-GO a 20/s contínuos.** Interrupção do host e perda de slots. Repetir com estação estável, massa e mistura de escritas e filas representativas. |
| 16. Dispositivos físicos | **Não executado.** Roteiro preparado para equipamentos autorizados. |
| 17. Monitoramento | **GO para o roteiro.** Health e amostragem local. Confirmar visibilidade do pool, filas, orçamento de erro, thresholds e responsáveis na Infra real. |
| 18. Plano de corte | **GO para revisão.** Checkpoints, retorno, RPO/RTO candidatos e critérios de interrupção documentados. |
| 19. Conclusão técnica local | **GO para preparação local.** Gates de homologação incompleta permanecem separados, em especial a carga sustentada. |
| 20. Preparação 1.7.4 | **GO para planejamento.** Preservar rotas e compatibilidade híbrida até aprovar as dependências. |
| 21. Ativação operacional | **NO-GO.** Nenhum deploy, alteração remota, push ou merge autorizado neste recorte. |

## Suítes, builds e commits

| Repositório | Testes executados ou reaplicados | Build |
| --- | --- | --- |
| Backend | 11 testes focados. Suíte integral com 1.707 testes, incluindo fixtures PostgreSQL, e 159 de arquitetura, total 1.866 aprovados em 214,25 s. Sem ignorados na rodada final. | `./mvnw -o -DskipTests package` aprovado. |
| Admin | 189 testes Angular e cinco testes da checagem de ícones aprovados. | Build de produção aprovado. |
| App | 2.177 testes Angular aprovados em 56,50 s. A primeira tentativa desta rodada foi interrompida durante compilação, sem resultado Karma. A repetição integral usou o limite local de dois workers de build. | Build de produção aprovado. |
| Infra | 52 testes de deploy, provisionamento e configuração. Compose estrutural e sintaxe de scripts aprovados. | Verificação estática. Docker Desktop indisponível. |
| Landing | 33 testes de contrato Node e smoke real em Chrome. | Artefato web estático. Container Nginx do projeto não executado. |
| Site público | 78 testes Angular e smoke real de domínio correspondente e domínio ausente. | Build de produção aprovado. |
| ClickTV | 39 testes Angular, verificação do player legado e smoke de ativação inicial. | Build web de produção aprovado. APK nativo fora do ensaio. |

Foram preservadas as suítes de arquitetura e o limite de heap Maven. O Backend usou JDK 21, PostgreSQL nativo 16.6 e Liquibase 4.27.0. Frontends usaram Node 22.22.3 e Chrome Headless 159. A validação reutilizou a matriz de comandos do [1.7.2](admin-qualidade-estabilidade-recorte-1-7-2.md). As regressões alinhadas às correções mantiveram as asserções e o conjunto anterior de 4.231 testes, com um teste PostgreSQL novo. Avisos residuais de compilação do Angular, CommonJS e Sisu permanecem visíveis.

- **Backend** de `4923748b` a `1f2a1472`. Commits locais `24064d1f` do runbook, `a0a24f30` da correção e regressão PostgreSQL `5de2003d` do gerador e `1f2a1472` dos tempos de migration.
- **Admin** de `035e2a3` até o commit deste relatório e das evidências.
- **App** em `dffa4bc`. Sem alteração de código ou commit neste recorte.
- **Infra** de `47bb430` a `ccc6936`. Commit local do inventário e da estratégia de promoção por digest.

O arquivo do backup foi gerado em 0,98 s de parede na pequena fixture local. Os arquivos temporários contêm exclusivamente dados sintéticos e ficam fora dos repositórios. Logs de autenticação foram resumidos nas evidências. Os quatro clusters PostgreSQL, Backends, simuladores e proxies deste recorte foram encerrados e suas portas foram liberadas. O contêiner histórico permanece sem confirmação porque o socket do Docker Desktop estava indisponível.
