# 🔴 BE · PB-029 · Age-appropriate readiness check

Status: Needs decision
Assignee: islem.benboubaker
Priority: Must
Description: Provide an age-appropriate readiness check before training.
Acceptance criteria: validate questionnaire results and explain next steps; high-risk responses advise pausing and seeking qualified medical guidance; keep answers private
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-011 · Guided exercise player (%F0%9F%94%B4%20BE%20%C2%B7%20PB-011%20%C2%B7%20Guided%20exercise%20player%2072d197798e9683e3aa81815c461a9f74.md), 🔴 BE · PB-025 · Optional health and safety profile (%F0%9F%94%B4%20BE%20%C2%B7%20PB-025%20%C2%B7%20Optional%20health%20and%20safety%20profile%20860197798e968397861f8127703ebe75.md)
      ID: PB-029
      Mock used: No
      Module: M8
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: guardian-supported youth questions and accessible senior questions; clinical review before launch.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 4
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: validate questionnaire results and explain next steps; high-risk responses advise pausing and seeking qualified medical guidance; keep answers private
      Title: Age-appropriate readiness check
