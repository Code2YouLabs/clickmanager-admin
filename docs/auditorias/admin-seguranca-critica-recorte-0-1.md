# ClickManager Admin · Recorte 0.1

**03/12/2026 · Proteção de credenciais SMTP e do JWT administrativo**

## Escopo e baseline

A [auditoria Admin V2](admin-v2-auditoria-completa.md#6-segurança-autorização-e-isolamento) registrou dois problemas confirmados nos SHAs abaixo. O conversor SMTP retornava a senha em quatro respostas, e o interceptor Angular adicionava o JWT a requisições HTTP fora do escopo administrativo. O caminho de execução de ViaCEP foi confirmado por leitura do código. A revisão não comprovou divulgação de credenciais reais em produção.

| Projeto | Branch de origem | SHA inicial | Alterações locais preexistentes |
|---|---|---|---|
| Admin | `feat/admin-busca-telefone` | `77b97b707b090386defc94ba8c33948ac24cc1ad` | Relatório Admin V2 em `docs/auditorias/`, não rastreado |
| App | `release/clickwhatsapp-producao` | `30125193a3bf39fe89a5292a1be3957d332c8b9d` | Nenhuma |
| Backend | `fix/suite-completa-backend` | `0f695b148b5d4427aca21477eb42c630b8d97da8` | `docs/README.md` modificado e arquivos locais em `docs/audits/`, `docs/performance/` e `scripts/performance/` |

A branch `fix/admin-seguranca-critica-0-1` foi criada a partir do HEAD de cada repositório. O App precisou acompanhar a quebra intencional do contrato SMTP. Usou-se a arquitetura atual de [Administração](../../../clickmanager-backend/docs/platform/administracao.md) e a configuração do Angular instalada. Nenhuma alteração local anterior faz parte dos commits do recorte.

## Contrato SMTP

| Operação | Código e resposta | Credencial |
|---|---|---|
| `GET /api/config/email-servidor` | 200 com DTO da configuração ou 204 sem configuração | Resposta contém apenas `senhaConfigurada` quanto à senha |
| `POST /api/config/email-servidor` | Criação, 200 com o DTO protegido | Senha obrigatória na criação. Resposta sem credencial |
| `PUT /api/config/email-servidor/{id}` | Atualiza configuração identificada no tenant, 200 com o DTO protegido | Senha ausente, nula ou em branco preserva o valor anterior |
| `PUT /api/config/email-servidor` | Cria ou atualiza a configuração da empresa, 200 com o DTO protegido | Senha obrigatória se criar. Se editar, vale a mesma regra do PUT por ID |
| `DELETE /api/config/email-servidor/{id}` | 204 | Sem corpo |
| `POST /api/config/email-servidor/teste` | 204 em caso de sucesso. Falhas retornam mensagem segura | Pode usar senha digitada temporariamente ou consultar a senha salva no servidor |

`EmailServidorConfigResponse` substitui o campo `senha` por `senhaConfigurada`, um booleano que indica a existência de uma credencial não vazia. DTOs de entrada usam escrita exclusiva e a entidade ignora a senha na serialização Jackson. A atualização grava uma senha nova exatamente como recebida, incluindo espaços válidos. Valor nulo, vazio ou composto apenas por espaços em branco não apaga a credencial. A persistência Hibernate atualiza apenas colunas sujas, protegendo a senha de uma atualização de outros campos feita com uma leitura anterior. A criação continua exigindo SMTP autenticado, conforme a validação do contrato anterior e `mail.smtp.auth=true` em `EmailService`. Nenhuma operação de desativação da autenticação SMTP foi identificada.

O teste com senha digitada continua aceitando a configuração temporária e não salva os valores. Sem senha digitada, a consulta é limitada ao tenant e a configuração precisa ter o mesmo host, porta, usuário e opção de TLS. Alterações nesses parâmetros exigem fornecer a senha para testar antes de gravar a configuração. Nenhuma resposta contém a credencial. Erros SMTP expõem orientação genérica ou classificação pré-definida para autenticação, conexão ou STARTTLS. A configuração fica sob a autorização `CONFIG_EMAIL`, e todos os métodos exigem empresa no `TenantContext`. O JWT do backoffice não adquire autorização para esse contrato empresarial. Rotas, verbos e SecurityConfig foram preservados.

**Consumidores.** Admin e App consultam o GET, gravam pelo PUT sem ID e testam com POST `/teste`. Seus formulários mapeiam explicitamente os campos públicos, inclusive se um backend legado ainda retornar senha. A senha começa vazia, fica opcional quando o indicador é verdadeiro e é limpa após confirmar a gravação. Nenhum placeholder é enviado como valor de campo. Os casos de erro de gravação preservam o valor recém-digitado para nova tentativa. O título/controle SMTP existente foi preservado.

**Persistência.** `EmailServidorConfig.senha` é uma coluna textual sem conversor de criptografia na aplicação. `EmailService.criarMailSender` precisa do valor reversível. Criptografia do volume e dos backups em produção não foi verificada. Existe uma implementação de AES-GCM no cofre de webhooks de ClickWhatsApp, acoplada a seu domínio, chave e exceções. Uma futura proteção deve usar mecanismo apropriado ao SMTP, com chave fora do banco, criptografia autenticada e chave versionada. Prever leitor de legado durante uma migração controlada, escrita cifrada, conversão dos registros existentes, inventário de backups e rotação. A versão de rollback deverá ler envelopes já gravados. Nenhuma migração ou mudança de chave foi realizada.

## Política HTTP do Admin

`ApiService` monta a API interna com `environment.apiUrl` e mantém `getExterno` para URLs fornecidas externamente. ViaCEP também é usado por serviços utilitários via `HttpClient`. A busca estática por montagem manual de `Authorization: Bearer` no Admin apontou somente para o interceptor. Não foi identificado upload do Admin que precisasse encaminhar o bearer a uma URL assinada de outra origem. A cadeia registrada continua Auth, Loading e ErrorMessage.

`admin-api-url.ts` usa o parser WHATWG URL para comparar origem configurada, incluindo protocolo, hostname e porta, e exige a fronteira `/api/admin/` sob o caminho base da API. A URL da requisição é resolvida com a base real do documento. Desenvolvimento aceita HTTP no loopback já configurado. Produção usa HTTPS e a origem do documento quando `apiUrl` é vazio, compatível com a API reversamente roteada no mesmo host. Um ambiente com API separada deve configurar a origem HTTPS exata. O teste cobre base com subcaminho, portas, credenciais na autoridade, subdomínios, query e caminhos parecidos.

| Destino ou resultado | Comportamento |
|---|---|
| API administrativa autorizada | Anexa um único bearer se houver sessão. Outros cabeçalhos são preservados |
| Login `/admin/auth/login`, API empresarial e destinos desconhecidos | Não recebem bearer do interceptor |
| Externo, inclusive ViaCEP | Requisição segue intacta, inclusive quando houver cabeçalho da própria integração |
| 401 da API administrativa | Preserva logout e propagação para o chamador |
| 401 de login, externo ou fora do escopo | Propaga sem encerrar a sessão administrativa |
| 403 de qualquer destino | Propaga sem tratar como expiração |

Angular 22 usa `FetchBackend` em `provideHttpClient` nesta configuração, sem `withXhr`. Requisições com bearer configuram `redirect: 'error'`. Nenhum redirecionamento de negócio foi identificado nos controllers autenticados de administração. Verificar no ingress do ambiente de homologação se a URL oficial responde diretamente em HTTPS com o contrato da API. Fallback para HTML, redirecionamento por barra ou mudança de host devem ser corrigidos no roteamento do ambiente, sem expandir a política de envio de token.

## Matriz de achados

| ID | Problema ou superfície | Evidência | Gravidade | Confirmado? | Correção | Situação final | Teste ou verificação |
|---|---|---|---|---|---|---|---|
| S01 | Senha SMTP em respostas | `EmailServidorConfigConverter.toResponse` fazia o mapeamento para `EmailServidorConfigResponse` | Crítica | Sim no código original | DTO mínimo, defesa na entidade e entrada write-only | Corrigido | `EmailServidorConfigHttpTest` serializa GET, POST, dois PUTs, teste, DELETE e erros |
| S02 | JWT administrativo podia acompanhar chamadas externas | `AuthInterceptor`, `ApiService.getExterno`, `CepService` e `CepUtilService` | Alta | Sim no código original, uso real não confirmado | Política de origem e caminho, redirects bloqueados no fetch autenticado | Corrigido | `auth.interceptor.spec.ts` |
| S03 | 401 externo provocava logout | `AuthInterceptor` anterior aplicava logout a todos os destinos salvo login | Média | Sim no código original | Logout confinado à API administrativa | Corrigido | Casos 401 e 403 no interceptor |
| S04 | Contexto SMTP ausente | `EmailServidorConfigService` tinha consultas de tenant nulo e apenas um fluxo de gravação exigia tenant | Alta | Caminho no código confirmado, dados expostos em uso real não confirmados | Exigência uniforme de empresa e consultas pelo tenant | Corrigido | MVC com SecurityConfig e JwtAuthFilter, teste de tenant e JPA/H2 |
| S05 | Mensagem bruta de parser JSON em log | `GlobalExceptionHandler.handleInvalidJsonException` registrava exceção, que pode conter fragmento de entrada inválida | Alta | Sim com fragmento sintético | Log com rota, sem o texto recebido do parser | Corrigido | `EmailServidorConfigHttpTest.erroDeSmtpEJsonMalformadoNaoDivulgamSegredos` |
| S06 | Mensagem bruta de parser JWT em log | `JwtAuthFilter.doFilterInternal` registrava texto de `JwtException` e `IllegalArgumentException` | Alta | Fluxo de log confirmado; incidente não observado | Log com rota e classe da exceção | Corrigido | `JwtAuthFilterTest.claimEmpresaIdMalformadaEhTratadaComoTokenInvalido` |
| S07 | Stack trace de exceção de composição/envio HTML | `EmailService.enviarHtml` registrava a exceção inteira | Média | Fluxo de log confirmado, segredo real não observado | Classe da exceção para diagnóstico e mensagem fixa no cliente | Corrigido | `EmailServiceTest.enviarHtmlNaoRegistraMensagemBrutaDaExcecao` |
| S08 | Senha SMTP sem criptografia na aplicação | Coluna textual e uso direto por `EmailService` | Alta | Sim | Proposta de envelope com migração e rotação descritas acima | Pendente de decisão | Revisão estática e teste do consumo interno da credencial |
| S09 | Operador SMTP autorizado pode alterar destino de conexão | PUT preserva senha ao editar parâmetros, conforme requisito. `EmailService` usa o host configurado. Antes de gravar, o teste sem senha exige correspondência da conexão | Alta, depende de quem tem acesso e do egress | Possibilidade confirmada no contrato. Destinos operacionais do deploy não verificados | Restringir role e saída SMTP a destinos aprovados na homologação. Avaliar vínculo explícito de credencial ao servidor e como manter edição segura | Pendente de decisão | MVC confirma que teste de configuração ainda não salva não reutiliza a senha em outro host |
| S10 | Tokens emitidos durante autenticação e onboarding | `AdminLoginResponse`, `JwtResponse` e DTOs de onboarding | Informativa | Sim | Manter entrega ao autenticado e uso nos clientes corretos | Exposição legítima | Revisão de contrato e teste de AuthService no Admin |
| S11 | QR e referências operacionais ClickWhatsApp/Evolution | `ClickWhatsAppController.qr` tem autorização CONFIGURAR. Webhook expõe situação. `SegredoWebhookCofre` cifra segredo no domínio. `EvolutionHttpAdapter` usa credenciais internamente | Informativa | QR e estado confirmados, exposição indevida de credencial do provedor não confirmada | Preservar integração e pareamento | Exposição legítima | Revisão estática e testes arquiteturais |
| S12 | Dados de ativação e credencial do player ClickTV | `ClickTvAtivacaoPublicService` registra hashes e entrega credencial ao player vinculado, com controle de entrega | Informativa | Sim | Preservar entrega autorizada. Controlar retenção de logs de URLs de ativação no ingress | Exposição legítima | Revisão de contratos e teste arquitetural |
| S13 | URL de arquivo pré-assinada | `StorageAccessService.gerarUrlAssinada` verifica acesso e usa expiração configurada | Informativa | Sim | Preservar capability temporária e tratamento como sensível | Exposição legítima | Revisão contratual e teste arquitetural |
| S14 | Logs de corpo em integração financeira | `AsaasHttpClientImpl.onStatus` registra corpo de erro. `AsaasWebhookController` registra corpo de evento sem identificador | Média | Logs brutos confirmados. Presença de chave ou outro segredo nesses corpos não confirmada | Avaliar amostras sanitizadas de erros e substituir corpo bruto por metadados permitidos após verificar consumidores | Risco potencial | Revisão estática. Nenhum webhook ou endpoint financeiro acionado |
| S15 | Redirecionamento autenticado na API | Controllers administrativos e opções do Angular FetchBackend | Média | Nenhum redirecionamento legítimo encontrado no código. Ingress implantado não examinado | Impedir follow no caso do bearer; verificar proxy HTTPS de homologação | Risco potencial | Unitário verifica `redirect: 'error'` |
| S16 | Divulgação anterior em produção | A disponibilidade de caminhos inseguros foi comprovada estaticamente | Indeterminada | Não se analisaram tráfego real, logs produtivos ou incidentes | Avaliar exposição histórica e necessidade de revogação/rotação pelos responsáveis | Não reproduzido | Validação isolada com dados sintéticos |

Nenhum arquivo com valores reais de segredo foi examinado para este registro. A revisão abrangeu autenticação, SMTP, ClickWhatsApp/Evolution, ClickTV, Storage, integrações financeiras, webhooks e configuração de logging. `application-prod.properties` desativa show-sql e configura os loggers de bind do Hibernate em WARN. O estado efetivo dessas configurações em produção permanece sem verificação.

## Validação

| Projeto | Baseline | Após a correção |
|---|---|---|
| Admin | 8 testes Angular focados e 5 do verificador de ícones | 133 testes da suíte Angular completa, incluindo política de URL, 401/403, SMTP e auth. 5 verificações de ícones. Build de produção aprovado |
| App | 72 testes de SMTP e configuração mobile | 83 testes de SMTP, configuração mobile, interceptors e autenticação selecionada. Build de produção aprovado |
| Backend | 22 testes focados de SMTP/JPA, regras HTTP e Arquitetura de Segurança, em duas execuções do Surefire | 96 testes por execução selecionada do Surefire, incluindo MockMvc com filtros reais, persistência H2, transporte de e-mail mockado, escopo de empresa e arquitetura de Segurança, Administração, Assinaturas, Arquivos, ClickTV e ClickWhatsApp. Empacotamento por Maven |

Karma inicialmente recebeu `EPERM` ao abrir a porta no sandbox. A baseline foi repetida sobre cópias locais dos SHAs originais, com Chrome Headless fora desse limite. Os primeiros builds Angular encerraram durante o compilador. A execução aprovada com concorrência de build limitada concluiu os bundles. Os testes passaram sem regressões conhecidas no conjunto executado. Warnings existentes do Angular, Sass e Maven não foram tratados neste recorte.

MockMvc executa o SecurityConfig e JwtAuthFilter reais com identidade sintética e repositório SMTP simulado. O teste de persistência usa H2. O Admin usa HttpTestingController para reproduzir destinos e respostas sem chamadas externas. Não houve homologação em um ambiente implantado, envio real, inspeção de dados produtivos, leitura de logs de produção ou captura de tráfego real.

## Implantação, rollback e decisão

1. Implantar Admin e App corrigidos em conjunto com a publicação do contrato de backend. Priorizar a retirada da senha do backend no mesmo intervalo de liberação. Com o backend antigo, a interface atualizada ignora o campo, mas o transporte ainda o expõe.
2. A versão antiga dos formulários exige senha, mesmo para editar configuração existente. Quando o backend protegido entrar primeiro, o operador precisa digitar a senha nessa versão para salvar ou testar. A API já protege a credencial contra requisições que omitirem o campo. Atualizar clientes e recarregar abas antigas reduz essa degradação.
3. Verificar o service worker do Admin e atualização de assets. A configuração atual tem cache de assets do frontend e nenhum `dataGroup` configurado para a API. Confirmar convivência com abas já abertas e conferir que o proxy encaminha `/api/admin/**` e `/admin/auth/login` sem redirecionar o tráfego autenticado.
4. Se houver regressão, preferir ajuste compatível mantendo DTO protegido e restrição de origem. Se não houver correção imediata, suspender ou restringir a superfície afetada durante a reversão. Uma versão antiga do backend que devolve a senha e um Admin antigo com bearer irrestrito não devem voltar à operação normal.
5. Antes de produção, avaliar janela de exposição histórica, destinatários externos efetivamente alcançados, acesso a logs e backups, necessidade de rotação SMTP e revogação de tokens potencialmente expostos. A investigação e a rotação são decisões operacionais independentes. Nada foi revogado ou rotacionado neste recorte.

**GO para homologação controlada**, com SMTP simulado ou egress restrito, dados sintéticos e revisão do proxy HTTPS. A decisão não aprova produção. Continuam pendentes a proteção em repouso no domínio SMTP, a revisão da superfície de logs da integração financeira e o controle de destinos SMTP. A identidade administrativa individual permanece no recorte seguinte, sem implementação neste trabalho.

## Entrega local

O histórico desta entrega é a branch `fix/admin-seguranca-critica-0-1` em cada repositório. O commit do Backend é `7f38cf0122cb7c236bf8d13f25a7eba82605c16e`, o do App é `4926d9ba18e83c6a2dec80ca5aa125816d119dea` e o do Admin inclui este documento. A auditoria anterior do Admin e os arquivos locais de documentação e performance do Backend permanecem fora dos commits.

## Atualização da matriz no Recorte 0.1.1

As linhas anteriores registram o estado histórico do Recorte 0.1. A [entrega complementar](admin-seguranca-complementar-recorte-0-1-1.md) acrescenta as evidências abaixo.

| ID | Situação no Recorte 0.1.1 | Evidência e condição operacional |
|---|---|---|
| S08 | Corrigido no código, migração produtiva pendente | `SmtpCredenciais`, changeset 157 e `SmtpMigracao`. Criptografia, transição e concorrência testadas em PostgreSQL 16 sintético. Fornecer a chave e executar o plano antes de desativar a leitura legada |
| S09 | Corrigido no código | Mudança de conexão exige credencial nova, com versionamento otimista. `SmtpDestino` fixa o IP validado no transporte e preserva a verificação TLS. Homologação exige controle de saída da infraestrutura |
| S14 | Corrigido nos fluxos revisados | Logs do HTTP client, webhook e cliente Asaas retêm dados técnicos. Testes verificam preservação do resultado e ausência de marcadores sensíveis |
