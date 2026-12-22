# Recorte 1.7.4.A.1 — Consolidação da arquitetura

O ClickManager prepara a primeira instalação oficial. As branches principais partiram dos commits entregues no Recorte 1.7.4.A, com árvores limpas. As branches históricas mantiveram seus SHAs e o histórico Git. Nenhum banco ou ambiente existente foi usado como alvo dos ensaios.

## Resultado por frente

| Frente | Resultado | Evidência e limite |
| --- | --- | --- |
| Identidade ERP | `/auth/v2` e sessões persistidas em desenvolvimento e produção. Emissores, refresh e Google do ERP antigo saíram do Backend. | Chrome validou autenticação, cookie `Secure` e `HttpOnly`, reload com refresh e segunda aba. O Admin mantém emissor e contas próprios. |
| Assinaturas | A decisão operacional sempre usa o núcleo, inclusive quando há legado pendente. O cadastro inicia experimentação independente de plano. | Gráfica e Depósito com acesso regular por experimentação. A cobertura de origem histórica só entra no cálculo quando existe fato no núcleo. O checkout positivo mantém proteção operacional de loopback. |
| Reversões financeiras | Estornos, disputas e divergências pertinentes abrem revisão. Encerramento elegível registra análise, motivo, evidência e administrador. | Compra e renovação no simulador, replay sem duplicação e encerramento concorrente com uma única trilha. Cobertura adquirida preservada. |
| Benefícios e concessões | O Admin usa aplicações contextuais do núcleo. A tela manual antiga foi retirada. Benefícios financeiros e concessões de dias conservam responsabilidades diferentes. | Alias `/cupons` abre o catálogo V2. Reservas incertas permanecem protegidas. |
| Histórico financeiro | A projeção de pagamentos legados e o resultado de cobranças antigas continuam disponíveis para consulta. | A emissão POST e o processamento de webhook antigos saíram. Registros históricos podem não ter evidência suficiente para virar contratação canônica. |
| Projetos históricos | Perfis e permissões já estão no histórico do App oficial. A implementação oficial também contém Meu Site e Banners. | Banners recuperou tratamento de erro de leitura, acesso restrito e nova tentativa no formulário atual. Testes do formulário foram recuperados. |
| Limpeza | Removidos modo por meta, seletores de arquitetura, login e cadastro paralelos, armazenamento persistente de credenciais, checkout anterior no App e tela de aplicações manuais. | A migração preserva tabelas. As leituras históricas necessárias continuam disponíveis. |
| Instalação limpa | Master até a 175, versões PostgreSQL 14.17 e 16.15. | 330 definições avaliadas e 329 entradas no histórico. Bootstrap, troca de senha, revogação da sessão inicial, reinício e novo login aprovados. |
| Documentação | Políticas atuais, guia de instalação de primeira entrada, referências de flags e configuração de Infra. | Relatórios anteriores permanecem como referência histórica. |

## Matriz de remoção

| Artefato antigo | Responsabilidade | Substituto oficial | Consumidores verificados | Decisão | Evidência |
| --- | --- | --- | --- | --- | --- |
| Emissores ERP em `/auth/login`, `/auth/google`, `/auth/refresh`, recuperação e cadastro antigos | Identidade humana ERP | `/auth/v2` e recuperação institucional | App, onboarding, contratos públicos da landing, autorizações próprias de dispositivos e integrações | Removidos dos perfis oficiais. Contratos retirados respondem 404. | Chrome e testes locais de Identidade, isolamento e namespace administrativo. |
| Meta `clickmanager-identidade-erp` e `CLICKMANAGER_IDENTIDADE_ERP_ISOLADA` | Seleção de arquitetura | Proxy de mesma origem e configuração de chaves do ERP | Desenvolvimento, produção e imagem oficial | Removidos. Espaços antigos do navegador são limpos no bootstrap. | Sem meta, access token apenas em memória e refresh por cookie. |
| `BILLING_NUCLEO_CONTRATOS_HABILITADOS`, `BILLING_NUCLEO_JORNADA_HABILITADA` e fallback em `BillingAccessService` | Seleção de decisor, trial e ofertas | Experimentos, contratações e calendário do núcleo | App, Admin, landing e autorização operacional dos módulos | Removidos. O contrato de acesso mantém a projeção esperada pelo aviso de validade. | Backend, jornada HTTP e comparação do diretório de empresas. |
| Checkout e confirmação legados | Escrever pagamentos e vigências do sistema anterior | `/api/assinaturas/checkout/jornada/**` e webhook autenticado do núcleo | App, checkout e Administração | Retirados da operação. Consulta de resultados financeiros anteriores preservada. | Compra e renovação no simulador. Testes de replay e validação. |
| Tela e mutações de aplicação manual | Aplicar ou retirar cupom antigo de uma empresa | Operações contextuais de benefício ou concessões | Admin V2 | Removidas. Alias antigo redireciona e a consulta histórica permanece disponível. | Rotas do Admin, teste de auditoria e reserva no núcleo. |
| Filas, segredos, controles externos e prazo de retenção do ClickWhatsApp | Operação de módulos e segurança | Contratos existentes | ClickWhatsApp, Site Público e ClickTV | Preservados. O decisor do ERP mudou na fronteira já existente. | Suítes de autorização, retenção, entrega e revogação com Evolution simulada. |
| Migration 175 | Registrar revisão financeira por evento | Histórico versionado e separado das tabelas de cobertura | Assinaturas, Admin e Auditoria | Adição compatível com os dados preservados. Mudanças históricas do Liquibase mantidas. | Instalação limpa e evolução de fixtures PostgreSQL. |

