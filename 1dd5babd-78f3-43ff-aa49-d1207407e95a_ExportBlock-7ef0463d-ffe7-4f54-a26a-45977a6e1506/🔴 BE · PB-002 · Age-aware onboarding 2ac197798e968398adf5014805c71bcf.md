# 🔴 BE · PB-002 · Age-aware onboarding

Status: Backlog
Assignee: Omar Waness
Priority: Must
Description: As a user or guardian, capture goals and needs in age-aware onboarding.
Acceptance criteria: validate age band, goals, experience, equipment, availability and mobility needs; finish in under 2 minutes; allow later edits
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-004 · Configurable age-band rules (%F0%9F%94%B4%20BE%20%C2%B7%20PB-004%20%C2%B7%20Configurable%20age-band%20rules%20f13197798e9682c0847d8117f1ba03a7.md)
      ID: PB-002
      Mock used: No
      Module: M2
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: guardian-led for children; fewer steps and larger text for seniors.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 1
      Sprint 1: Untitled (https://app.notion.com/p/0c7197798e96831ba4d181f048fe8f06?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: validate age band, goals, experience, equipment, availability and mobility needs; finish in under 2 minutes; allow later edits
      Title: Age-aware onboarding
