# ClickManager Admin · Recorte 0.1.1

**03/12/2026 · Credenciais SMTP, destinos de conexão e logs Asaas**

A entrega complementa a [auditoria Admin V2](admin-v2-auditoria-completa.md) e o [Recorte 0.1](admin-seguranca-critica-recorte-0-1.md). S08, S09 e S14 ainda estavam presentes no código-base. As referências da entrega anterior eram os HEADs das três working trees.

| Projeto | SHA inicial em `fix/admin-seguranca-critica-0-1` | Alterações locais anteriores |
|---|---|---|
| Admin | `cb942d586cef6c1d938eb8995b8cc6ee8078cdb5` | Auditoria Admin V2 fora do índice |
| App | `4926d9ba18e83c6a2dec80ca5aa125816d119dea` | Nenhuma |
| Backend | `7f38cf0122cb7c236bf8d13f25a7eba82605c16e` | `docs/README.md`, dois arquivos locais em `docs/audits`, um em `docs/performance` e um script em `scripts/performance` |

Branch de entrega `fix/admin-seguranca-complementar-0-1-1` em cada repositório. O escopo preserva a identidade administrativa, permissões empresariais e regras de negócio de assinatura, pagamento, webhook e ClickWhatsApp.

## S08 · Criptografia e migração

`SmtpCredenciais` cifra novos valores com AES-256-GCM, nonce aleatório de 96 bits e tag de 128 bits, usando JCA do Java 21. O formato é `gcm1:<id-da-chave>:<nonce>:<texto-cifrado-com-tag>`, com Base64 URL-safe apenas para serializar os bytes. Os dados autenticados adicionais vinculam formato, identificador da chave, finalidade SMTP e ID estável da empresa. A coluna `senha_cifrada` sinaliza inequivocamente que a leitura deve autenticá-la. Envelope inválido, versão desconhecida, tenant incompatível ou chave incorreta resultam em erro seguro. O cofre de webhook do ClickWhatsApp serviu de referência para GCM, nonce e AAD. SMTP tem implementação, configuração, chave e formato próprios.

A [migration 157](../../../clickmanager-backend/src/main/resources/db/changelog/157-protege-credenciais-smtp.yaml) foi criada após verificar o número 156 existente. Acrescenta `senha_cifrada` e a versão de concorrência `versao` com valor inicial zero, e permite limpar a antiga coluna `senha`. A migration é estrutural e não lê credenciais ou chaves. `EmailServidorConfigConverter` produz `senhaConfigurada` a partir dos campos persistidos, sem descriptografar. Os campos legado e cifrado são ignorados na serialização da entidade e continuam ausentes dos DTOs HTTP. O transporte recebe a senha separadamente da entidade.

| Configuração | Uso |
|---|---|
| `SMTP_CREDENTIAL_KEYS` | Lista externa de entradas `id=base64` separadas por vírgula. Cada valor decodifica em 32 bytes aleatórios. IDs devem ser distintos e conter até 32 caracteres alfanuméricos, hífen ou sublinhado |
| `SMTP_CREDENTIAL_ACTIVE_KEY_ID` | Seleciona a chave das novas gravações. O padrão de ID é `v1`. O valor criptográfico precisa ser provisionado externamente |
| `SMTP_CREDENTIAL_ALLOW_LEGACY_READ` | `true` durante a transição. Alterar para `false` depois de verificar que nenhum registro legado permanece |
| `SMTP_CREDENTIAL_MIGRATION_ENABLED` | `false` por padrão. `true` invoca a rotina em uma inicialização explícita |

Injetar as chaves pelo mecanismo de ambiência segura já usado pela aplicação, mantendo cópia de recuperação protegida e versionada, separada de banco, imagens e backups de dados. Chave ausente ou inválida mantém o restante da aplicação disponível, mas impede gravação, teste e uso de credenciais de empresa. Consultas de metadados permanecem disponíveis. O SMTP da plataforma definido em `SPRING_MAIL_*` continua separado, sem depender da chave do banco, e usa a mesma política de destinos. Perder a chave que protege um registro exige restaurá-la do backup ou recadastrar a senha correspondente. Para rotacionar, disponibilizar a nova chave e publicar o novo ID ativo mantendo chaves anteriores para leitura. A recifragem em massa de envelopes já cifrados é uma operação futura e deve ocorrer antes de retirar a chave antiga.

