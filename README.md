# MEBUS

**Multi-Enterprise Business & Utility System**

MEBUS is a multi-tenant operations platform being developed to manage transport, parcel and logistics operations. It is designed around organisation-based access, branch-level permissions and modular business workflows.

> **Current development stage:** Monorepo foundation, PostgreSQL database foundation and authentication implementation.

---

## 1. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React, TypeScript |
| Backend | NestJS 12, Node.js |
| Database | PostgreSQL (Neon) |
| ORM | Prisma 7 |
| Authentication | JWT, Passport |
| Password hashing | Argon2 |
| Validation | class-validator, class-transformer |
| Monorepo | pnpm workspaces, Turborepo |

## 2. Project Structure

```text
mebus/
├── apps/
│   ├── web/                 # Next.js frontend
│   └── api/                 # NestJS backend
│       ├── scripts/         # Development scripts
│       └── src/
│           ├── auth/
│           │   ├── dto/
│           │   ├── guards/
│           │   ├── strategies/
│           │   ├── auth.controller.ts
│           │   ├── auth.module.ts
│           │   └── auth.service.ts
│           ├── prisma/
│           ├── app.module.ts
│           ├── database.controller.ts
│           └── main.ts
├── packages/
│   ├── config/
│   ├── database/
│   │   ├── prisma/
│   │   │   ├── migrations/
│   │   │   └── schema.prisma
│   │   └── src/
│   ├── types/
│   └── validation/
├── infrastructure/
├── docs/
├── .env.example
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── turbo.json
└── tsconfig.base.json
```

## 3. Prerequisites

Install the following:

- Node.js 24 or compatible supported version
- pnpm 12
- Git
- PostgreSQL-compatible database (Neon recommended)
- Postman (recommended for API testing)

Verify installations:

```bash
node --version
pnpm --version
git --version
```

## 4. Clone the Repository

```bash
git clone https://github.com/akshaymayya/mebus_backend.git
cd mebus
```

Switch to the development branch:

```bash
git checkout feature/database-foundation
```

Install dependencies:

```bash
pnpm install
```

## 5. Environment Configuration

Create a `.env` file in the repository root.

```env
# Database
DATABASE_URL=
DIRECT_URL=

# API
PORT=3001

# JWT Authentication
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Development seed account
DEV_SEED_ORG_SLUG=mebus-dev
DEV_SEED_EMAIL=admin@mebus.local
DEV_SEED_PASSWORD=
```

### Database configuration

MEBUS uses Neon PostgreSQL.

- `DATABASE_URL`: Pooled connection string used by the application.
- `DIRECT_URL`: Direct connection string used by Prisma migrations.

Obtain both from the Neon project dashboard.

### JWT secrets

Generate two independent secrets. For example, using Node.js:

```bash
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Run it twice and assign the results separately to:

- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`

Never commit `.env` or share JWT secrets.

## 6. Database Setup

Generate the Prisma Client:

```bash
pnpm --filter @mebus/database exec prisma generate
```

Check migration status:

```bash
pnpm --filter @mebus/database exec prisma migrate status
```

For a fresh database, apply committed migrations:

```bash
pnpm --filter @mebus/database exec prisma migrate deploy
```

Build the shared database package:

```bash
pnpm --filter @mebus/database build
```

**Important:** Do not run `prisma migrate reset` against the shared development database. Do not use `db push` as a substitute for the committed migration history.

## 7. Build the API

```bash
pnpm --filter api build
```

Start the API independently:

```bash
pnpm --filter api dev
```

The API runs at:

```text
http://localhost:3001
```

## 8. Start the Entire Monorepo

From the repository root:

```bash
pnpm dev
```

Expected development URLs:

| Application | URL |
|---|---|
| Web | http://localhost:3000 |
| API | http://localhost:3001 |

If port 3001 is already occupied, stop the previous API process before starting another instance.

## 9. Development Test Account

A development-only seed script is available:

```text
apps/api/scripts/seed-dev-user.mjs
```

Configure the `DEV_SEED_*` variables in the root `.env`.

Run:

```bash
pnpm --filter api exec node scripts/seed-dev-user.mjs
```

The script creates or finds the development organisation and user.

Default example identifiers:

