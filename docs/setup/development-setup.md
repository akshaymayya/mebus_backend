
# Development Setup

## 1. Prerequisites

Install the following tools:

- Node.js 24 or compatible supported version
- pnpm
- Git
- PostgreSQL database access through Neon
- VS Code or another TypeScript IDE

## 2. Clone the Repository

```bash
git clone https://github.com/akshaymayya/mebus_backend.git
cd mebus
```

## 3. Install Dependencies

```bash
pnpm install
```

## 4. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Update `.env` with valid database credentials, JWT secrets and email configuration.

Never commit `.env`.

## 5. Generate Prisma Client

```bash
pnpm --filter @mebus/database exec prisma generate
```

Check the database package scripts if the command differs.

## 6. Apply Database Migrations

```bash
pnpm --filter @mebus/database exec prisma migrate deploy
```

For local development, use the migration workflow documented in the database package.

## 7. Start Development Servers

From the repository root:

```bash
pnpm dev
```

Default development URLs:

| Application | URL |
|---|---|
| Next.js frontend | http://localhost:3000 |
| NestJS API | http://localhost:3001 |

## 8. Build Applications

Build the API:

```bash
pnpm --filter api build
```

Build the frontend:

```bash
pnpm --filter web build
```

## 9. Troubleshooting

### Port already in use

Identify and stop the process occupying the required port.

### Database connection failure

Check:
- DATABASE_URL
- DIRECT_URL
- Neon database availability
- Network connectivity

### Prisma client errors

Regenerate the Prisma client and rebuild the API.

### Environment configuration errors

Confirm that the root `.env` exists and contains the required variables.
