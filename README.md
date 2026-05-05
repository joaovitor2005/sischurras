# SisChurras — Sistema de Gestão para Churrasquinho do Paulinho

Sistema de gestão completo para estabelecimento de alimentação, desenvolvido para uso profissional no caixa do **Churrasquinho do Paulinho** em Manaus-AM.

## Sumário

- [Descrição](#descrição)
- [Funcionalidades](#funcionalidades)
- [Pré-requisitos](#pré-requisitos)
- [Instalação e Execução](#instalação-e-execução)
- [Produção](#produção)
- [Primeiro Acesso](#primeiro-acesso)
- [Backup do Banco](#backup-do-banco)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Arquitetura](#arquitetura)

---

## Descrição

O SisChurras substitui os controles em papel do estabelecimento por um sistema web moderno que roda localmente. Ele é otimizado para:

- **PDV rápido** em tablet (modo paisagem) e desktop
- **Atendimento ágil** com poucos cliques por pedido
- **Cozinha (KDS)** com atualização automática a cada 5 segundos
- **Gestão completa** de produtos, clientes, caixa e usuários
- **Impressão de comprovante** em impressora térmica 80mm via `window.print()`

## Funcionalidades

| Módulo | Rota | Acesso |
|---|---|---|
| Login | `/login` | Público |
| PDV | `/pdv` | Admin + Atendente |
| Cozinha (KDS) | `/cozinha` | Admin + Atendente |
| Dashboard | `/admin` | Admin |
| Usuários | `/admin/usuarios` | Admin |
| Categorias | `/admin/categorias` | Admin |
| Produtos | `/admin/produtos` | Admin |
| Clientes | `/admin/clientes` | Admin |
| Pedidos | `/admin/pedidos` | Admin |
| Caixa | `/admin/caixa` | Admin |

## Pré-requisitos

- **Node.js** 20 ou superior
- **Docker** 24+ e **Docker Compose** v2
- **PostgreSQL** 16 (via Docker — não precisa instalar localmente)

## Instalação e Execução

### Desenvolvimento (recomendado com Docker)

```bash
# 1. Clone e entre no projeto
git clone <repositorio> sischurras
cd sischurras

# 2. Copie as variáveis de ambiente
cp .env.example .env
# Edite .env com seus valores (veja seção abaixo)

# 3. Suba o banco de dados
docker-compose up -d postgres

# 4. Instale as dependências
npm install

# 5. Execute as migrations e o seed
npm run db:migrate
npm run db:seed

# 6. Inicie em modo desenvolvimento
npm run dev
```

Acesse em [http://localhost:3000](http://localhost:3000)

### Ambiente completo com Docker (app + banco + nginx)

```bash
cp .env.example .env
# Edite .env

docker-compose up -d
# Aguarde ~30s para o banco inicializar e as migrations rodarem automaticamente
```

Acesse em [http://localhost](http://localhost) (porta 80 via nginx)

### Rodar testes

```bash
# Testes unitários
npm run test

# Testes E2E (requer app rodando)
npm run test:e2e

# Painel de testes
npm run test:watch
```

## Produção

```bash
# Build de produção
npm run build

# Iniciar servidor de produção
npm start

# Ou com Docker (recomendado)
docker-compose -f docker-compose.yml up -d
```

### Deploy em VPS/servidor local

1. Instale Docker e Docker Compose no servidor
2. Copie os arquivos do projeto para o servidor
3. Configure o `.env` com `NODE_ENV=production` e senhas seguras
4. Execute `docker-compose up -d`
5. O nginx serve na porta 80 — configure DNS ou acesso por IP

## Primeiro Acesso

Após executar o seed (`npm run db:seed`), **a senha do admin é exibida no console** — copie-a antes de fechar.

Credenciais padrão:

| Campo | Valor |
|---|---|
| Email | `paulinho@sischurras.local` |
| Senha | Gerada automaticamente (exibida no console) |

**No primeiro login**, o sistema obriga a troca de senha.

Para criar novos usuários admin/atendentes, acesse `/admin/usuarios`.

## Backup do Banco

### Backup manual

```bash
# Cria backup com timestamp
./scripts/backup.sh

# Ou especificando saída
./scripts/backup.sh /caminho/para/backup.sql.gz
```

O arquivo é salvo em `./backups/` com nome `sischurras_YYYY-MM-DD_HHMMSS.sql.gz`.

### Backup automatizado (cron)

Adicione ao crontab do servidor para backup diário às 3h:

```bash
0 3 * * * /caminho/para/sischurras/scripts/backup.sh >> /var/log/sischurras-backup.log 2>&1
```

### Restaurar backup

```bash
gunzip -c backups/sischurras_2024-01-01_030000.sql.gz | docker-compose exec -T postgres psql -U sischurras -d sischurras
```

## Variáveis de Ambiente

Copie `.env.example` para `.env` e preencha:

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | ✅ | Connection string PostgreSQL |
| `NEXTAUTH_URL` | ✅ | URL base da aplicação |
| `NEXTAUTH_SECRET` | ✅ | Chave secreta JWT (gere com `openssl rand -base64 32`) |
| `NODE_ENV` | ✅ | `development` ou `production` |
| `POSTGRES_USER` | Docker | Usuário do PostgreSQL (Docker) |
| `POSTGRES_PASSWORD` | Docker | Senha do PostgreSQL (Docker) |
| `POSTGRES_DB` | Docker | Nome do banco (Docker) |
| `UPLOAD_MAX_SIZE_MB` | Opcional | Tamanho máximo de upload em MB (padrão: 2) |

## Arquitetura

```
sischurras/
├── prisma/              # Schema e migrations do banco
├── src/
│   ├── app/             # Next.js App Router (pages e API routes)
│   │   ├── (auth)/      # Rotas públicas (login)
│   │   ├── (admin)/     # Painel administrativo
│   │   └── (operacao)/  # PDV e Cozinha
│   ├── components/      # Componentes React
│   │   ├── ui/          # shadcn/ui
│   │   ├── pdv/         # Componentes do PDV
│   │   ├── admin/       # Componentes do admin
│   │   └── shared/      # Componentes compartilhados
│   ├── lib/             # Utilitários (auth, prisma, money, validação)
│   ├── server/          # Lógica servidor
│   │   ├── actions/     # Server Actions (Next.js)
│   │   └── services/    # Serviços de negócio reutilizáveis
│   ├── hooks/           # React hooks
│   ├── stores/          # Zustand (estado PDV)
│   └── types/           # Tipos TypeScript
└── tests/
    ├── unit/            # Vitest
    └── e2e/             # Playwright
```

### Stack Técnica

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 14 (App Router) |
| Linguagem | TypeScript strict |
| Banco de dados | PostgreSQL 16 |
| ORM | Prisma |
| Autenticação | NextAuth.js v4 (JWT + bcrypt) |
| UI | Tailwind CSS + shadcn/ui + lucide-react |
| Validação | Zod |
| Forms | React Hook Form |
| Estado (PDV) | Zustand |
| Datas | date-fns pt-BR |
| Gráficos | Recharts |
| Testes unitários | Vitest |
| Testes E2E | Playwright |
| Containerização | Docker + docker-compose |

---

**Churrasquinho do Paulinho** — Manaus/AM
