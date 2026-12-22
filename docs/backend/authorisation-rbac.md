
# Authorisation and Role-Based Access Control

## 1. Overview

MEBUS is designed to support organisation-level and branch-level access control.

The identity database foundation contains models for roles, permissions and user-role associations.

Full RBAC enforcement is a planned implementation milestone.

## 2. Access Control Scopes

### Organisation Scope

Organisation-level roles apply across the organisation.

### Branch Scope

Branch-level roles apply within a particular branch.

## 3. Database Foundation

The current identity foundation includes:

- Role
- Permission
- RolePermission
- UserRole
- UserBranch

These models establish the relationships needed for role-based access control.

## 4. Intended Access Flow

```text
Authenticated User
       |
       v
Organisation Membership
       |
       v
Assigned Role
       |
       v
Role Scope
       |
       v
Assigned Permissions
       |
       v
Resource Access Decision
```

## 5. Planned Implementation

The authorisation layer must eventually support:

- Organisation-level roles
- Branch-level roles
- Permission assignment
- Multiple role assignments where applicable
- Organisation isolation
- Branch-level resource restrictions
- Backend enforcement through guards and decorators

## 6. Security Requirements

Authorisation must be enforced on the backend.

Frontend visibility restrictions must never be treated as the only access-control mechanism.

Users must not be able to access resources belonging to another organisation.
