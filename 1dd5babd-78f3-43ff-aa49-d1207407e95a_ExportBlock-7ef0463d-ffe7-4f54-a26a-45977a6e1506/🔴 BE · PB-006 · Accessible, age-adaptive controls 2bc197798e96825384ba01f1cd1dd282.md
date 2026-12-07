# 🔴 BE · PB-006 · Accessible, age-adaptive controls

Status: Backlog
Assignee: Omar Waness
Priority: Must
Description: Build accessible, age-adaptive controls and readable screens.
Acceptance criteria: keyboard use, visible focus, contrast, screen readers, reduced motion and text scaling to 200%
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      ID: PB-006
      Mock used: No
      Module: M10
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: playful child theme, standard theme and large-text senior option; test with users or representatives from each band.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 1
      Sprint 1: Untitled (https://app.notion.com/p/0c7197798e96831ba4d181f048fe8f06?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: keyboard use, visible focus, contrast, screen readers, reduced motion and text scaling to 200%
      Title: Accessible, age-adaptive controls
