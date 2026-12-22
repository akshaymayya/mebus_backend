
# API Architecture

## 1. Overview

The MEBUS backend is built using NestJS and TypeScript.

It exposes HTTP APIs consumed by the Next.js frontend and other authorised clients.

The backend follows a modular monolith architecture.

## 2. Backend Structure

```text
apps/api/src/
├── auth/
│   ├── dto/
│   ├── guards/
│   ├── strategies/
│   ├── auth.controller.ts
│   ├── auth.module.ts
│   └── auth.service.ts
├── email/
│   ├── email.module.ts
│   └── email.service.ts
├── prisma/
├── app.controller.ts
├── app.module.ts
└── main.ts
```

## 3. Architectural Responsibilities

### Controllers
- Define HTTP endpoints.
- Receive and validate request DTOs.
- Apply authentication guards and rate limits.
- Delegate business logic to services.

### Services
- Implement business logic.
- Coordinate database operations.
- Handle authentication and session management.
- Integrate with external services.

### DTOs
- Define request payload structures.
- Validate incoming data using class-validator.

### Guards and Strategies
- Authenticate incoming requests.
- Validate access tokens.
- Verify session validity.

## 4. Request Lifecycle

```text
Client
  |
  v
NestJS Controller
  |
  v
DTO Validation
  |
  v
Authentication Guard (when required)
  |
  v
Service Layer
  |
  v
Prisma
  |
  v
PostgreSQL
  |
  v
HTTP Response
```

## 5. Security

The API uses:
- JWT authentication
- Session validation
- DTO validation
- Endpoint-specific throttling
- Password hashing using Argon2
- Token hashing for stored refresh and reset tokens

## 6. API Port

The development API runs on port 3001 by default.

Base URL:

`http://localhost:3001`
