# Guia de integração do Admin V2 · Segurança de usuários

**Proposta para o Recorte 1.3.1.2.** A gestão contextual do Recorte 1.3 continua em consulta e diagnóstico. O Backoffice conserva suas próprias identidades, autenticação e ciclo de sessão.

Na rota `/v2/empresas/:empresaId/usuarios`, manter lista, busca e filtros atuais. No detalhe lateral, separar cadastro do usuário, empresa, perfil, cobertura comercial e segurança. A consulta contextual deverá informar os métodos comprovados, último login confirmado, quantidade de sessões vigentes e ações elegíveis. Usar estados explícitos para dado legado sem evidência, sem deduzir método do endereço, atividade de adoção ou perfil.

| Operação | Tratamento no Admin |
|---|---|
| Habilitar | Confirmar e informar motivo. O Backend verifica vínculo e versão e exige login novo. |
| Desabilitar | Confirmar perda de acesso e encerramento das sessões, com motivo. O Backend protege proprietário e última capacidade administrativa pertinente. |
| Revogar todas as sessões | Confirmar o alcance e informar motivo. A ação também é elegível ao proprietário quando houver autorização. Mostrar sucesso após resposta confirmada do servidor. |
| Iniciar recuperação | Oferecer somente quando o Backend comprovar método de senha e canal verificado. Exibir solicitação registrada sem alegar entrega. O Admin não recebe endereço alternativo, link ou token. |

Compor o painel lateral oficial, `V2Secao`, estados e badges do catálogo. Colocar ações no rodapé do painel com confirmação no mesmo fluxo. Atualizar o detalhe ao receber sucesso ou conflito. Usar 404 para vínculo ausente, 409 para versão ou invariantes concorrentes e tratar 401/403 pelo fluxo administrativo central. Cancelar a consulta anterior na troca de empresa. Confirmar o estado e o objeto no Backend em todos os comandos. A auditoria existente preserva ator, empresa, recurso, motivo, resultado e correlação.

Homologar proprietário, revogação em outra instância, empresa errada, usuário legado indeterminado, rota direta, estados vazios, teclado e responsividade. A apresentação não expõe hashes, tokens, IDs Google, lista de dispositivos ou payloads de eventos. As políticas ficam no Backend.
