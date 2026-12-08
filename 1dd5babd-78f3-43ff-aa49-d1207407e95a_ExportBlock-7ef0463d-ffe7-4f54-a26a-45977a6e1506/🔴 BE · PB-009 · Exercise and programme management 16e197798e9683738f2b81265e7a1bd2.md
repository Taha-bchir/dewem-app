# 🔴 BE · PB-009 · Exercise and programme management

Status: Backlog
Assignee: Omar Waness
Priority: Must
Description: Let admins manage exercises and programmes with safety metadata.
Acceptance criteria: authorized editors create, edit, review, publish and retire content; require media and age-suitability fields; version changes
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-005 · Role-based access (%F0%9F%94%B4%20BE%20%C2%B7%20PB-005%20%C2%B7%20Role-based%20access%2013c197798e9682508f6b0193d62cde4c.md), 🔴 BE · PB-007 · Secure application foundation (%F0%9F%94%B4%20BE%20%C2%B7%20PB-007%20%C2%B7%20Secure%20application%20foundation%200c3197798e96828eb3dc0145e39b7eb7.md)
      ID: PB-009
      Mock used: No
      Module: M3
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: child and senior content gets safety review before publication.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 2
      Sprint 1: Untitled (https://app.notion.com/p/198197798e9683e09b1a81d28465eb86?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: authorized editors create, edit, review, publish and retire content; require media and age-suitability fields; version changes
      Title: Exercise and programme management
