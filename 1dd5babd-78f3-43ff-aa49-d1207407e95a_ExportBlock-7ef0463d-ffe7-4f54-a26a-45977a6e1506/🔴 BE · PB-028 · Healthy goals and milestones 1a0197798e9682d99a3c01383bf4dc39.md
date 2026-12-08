# 🔴 BE · PB-028 · Healthy goals and milestones

Status: Needs decision
Assignee: Omar Waness
Priority: Should
Description: Set goals and milestones that encourage healthy progress.
Acceptance criteria: goals cover strength, mobility, consistency and endurance; progress is measurable; allow edits or stopping
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-025 · Optional health and safety profile (%F0%9F%94%B4%20BE%20%C2%B7%20PB-025%20%C2%B7%20Optional%20health%20and%20safety%20profile%20860197798e968397861f8127703ebe75.md)
      ID: PB-028
      Mock used: No
      Module: M5
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: no weight-loss goals for minors; emphasize healthy habits for youth and balance/mobility for seniors.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 4
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: goals cover strength, mobility, consistency and endurance; progress is measurable; allow edits or stopping
      Title: Healthy goals and milestones
