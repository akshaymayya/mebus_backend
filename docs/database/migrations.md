
# Database Migrations

## 1. Overview

Database schema changes are managed through Prisma Migrate.

Migration files are stored inside the database package.

## 2. Migration Principles

1. Update the Prisma schema first.
2. Generate a migration for the schema change.
3. Review the generated SQL.
4. Apply the migration to the development database.
5. Verify the resulting database structure.
6. Commit the schema and migration files together.

## 3. Development Migration

Use the database package's configured Prisma migration workflow.

A typical command is:

```bash
pnpm --filter @mebus/database exec prisma migrate dev
```

## 4. Production Migration

Apply existing migrations using:

```bash
pnpm --filter @mebus/database exec prisma migrate deploy
```

## 5. Prisma Client Generation

After schema changes, regenerate the client:

```bash
pnpm --filter @mebus/database exec prisma generate
```

## 6. Migration Safety

- Never edit an already-applied migration casually.
- Avoid destructive changes without a migration plan.
- Review generated SQL before applying changes.
- Keep migration history committed to Git.
- Test migrations against development data before production.
- Do not use production databases for experimental migrations.
