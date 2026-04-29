# Roles & Permissions (RBAC)

**Code location:** `rbac/`

## Responsibility
This app defines the authorization model for the system.

## Owns
- Role definitions
- Permission definitions
- Role-to-permission mappings
- User-to-role assignments

## Does NOT Own
- Authentication
- JWT issuance
- Request-time permission enforcement
- Business logic

## Philosophy
- Django defines *who can do what*
- Other systems enforce those rules

