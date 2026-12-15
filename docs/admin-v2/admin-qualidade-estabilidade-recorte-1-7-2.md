# Recorte 1.7.2 — Qualidade e estabilidade

O Backend, o Admin e o App encerraram a rodada local com 4.231 testes aprovados e três builds de produção aprovados. O Diretório preservou a consulta paginada de carteira ao migrar para o contrato publicado por Assinaturas. O PostgreSQL vazio e a atualização sintética passaram. A restauração a frio preservou os registros de controle e permitiu iniciar o Backend. No App, o onboarding e o painel de item passaram a caber nas larguras móveis cobertas.

## Baseline e reprodução

| Repositório | SHA inicial | Baseline inicial | Baseline final | Build final |
| --- | --- | --- | --- | --- |
| Backend | `488d2b32` | 1.669 reportados em 59,35 s. 1.433 aprovados, 2 falhas, 4 erros e 230 ignorados sem ambiente opt-in. A arquitetura ficou fora dessa rodada após a falha do Surefire padrão. | 1.706 testes padrão e PostgreSQL, mais 159 de arquitetura em 215,03 s. Todos aprovados, sem ignorados. | 9,69 s |
| Admin | `22911b6` | 189 aprovados em 12,82 s, mais a checagem de ícones. | 189 aprovados em 13,74 s, mais a checagem de ícones. Sem ignorados. | 13,26 s |
| App | `a4088d6` | 2.155 aprovados e 22 falhas em 72,30 s. | 2.177 aprovados em 64,29 s, sem ignorados. Uma segunda execução integral também aprovou os 2.177 testes. A execução focada aprovou 178 testes. | 31,87 s |

A branch dos três repositórios é `feature/admin-v2-consolidado`. Os tempos de teste são de parede e os tempos dos builds Angular vêm do compilador. Foram usados macOS, JDK 21, PostgreSQL nativo 16.6 em loopback, Liquibase 4.27, Node 22 e Chrome Headless 159. Admin e App usaram os respectivos lockfiles.

- Backend com fixtures provisionadas conforme o [procedimento do owner](../../../clickmanager-backend/docs/platform/qualidade-recorte-1-7-2.md). `./mvnw -o test` cobre testes unitários, de módulo, de integração PostgreSQL e arquitetura. `./mvnw -o -DskipTests package` empacota a aplicação. A execução arquitetural isolada aceita `./mvnw test-compile surefire:test@architecture-tests`.
- Admin e App. `npm test -- --watch=false --browsers=ChromeHeadless` executa as suítes Angular completas. O pretest do Admin executa a checagem de ícones e seus cinco testes Node. `npm run build -- --configuration production` produz os bundles. O log de compilação cobre o SCSS e os diagnósticos do Angular.
- Asserções de largura e de componentes exercitaram a UI em Chrome. A validação de navegação usou o Backend, Admin e App reais e dados sintéticos. Os três builds ocorreram depois das alterações de código.

## Matriz de resolução

