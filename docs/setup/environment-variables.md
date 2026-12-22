
# Environment Variables

MEBUS uses environment variables for application configuration and external service credentials.

The root `.env` file is used for local development.

The `.env.example` file documents the expected configuration without containing real secrets.

## Database

| Variable | Purpose |
|---|---|
| DATABASE_URL | PostgreSQL connection URL used by the application |
| DIRECT_URL | Direct PostgreSQL connection URL used for migrations |

## Application

| Variable | Purpose |
|---|---|
| NODE_ENV | Application environment |
| PORT | API server port |
| FRONTEND_URL | Frontend base URL used in password-reset links |

## Authentication

| Variable | Purpose |
|---|---|
| JWT_ACCESS_SECRET | Secret used to sign access tokens |
| JWT_REFRESH_SECRET | Secret used to sign refresh tokens |
| JWT_ACCESS_EXPIRES_IN | Configured access-token lifetime |
| JWT_REFRESH_EXPIRES_IN | Configured refresh-token lifetime |

## Development Seed

| Variable | Purpose |
|---|---|
| DEV_SEED_ORG_SLUG | Development organisation slug |
| DEV_SEED_EMAIL | Development user email |
| DEV_SEED_PASSWORD | Development user password |

## Email

| Variable | Purpose |
|---|---|
| RESEND_API_KEY | Resend API credential |
| EMAIL_FROM | Sender email address |

## Security Guidelines

1. Never commit `.env`.
2. Never expose secrets in logs.
3. Use different JWT secrets for access and refresh tokens.
4. Use strong, randomly generated secrets.
5. Use a verified sending domain for production email.
6. Keep `.env.example` updated when configuration changes.
7. Configure production variables through the deployment platform's secret management system.

## Important

The values in `.env.example` are placeholders.

They must be replaced with valid environment-specific configuration before running the application.
