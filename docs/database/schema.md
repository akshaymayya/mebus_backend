
# Database Schema

## 1. Overview

MEBUS uses PostgreSQL with Prisma ORM.

The Prisma schema is maintained in the database package.

## 2. Organisation Models

### Organisation

Represents a tenant within MEBUS.

Organisations have unique slugs and an organisation status.

### Branch

Represents a branch belonging to an organisation.

Branch codes are unique within their organisation.

## 3. User and Identity Models

### User

Represents an organisation-associated user.

Important attributes include:
- Name
- Email
- Phone
- Password hash
- Account status
- Email verification timestamp
- Password change timestamp
- Failed login attempts
- Account lock timestamp
- Last login timestamp

User email uniqueness is scoped to the organisation.

### UserBranch

Associates users with branches.

## 4. Role and Permission Models

### Role

Represents an access role.

### Permission

Represents an individual permission.

### RolePermission

Associates permissions with roles.

### UserRole

Associates users with roles.

## 5. Authentication Models

### AuthSession

Stores session information including:
- User ID
- Refresh token hash
- Expiry timestamp
- Revocation timestamp
- Last-used timestamp
- User-agent metadata
- IP-address metadata

### PasswordResetToken

Stores password-reset token hashes and their expiry and usage information.

### Invitation

Represents an invitation associated with a user.

## 6. Relationships

The identity model establishes relationships between:

- Organisations and branches
- Organisations and users
- Users and branches
- Organisations and roles
- Roles and permissions
- Users and roles
- Users and authentication sessions
- Users and password-reset tokens

## 7. Integrity

The schema uses foreign keys, unique constraints and indexes to preserve data integrity.

For exact field definitions and relationship details, refer to:

`packages/database/prisma/schema.prisma`
