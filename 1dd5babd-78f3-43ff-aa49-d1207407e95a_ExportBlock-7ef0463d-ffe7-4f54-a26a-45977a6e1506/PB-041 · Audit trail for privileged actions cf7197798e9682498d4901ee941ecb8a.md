# PB-041 · Audit trail for privileged actions

Status: Backlog
Description: Privileged actions record actor, action, affected resource, timestamp, and outcome.
Acceptance criteria: Privileged actions record actor, action, affected resource, timestamp, and outcome. Authorized administrators can review records; unauthorized roles are denied; sensitive payloads/secrets are not copied into the log.
Definition of Done: - [ ] OpenAPI contract documented

- [ ] Zod validation and server-side authorization implemented
- [ ] RLS migration reviewed/applied and denial tests pass
- [ ] Unit and integration tests pass
- [ ] Error behavior documented; sensitive actions auditable
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-005 · Role-based access (%F0%9F%94%B4%20BE%20%C2%B7%20PB-005%20%C2%B7%20Role-based%20access%2013c197798e9682508f6b0193d62cde4c.md), 🔴 BE · PB-007 · Secure application foundation (%F0%9F%94%B4%20BE%20%C2%B7%20PB-007%20%C2%B7%20Secure%20application%20foundation%200c3197798e96828eb3dc0145e39b7eb7.md)
      ID: PB-041
      Mock used: No
      Module: M10
      Permissions rule: Only authorized administrators may query audit records. Log sensitive actions without leaking secrets or unnecessary personal/health data; protect the log with server-side authorization and RLS.
      Side: BE
      Sprint 1: Untitled (https://app.notion.com/p/c00197798e968299b97301b250272bd8?pvs=21)
      Test requirement: Integration tests verify audit records for privileged actions, correct actor/resource attribution, and non-admin denial; run migration/RLS tests.
      Title: Audit trail for privileged actions