### Conversão dos registros existentes

`SmtpMigracao` percorre IDs legados em páginas de 100, com uma transação por registro. Usa o ID empresarial, cifra o valor original, abre o envelope para verificar sua integridade e grava o resultado limpando a coluna antiga. Conflito de versão evita sobrescrever uma edição concorrente. Uma interrupção conserva os commits concluídos. Uma nova execução começa do primeiro ID e visita apenas registros ainda marcados como legados. Registros vazios ou inconsistentes ficam pendentes para correção individual. O log mostra identificador técnico da configuração, classe da falha e totais. Se houver falhas ou pendências, a inicialização que executou a rotina termina com erro de migração incompleta. A rotina não resolve destinos nem testa autenticação SMTP.

## S09 · Vínculo entre conexão e credencial

`EmailServidorConfigService` compara a configuração efetiva antes de mudar a entidade. Host, porta, usuário e TLS/STARTTLS exigem senha nova quando mudam. Omissão de TLS na atualização mantém o valor atual. Diferença de maiúsculas no hostname, diferença apenas na representação numérica da porta e espaços externos normalizados dos campos públicos não provocam troca de credencial. A senha digitada permanece byte a byte para texto Unicode válido, inclusive espaços. Ausência, nulo ou espaços em branco preservam a senha em edições comuns, e valores usados somente como máscara são rejeitados. O PUT trata os parâmetros e a credencial na mesma transação. Um escritor obsoleto recebe 409 pelo tratamento existente do Spring. O teste de configuração com senha vazia usa somente a credencial daquele tenant e da configuração efetivamente salva. O teste não grava dados.

Admin e App preservam o campo inicialmente vazio e o indicador `senhaConfigurada`. Ao editar um parâmetro de conexão, exigem uma senha nova e exibem o motivo. Alterar apenas o remetente continua possível sem digitar senha. O backend aplica as mesmas regras a clientes antigos. Nenhuma rota foi removida.

### Destinos e TLS

`SmtpDestino` valida o formato, a porta e todos os endereços retornados pela resolução no momento de salvar. Imediatamente antes do transporte, resolve e valida novamente e fornece ao Angus uma fábrica de sockets que usa o endereço IP público já aprovado. O socket conecta-se diretamente ao IP selecionado, sem nova resolução para escolher o peer e sem fallback para a fábrica padrão. O hostname original continua na sessão SMTP para verificação de identidade TLS. STARTTLS permanece obrigatório quando selecionado e a verificação de certificado pelo hostname está habilitada. O comportamento explícito de SMTP sem TLS foi preservado. O fluxo usa timeouts de conexão, leitura e escrita de 10 segundos. O resolvedor do sistema tem seu próprio timeout operacional.

A política rejeita loopback, privados, link-local, multicast e faixas reservadas na aplicação, tanto IPv4 quanto IPv6. Uma resposta DNS que mistura destinos públicos e restritos é rejeitada. Portas padrão permitidas são 25, 465, 587 e 2525. `SMTP_ALLOWED_PORTS` configura outra lista explícita para SMTP públicos. Não há exceção para IP interno fornecido por usuário. Nenhum provedor comercial fica fixado no código. Antes de homologar em rede compartilhada, restringir egress SMTP a portas e destinos aprovados e bloquear redes internas, endpoints de metadados e endereços especiais da infraestrutura. A restrição de egress protege topologias onde um endereço público aparente é roteado para um destino interno pela infraestrutura. DNS sintético e assertions do endereço fixado exercitam o controle de aplicação sem abrir sockets externos. O comportamento do egress implantado não foi testado.

## S14 · Logs financeiros

`AsaasHttpClientImpl` troca os corpos de erro por método e status HTTP. Respostas inválidas não repassam exceções do decoder com conteúdo bruto. O tratamento explícito de 404 no caminho que ignora ausência foi preservado. `AsaasWebhookController` registra resultados fixos, identificador interno, status do domínio e classe de exceção, sem texto do parser, campos de referência recebidos ou payload em log. `AsaasClientImpl` também deixou de registrar e-mail, documento e telefones no caminho de criar cliente. O webhook conserva autenticação, busca, mapeamento de status, atualização, payload persistido já requerido e chamada de confirmação existentes. Os testes usam WebClient com ExchangeFunction sintética e repositório/serviço de confirmação simulados. Não houve chamada ao Asaas.

