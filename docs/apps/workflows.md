# Workflows App

**Code location:** `workflows/`

## Responsibility
The workflows app models long‑running business processes
as explicit state machines.

## Owns
- Workflow state
- Allowed state transitions
- Transition validation

## Guarantees
- Explicit states
- Explicit transitions
- Invalid transitions are rejected

## Does NOT Own
- Permissions (RBAC decides who can act)
- Side‑effects execution
- Request handling

