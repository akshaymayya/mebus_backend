
# Database Seeding

## 1. Overview

Database seeding provides initial development data for MEBUS.

Seed configuration is supplied through environment variables.

## 2. Development Configuration

The development seed configuration includes:

| Variable | Purpose |
|---|---|
| DEV_SEED_ORG_SLUG | Development organisation slug |
| DEV_SEED_EMAIL | Development user email |
| DEV_SEED_PASSWORD | Development user password |

## 3. Seed Data

The development seed process should establish the required initial organisation and development user.

Additional branch, role and permission seed data should be documented when implemented.

## 4. Running the Seed

Use the seed command configured in the database package.

Check the package scripts before running:

```bash
pnpm --filter @mebus/database run
```

## 5. Security

- Never commit real seed passwords.
- Use development-only credentials.
- Never use default development credentials in production.
- Protect seeded administrator accounts.
