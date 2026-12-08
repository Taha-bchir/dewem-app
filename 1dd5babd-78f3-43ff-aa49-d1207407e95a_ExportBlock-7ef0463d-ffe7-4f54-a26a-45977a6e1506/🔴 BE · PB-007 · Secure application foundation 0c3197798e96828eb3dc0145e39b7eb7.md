# 🔴 BE · PB-007 · Secure application foundation

Status: Backlog
Assignee: Omar Waness
Priority: Must
Description: Establish a secure application and data foundation.
Acceptance criteria: separate staging/production config; CI runs build, lint, type checks and tests; migrations and RLS deny cross-account access
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-005 · Role-based access (%F0%9F%94%B4%20BE%20%C2%B7%20PB-005%20%C2%B7%20Role-based%20access%2013c197798e9682508f6b0193d62cde4c.md)
      ID: PB-007
      Mock used: No
      Module: M1
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: avoid unnecessary child analytics data; keep secrets server-side.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 1
      Sprint 1: Untitled (https://app.notion.com/p/0c7197798e96831ba4d181f048fe8f06?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: separate staging/production config; CI runs build, lint, type checks and tests; migrations and RLS deny cross-account access
      Title: Secure application foundation
