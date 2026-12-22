
# Deployment

## 1. Overview

MEBUS consists of a Next.js frontend, NestJS backend and PostgreSQL database.

Deployment environments must provide configuration for all required services.

## 2. Deployment Components

| Component | Technology |
|---|---|
| Frontend | Next.js |
| Backend | NestJS |
| Database | Neon PostgreSQL |
| Email | Resend |

## 3. Environment Configuration

Configure production environment variables securely.

Required configuration includes:

- DATABASE_URL
- DIRECT_URL
- NODE_ENV
- PORT
- FRONTEND_URL
- JWT_ACCESS_SECRET
- JWT_REFRESH_SECRET
- RESEND_API_KEY
- EMAIL_FROM

Also configure any additional variables required by the application.

## 4. Database Deployment

Apply committed Prisma migrations using:

```bash
pnpm --filter @mebus/database exec prisma migrate deploy
```

Do not use development migration commands against production.

## 5. Build

```bash
pnpm install --frozen-lockfile

pnpm --filter api build

pnpm --filter web build
```

## 6. CORS

The API currently allows the local frontend origin:

`http://localhost:3000`

Before production deployment, configure CORS to allow the actual deployed frontend origin.

Do not allow arbitrary origins.

## 7. Email Configuration

The production Resend account must have a verified sending domain.

Update EMAIL_FROM to use an address associated with that verified domain.

## 8. Deployment Verification

After deployment, verify:

- Frontend availability
- API availability
- Database connectivity
- Authentication
- Refresh-token rotation
- Password reset email delivery
- CORS behaviour
- Production environment configuration

## 9. Security

- Never deploy development credentials.
- Never expose API keys.
- Use HTTPS.
- Use strong production JWT secrets.
- Monitor application and email delivery errors.
