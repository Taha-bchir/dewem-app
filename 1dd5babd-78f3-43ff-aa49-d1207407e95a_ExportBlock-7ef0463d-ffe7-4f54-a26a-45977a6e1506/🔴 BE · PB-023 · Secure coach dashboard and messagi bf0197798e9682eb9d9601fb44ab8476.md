# 🔴 BE · PB-023 · Secure coach dashboard and messaging

Status: Backlog
Assignee: Omar Waness
Priority: Should
Description: Provide a secure coach dashboard and communication channel.
Acceptance criteria: coaches see assigned clients only; members can share/revoke data access; messages support report/block and clear delivery status
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-005 · Role-based access (%F0%9F%94%B4%20BE%20%C2%B7%20PB-005%20%C2%B7%20Role-based%20access%2013c197798e9682508f6b0193d62cde4c.md), 🔴 BE · PB-022 · Coaching relationship management (%F0%9F%94%B4%20BE%20%C2%B7%20PB-022%20%C2%B7%20Coaching%20relationship%20management%20489197798e968249969e81f58ed1a253.md)
      ID: PB-023
      Mock used: No
      Module: M6
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: minors message only guardian-approved coaches; guardians can review communication settings.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 3
      Sprint 1: Untitled (https://app.notion.com/p/ba8197798e9683b389a10102f56c518b?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: coaches see assigned clients only; members can share/revoke data access; messages support report/block and clear delivery status
      Title: Secure coach dashboard and messaging
