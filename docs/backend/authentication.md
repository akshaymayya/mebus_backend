
# Authentication

## 1. Overview

MEBUS authentication is implemented in the NestJS backend.

The authentication system uses JWT access tokens, refresh tokens, Argon2 password hashing and database-backed session management.

Authentication is organisation-aware.

## 2. Login

Endpoint:

`POST /auth/login`

Request:

```json
{
  "organisationSlug": "mebus-dev",
  "email": "admin@example.com",
  "password": "your-password"
}
```

Successful login returns:

- accessToken
- refreshToken
- tokenType
- expiresIn

The access token has a 15-minute lifetime.

The refresh token has a seven-day lifetime.

## 3. Access Token

Access tokens are signed using JWT_ACCESS_SECRET.

Protected endpoints require:

```text
Authorization: Bearer <accessToken>
```

The JWT strategy validates the token and checks the corresponding database session.

## 4. Refresh Token

Endpoint:

`POST /auth/refresh`

Refresh tokens are stored as SHA-256 hashes.

The refresh process:
1. Verifies the refresh JWT.
2. Identifies the associated session.
3. Checks that the session is active.
4. Compares the presented token hash with the stored hash.
5. Generates replacement access and refresh tokens.
6. Updates the stored refresh-token hash.

Reuse of an old refresh token results in session revocation.

## 5. Logout

Endpoint:

`POST /auth/logout`

Requires an access token.

Revokes the current session.

## 6. Logout All

Endpoint:

`POST /auth/logout-all`

Requires an access token.

Revokes all active sessions belonging to the user.

## 7. Current User

Endpoint:

`GET /auth/me`

Requires an access token.

Returns the authenticated user's identity information.

## 8. Change Password

Endpoint:

`POST /auth/change-password`

Requires authentication.

Request:

```json
{
  "currentPassword": "current-password",
  "newPassword": "new-password"
}
```

The service verifies the current password, hashes the new password and revokes active sessions.

## 9. Forgot Password

Endpoint:

`POST /auth/forgot-password`

Request:

```json
{
  "organisationSlug": "mebus-dev",
  "email": "admin@example.com"
}
```

The system returns a generic response regardless of whether an eligible account exists.

For eligible accounts:
1. A cryptographically random reset token is generated.
2. Its SHA-256 hash is stored.
3. The token expires after 30 minutes.
4. A reset email is sent using Resend.

## 10. Reset Password

Endpoint:

`POST /auth/reset-password`

Request:

```json
{
  "token": "reset-token-from-email",
  "newPassword": "new-password"
}
```

The reset token is validated and consumed atomically.

After a successful reset:
- The password hash is updated.
- Password-change time is recorded.
- Failed login attempts are cleared.
- Active sessions are revoked.
- Other unused reset tokens are invalidated.

## 11. Password Security

Passwords are hashed using Argon2.

Raw passwords are never stored in the database.

## 12. Account Lockout

The current implementation locks an account after five failed password attempts.

The lock duration is 15 minutes.

## 13. Rate Limiting

Endpoint-specific throttling is configured:

| Endpoint | Limit |
|---|---|
| Login | 5 requests/minute |
| Refresh | 10 requests/minute |
| Forgot password | 3 requests/minute |
| Reset password | 5 requests/minute |

A global throttling limit is also configured.

## 14. Session Security

Sessions support:
- Refresh-token hash storage
- Expiry
- Revocation
- Last-used timestamp
- User-agent metadata
- IP-address metadata

Protected requests check session validity through the database.