## Implantação e rollback

1. Disponibilizar a chave SMTP e confirmar portas, certificado, regras de saída e necessidade de SMTP da plataforma na homologação. Preparar backup protegido e procedimento de recuperação. Avaliar registros cujo host atual seja privado ou exija portas não autorizadas. A política rejeitará esses destinos.
2. Suspender gravações SMTP durante a troca e garantir que o Backend antigo já não atenda escritores antes de liberá-las. Aplicar a migration 157 e colocar toda a frota no Backend que lê envelopes e legado e escreve exclusivamente cifrado. Manter leitura legada habilitada nesse intervalo. Publicar os novos frontends para que orientem o operador antes de submissões rejeitadas.
3. Em uma inicialização controlada de uma instância já atualizada, habilitar `SMTP_CREDENTIAL_MIGRATION_ENABLED=true`. Validar os contadores em logs e consultar somente metadados, como `count(*) where senha is not null`. Corrigir casos inválidos ou conflitos, repetir até zero e desativar a flag operacional. Depois desligar `SMTP_CREDENTIAL_ALLOW_LEGACY_READ`. Backups pré-migração continuam sensíveis e seguem a política de retenção e acesso.
4. Após a primeira gravação cifrada, o rollback precisa preservar schema, chaves e código capaz de ler ambos os formatos. Em erro de chave, bloquear as operações afetadas, corrigir a injeção ou recuperar a versão correta antes de reabrir. Com migração parcial, preservar a mesma política de escrita e, se necessário, manter temporariamente a leitura dos registros legados. Evitar rollback estrutural, conversão de volta para texto puro e restauração de endpoints que exponham segredo. Frontends anteriores ainda conseguem editar com uma senha nova quando o Backend exige isso.

## Validação

| Projeto | Baseline |
|---|---|
| Backend | 40 testes focados de SMTP, JPA, SecurityConfig via MVC e arquitetura de Assinaturas aprovados |
| Admin | 35 testes focados de SMTP e política JWT aprovados, além da verificação de ícones |
| App | 24 testes focados de SMTP aprovados |

A suíte de migração usa PostgreSQL 16 descartável e dados sintéticos, incluindo aplicação dos changesets 013/157, retomada, idempotência, preservação de Unicode e espaços, falha parcial e concorrência. Os testes HTTP de SMTP passam por SecurityConfig e JwtAuthFilter. Os testes de destino simulam DNS e mudanças de resolução. A falta de espaço de uma execução do Chrome foi resolvida removendo uma cópia temporária criada na validação anterior e desabilitando o cache de build nas novas execuções. Nenhum teste operou em produção nem acionou SMTP ou Asaas reais.

| Projeto | Resultado final |
|---|---|
| Backend | 110 testes por execução do Surefire, sem falhas ou skips, e empacotamento Maven aprovado. Inclui Arquitetura de Segurança, Administração, Assinaturas e ClickWhatsApp. Os casos de Liquibase e migração usaram o PostgreSQL 16 descartável |
| Admin | 134 testes Angular da suíte completa e 5 testes Node de ícones aprovados. Build de produção aprovado |
| App | 76 testes Angular da seleção SMTP e Configurações mobile aprovados. Build de produção aprovado |

Os builds usaram `npm run build:prod` nos frontends e `mvn -o -B ... package` no Backend. O PostgreSQL foi acessado por JDBC somente em loopback, com instância descartável isolada de dados reais. O container foi encerrado depois dos testes. As falhas intermediárias de captura de logs e cenário mobile foram corrigidas nos testes. A saída SMTP real e o estado de backups e credenciais históricas não foram inspecionados.

**GO para homologação controlada**, condicionado à chave externa, à aplicação da política de egress e a dados sintéticos ou servidores SMTP controlados. Validar os destinos existentes antes da conversão. Para registros que já tenham passado por troca de conexão em versões anteriores, avaliar o histórico disponível e a necessidade de rotação. Aprovação de produção permanece uma decisão operacional após homologar a política de rede e o procedimento de recuperação.

Commits na branch do recorte. Backend `3f2097b61d9d72f77ac7e72577c89749c8c40299`. App `d2a0d277f976502a146268495017292c3d79ec10`. O commit do Admin inclui este relatório e o adendo à matriz anterior. Alterações locais preexistentes ficaram fora dos commits.
