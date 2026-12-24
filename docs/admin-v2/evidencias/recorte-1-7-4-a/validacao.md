# Evidências de homologação local do Recorte 1.7.4.A

| Cenário | Resultado observado |
| --- | --- |
| PostgreSQL 14.17 descartável | `C.utf8` presente. O master avaliou 329 definições. O histórico persistiu 328 registros após o reinício. |
| Admin em banco vazio | Primeiro login exigiu troca de senha. A sessão temporária foi revogada. Após reiniciar com bootstrap desabilitado, a nova senha permitiu acesso e a senha inicial foi recusada. |
| Admin no navegador | A sessão comum abriu `/v2/dashboard`. O alias de chamado preservou ID, filtros e fragmento. A rota antiga do catálogo abriu Biblioteca. Analytics e as operações financeiras preservadas foram montadas no shell V2. |
| App em produção local | O bundle realizou `POST /auth/v2/login` em mesma origem e recebeu cookie `HttpOnly` e `Secure`. A inicialização ocorreu sem meta HTML de seleção. |
| Gráfica e Depósito | Ambos receberam experimentação regular da política de 20 dias, sem conciliação pendente. A emissão ERP antiga respondeu 404. O onboarding concluiu conforme o segmento. A importação da Biblioteca funcionou em Gráfica e foi recusada em Depósito. |
| ERP e Administração | Cliente, catálogo, orçamento, pedido, Minha conta, suporte, auditoria contextual e revogação passaram nos dois segmentos. Gráfica registrou recebimento. Depósito reservou estoque. As consultas globais de suporte e auditoria também passaram. |
| Financeiro no PostgreSQL 14 | O simulador de loopback confirmou a compra inicial e a renovação. Foram registradas duas contratações confirmadas. Repetir as notificações não duplicou os registros. |
| Oferta pública | Cadastro integrado, revisão 1, 20 dias gratuitos e três planos disponíveis no ensaio com PostgreSQL 16.6. |
| Encerramento | Backend, proxies, simulador e três bancos descartáveis encerrados. O contêiner PostgreSQL 14 foi retirado pelo `--rm` do ensaio. As sete portas dedicadas ficaram livres. Os arquivos de ensaio nativo ficaram em `/tmp/cm174a`. |
