# clickmanager-admin

Painel de administração global do ecossistema ClickManager. É uma aplicação
Angular independente do ERP dos clientes e consome as rotas administrativas do
`clickmanager-backend`.

## Desenvolvimento no Admin

O [AGENTS.md](AGENTS.md) reúne as instruções permanentes do repositório e aponta para os padrões vigentes de arquitetura, design, componentes e validação. Os [relatórios de recortes](docs/admin-v2) registram a evolução e as evidências.

Tarefas de interface seguem a [skill oficial do Admin](.agents/skills/clickmanager-admin-design/SKILL.md). Ao iniciar pela pasta pai, leia o AGENTS.md do Admin e abra a skill pelo link se necessário. [Registro da consolidação](docs/admin-v2/admin-skill-oficial.md)

## Documentação do ecossistema

A documentação geral da arquitetura, infraestrutura, ambiente local e operação
do ClickManager está em:

https://github.com/Code2YouLabs/clickmanager-docs

## Requisitos

- Node.js em uma versão aceita por `engines` no [package.json](package.json);
- npm;
- backend disponível em `http://localhost:8080` para uso local;
- Docker, somente para execução em container.

## Subir localmente

```bash
npm ci
npm start
```

Acesse `http://localhost:4300`. Em desenvolvimento, a API é chamada em
`http://localhost:8080`; em produção, as URLs são relativas ao mesmo domínio.

A instalação dos pacotes privados segue o [procedimento de GitHub Packages](docs/standards/validacao.md).

## Testar e gerar o build

```bash
npm test -- --watch=false
npm run build:prod
```

O build é gerado em `dist/clickmanager-admin/browser`.

## Subir com Docker

```bash
docker build -t clickmanager-admin .
docker run --rm -p 8081:80 clickmanager-admin
```

Acesse `http://localhost:8081`. O Nginx do container possui fallback para
`index.html`, portanto o refresh de rotas Angular deve funcionar.

## Produção

- domínio: `https://admin.clickmanager.com.br`;
- imagem: `ghcr.io/code2youlabs/clickmanager-admin:latest`;
- serviço no compose da VPS: `admin`;
- build: `.github/workflows/build-admin.yml`;
- deploy: `.github/workflows/deploy-admin.yml`.

O push na `main` gera a imagem. Após o build aprovado, o deploy atualiza apenas
o serviço `admin` em `/opt/clickmanager`. O repositório precisa dos secrets
`SSH_HOST`, `SSH_USER` e `SSH_PRIVATE_KEY`.

Deploy manual na VPS:

```bash
cd /opt/clickmanager
docker-compose -f docker-compose.prod.yml pull admin
docker-compose -f docker-compose.prod.yml up -d --no-deps admin
docker-compose -f docker-compose.prod.yml ps admin
```

## Integração

- login administrativo: `/admin/auth/login`;
- APIs administrativas: `/api/admin/**`;
- o proxy principal deve encaminhar `/admin/auth/` e `/api/` ao backend.