| Dívida ou regressão | Baseline e causa | Correção e evidência | Situação | Commit |
| --- | --- | --- | --- | --- |
| Administração dependia de internals de Assinaturas | O Diretório importava implementação de persistência para montar sua consulta | O owner publica relação de IDs e parâmetros nomeados. A consulta agrega critérios, conta e pagina no banco. Sete testes PostgreSQL do Diretório e a suíte arquitetural passaram. O plano SQL confirmou duas consultas. | Resolvida | Backend `ace652e4` |
| Fixture de segurança do webhook Evolution | Dois erros de inicialização por ausência de um contrato publicado no contexto restrito do teste | Registra a dependência com resposta que falha em caso de chamada indevida. Os testes exercitam a rota POST exata, exigência de segredo e negação de acesso anônimo sem autenticação própria. A suíte PostgreSQL do ClickWhatsApp também passou. | Resolvida | Backend `136e5da7` |
| Autenticação sem vínculo no JWT legado | Dois erros, em JWT e SMTP. A seleção de valor primitivo tentava desembrulhar a empresa nula. | Preserva o valor nulo somente após a verificação do token e do usuário. As verificações de permissão e identidade empresarial do SMTP e os testes de sessão passaram. | Resolvida | Backend `136e5da7` |
| Fixtures de notificações e configuração | Dois testes falharam. A consulta de nomes em lote não tinha fixture e o teste de produção esperava uma propriedade removida. | A fixture verifica o lote exato da consulta publicada. O teste comprova a ausência da configuração antiga em produção. | Resolvida | Backend `136e5da7` |
| Rollback integral de migrations comerciais | Liquibase tentou reverter o SQL sem inversa da migration 170. A pré-condição legada 014b usa CONTINUE quando a tabela antiga está ausente. | Separa atualização completa da reversão explícita de 162 no checkpoint em que ela é a última. Valida a atualização seguinte, inventaria as inversas e ensaia restauração em instância descartável. | Resolvida para validação local. Irreversibilidade histórica documentada. | Backend `ace652e4`, `4923748b` |
| Kanban comercial | 11 falhas. As fixtures esperavam seis colunas por padrão. O contrato exibe as quatro abertas e inclui encerradas quando solicitado. | Exercita os dois modos, DTO completo, filtro, permissões, bloqueio de transições, atualização otimista e confirmação e recusa de cancelamento. | Resolvida | App `c8e9616` |
| Adicionar item e onboarding mobile | Quatro falhas do painel de item e uma de onboarding. O espaçamento e as dimensões intrínsecas de controles excediam o espaço disponível. | Ajusta o stepper e o controle de preço no breakpoint existente. Testes passaram para 320, 360 e 390 px e modos fixo e dimensional. Chrome real emulado confirmou a navegação com um item importado. | Resolvida | App `3529cf8` |
| Categorias e usuários | Três falhas em seletores e envio de valores. A fixture usava texto anterior e tratava o select fora da rotina compartilhada. | Exercita o botão acessível, o tratamento de `true`, `false` e `null`, e reinício da página. | Resolvida | App `c8e9616` |
| Clipboard, compartilhamento e Toastr | Três falhas. Uma fixture descartava o descriptor original de `navigator.clipboard` após teste de presença pública. | Restaura o descriptor original no `finally`. A cobertura preserva texto completo, erros do clipboard, nova tentativa e feedback real do Toastr. Duas suítes integrais e uma focada passaram. | Resolvida na execução local | App `c8e9616` |
| Financeiro mobile e Meu Site | Casos históricos aprovados na baseline e repetidos na suíte final. | Foram mantidas as asserções e os fluxos históricos. A evidência para essas áreas é automatizada. | Não reproduzida com evidência | — |
| Biblioteca de Produtos | Requeria cobertura após atualização de esquema, restauração e importação | Fixtures PostgreSQL e suites dos três projetos passaram. Validação em navegador incluiu Biblioteca no Admin e importação assíncrona real seguida de uso de item no App. | Aprovada no ambiente local | Backend `4923748b` |
| Sass compartilhado | Sass acusava funções legadas e interpolação de nomes de cores | Moderniza funções usadas no grid e em botões e preserva as chaves de seletor. Builds aprovados e verificações de UI preservadas. | Resolvida | Admin `42ab205`, App `dffa4bc` |
| Avisos de Angular, CommonJS e processamento Java | Diagnósticos de imports, encadeamento opcional e coalescência em outros templates. `qrcode` e `chance` continuam CommonJS. O processador Sisu declara nível antigo de Java. | Avisos mantidos visíveis. Troca de dependência ou revisão ampla dos templates exigiria cobertura adicional de QR, payloads e telas de fora das correções. | Exceção justificada | — |
| Heap e intermitências | O histórico registra pressão do ArchUnit. A baseline parcial consumiu pico RSS de 1,35 GiB. | Surefire usou G1, limite de heap de 2 GiB, cache Spring de quatro contextos e uma JVM serial por classe de arquitetura. A rodada integral consumiu pico RSS de 1,61 GiB, sem Full GC registrado nos logs dessa execução. As rodadas têm cobertura distinta. | Suíte local estável. Carga prolongada é dependência operacional. | — |

O [inventário da baseline](evidencias/recorte-1-7-2/falhas-baseline.csv) registra os 28 casos que falharam, com nome do teste, causa, impacto e SHA. O diagnóstico também cruzou os relatórios de [Identidade](../../../clickmanager-backend/docs/platform/identidade-fechamento-recorte-1-3-1-4.md), [Auditoria](admin-auditoria-recorte-1-5.md), [migração global](admin-migracao-global-recorte-1-6.md), [equivalência](admin-equivalencia-legado-recorte-1-7-1.md) e [Biblioteca](admin-biblioteca-recorte-1-7-1-1.md).

A compilação direta do Sass de tema, com a mesma versão de Sass em cada projeto, produziu CSS idêntico antes e depois da limpeza no Admin e no App.

O benchmark com 10 mil empresas registrou duas consultas e p95 de 17,382 ms no candidato. As duas medições da referência foram 17,444 e 26,006 ms. A amostra local confirma o número de consultas e a igualdade funcional do resultado, com variação entre rodadas. O plano anexado é de uma base pequena restaurada e mede a contagem e a leitura com filtro de carteira, respectivamente em 0,394 e 1,061 ms. [Plano SQL](evidencias/recorte-1-7-2/plano-carteira.txt)

## Liquibase e recuperação

O [inventário](evidencias/recorte-1-7-2/inventario-liquibase.csv) classifica 329 definições do master por arquivo, ID, tipos, inversa e checksum. Há 54 inversas explícitas, 108 inferidas pelo Liquibase e 167 sem inversa. A capacidade sintática de gerar uma inversa não garante compatibilidade da aplicação anterior nem preservação dos dados. O master atual termina em 174. O próximo número de migration é 175.

