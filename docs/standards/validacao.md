# Validação do Admin

## Instalação e execução

Use uma versão de Node aceita por `engines` no [manifesto](../../package.json). O [workflow de build](../../.github/workflows/build-admin.yml) usa Node 22.22.3 e `npm ci`. O Admin já declara pacotes `@code2youlabs`. Para instalação que precise consultar o GitHub Packages, use `NODE_AUTH_TOKEN` com leitura de pacotes no processo de instalação. O arquivo [.npmrc](../../.npmrc) usa um placeholder. Mantenha o valor em configuração autorizada. [Procedimento de pacotes privados](../private-package-consumption.md)

```bash
npm ci
npm start
```

O servidor dev usa `http://localhost:4300` e o Backend local usa `http://localhost:8080`. O build de produção usa API relativa à origem. Para validar links diretos no artefato de produção, sirva a SPA com fallback para `index.html` e roteie APIs para um Backend autorizado ou simulado. [Angular CLI](../../angular.json) · [Ambiente dev](../../src/environments/environment.ts) · [Ambiente de produção](../../src/environments/environment.prod.ts)

## Testes, ícones e compilação

```bash
npm test -- --watch=false --browsers=ChromeHeadless
npm run check:icons
npm run build:prod
```

A suíte usa Jasmine e Karma com Chrome. Defina `CHROME_BIN` para o executável instalado se o launcher não puder encontrá-lo. As specs ficam junto do código e usam `TestBed`, `provideHttpClientTesting` e `HttpTestingController` quando exercitam HTTP. O teste de contexto verifica A → B → A, cancelamento e estado durante troca. Os testes de segurança e formatação ficam nas áreas correspondentes. [Contexto](../../src/app/v2/empresas-v2.spec.ts) · [Interceptor](../../src/app/interceptors/auth.interceptor.spec.ts) · [Guard](../../src/app/pages/authentication/guards/auth.guard.spec.ts) · [Formatação](../../src/app/v2/formato-empresa.spec.ts)

Os hooks `pretest` e `prebuild:prod` já executam a verificação de ícones. O comando também serve para diagnóstico isolado. A checagem encontra referências estáticas e bindings dinâmicos. `npm run icons:sync` atualiza o registro quando a tarefa demanda novos ícones. Revise o diff gerado. [Verificador](../../scripts/check-icons.mjs) · [Testes do verificador](../../scripts/check-icons.test.mjs)

O build de produção compila Sass, estilos dos componentes, templates Angular e Tailwind/PostCSS. Para diagnosticar a compilação global SCSS de forma isolada, use o Sass instalado no projeto.

```bash
npm exec -- sass --load-path=node_modules --quiet-deps src/assets/scss/style.scss /tmp/clickmanager-admin-style.css
```

O artefato de produção fica em `dist/clickmanager-admin/browser`. Compare avisos com a baseline relevante e preserve o escopo quando houver avisos antigos.

## Evidências por tipo de alteração

| Alteração | Validação proporcional |
|---|---|
| Documentação | Caminhos e links, comandos do projeto, exemplos contra a API local dos componentes, escopo do diff e descoberta de instruções quando pertinente. |
| Lista ou recurso HTTP | Tipagem, estados de loading/vazio/erro, filtros temporários e aplicados, chamadas por ação, paginação, rejeição e nova tentativa. |
| Contexto empresarial | URL direta, voltar/avançar, preservação da consulta, A → B → A, respostas tardias, reaproveitamento de detalhe e menu em desktop/gaveta. |
| Segurança ou fluxo administrativo | Guard, sessão inválida/revogada, troca obrigatória, respostas 401/403/404, vínculo da entidade no Backend, feedback e proteção de campos sensíveis conforme a mudança. |
| Interface | Inspeção no navegador com dados representativos, teclado, foco, leitor de tela quando aplicável, contraste, toque, densidade e overflow. |

Nas alterações que cruzam o shell e a área de conteúdo, use a matriz de referência 1920×1080, 1440×900, 1280×800, 1024, 768 e 390 px. Em alterações localizadas, teste os tamanhos pertinentes e os pontos de quebra atingidos. Use dados sintéticos ou ambiente autorizado, inclua nomes e e-mails longos e registre navegador, viewport e limitações. O Admin dispõe de [capturas versionadas](../admin-v2/evidencias) e suites automatizadas. Os auxiliares locais usados para capturar o Recorte 1.1.2 não fazem parte dos scripts versionados do Admin.

- Teste automatizado executa asserções sobre código ou fluxos reproduzíveis.
- Validação visual simulada inspeciona o navegador com dados sintéticos e API simulada. Indique se houve apenas viewport emulado, eventos de toque ou aparelho real.
- Homologação integrada verifica o frontend com Backend e ambiente autorizados.
- Aprovação de produção é uma decisão separada. Registre apenas validações efetivamente realizadas.
