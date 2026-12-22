
# API Conventions

## 1. Overview

MEBUS backend APIs are implemented using NestJS.

Controllers expose HTTP endpoints, services contain business logic and DTOs validate incoming requests.

## 2. Naming Conventions

- Use lowercase, hyphen-separated endpoint names.
- Use plural resource names where appropriate.
- Use HTTP methods according to operation semantics.
- Keep controller methods focused on request handling.

Examples:

```text
POST /auth/login
POST /auth/logout
POST /auth/forgot-password
GET  /auth/me
```

## 3. HTTP Methods

| Method | Purpose |
|---|---|
| GET | Retrieve resources |
| POST | Create resources or execute operations |
| PUT | Replace resources |
| PATCH | Partially update resources |
| DELETE | Delete resources |

## 4. Request Validation

Use DTOs with class-validator decorators.

The global ValidationPipe is configured with:

- whitelist: true
- forbidNonWhitelisted: true
- transform: true

Unexpected request properties are rejected.

## 5. Authentication

Protected endpoints must use the appropriate authentication guard.

Access tokens are supplied through the Authorization header.

```text
Authorization: Bearer <accessToken>
```

## 6. Error Handling

Use NestJS HTTP exceptions.

Common status codes:

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created or operation completed |
| 400 | Invalid request |
| 401 | Authentication failure |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 429 | Rate limit exceeded |
| 500 | Internal server error |

## 7. Response Design

Responses should be predictable and consistent.

Avoid exposing:
- Password hashes
- Raw authentication tokens
- Database internals
- Secret configuration
- Stack traces

## 8. Security

- Validate all external input.
- Apply authentication guards to protected routes.
- Apply throttling to sensitive endpoints.
- Enforce organisation boundaries.
- Keep sensitive information out of logs.