| Field | Value |
|---|---|
| Organisation slug | `mebus-dev` |
| Email | `admin@mebus.local` |
| Name | Development Admin |
| Status | ACTIVE |

The password is configured locally through `.env` and stored in the database as an Argon2 hash.

The seed uses upserts and does not overwrite an existing account's password or details.

## 10. API Endpoints

Base URL:

```text
http://localhost:3001
```

### Health

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health/db` | Database connectivity |
| GET | `/health/protected` | Protected-route authentication test |

### Authentication

| Method | Endpoint | Description | Auth required |
|---|---|---|---|
| POST | `/auth/login` | Login with organisation, email and password | No |
| POST | `/auth/refresh` | Rotate refresh token | No |
| POST | `/auth/logout` | Logout current session | Yes |
| POST | `/auth/logout-all` | Revoke all user sessions | Yes |
| GET | `/auth/me` | Get authenticated user profile | Yes |

### Login request

`POST /auth/login`

```json
{
  "organisationSlug": "mebus-dev",
  "email": "admin@mebus.local",
  "password": "YOUR_DEV_PASSWORD"
}
```

### Refresh request

`POST /auth/refresh`

```json
{
  "refreshToken": "YOUR_REFRESH_TOKEN"
}
```

### Protected requests

Include the access token in the request header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Current user response

`GET /auth/me`

Example:

```json
{
  "id": "USER_UUID",
  "organisationId": "ORGANISATION_UUID",
  "name": "Development Admin",
  "email": "admin@mebus.local"
}
```

## 11. Postman Testing

Create a Postman collection named `MEBUS API`.

Recommended environment: `MEBUS Local`.

| Variable | Value |
|---|---|
| `baseUrl` | `http://localhost:3001` |
| `accessToken` | Empty initially |
| `refreshToken` | Empty initially |

Suggested request organisation:

```text
MEBUS API/
├── Health/
│   ├── Database Health
│   └── Protected Route
└── Authentication/
    ├── Login
    ├── Refresh Token
    ├── Logout
    ├── Logout All
    └── Get Current User
```

For authenticated requests, select **Authorization → Bearer Token** and use:

```text
{{accessToken}}
```

### Recommended test sequence

1. Call database health and confirm connectivity.
2. Login with the development account.
3. Save the returned access and refresh tokens.
4. Call `/auth/me`.
5. Call `/health/protected`.
6. Refresh the session and save the new tokens.
7. Attempt to reuse the old refresh token.
8. Logout and verify the access token is rejected.
9. Login again and test logout-all.
10. Verify that protected requests reject revoked sessions.

Expected authentication outcomes include:

- Successful login: `201 Created`
- Successful refresh: `201 Created`
- Successful logout: `201 Created`
- Successful logout-all: `201 Created`
- Missing or invalid access token: `401 Unauthorized`
- Revoked session: `401 Unauthorized`

## 12. Important Development Notes

- All organisation-owned records should be scoped by `organisationId`.
- User authentication and permission authorisation are separate concerns.
- Passwords must never be stored as plain text.
- Access tokens and refresh tokens must not be committed or shared.
- Generated Prisma Client files are excluded from Git and should be regenerated locally.
- Database changes must be made through Prisma migrations.
- Do not modify migrations that have already been applied to a shared database.

## 13. Current Development Status

### Implemented

- pnpm/Turborepo monorepo foundation.
- Next.js frontend application.
- NestJS backend application.
- Neon PostgreSQL integration.
- Prisma database package.
- Organisation and branch foundation.
- User and role schema foundation.
- Authentication schema and migrations.
- Argon2 password hashing.
- Organisation-based email/password login.
- JWT access and refresh token generation.
- Database-backed authentication sessions.
- JWT strategy and protected routes.
- Refresh-token rotation.
- Logout current session.
- Logout all sessions.
- Current authenticated user endpoint.
- Development test-account seed script.

### Pending

- Refresh-token reuse detection with session-family revocation.
- Authentication security hardening and rate limiting.
- Password change and password reset.
- Invitation and account activation workflow.
- Role-based access control.
- Branch-level permissions.
- Frontend authentication integration.
- Automated authentication tests.

---

**MEBUS — Development Repository**

For project questions, coordinate with the development team before changing shared database migrations or environment configuration.