
# Database Design

## 1. Overview

MEBUS uses PostgreSQL as its relational database.

Prisma is used as the ORM and schema management tool. Neon provides the hosted PostgreSQL database.

The database schema is maintained in the shared database package:

`packages/database`

## 2. Design Principles

- Relational data modelling
- UUID-based primary keys
- Explicit foreign-key relationships
- Organisation-level tenant isolation
- Database constraints for data integrity
- Indexed fields for frequently queried relationships
- Prisma migrations for schema changes

## 3. Multi-Tenant Structure

The organisation is the primary tenant boundary.

The basic relationship is:

```text
Organisation
    |
    ├── Branches
    |
    ├── Users
    |
    └── Roles
          |
          └── Permissions
```

Users and branches are associated with an organisation.

## 4. Identity and Access Data

The identity foundation includes:

- Organisation
- Branch
- User
- UserBranch
- Role
- Permission
- RolePermission
- UserRole

These models support organisation identity, branch associations and role-permission relationships.

## 5. Authentication Data

Authentication-related models include:

- AuthSession
- Invitation
- PasswordResetToken

Refresh tokens and password-reset tokens are stored as hashes rather than raw tokens.

Sessions support expiry, revocation and last-used tracking.

## 6. Constraints and Indexing

The schema uses:
- Unique organisation slugs
- Unique branch codes within an organisation
- Unique user emails within an organisation
- Unique refresh-token hashes
- Unique password-reset token hashes
- Foreign-key constraints
- Indexes for user status, session expiry and related lookups

## 7. Schema Changes

All database schema modifications must be made through Prisma schema changes and migrations.

Avoid manually changing production database structures without a corresponding migration.