## Contratos e operadores

A lista de ocorrências permite abrir o detalhe no painel lateral. O operador consulta estado financeiro, prova de confirmação e recebimento, contratação e cobertura. Para encerrar, registra análise, motivo e referência da evidência, e confirma que pode concluir sem alterar a cobertura. A gravação usa a trava por empresa e a auditoria na mesma transação. O mesmo parecer retorna o registro existente. Uma revisão encerrada continua consultável.

Eventos de estorno mostram o total comprovado pelo provedor na cobrança quando o payload traz estornos concluídos. O detalhe do evento que não traz esse valor informa ausência. A compra e as coberturas permanecem registradas mesmo após reversão. Emissão incerta, reservas, disputas e qualquer futura decisão de revogar cobertura paga conservam seus fluxos próprios.

| Consumidor | Contrato oficial e regressão |
| --- | --- |
| Admin V2 | Sessão própria em `/admin/auth/login`; ocorrências, pagamentos e concessões em `/api/admin/comercial/**`; benefício contextual em `/api/admin/comercial/empresas/{empresa}/beneficios`. |
| ERP Gráfica e Depósito | Identidade em `/auth/v2/**`; decisão em `/api/billing/access-status`; ofertas e histórico em `/api/assinaturas/checkout/jornada/**`. O resultado de uma referência histórica usa a consulta anterior, que é somente leitura. |
| Landing | Consome oferta pública e oferta de experimentação. O cadastro continua no App oficial. |
| Site público e ClickTV | Mantêm seus contratos públicos, de dispositivo e de isolamento. |
| ClickWhatsApp | Consome a autorização comercial vigente. Conexão, retenção, habilitação e credenciais externas conservam os contratos do módulo. |

O endpoint de compatibilidade `/api/assinaturas/checkout/modo` responde com o modo oficial fixo. O App consulta diretamente a jornada e o histórico oficiais.

## Projetos históricos

| Projeto | Relação com o App oficial | Destino |
| --- | --- | --- |
| Perfis e Permissões | `6b7d78f` é ancestral do App. A branch oficial tem evolução mobile posterior em `deffce9`. | Manter o App oficial. Ausência de consumidores remotos deve ser confirmada antes de arquivar. |
| Meu Site e Banners | O ancestral comum é `02874b5`. A implementação oficial possui as rotas de lista, cadastro, edição, preview, upload, permissões e integração com o site. As diferenças específicas de recuperação e acesso restrito foram incorporadas ao formulário atual. | Manter o layout e a estrutura do App. A branch histórica conserva o histórico e pode ser candidata a arquivamento após confirmação do uso externo. |
| Artefatos | Apenas o workflow principal usa `ghcr.io/code2youlabs/clickmanager-app`. As branches históricas usam nomes distintos, builds por SHA e execução manual. | Manter seleção por digest e revisão de permissões do registry no 1.7.4.B. |

A tela de orçamento do Depósito permite consulta, mudança de situação e observação. O contrato Backend de conversão existe, mas a interface deste checkout ainda não oferece essa ação. A implementação de uma nova jornada é evolução independente.

## Evidências locais

- [Revisão encerrada em desktop](evidencias/recorte-1-7-4-a-1/revisao-1440.png), [tablet](evidencias/recorte-1-7-4-a-1/revisao-820.png) e [celular](evidencias/recorte-1-7-4-a-1/revisao-390.png).
- [Revisão pendente em celular](evidencias/recorte-1-7-4-a-1/revisao-pendente-390.png).
- [Instalação e ambientes](../../../clickmanager-backend/docs/platform/instalacao-recorte-1-7-4-a-1.md).
- [Política de pagamentos, conciliação e revisão](../../../clickmanager-backend/docs/platform/assinaturas/politica-financeira-1-7-4-a-1.md).

| Camada | Cenários exercitados |
| --- | --- |
| Chrome e serviços reais locais | Painel do Admin em três larguras, estado pendente com dados obrigatórios, ERP com cookie seguro, recarga, refresh e segunda aba. O build final do App consultou histórico e cotou oferta diretamente pela jornada oficial. |
| HTTP e PostgreSQL | Bootstrap e troca de senha. Após reinício com bootstrap desligado, entrada com a nova senha. Cadastro Gráfica e Depósito, trial oficial, compra sem cobertura enquanto pendente, duas contratações confirmadas, replay, estornos parcial e total, disputa e encerramento concorrente. O banco confirmou uma resolução e um evento de auditoria. Nos dois tipos de empresa, houve concessão futura, revogação sem perda do trial, proteção do proprietário e revogação da sessão pelo Admin. Com alteração de datas exclusivamente em novos cadastros sintéticos, o JAR final comprovou aviso antecipado, tolerância, bloqueio, HTTP 402 em operação regular e disponibilidade de segurança e regularização. |
| Testes automatizados | Calendário de acesso, tolerância, bloqueio, concessão, benefício e reserva; autorização, titularidade e revogação; isolamento entre empresas; ClickWhatsApp com desativação, retenção, reativação e simuladores locais. |

