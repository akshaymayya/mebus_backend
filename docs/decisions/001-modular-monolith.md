
# ADR 001: Modular Monolith Architecture

- Status: Accepted
- Decision: Modular Monolith
- Project: MEBUS

## Context

MEBUS is a business operations platform with multiple related domains.

These include:
- Authentication and identity
- Organisation and branch management
- Transport operations
- Parcel and logistics operations
- Fleet management
- Inventory management
- Reporting and reconciliation

The system needs clear separation of business responsibilities without introducing unnecessary infrastructure complexity.

## Decision

MEBUS will initially use a modular monolith architecture.

The backend is implemented using NestJS.

Each major business domain will be organised into dedicated modules.

The frontend is implemented separately using Next.js.

PostgreSQL is used for persistent storage, with Prisma providing database access.

## Reasons

- Simpler initial deployment.
- Centralised database management.
- Clear module boundaries.
- Easier local development.
- Lower operational complexity.
- Ability to evolve individual modules independently.

## Consequences

### Advantages

- Faster initial development.
- Easier transactions across related domains.
- Shared authentication and infrastructure.
- Reduced service-to-service communication overhead.

### Trade-offs

- Modules require clear boundaries to avoid tight coupling.
- A single backend deployment may scale less independently than separate services.
- Background processing and long-running workloads may eventually need separate workers.

## Future Considerations

Microservices may be considered if specific domains develop independent scaling, deployment or operational requirements.

A move to microservices should be driven by measurable needs rather than premature architectural complexity.
