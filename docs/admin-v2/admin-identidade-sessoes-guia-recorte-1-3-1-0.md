# Guia de integração do Admin V2 · Segurança de usuários

**Guia de integração do modo isolado.** A gestão contextual do Recorte 1.3 continua em consulta e diagnóstico. O Backoffice conserva suas próprias identidades, autenticação e ciclo de sessão.

Na rota `/v2/empresas/:empresaId/usuarios`, manter lista, busca e filtros atuais. No detalhe lateral, separar cadastro do usuário, empresa, perfil, cobertura comercial e segurança. A consulta contextual deverá informar os métodos comprovados, último login confirmado, quantidade de sessões vigentes e ações elegíveis. Usar estados explícitos para dado legado sem evidência, sem deduzir método do endereço, atividade de adoção ou perfil.

| Operação | Tratamento no Admin |
|---|---|
| Habilitar | Confirmar e informar motivo. O Backend verifica vínculo e versão e exige login novo. |
| Desabilitar | Confirmar perda de acesso e encerramento das sessões, com motivo. O Backend protege proprietário e última capacidade administrativa pertinente. |
| Revogar todas as sessões | Confirmar o alcance e informar motivo. A ação também é elegível ao proprietário quando houver autorização. Mostrar sucesso após resposta confirmada do servidor. |
| Iniciar recuperação | Oferecer somente quando o Backend comprovar método de senha e canal verificado. Exibir solicitação registrada sem alegar entrega. O Admin não recebe endereço alternativo, link ou token. |

Compor o painel lateral oficial, `V2Secao`, estados e badges do catálogo. Colocar ações no rodapé do painel com confirmação no mesmo fluxo. Atualizar o detalhe ao receber sucesso ou conflito. Usar 404 para vínculo ausente, 409 para versão ou invariantes concorrentes e tratar 401/403 pelo fluxo administrativo central. Cancelar a consulta anterior na troca de empresa. Confirmar o estado e o objeto no Backend em todos os comandos. A auditoria existente preserva ator, empresa, recurso, motivo, resultado e correlação.

Homologar proprietário, revogação em outra instância, empresa errada, usuário legado indeterminado, rota direta, estados vazios, teclado e responsividade. A apresentação não expõe hashes, tokens, IDs Google, lista de dispositivos ou payloads de eventos. As políticas ficam no Backend.

## Contrato disponível no Backend isolado · Recorte 1.3.1.1

Use a sessão administrativa existente. Em homologação, o prefixo é `/api/admin/empresas/{empresa}/usuarios/{usuario}`. A troca obrigatória de senha administrativa deve terminar antes de consumir a API.

- `GET /seguranca` retorna `versao`, `habilitado`, `proprietario`, `metodos` (`SENHA` e/ou `GOOGLE` comprovados), `ultimoLogin`, `sessoesVigentes` e `recuperacaoDisponivel`. Métodos vazios e último login nulo pedem apresentação sem inferências.
- `POST /operacoes-seguranca` recebe `operacao` (`HABILITAR`, `DESABILITAR`, `REVOGAR_SESSOES` ou `SOLICITAR_RECUPERACAO`), `motivo` (`SOLICITACAO_TITULAR`, `INCIDENTE`, `REGULARIZACAO` ou `ADMINISTRACAO`), `confirmado: true` e a `versao` lida. O retorno inclui `antes`, `depois`, nova `versao` e `correlacao`. Atualize o diagnóstico após sucesso ou 409.
- O Backend grava a ação `USUARIO_EMPRESA_SEGURANCA` na auditoria com o alvo, a empresa e o ator. Falha de gravação desfaz a operação. A solicitação de recuperação gera desafio para o canal verificado quando há adaptador disponível. O ambiente isolado valida entrega com simulador.

A seção final registra a implementação do Recorte 1.3.1.2. Consulte `docs/platform/identidade-nucleo-recorte-1-3-1-1.md` no Backend para os gates de transição.

## Integração implementada · Recorte 1.3.1.2

O painel existente de Usuários ganhou as seções Cadastro, Empresa, Segurança e Operações de segurança. O modo isolado é indicado no HTML de homologação pela meta `clickmanager-identidade-erp=isolada` e usa a API da mesma origem. O modo vigente mantém o diagnóstico cadastral. O login Admin usa a sessão administrativa já existente.

A versão, o motivo e a confirmação alimentam o comando. A proteção de proprietário e da última capacidade administrativa vem de `desabilitacaoDisponivel` e é reavaliada pelo Backend. O painel recarrega dados e versão em 409. Revogar todas as sessões segue disponível para o proprietário. A recuperação aparece somente quando o contrato informa disponibilidade. A confirmação fala em solicitação registrada.

## Canal oficial · Recorte 1.3.1.3

O painel existente consulta `recuperacaoDisponivel`. A operação exige senha comprovada, endereço verificado, conta habilitada e configuração global válida. O Admin mantém o motivo, a versão e a confirmação e recebe a correlação da auditoria. **Solicitação registrada** confirma o desafio autorizado. Aceitação SMTP e falhas são acompanhadas pelo Backend usando essa correlação. A interface não recebe prova, link ou remetente e não permite destinatário alternativo.

A regularização assistida segue o [relatório de Identidade no Backend](../../../clickmanager-backend/docs/platform/identidade-encerramento-recorte-1-3-1-3.md). Casos que exigem uma escrita de regularização sem operação autorizada permanecem bloqueados.

## Regularização assistida

Em **Empresas → Usuários**, abra o titular no painel de diagnóstico. A seção **Regularização assistida** usa o estado e a ação publicados pelo Backend. O operador registra o motivo, seleciona um dos canais já cadastrados e informa as referências separadas de titularidade, vínculo empresarial e evidência independente. Guarde a referência do caso exibida no painel junto ao expediente autorizado.

Outro administrador individual revisa o expediente e registra a referência da aprovação. O operador que registrou o caso solicita o envio da prova. A tela confirma a solicitação registrada. O titular recebe a prova por SMTP institucional e conclui no App. A API administrativa devolve estado, referência do caso e correlação da auditoria. A operação fica indisponível se o vínculo, o canal ou a versão esperada deixarem de atender à política.

Use o procedimento somente após comprovar titularidade e vínculo. Contas sem endereço cadastrado exclusivo ou sem vínculo empresarial comprovado seguem bloqueadas para este fluxo. Para um parecer inconclusivo, mantenha o caso sem aprovação.
