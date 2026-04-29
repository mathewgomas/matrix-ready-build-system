
# Audits

**Code location:** `audits/`

## Responsibility
The audits app records security- and business-critical events.

## Owns
- Append-only audit logs
- Actor, action, target, timestamp
- Contextual metadata (IP, user agent where applicable)

## Guarantees
- No updates
- No deletes
- Immutable history

## Does NOT Own
- Authorization decisions
- Enforcement logic
- Business workflows
