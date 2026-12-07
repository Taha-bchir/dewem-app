# 🔴 BE · PB-001 · Secure registration and sign-in

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: As a teen or adult, register and sign in securely.
Acceptance criteria: email verification, sign-in, password recovery, secure sessions and sign-out work; invalid credentials show a safe actionable error
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      ID: PB-001
      Mock used: No
      Module: M2
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: local consent rules; under-age children use guardian-managed accounts.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 1
      Sprint 1: Untitled (https://app.notion.com/p/0c7197798e96831ba4d181f048fe8f06?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: email verification, sign-in, password recovery, secure sessions and sign-out work; invalid credentials show a safe actionable error
      Title: Secure registration and sign-in