## Dependências e próximos recortes

| Categoria | Pendência |
| --- | --- |
| Decisão de produto | Tratamento que revogue cobertura paga, quando for necessário. O encerramento atual pode registrar uma resolução sem efeito sobre o acesso. |
| Homologação externa | Google OIDC, SMTP, Asaas e Evolution do ambiente oficial, além de dispositivos ClickTV físicos. A validação deste recorte usou fixtures locais e testes automatizados. |
| Preparação operacional | Segredos e origens definitivos, registry, promoção por digest, aprovação dos dados iniciais, backups e validação de consumidores externos antes de arquivar históricos. |
| Evolução futura | Expor conversão de orçamento em pedido na interface do Depósito. |

## Repositórios e regressões

| Repositório | Branch | SHA inicial → final | Validação |
| --- | --- | --- | --- |
| Admin | `feature/admin-v2-consolidado` | `efc0a1b` → `80f0969` mais o commit local deste relatório e das evidências | 191 testes, 5 verificações de ícones, SCSS e build de produção. |
| Backend | `feature/admin-v2-consolidado` | `de0f47d8` → `3dc0225d` | 1.689 testes funcionais e de integração, 159 testes de arquitetura, sem falhas ou skips. Núcleo em PostgreSQL 14: 14 testes, todos aprovados nas duas execuções Maven. JAR de produção gerado. |
| App | `feature/admin-v2-consolidado` | `b78fde1` → `1e770f6`, com `33a3366` para Identidade e Banners | 2.182 testes e build de produção. O build conserva avisos de dependências CommonJS preexistentes. |
| Infra | `feature/admin-v2-consolidado` | `5750909` → `74be811` | 54 testes Python e validação estrutural do Compose local. |
| Landing | `experiment/taste-skill-landing-v2` | `a4dde4c` → `0856e46` | 33 testes Node e cenários Chrome de página, contato, integração e responsividade em nove larguras. Alterado apenas o teste de integração. |
| Site público | `feature/5-isolamento-multiempresa-site-publico` | `e593a95` → `e593a95` | 78 testes. |
| ClickTV | `feature/clicktv-youtube-playlist` | `15b34eb` → `15b34eb` | 39 testes. |
| Banners histórico | `feature/padronizar-site-banners` | `9b49708` → `9b49708` | 486 testes. |
| Perfis histórico | `feature/padronizar-perfis-permissoes` | `37fd641` → `37fd641` | 464 testes. |

A integração da Landing esperava o texto de `vantagem`, removido do cartão em `a4dde4c`. A falha foi reproduzida a partir da árvore daquele commit. O teste agora verifica descrição, benefício, valor total, período e ausência daquele campo comercial histórico. Os arquivos locais preexistentes da Landing foram preservados.

O teste de auditoria administrativa passou com as migrations originais de benefícios e com empresas sintéticas persistidas, incluindo a revogação concorrente. O benchmark de empresas executou com 100, 1.000 e 10.000 empresas, comparando com a versão de referência do Backend. As suítes de arquitetura comprovaram as dependências autorizadas entre módulos.

## Gates finais

| Gate | Decisão |
| --- | --- |
| Consolidação da arquitetura | GO técnico. Identidade ERP persistida e decisor comercial único nos perfis oficiais. |
| Encerramento técnico do Admin V2 | GO técnico. Suíte e build aprovados, revisão financeira integrada e trilha auditável. |
| Homologação controlada local | GO para os cenários exercitados. Os testes automatizados complementam o navegador e o HTTP, especialmente nos simuladores de módulos. |
| Recorte 1.7.4.B | GO para planejamento. Revisar as dependências operacionais enumeradas neste relatório e confirmar a autorização antes de iniciar. |
| Homologação externa | Não executada. |
| Ativação operacional | NO-GO. |

As decisões de arquitetura deste recorte estão implementadas e os testes aplicáveis estão aprovados. A verificação de consumidores remotos de projetos históricos e das integrações externas integra a preparação operacional. A conversão de orçamento do Depósito permanece evolução independente.

Os Backends locais temporários, proxies HTTPS, servidor de arquivos da Landing, simulador Asaas e contêineres descartáveis PostgreSQL 14 e 16 foram encerrados. As portas de homologação foram liberadas e a consulta pela etiqueta do recorte retornou vazia. Os registros sintéticos foram descartados com os contêineres. Os registros de execução temporários ficaram em `/tmp/cm174a1` e as capturas do Admin integram a documentação versionada.
