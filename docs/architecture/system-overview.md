
# System Overview

## 1. Introduction

MEBUS is a multi-tenant transport and parcel operations management platform.

The platform aims to provide a unified system for managing transport operations, parcel logistics, business administration and operational visibility.

## 2. Core Business Areas

### Transport Operations
- Transport service management
- Trip and route management
- Vehicle and fleet management
- Employee and operational management

### Parcel and Logistics Operations
- Parcel booking
- Parcel tracking
- Parcel status management
- Parcel payment and revenue reconciliation
- Operational visibility across parcel movement

### Administration
- Organisation management
- Branch management
- User management
- Role-based access control
- Operational reporting

## 3. Technical Architecture

MEBUS follows a modular monolith architecture.

| Layer | Technology |
|---|---|
| Frontend | Next.js |
| Backend | NestJS |
| Language | TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Database Hosting | Neon |
| Package Manager | pnpm |
| Monorepo Management | Turborepo |
| Email Delivery | Resend |

## 4. Repository Structure

```text
mebus/
├── apps/
│   ├── api/          # NestJS backend
│   └── web/          # Next.js frontend
├── packages/
│   └── database/     # Shared Prisma database package
├── infrastructure/   # Infrastructure configuration
├── docs/             # Technical documentation
├── .env.example
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── tsconfig.base.json
```

## 5. Multi-Tenancy

The application uses an organisation-based multi-tenant model.

An organisation represents a tenant. Branches belong to organisations, and users are associated with organisations.

User identity and authentication are scoped to an organisation.

## 6. Development Approach

The system is developed incrementally.

The initial foundation includes:
- Monorepo setup
- Database foundation
- Organisation and branch models
- Authentication and session management
- Password recovery

Further business modules and RBAC enforcement are developed on top of this foundation.
