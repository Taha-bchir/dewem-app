# 🔴 BE · PB-003 · Data consent controls

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: As a user or guardian, grant, review and withdraw data consent.
Acceptance criteria: granular, timestamped, revocable consent linked to policy version; allow export and deletion requests
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      ID: PB-003
      Mock used: No
      Module: M2
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: guardian consent where legally applicable; plain-language privacy summary for minors.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 1
      Sprint 1: Untitled (https://app.notion.com/p/0c7197798e96831ba4d181f048fe8f06?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: granular, timestamped, revocable consent linked to policy version; allow export and deletion requests
      Title: Data consent controls