| Cenário | Evidência local |
| --- | --- |
| Banco vazio | Master validado e aplicado pela fixture comercial. |
| Legado sintético | Checkpoint antes de 162, aplicação das revisões até 174 e assertions de contratos, pagamentos e leitura da carteira. O caminho mantém a limpeza legada condicional de 014b. |
| Reversão de 162 | Inversa explícita aplicada e master reaplicado no banco dedicado ao checkpoint. |
| Recuperação física | Cluster doador parado, backup a frio, extração em diretório vazio e inicialização da cópia na mesma versão de PostgreSQL. O histórico passou de 313 entradas no checkpoint a 328 na cópia atualizada. A definição 014b permaneceu condicional. |
| Integridade e aplicação | A cópia preservou empresa, pagamento, 177 itens de Biblioteca e versão 3 da sessão revogada. A atualização confirmou o vínculo de contrato migrado e o Backend iniciou sobre a cópia. Abertura de tráfego e revogações posteriores ao backup ficam para o plano operacional. |

A preservação dos demais domínios foi exercitada pelas fixtures de Identidade, ClickWhatsApp, Biblioteca, Administração, Pedidos e Assinaturas. O ensaio físico usou registros de controle representativos e tem validade para essa cópia sintética. Os checksums permanecem preservados. O processo aplicável a migrations irreversíveis está no [procedimento de recuperação do owner](../../../clickmanager-backend/docs/platform/qualidade-recorte-1-7-2.md).

## Evidências visuais e ambiente

| Fluxo | Evidência |
| --- | --- |
| Diretório com filtro de carteira respondendo HTTP 200 | [Admin desktop 1440 px](evidencias/recorte-1-7-2/admin-diretorio-desktop.png) |
| Biblioteca | [Admin tablet 820 px](evidencias/recorte-1-7-2/admin-biblioteca-tablet.png) |
| Onboarding de produtos | [App 360 px](evidencias/recorte-1-7-2/app-onboarding-360.png) |
| Painel de item com importação da Biblioteca | [App 320 px](evidencias/recorte-1-7-2/app-adicionar-item-320.png), [App 360 px](evidencias/recorte-1-7-2/app-adicionar-item-360.png), [App 390 px](evidencias/recorte-1-7-2/app-adicionar-item-390.png) |

As capturas usam Chrome emulado. Fontes de ícones de CDN foram bloqueadas no navegador de validação e podem aparecer como texto. Kanban, compartilhamento, Financeiro, Meu Site, Usuários e aviso global de validade têm evidência automatizada nesta rodada. O teste real do Diretório habilitou a leitura comercial só no processo descartável e usou a mesma base sintética. O fechamento encerrou o Backend local, ambos os proxies e os clusters PostgreSQL usados. O contêiner de recortes anteriores não foi inspecionado. O backup sintético e logs locais ficaram fora dos repositórios.

## Gates

| Gate | Decisão |
| --- | --- |
| 1. Arquitetura Backend | GO. Contrato do owner e 159 testes arquiteturais. |
| 2. Segurança e webhook | GO local. Contexto corrigido e verificações de autenticação e autorização aprovadas. |
| 3. Migrations e recuperação | GO técnico. Master, upgrade, checkpoint reversível e recuperação descartável. |
| 4. Qualidade funcional App | GO local. 2.177 testes e validação móvel das áreas corrigidas. |
| 5. Estabilidade Admin | GO local. 189 testes, checagem de ícones e navegação real em duas larguras. |
| 6. Estabilidade das suítes | GO local. Cobertura integral e limites de execução medidos. |
| 7. Build dos três projetos | GO. Três builds aprovados. |
| 8. Baseline consolidada | GO. 4.231 testes aprovados nas três suítes finais. |
| 9. Conclusão técnica 1.7.2 | GO técnico local, com as limitações de homologação registradas. |
| 10. Preparação 1.7.3 | GO para o planejamento das pendências operacionais. |
| 11. Ativação operacional | **NO-GO**. Depende da homologação operativa e da estratégia de corte. |

O inventário do **1.7.3** inclui pipelines legados, origem da imagem `clickmanager-app:latest`, consumidores ativos, SMTP institucional, regularização real de identidades, Asaas, conciliação e reversões comerciais, Evolution, carga prolongada e mista, dimensionamento, testes em dispositivos físicos, backup operacional e estratégia de corte.

O **1.7.4** concentra retirada do Admin legado, rotas e links históricos, destino inicial, compatibilidade do retorno de autenticação, indicadores cuja retirada foi aprovada, correspondência de IDs antigos da Biblioteca e dependências comerciais de corte.

## Commits

- Backend de `488d2b32` a `4923748b`. Commits `ace652e4`, `136e5da7` e `4923748b`.
- App de `a4088d6` a `dffa4bc`. Commits `3529cf8`, `c8e9616` e `dffa4bc`.
- Admin de `22911b6` a `42ab205` para o código validado, seguido pelo commit deste relatório e das evidências.
